function exerciseIssuer(format) {
  ow.loadServer()
  var port = findRandomOpenPort()
  var base = "http://127.0.0.1:" + port, issuer = base + "/issuer", resource = base + "/reports"
  var httpd = ow.server.httpd

  // Provision separate machine and resource identities.
  var key = ow.server.jwt.genKey("RS256")
  var as = ow.server.oauth.authorizationServer({ issuer: issuer, allowLoopbackHTTP: true, tokenFormat: format, signingKey: { id: "fixture-signing", keyPair: key },
    clients: {
      assertion: { tokenEndpointAuthMethod: "private_key_jwt", publicKey: key.getPublic(), keyId: "test-key",
        resources: { [resource]: ["read"] } },
      machine: { clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resources: { [resource]: ["read"] } },
      verifier: { clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resources: { [resource]: [] }, introspection: true }
    },
    resources: { [resource]: { scopes: ["read"] } }
  })
  var hs = httpd.start(port, "127.0.0.1", __, __, __, __, 30000, "java")
  var client = ow.server.oauth.client({ issuer: issuer, clientId: "machine", tokenEndpointAuthMethod: "client_secret_basic",
    clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resource: resource, scope: "read", allowLoopbackHTTP: true })
  var rs = httpd.oauthResourceServer({ issuer: issuer, resource: resource, allowLoopbackHTTP: true,
    validation: "introspection", introspectionURL: issuer + "/introspect", clientId: "verifier",
    clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", requiredScopes: ["read"] })

  try {
    as.mount(hs)
    var metadata = $rest({ throwExceptions: true }).get(base + "/.well-known/oauth-authorization-server/issuer")
    ow.test.assert(metadata.issuer, issuer)
    ow.test.assert(metadata.token_endpoint, issuer + "/token")
    var token = client.authenticate()
    var request = { header: { authorization: "Bearer " + token.access_token } }
    if (format === "jwt") {
      var validator = httpd.oauthResourceServer({ issuer: issuer, resource: resource, allowLoopbackHTTP: true,
        jwksURI: issuer + "/jwks", requiredScopes: ["read"] })
      try { ow.test.assert(validator.authenticate(request).ok, true) }
      finally { validator.close() }
    }
    var auth = rs.authenticate(request)
    ow.test.assert(auth.ok, true)
    ow.test.assert(auth.context.subject, "service:machine")
    ow.test.assert(rs.authorize(auth.context, ["read"]).ok, true)

    // Revoke as the original client and confirm the online verifier sees the change.
    var http = new ow.obj.http()
    try {
      http.setThrowExceptions(false)
      var pair = "machine:" + getEnv("OPENAF_OAUTH_TEST_SECRET")
      var basic = String(java.util.Base64.getEncoder().encodeToString(af.fromString2Bytes(pair)))
      var requestHeaders = { Authorization: "Basic " + basic, "Content-Type": "application/x-www-form-urlencoded" }
      var invalid = http.exec(issuer + "/token", "POST", "grant_type=client_credentials&grant_type=client_credentials", requestHeaders)
      ow.test.assert(invalid.responseCode, 400)
      var revoked = http.exec(issuer + "/revoke", "POST", "token=" + encodeURIComponent(token.access_token), requestHeaders)
      ow.test.assert(revoked.responseCode, 200)

      // An issuer-only signed assertion is consumed at most once.
      sleep(1100, true)
      var builder = Packages.io.jsonwebtoken.Jwts
      var time = Math.floor(now() / 1000)
      var jwt = String(builder.builder().header().type("client-authentication+jwt").keyId("test-key").and()
        .issuer("assertion").subject("assertion").claim("aud", issuer).claim("iat", time).claim("exp", time + 60)
        .id(genUUID()).signWith(key.getPrivate(), builder.SIG.RS256).compact())
      var form = ow.obj.rest.writeQuery({ grant_type: "client_credentials", client_id: "assertion",
        client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: jwt,
        resource: resource, scope: "read" })
      var formHeaders = { "Content-Type": "application/x-www-form-urlencoded" }
      ow.test.assert(http.exec(issuer + "/token", "POST", form, formHeaders).responseCode, 200)
      ow.test.assert(http.exec(issuer + "/token", "POST", form, formHeaders).responseCode, 401)
    } finally { http.close() }
    rs.invalidate()
    ow.test.assert(rs.authenticate(request).ok, false)
  } finally { client.close(); rs.close(); as.close(); httpd.stop(hs) }
}

exports.testMachineIssuer = () => exerciseIssuer("opaque")
exports.testJWTIssuer = () => exerciseIssuer("jwt")

exports.testPersistentIssuer = function() {
  ow.loadServer()
  var port = findRandomOpenPort()
  var issuer = "http://127.0.0.1:" + port, resource = "https://api.example.org/reports"
  var file = io.createTempFile("oauth-issuer-h2-", ".db")
  var config = { issuer: issuer, allowLoopbackHTTP: true, storage: { type: "h2", file: file },
    resources: { [resource]: { scopes: ["read"] } },
    clients: {
      machine: { clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resources: { [resource]: ["read"] } },
      verifier: { clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resources: { [resource]: [] }, introspection: true }
    }
  }
  var httpd = ow.server.httpd, as, listener, client
  var rs = httpd.oauthResourceServer({ issuer: issuer, resource: resource, allowLoopbackHTTP: true,
    validation: "introspection", introspectionURL: issuer + "/introspect", clientId: "verifier",
    clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET" })

  // Keep the database across a listener restart and verify single-writer ownership.
  var start = () => {
    as = ow.server.oauth.authorizationServer(config)
    listener = httpd.start(port, "127.0.0.1", __, __, __, __, 30000, "java")
    as.mount(listener)
  }
  try {
    start()
    var rejected = false
    try { ow.server.oauth.authorizationServer(config).close() }
    catch(e) { rejected = String(e).includes("database unavailable") }
    ow.test.assert(rejected, true)
    client = ow.server.oauth.client({ issuer: issuer, clientId: "machine", tokenEndpointAuthMethod: "client_secret_basic",
      clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resource: resource, scope: "read", allowLoopbackHTTP: true })
    var token = client.authenticate()
    as.close()
    httpd.stop(listener)
    start()
    ow.test.assert(rs.authenticate({ header: { authorization: "Bearer " + token.access_token } }).ok, true)
  } finally {
    if (isDef(client)) client.close()
    if (isDef(as)) as.close()
    if (isDef(listener)) httpd.stop(listener)
    rs.close()
    ;[file, file + ".oauth-lock", file + ".mv.db", file + ".trace.db"].forEach(path => {
      if (io.fileExists(path)) io.rm(path)
    })
  }
}

exports.testDPoPIssuer = function() {
  ow.loadServer()
  var port = findRandomOpenPort()
  var issuer = "http://127.0.0.1:" + port, resource = issuer + "/reports"
  var httpd = ow.server.httpd
  var as = ow.server.oauth.authorizationServer({ issuer: issuer, allowLoopbackHTTP: true,
    clients: {
      machine: { clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resources: { [resource]: ["read"] }, senderConstraint: "dpop" },
      verifier: { clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resources: { [resource]: [] }, introspection: true }
    },
    resources: { [resource]: { scopes: ["read"] } }
  })
  var listener = httpd.start(port, "127.0.0.1", __, __, __, __, 30000, "java")
  var client = ow.server.oauth.client({ issuer: issuer, clientId: "machine", tokenEndpointAuthMethod: "client_secret_basic",
    clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resource: resource, scope: "read", allowLoopbackHTTP: true,
    senderConstraint: { type: "dpop" } })
  var rs = httpd.oauthResourceServer({ issuer: issuer, resource: resource, allowLoopbackHTTP: true,
    validation: "introspection", introspectionURL: issuer + "/introspect", clientId: "verifier",
    clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", senderConstraint: { mode: "required", methods: ["dpop"] } })

  try {
    as.mount(listener)
    httpd.route(listener, {
      "/reports": rs.wrap((req, server, auth) => httpd.reply({ sender: auth.senderConstraint.type }, 200, "application/json"))
    })
    var token = client.authenticate()
    ow.test.assert(token.token_type, "DPoP")
    var rest = $rest({ auth: client, throwExceptions: true })
    var challenged = false
    try { rest.get(resource) } catch(e) { challenged = String(e).includes("401") }
    ow.test.assert(challenged, true)
    ow.test.assert(rest.get(resource).sender, "dpop")
    ow.test.assert(rs.authenticate({ header: { authorization: "Bearer " + token.access_token } }).error, "invalid_token")
  } finally { client.close(); rs.close(); as.close(); httpd.stop(listener) }
}

exports.testDelegatedGrants = function() {
  ow.loadServer()
  var port = findRandomOpenPort()
  var issuer = "http://127.0.0.1:" + port + "/issuer", resource = "https://api.example.org/reports"
  var origin = "http://127.0.0.1:" + port, callback = "http://127.0.0.1:" + findRandomOpenPort() + "/callback"
  var httpd = ow.server.httpd

  // Model an application-provided verified browser session.
  var as = ow.server.oauth.authorizationServer({ issuer: issuer, allowLoopbackHTTP: true,
    grants: ["authorization_code", "refresh_token"], requirePAR: true,
    registration: { initialAccessTokenEnv: "OPENAF_OAUTH_TEST_SECRET", allowRedirect: url => url === callback },
    identityProvider: req => req.header.cookie === "fixture=verified" ?
      { subject: "alice", sessionId: "fixture-session", resources: { [resource]: ["read", "offline_access"] } } : __,
    resources: { [resource]: { scopes: ["read", "offline_access"] } },
    clients: {
      browser: { tokenEndpointAuthMethod: "none", allowRefresh: true, redirectURIs: [callback],
        resources: { [resource]: ["read", "offline_access"] } },
      verifier: { clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET", resources: { [resource]: [] }, introspection: true }
    }
  })
  var listener = httpd.start(port, "127.0.0.1", __, __, __, __, 30000, "java")
  var http = new ow.obj.http()
  http.client = http.client.newBuilder().followRedirects(false).build()
  http.setThrowExceptions(false)
  var rs = httpd.oauthResourceServer({ issuer: issuer, resource: resource, allowLoopbackHTTP: true,
    validation: "introspection", introspectionURL: issuer + "/introspect", clientId: "verifier",
    clientSecretEnv: "OPENAF_OAUTH_TEST_SECRET" })

  try {
    as.mount(listener)
    var verifier = "01234567890123456789012345678901234567890123456789"
    var digest = java.security.MessageDigest.getInstance("SHA-256").digest(af.fromString2Bytes(verifier))
    var challenge = String(java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(digest))
    var query = { response_type: "code", client_id: "browser", redirect_uri: callback, resource: resource,
      state: "fixture-state", scope: "read offline_access", code_challenge_method: "S256", code_challenge: challenge }
    var form = (endpoint, data, headers) => http.exec(endpoint, "POST", ow.obj.rest.writeQuery(data),
      Object.assign({ "Content-Type": "application/x-www-form-urlencoded" }, headers))
    var metadata = { redirect_uris: [callback], token_endpoint_auth_method: "none" }
    var registerHeaders = { "Content-Type": "application/json" }
    ow.test.assert(http.exec(issuer + "/register", "POST", JSON.stringify(metadata), registerHeaders).responseCode, 401)
    registerHeaders.Authorization = "Bearer " + getEnv("OPENAF_OAUTH_TEST_SECRET")
    var registered = http.exec(issuer + "/register", "POST", JSON.stringify(metadata), registerHeaders)
    ow.test.assert(registered.responseCode, 201)
    var dynamicId = JSON.parse(registered.response).client_id
    ow.test.assert(isString(dynamicId), true)
    var unapproved = JSON.parse(form(issuer + "/par", Object.assign({}, query, { client_id: dynamicId })).response)
    var unapprovedUrl = issuer + "/authorize?" + ow.obj.rest.writeQuery({ client_id: dynamicId, request_uri: unapproved.request_uri })
    ow.test.assert(http.exec(unapprovedUrl, "GET", __, { Cookie: "fixture=verified" }).responseCode, 303)
    ow.test.assert(String(http.responseHeaders().location).indexOf("error=invalid_target") >= 0, true)
    ow.test.assert(as.admin.deleteClient(dynamicId), true)

    var push = form(issuer + "/par", query)
    ow.test.assert(push.responseCode, 201)
    var requestURI = JSON.parse(push.response).request_uri
    var authorizeURL = issuer + "/authorize?" + ow.obj.rest.writeQuery({ client_id: "browser", request_uri: requestURI })
    var consent = http.exec(authorizeURL, "GET", __, { Cookie: "fixture=verified" })
    ow.test.assert(consent.responseCode, 200)
    var handle = /name="request" value="([^"]+)"/.exec(consent.response)[1]
    ow.test.assert(form(issuer + "/authorize", { request: handle, decision: "allow" },
      { Origin: "https://another.example", Cookie: "fixture=verified" }).responseCode, 400)
    ow.test.assert(form(issuer + "/authorize", { request: handle, decision: "allow" },
      { Origin: origin, Cookie: "fixture=verified" }).responseCode, 303)
    var location = new java.net.URI(http.responseHeaders().location)
    var result = ow.server.rest.parseQuery(String(location.getRawQuery()))
    ow.test.assert(result.state, "fixture-state")
    ow.test.assert(result.iss, issuer)

    // Codes and refresh credentials are single-use, with family revocation after reuse.
    var exchange = { client_id: "browser", grant_type: "authorization_code", redirect_uri: callback,
      code: result.code, code_verifier: verifier }
    var first = JSON.parse(form(issuer + "/token", exchange).response)
    ow.test.assert(isString(first.refresh_token), true)
    ow.test.assert(form(issuer + "/token", exchange).responseCode, 400)
    var refresh = { client_id: "browser", grant_type: "refresh_token", refresh_token: first.refresh_token }
    var next = JSON.parse(form(issuer + "/token", refresh).response)
    ow.test.assert(isString(next.access_token), true)
    var request = { header: { authorization: "Bearer " + next.access_token } }
    ow.test.assert(rs.authenticate(request).context.subject, "user:alice")
    ow.test.assert(form(issuer + "/token", refresh).responseCode, 400)
    rs.invalidate()
    ow.test.assert(rs.authenticate(request).ok, false)
  } finally { http.close(); rs.close(); as.close(); httpd.stop(listener) }
}

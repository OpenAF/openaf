exports.testMachineIssuer = function() {
  ow.loadServer()
  var port = findRandomOpenPort()
  var base = "http://127.0.0.1:" + port, issuer = base + "/issuer", resource = base + "/reports"
  var httpd = ow.server.httpd

  // Provision separate machine and resource identities.
  var key = ow.server.jwt.genKey("RS256")
  var as = ow.server.oauth.authorizationServer({ issuer: issuer, allowLoopbackHTTP: true,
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

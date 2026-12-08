(function() {
  var eq = (actual, expected, message) => ow.test.assert(actual, expected, message)
  var bearer = token => ({ header: { Authorization: "Bearer " + token } })
  var rejected = (server, token, reason, label) => eq(server.authenticate(bearer(token)).error, reason, label)
  var checkThrows = (fn, label) => {
    try { fn() } catch (e) { eq(true, true, label); return }
    eq(false, true, label)
  }

  // Serve provider metadata, keys and introspection from an isolated loopback listener.
  var fixture = run => {
    ow.loadServer()
    var httpd = ow.server.httpd, server = httpd.start(findRandomOpenPort(), "127.0.0.1")
    var root = "http://127.0.0.1:" + server.getPort(), issuer = root + "/realm", resource = root + "/nested/mcp"
    var config = { issuer: issuer, resource: resource, allowLoopbackHTTP: true, clockSkew: 0 }
    var state = { keyCalls: 0, tokenCalls: 0, keys: [], keyStatus: 200, introspectionStatus: 200, introspection: {} }
    var keys = (kid, alg) => {
      var pair = ow.server.jwt.genKey(alg || "RS256")
      var publicKey = Packages.io.jsonwebtoken.security.Jwks.builder().key(pair.getPublic()).id(kid).build()
      return { privateKey: pair.getPrivate(), jwk: JSON.parse(String(Packages.io.jsonwebtoken.security.Jwks.json(publicKey))) }
    }
    var token = (key, changes, headers, algorithm) => {
      var time = Math.floor(now() / 1000)
      var claims = Object.assign({ iss: issuer, aud: resource, sub: "local-sub", exp: time + 120,
        iat: time, jti: "local-jti", client_id: "local-client", scope: "read write", department: "ops",
        private_claim: "fixture-private" }, changes || {})
      var jws = Packages.io.jsonwebtoken.Jwts.builder()
      Object.keys(claims).forEach(name => {
        var value = claims[name]
        if (isNull(value)) return
        if (name === "aud" && isArray(value)) {
          var audience = new java.util.ArrayList()
          value.forEach(v => audience.add(new java.lang.String(v)))
          jws.claim(name, audience)
        } else jws.claim(name, value)
      })
      var head = Object.assign({ kid: key.jwk.kid, typ: "at+jwt" }, headers || {})
      Object.keys(head).forEach(name => { if (!isNull(head[name])) jws.setHeaderParam(name, head[name]) })
      return String(jws.signWith(key.privateKey, Packages.io.jsonwebtoken.Jwts.SIG.get().forKey(algorithm || "RS256")).compact())
    }
    var metadata = () => httpd.reply({ issuer: state.metadataIssuer || issuer, jwks_uri: state.jwksURI || root + "/jwks",
      introspection_endpoint: root + "/introspect" }, 200)
    httpd.route(server, {
      "/.well-known/oauth-authorization-server/realm": () => state.oidc ? httpd.reply("", 404) : metadata(),
      "/.well-known/openid-configuration/realm": () => httpd.reply("", 404),
      "/realm/.well-known/openid-configuration": metadata,
      "/jwks": () => {
        state.keyCalls++
        if (state.keyDelay) sleep(state.keyDelay, true)
        return httpd.reply(state.keyBody || { keys: state.keys }, state.keyStatus)
      },
      "/introspect": req => {
        state.tokenCalls++
        if (state.tokenDelay) sleep(state.tokenDelay, true)
        state.credentials = { header: req.header.authorization, form: req.params }
        return httpd.reply(state.introspection, state.introspectionStatus)
      }
    })
    var instances = []
    var create = options => {
      var oauth = httpd.oauthResourceServer(Object.assign({}, config, options))
      instances.push(oauth)
      return oauth
    }
    try { run({ root: root, config: config, state: state, create: create, keys: keys, token: token, server: server, httpd: httpd }) }
    finally { instances.forEach(oauth => oauth.close()); httpd.stop(server) }
  }

  exports.testJWTPolicy = () => fixture(f => {
    var key = f.keys("a"), other = f.keys("a"), time = Math.floor(now() / 1000)
    f.state.keys = [key.jwk]
    var oauth = f.create({ requiredScopes: ["read"], scopesSupported: ["discover"], claimAllowlist: ["department"] })
    var token = f.token(key)
    var auth = oauth.authenticate(bearer(token))
    eq(auth.ok, true, "Valid JWT")
    eq(auth.context.subject, "local-sub", "Verified subject")
    eq(auth.context.claims, { department: "ops" }, "Only allowlisted claims")
    eq(oauth.authorize(auth.context, ["write"]).ok, true, "Global and operation scopes")
    eq(oauth.authorize(auth.context, ["admin"]).error, "insufficient_scope", "Scope denial")
    eq(oauth.authorize(Object.assign({}, auth.context), []).error, "invalid_token", "Cloned context has no authentication marker")
    eq(oauth.authorize(f.create().authenticate(bearer(token)).context).error, "invalid_token", "Contexts are isolated by resource server")
    var expectedCalls = f.state.keyCalls
    ;[
      [f.token(other), "Wrong signature"], [f.token(key, { exp: time - 1 }), "Expired"],
      [f.token(key, { nbf: time + 30 }), "Future nbf"], [f.token(key, { iat: time + 30 }), "Future iat"],
      [f.token(key, { iss: "https://other.invalid" }), "Wrong issuer"], [f.token(key, { aud: "another" }), "Wrong audience"],
      [f.token(key, { exp: null }), "Missing expiry"], [f.token(key, { sub: null }), "Missing subject"],
      [f.token(key, { jti: null }), "Missing ID"], [f.token(key, { client_id: null }), "Missing client ID"],
      [f.token(key, { iat: null }), "Missing issued at"], [f.token(key, {}, { typ: "JWT" }), "ID token"],
      [f.token(key, { cnf: { jkt: "sender" } }), "Sender-constrained token"],
      [f.token(key, {}, { jku: "http://127.0.0.1/ignored" }), "Header key URL"],
      [f.token(key, {}, { kid: null }), "Missing kid"],
      [f.token(key, {}, {}, "PS256"), "Unconfigured algorithm"],
      [token.split(".").slice(0, 2).join(".") + ".", "Unsigned token"],
      [ow.server.jwt.sign("fixture-hmac-key-material-fixture", { headers: { kid: "a" } }), "Symmetric algorithm"],
      ["invalid.jwt", "Malformed JWT"], ["A".repeat(16500), "Oversized credentials"]
    ].forEach(test => {
      var failed = oauth.authenticate(bearer(test[0]))
      eq(failed.ok, false, test[1])
    })
    eq(oauth.authenticate(bearer(f.token(key, { aud: ["other", f.config.resource] }))).ok, true, "Multiple audiences")
    eq(f.state.keyCalls, expectedCalls, "Cached validation sends no provider requests")
    eq(oauth.authenticate({ header: {}, params: { access_token: token } }).error, "invalid_request", "Query tokens rejected")
    eq(oauth.authenticate({ header: { authorization: [token, token] } }).error, "invalid_request", "Duplicate headers rejected")
    eq(oauth.authenticate({ header: {} }).error, "missing", "Missing credentials")
    eq(oauth.authenticate({ header: { authorization: "Basic ZGVtbw==" } }).error, "missing", "Unsupported credential scheme")
    eq(oauth.metadataURI(), f.root + "/.well-known/oauth-protected-resource/nested/mcp", "Nested metadata URL")
    eq(oauth.metadata().scopes_supported, ["discover"], "Advertised scopes are independent")
    eq(oauth.challenge("insufficient_scope", ["write"]).header["WWW-Authenticate"].indexOf('scope="read write"') > 0,
      true, "403 includes combined requirements")
    checkThrows(() => f.create({ algorithms: ["HS256"] }), "Invalid algorithm")
    checkThrows(() => f.create({ allowLoopbackHTTP: false }), "Loopback HTTP must be explicit")
    checkThrows(() => f.create({ issuer: "http://not-loopback.invalid" }), "Non-loopback HTTP rejected")
    checkThrows(() => f.create({ discovery: false }), "Disabled discovery requires endpoint")
    var kc = f.create({ jwtProfile: "keycloak" })
    eq(kc.authenticate(bearer(f.token(key, { typ: "Bearer" }, { typ: "JWT" }))).ok, true, "Keycloak access type")
    rejected(kc, f.token(key, { typ: "ID" }, { typ: "JWT" }), "invalid_token", "Keycloak ID type")
    var typed = f.create({ jwtProfile: "typed", accessTokenClaim: "token_use", accessTokenValue: "access" })
    eq(typed.authenticate(bearer(f.token(key, { token_use: "access" }, { typ: "JWT" }))).ok, true, "Custom access type")
    rejected(typed, f.token(key, { token_use: "id" }, { typ: "JWT" }), "invalid_token", "Custom type rejects ID token")
    ;["PS256", "ES256"].forEach(algorithm => {
      var algorithmKey = f.keys(algorithm, algorithm)
      f.state.keys = [algorithmKey.jwk]
      eq(f.create({ algorithms: [algorithm] }).authenticate(bearer(f.token(algorithmKey, {}, {}, algorithm))).ok, true,
        "Explicit " + algorithm + " validation")
    })
  })

  exports.testKeyLifecycle = () => fixture(f => {
    var first = f.keys("first"), second = f.keys("second"), unknown = f.keys("unknown")
    f.state.keys = [first.jwk]
    f.state.oidc = true
    var oauth = f.create({ refreshCooldownMs: 200, jwksCacheTTL: 1000, timeoutMs: 400 })
    var a = f.token(first), b = f.token(second), c = f.token(unknown)
    f.state.keyDelay = 50
    var checks = parallel4Array([1, 2, 3, 4], () => oauth.authenticate(bearer(a)).ok, 4)
    eq(checks, [true, true, true, true], "Concurrent initial key reads")
    eq(f.state.keyCalls, 1, "Initial refresh coalesced")
    rejected(oauth, c, "invalid_token", "Unknown key in cooldown")
    eq(f.state.keyCalls, 1, "Unknown key cooldown suppresses fetch")
    sleep(215, true)
    f.state.keys = [second.jwk]
    eq(oauth.authenticate(bearer(b)).ok, true, "New kid refreshes JWKS")
    rejected(oauth, a, "invalid_token", "Retired key removed after rotation")
    eq(f.state.keyCalls, 2, "Rotation refreshes once")
    f.state.keyStatus = 503
    eq(oauth.authenticate(bearer(b)).ok, true, "Fresh trusted keys survive a provider outage")
    sleep(1010, true)
    rejected(oauth, b, "unavailable", "Expired cache fails closed on outage")
    eq(oauth.stats().jwksFailures, 1, "Failed refresh counted")
    f.state.keyStatus = 200
    f.state.keys = [first.jwk, second.jwk]
    var limited = f.create({ maxJwksKeys: 1 })
    rejected(limited, b, "unavailable", "JWKS count bound")
    f.state.keys = [second.jwk, second.jwk]
    rejected(f.create(), b, "unavailable", "Duplicate key ID")
    f.state.keys = [second.jwk]
    f.state.keyDelay = 200
    rejected(f.create({ timeoutMs: 60 }), b, "unavailable", "JWKS timeout")
    f.state.keyDelay = 0
    f.state.keyBody = "x".repeat(2048)
    rejected(f.create({ maxResponseBytes: 1024 }), b, "unavailable", "JWKS body bound")
    f.state.keyBody = null
    f.state.metadataIssuer = "https://other.invalid"
    rejected(f.create(), b, "unavailable", "Discovery issuer must match")
    f.state.metadataIssuer = null
    f.state.jwksURI = "https://not-on-allowlist.invalid/jwks"
    rejected(f.create(), b, "unavailable", "Discovered endpoint origin pinned")
    f.state.jwksURI = null
    oauth.invalidate()
    eq(oauth.authenticate(bearer(b)).ok, true, "Explicit invalidation reloads key set")
    oauth.close()
    rejected(oauth, b, "unavailable", "Closed instance rejects tokens")
  })

  exports.testHTTPBoundary = () => fixture(f => {
    var key = f.keys("boundary"), hits = 0
    f.state.keys = [key.jwk]
    var oauth = f.create({ requiredScopes: ["read"] }), routes = {}
    routes["/nested/mcp"] = oauth.wrap((req, server, auth) => {
      hits++
      eq(req.header.authorization, __, "Handler does not receive Authorization")
      return f.httpd.reply({ subject: auth.subject }, 200)
    }, ["write"])
    routes[oauth.metadataPath()] = oauth.metadataHandler
    f.httpd.route(f.server, routes, __, __, __, Object.keys(routes))
    checkThrows(() => f.httpd.route(f.server, { "/nested/mcp": () => f.httpd.reply("unprotected") }), "Protected route cannot be replaced")
    checkThrows(() => f.httpd.route(f.server, routes, __, __, __, [oauth.metadataPath()]), "Metadata route conflict")
    checkThrows(() => f.httpd.resetRoutes(f.server), "Route reset preserves reservations")
    checkThrows(() => f.create({ requiredScopes: ["newline\n"] }), "Scope control character rejected at configuration")

    var request = (path, token) => {
      var builder = new Packages.okhttp3.Request.Builder().url(f.root + path)
      if (isDef(token)) builder.header("Authorization", "Bearer " + token)
      var response = new Packages.okhttp3.OkHttpClient().newCall(builder.build()).execute()
      try { return { code: response.code(), body: String(response.body().string()) } }
      finally { response.close() }
    }
    eq(request(oauth.metadataPath()).code, 200, "Public metadata handler")
    eq(request("/nested/mcp").code, 401, "Missing credentials at protected route")
    eq(request("/nested/mcp", f.token(key, { scope: "read" })).code, 403, "Missing operation scope at protected route")
    eq(hits, 0, "Unauthorized requests never called the handler")
    eq(request("/nested/mcp", f.token(key)).code, 200, "Generic protected HTTP handler")
    eq(hits, 1, "Successful handler invocation")
    eq(f.create({ resource: f.root + "/" }).metadataURI(), f.root + "/.well-known/oauth-protected-resource", "Root metadata URL")
    eq(f.create({ resource: f.root + "/nested/?kind=sample" }).metadataURI(),
      f.root + "/.well-known/oauth-protected-resource/nested?kind=sample", "Metadata preserves query and trims trailing slash")
  })

  exports.testEntraProfiles = () => fixture(f => {
    var tenant = "00001111-aaaa-2222-bbbb-3333cccc4444", aud = "99998888-dddd-7777-eeee-6666ffff5555"
    var issuer = f.root + "/" + tenant + "/v2.0", key = f.keys("entra")
    var claims = { iss: issuer, aud: aud, tid: tenant, azp: "aaaa0000-bb11-cc22-dd33-eeeeee444444", ver: "2.0" }
    var config = { issuer: issuer, audience: aud, jwksURI: f.root + "/jwks", discovery: false }
    var login = (server, extra) => server.authenticate(bearer(f.token(key, Object.assign({}, claims, extra), { typ: "JWT" })))
    f.state.keys = [Object.assign({}, key.jwk, { issuer: f.root + "/{tenantid}/v2.0" })]
    var delegated = f.create(Object.assign({}, config, { jwtProfile: "entra-v2-delegated", requiredScopes: ["mcp.read"] }))
    var user = login(delegated, { scp: "mcp.read" })
    eq(user.ok, true, "Entra tenant-template key and delegated token")
    eq(delegated.authorize(user.context).ok, true, "Entra delegated permissions")
    eq(login(delegated, {}).ok, false, "ID tokens do not have scp")
    eq(login(delegated, { scp: "mcp.read", tid: aud }).ok, false, "Wrong token tenant")
    eq(login(delegated, { scp: "mcp.read", ver: "1.0" }).ok, false, "V1 token rejected by the v2 profile")
    var machine = f.create(Object.assign({}, config, { jwtProfile: "entra-v2-app", requiredScopes: ["Mcp.Invoke"] }))
    var app = login(machine, { idtyp: "app", roles: ["Mcp.Invoke"] })
    eq(app.ok, true, "Entra application token")
    eq(machine.authorize(app.context).ok, true, "Entra application permission")
    eq(login(machine, { roles: ["Mcp.Invoke"] }).ok, false, "ID token roles cannot replace the app discriminator")
    eq(login(machine, { idtyp: "app", roles: ["Mcp.Invoke"], scp: "mcp.read" }).ok, false, "Reject mutually exclusive claim sets")
    f.state.keys = [Object.assign({}, key.jwk, { issuer: f.root + "/" + aud + "/v2.0" })]
    machine.invalidate()
    eq(login(machine, { idtyp: "app", roles: ["Mcp.Invoke"] }).ok, false, "A foreign tenant key cannot validate an otherwise valid token")
    checkThrows(() => f.create(Object.assign({}, config, { issuer: f.root + "/common/v2.0", jwtProfile: "entra-v2-app" })),
      "Tenant must be configured")
  })

  exports.testIntrospection = () => fixture(f => {
    var temp = io.createTempFile("oauth-introspection", ".yaml")
    io.writeFileString(temp, "{}\n")
    var ref = { repo: "oauth-fixture", key: "secret", file: temp, mainSecret: "fixture-main", lockSecret: "fixture-lock" }
    var store = f.httpd.__oauth2SecTokenStore(ref, "oauth-fixture")
    store.withLock(ref.key, () => store.save(ref.key, "fixture p:!"))
    try {
      var options = { validation: "introspection", clientId: "fixture client", clientSecretSec: ref, requiredScopes: ["read"] }
      var oauth = f.create(options), token = "opaque-token"
      var active = { active: true, sub: "local-sub", aud: f.config.resource, exp: Math.floor(now() / 1000) + 60,
        scope: "read", token_type: "Bearer" }
      f.state.introspection = active
      var auth = oauth.authenticate(bearer(token))
      eq(auth.ok, true, "Active resource-bound token")
      eq(auth.context.issuer, f.config.issuer, "Endpoint trust supplies omitted issuer")
      eq(f.state.credentials.header, "Basic " + String(java.util.Base64.getEncoder()
        .encodeToString(af.fromString2Bytes("fixture+client:fixture+p%3A%21"))), "Form-encoded client_secret_basic")
      eq(oauth.authorize(auth.context, ["write"]).error, "insufficient_scope", "Scope denial after introspection")
      ;[
        [{ active: false }, "Inactive token despite HTTP 200"], [{ aud: "other" }, "Wrong audience"],
        [{ exp: 1 }, "Expired"], [{ exp: null }, "Invalid expiration"], [{ iss: "https://other.invalid" }, "Wrong issuer"],
        [{ cnf: { jkt: "sender" } }, "Sender constraint"], [{ token_type: "DPoP" }, "Unsupported token type"]
      ].forEach(test => {
        f.state.introspection = Object.assign({}, active, test[0])
        rejected(oauth, token, "invalid_token", test[1])
      })
      f.state.introspection = { active: "true" }
      rejected(oauth, token, "unavailable", "Malformed introspection")
      f.state.introspection = active
      f.state.introspectionStatus = 401
      rejected(oauth, token, "unavailable", "Credential failure")
      f.state.introspectionStatus = 503
      rejected(oauth, token, "unavailable", "Endpoint unavailable")
      f.state.introspectionStatus = 200
      f.state.tokenDelay = 200
      rejected(f.create(Object.assign({}, options, { timeoutMs: 65 })), token, "unavailable", "Introspection timeout")
      f.state.tokenDelay = 0
      var cached = f.create(Object.assign({}, options, { introspectionCacheTTL: 250, introspectionCacheMax: 1,
        introspectionURL: f.root + "/introspect", introspectionAuthMethod: "client_secret_post" }))
      eq(cached.authenticate(bearer(token)).ok, true, "Post credentials")
      eq(f.state.credentials.form.client_secret, "fixture p:!", "Client secret in form only")
      eq(f.state.credentials.header, __, "Post omits Authorization")
      f.state.introspection = { active: false }
      eq(cached.authenticate(bearer(token)).ok, true, "Cached success remains valid during short TTL")
      sleep(275, true)
      rejected(cached, token, "invalid_token", "Revocation observed after cache TTL")
      f.state.introspection = active
      cached.authenticate(bearer(token))
      cached.authenticate(bearer(token + "-second"))
      eq(cached.stats().cacheEvictions >= 1, true, "Bounded positive cache evicts")
      cached.invalidate()
      f.state.introspection = { active: false }
      rejected(cached, token + "-second", "invalid_token", "Invalidation clears positive entries")
      eq(oauth.stats().cacheHits, 0, "Introspection cache off by default")
    } finally { io.rm(temp); io.rm(temp + ".lock") }
  })
})()

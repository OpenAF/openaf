exports.testDPoP = function() {
  ow.loadServer()
  var port = findRandomOpenPort()
  var base = "http://127.0.0.1:" + port
  var httpd = ow.server.httpd
  var hs = httpd.start(port, "127.0.0.1", __, __, __, __, 30000, "java")
  var oauth = httpd.oauthResourceServer({ issuer: base, resource: base + "/reports",
    allowLoopbackHTTP: true, validation: "introspection", introspectionURL: base + "/introspect",
    clientId: "resource", clientSecretEnv: "PATH",
    senderConstraint: { mode: "required", methods: ["dpop"] } })
  var jose = Packages.io.jsonwebtoken
  var decoder = java.util.Base64.getUrlDecoder()
  var thumbprint, previous, count = new java.util.concurrent.atomic.AtomicInteger()

  // Use the issuer fixture to bind an opaque access token to the proof key.
  httpd.route(hs, {
    "/token": req => {
      var proof = req.header.dpop
      var parts = proof.split(".")
      var header = JSON.parse(af.fromBytes2String(decoder.decode(parts[0])))
      var jwk = jose.security.Jwks.parser().build().parse(JSON.stringify(header.jwk))
      var claims = jose.Jwts.parser().verifyWith(jwk.toKey()).build().parseSignedClaims(proof).getPayload()
      if (String(claims.get("htm")) !== "POST" || String(claims.get("htu")) !== base + "/token") return httpd.reply({}, 400)
      if (String(claims.get("nonce")) !== "fixture-as") return httpd.reply({ error: "use_dpop_nonce" }, 400,
        "application/json", { "DPoP-Nonce": "fixture-as" })
      thumbprint = String(jwk.thumbprint())
      return httpd.reply({ access_token: "fixture-access", token_type: "DPoP", expires_in: 60 }, 200, "application/json")
    },
    "/introspect": () => httpd.reply({ active: true, iss: base, sub: "machine", aud: base + "/reports",
      exp: Math.floor(now() / 1000) + 60, cnf: { jkt: thumbprint }, token_type: "DPoP" }, 200, "application/json"),
    "/reports": req => {
      var auth = oauth.authenticate(req)
      if (!auth.ok) return oauth.challenge(auth.error)
      previous = req.header.dpop
      count.incrementAndGet()
      return httpd.reply({ sender: auth.context.senderConstraint.type }, 200, "application/json")
    }
  })
  var keyFile = io.createTempFile("oauth-dpop-fixture-", ".yaml")
  io.writeFileString(keyFile, "{}\n")
  var clientConfig = { issuer: base, clientId: "machine", tokenURL: base + "/token", clientSecret: "secret",
    resource: base + "/reports", allowLoopbackHTTP: true, senderConstraint: { type: "dpop",
      keyStore: { type: "sec", profile: "machine", file: keyFile, mainSecret: "fixture-main-secret", lockSecret: "fixture-lock" } } }
  var client = ow.server.oauth.client(clientConfig)
  try {
    var rest = $rest({ auth: client, throwExceptions: true })
    var expected = false
    try { rest.get(base + "/reports") } catch(e) { expected = String(e).includes("401") }
    ow.test.assert(expected, true, "First DPoP request requires a resource nonce")
    ow.test.assert(rest.get(base + "/reports").sender, "dpop")
    ow.test.assert(rest.get(base + "/reports").sender, "dpop")
    var headers = { Authorization: "DPoP fixture-access", DPoP: previous }
    ow.test.assert(oauth.authenticate({ method: "GET", uri: "/reports", header: headers }).error, "invalid_dpop_proof")
    ow.test.assert(oauth.authenticate({ method: "GET", uri: "/reports",
      header: { Authorization: "Bearer fixture-access" } }).error, "invalid_token")
    ow.test.assert(Number(count.get()), 2)
    var firstKey = thumbprint
    var replacement = ow.server.oauth.client(clientConfig)
    try {
      replacement.authenticate()
      ow.test.assert(thumbprint, firstKey)
    } finally { replacement.close() }
  } finally {
    client.close()
    oauth.close()
    httpd.stop(hs)
    ;[keyFile, keyFile + ".lock"].forEach(file => { if (io.fileExists(file)) io.rm(file) })
  }
}

exports.testMutualTLS = function() {
  ow.loadServer()
  var dir = getEnv("OPENAF_OAUTH_TLS_DIR")
  var password = getEnv("OPENAF_OAUTH_TLS_PASSWORD")
  var port = findRandomOpenPort(), introspectionPort = findRandomOpenPort()
  var resourceOrigin = "https://localhost:" + port, resource = resourceOrigin + "/reports"
  var verifierOrigin = "http://127.0.0.1:" + introspectionPort
  var httpd = ow.server.httpd

  // Determine the expected binding directly from the first fixture certificate.
  var store = java.security.KeyStore.getInstance("PKCS12")
  var input = new java.io.FileInputStream(dir + "/client.p12")
  try { store.load(input, new java.lang.String(password).toCharArray()) } finally { input.close() }
  var cert = store.getCertificate("client")
  var thumb = String(java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(
    java.security.MessageDigest.getInstance("SHA-256").digest(cert.getEncoded())))

  // Keep the introspection service separate from the certificate-authenticated listener.
  var verifier = httpd.start(introspectionPort, "127.0.0.1", __, __, __, __, 30000, "java")
  var hs = httpd.start(port, "127.0.0.1", dir + "/server.p12", password, __, __, 30000, "java",
    { trustStore: dir + "/clients.p12", trustStorePasswordEnv: "OPENAF_OAUTH_TLS_PASSWORD" })
  var rs = httpd.oauthResourceServer({ issuer: verifierOrigin, resource: resource, allowLoopbackHTTP: true,
    validation: "introspection", introspectionURL: verifierOrigin + "/introspect", clientId: "resource",
    clientSecretEnv: "OPENAF_OAUTH_TLS_PASSWORD", senderConstraint: { mode: "required", methods: ["mtls"] } })
  httpd.route(verifier, {
    "/introspect": () => httpd.reply({ active: true, sub: "machine", aud: resource,
      exp: Math.floor(now() / 1000) + 60, cnf: { "x5t#S256": thumb } }, 200, "application/json")
  })
  httpd.route(hs, {
    "/token": () => httpd.reply({ access_token: "fixture-mtls-access", token_type: "Bearer", expires_in: 60 },
      200, "application/json"),
    "/reports": rs.wrap((req, server, auth) => httpd.reply({ sender: auth.senderConstraint.type }, 200, "application/json"))
  })
  var client = name => ow.server.oauth.client({ clientId: "machine", tokenURL: resourceOrigin + "/token", resource: resource,
    senderConstraint: { type: "mtls", keyStore: dir + "/" + name + ".p12", keyStorePasswordEnv: "OPENAF_OAUTH_TLS_PASSWORD",
      trustStore: dir + "/server.p12", trustStorePasswordEnv: "OPENAF_OAUTH_TLS_PASSWORD" } })
  var right = client("client"), wrong = client("wrong")
  try {
    ow.test.assert($rest({ auth: right, throwExceptions: true }).get(resource).sender, "mtls")
    var denied = false
    try { $rest({ auth: wrong, throwExceptions: true }).get(resource) }
    catch(e) { denied = String(e).includes("401") }
    ow.test.assert(denied, true)
    var forged = rs.authenticate({ method: "GET", uri: "/reports", header: {
      authorization: "Bearer fixture-mtls-access", "x-client-cert-thumbprint": thumb
    } })
    ow.test.assert(forged.error, "invalid_token")
  } finally { right.close(); wrong.close(); rs.close(); httpd.stop(hs); httpd.stop(verifier) }
}

exports.testPostgresReplay = function() {
  ow.loadServer()
  var config = { url: getEnv("OPENAF_OAUTH_REPLAY_DB"), user: "postgres",
    passwordEnv: "OPENAF_OAUTH_REPLAY_PASSWORD", maxEntries: 10000, allowLoopbackPlaintext: true }
  var stores = [ow.server.oauth.postgresReplayStore(config), ow.server.oauth.postgresReplayStore(config)]
  try {
    var namespace = "fixture-" + genUUID(), key = genUUID(), expiresAt = now() + 60000
    var claims = parallel4Array(stores, store => store.claim(namespace, key, expiresAt))
    ow.test.assert(claims.filter(Boolean).length, 1)
    ow.test.assert(stores[0].claim(namespace, key, expiresAt), false)
    ow.test.assert(stores[1].claim(namespace, genUUID(), expiresAt), true)
  } finally { stores.forEach(store => store.close()) }
}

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
  var client = ow.server.oauth.client({ clientId: "machine", tokenURL: base + "/token", clientSecret: "secret",
    resource: base + "/reports", allowLoopbackHTTP: true, senderConstraint: { type: "dpop" } })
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
  } finally { client.close(); oauth.close(); httpd.stop(hs) }
}

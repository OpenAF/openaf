exports.testRESTClient = function() {
  ow.loadServer()
  var port = findRandomOpenPort()
  var base = "http://127.0.0.1:" + port
  var httpd = ow.server.httpd
  var server = httpd.start(port, "127.0.0.1")
  var tokens = new java.util.concurrent.atomic.AtomicInteger()
  var unrelated = new java.util.concurrent.atomic.AtomicInteger()
  var rejected = new java.util.concurrent.atomic.AtomicInteger()

  // Exercise an independently shaped token endpoint and resource metadata.
  var routes = {
    "/.well-known/oauth-protected-resource/reports": () =>
      httpd.reply({ resource: base + "/reports", authorization_servers: [base + "/issuer"] }, 200, "application/json"),
    "/.well-known/oauth-authorization-server/issuer": () =>
      httpd.reply({ issuer: base + "/issuer", token_endpoint: base + "/token" }, 200, "application/json"),
    "/token": req => {
      tokens.incrementAndGet()
      if (req.header.authorization !== "Basic Zml4dHVyZTpzZWNyZXQ=" || req.params.grant_type !== "client_credentials") {
        return httpd.reply({ error: "invalid_client" }, 401, "application/json")
      }
      return httpd.reply({ access_token: "fixture-access", token_type: "Bearer", expires_in: 60 }, 200, "application/json")
    },
    "/reports": req => {
      if (req.header.authorization !== "Bearer fixture-access") return httpd.reply({}, 401, "application/json")
      if (req.method === "HEAD") return httpd.reply("", 200, "text/plain", { "X-Fixture": "fixture" })
      return httpd.reply({ method: req.method }, 200, "application/json")
    },
    "/reports/redirect": () => httpd.reply("", 302, "text/plain", { Location: base + "/unrelated" }),
    "/reports/mcp": req => {
      if (req.header.authorization !== "Bearer fixture-access") return httpd.reply({}, 401, "application/json")
      var raw = req.files && req.files.postData || req.data
      var request = isString(raw) ? JSON.parse(raw) : raw
      if (!request || isUnDef(request.id)) return httpd.reply("", 202)
      return httpd.reply({ jsonrpc: "2.0", id: request.id, result: {
        protocolVersion: "2025-06-18", capabilities: {}, serverInfo: { name: "test", version: "1" }
      } }, 200, "application/json")
    },
    "/reports/reject": () => {
      rejected.incrementAndGet()
      return httpd.reply({ error_description: "fixture-access" }, 401, "application/json")
    },
    "/unrelated": () => {
      unrelated.incrementAndGet()
      return httpd.reply({}, 200, "application/json")
    }
  }
  httpd.route(server, routes)

  // Reuse a single credential and reject a different final target before dispatch.
  var client = ow.server.oauth.client({ clientId: "fixture", clientSecret: "secret",
    tokenEndpointAuthMethod: "client_secret_basic", allowLoopbackHTTP: true })
  try {
    var rest = $rest({ auth: client, throwExceptions: true, retry: 3 })
    ow.test.assert(rest.get(base + "/reports").method, "GET")
    ow.test.assert(rest.post(base + "/reports", {}).method, "POST")
    ow.test.assert(isMap(rest.head(base + "/reports")), true)
    ow.test.assert(Number(tokens.get()), 1)
    var mcp = $mcp({ type: "remote", url: base + "/reports/mcp", auth: client })
    try {
      mcp.initialize()
      ow.test.assert(mcp.getAuthStatus().authenticated, true)
      ow.test.assert(Number(tokens.get()), 1)
    } finally { mcp.destroy() }
    var rewritten = $rest({ auth: client, throwExceptions: true, preAction: args => {
      args.aBaseURL = base + "/unrelated"
      return args
    } })
    var error
    try { rewritten.get(base + "/reports") } catch(e) { error = String(e) }
    ow.test.assert(isString(error) && error.indexOf("outside the configured resource") >= 0, true)
    rest.get2Stream(base + "/reports/redirect").close()
    ow.test.assert(Number(unrelated.get()), 0)
    error = __
    try { rest.post(base + "/reports/reject", {}) } catch(e) { error = String(e) }
    ow.test.assert(Number(rejected.get()), 1)
    ow.test.assert(isString(error) && error.indexOf("fixture-access") < 0, true)
    client.clearAuth()
    var replies = parallel4Array([1, 2, 3, 4], () => $rest({ auth: client, throwExceptions: true }).get(base + "/reports"))
    ow.test.assert(replies.every(reply => reply.method === "GET"), true)
    ow.test.assert(Number(tokens.get()), 2)

    // A configured store coalesces reuse across independently constructed clients.
    var records = Object.create(null)
    var profile = { profile: "fixture", withLock: (key, fn) => fn(), load: key => records[key],
      save: (key, record) => { records[key] = record }, clear: key => { delete records[key] } }
    var config = { clientId: "fixture", clientSecret: "secret", tokenEndpointAuthMethod: "client_secret_basic",
      allowLoopbackHTTP: true, tokenURL: base + "/token", resource: base + "/reports", tokenStore: profile }
    var first = ow.server.oauth.client(config), second = ow.server.oauth.client(config)
    try {
      ow.test.assert(first.authenticate().access_token, second.authenticate().access_token)
      ow.test.assert(Number(tokens.get()), 3)
      first.clearAuth()
      second.authenticate()
      ow.test.assert(Number(tokens.get()), 4)
    } finally { first.close(); second.close() }
  } finally {
    client.close()
    httpd.stop(server)
  }
}

exports.testClientAssertion = function() {
  ow.loadServer()
  var port = findRandomOpenPort()
  var base = "http://127.0.0.1:" + port
  var httpd = ow.server.httpd
  var server = httpd.start(port, "127.0.0.1")

  // Verify compact JWS independently from the OpenAF JWT signing path.
  var check = function(algorithm, key, signatureAlgorithm) {
    var received
    httpd.route(server, {
      "/token": req => {
        received = req.params.client_assertion
        return httpd.reply({ access_token: "assertion-result", token_type: "Bearer", expires_in: 60 }, 200, "application/json")
      }
    })
    var client = ow.server.oauth.client({ clientId: "fixture", issuer: base + "/issuer",
      tokenURL: base + "/token", allowLoopbackHTTP: true, tokenEndpointAuthMethod: "private_key_jwt",
      algorithm: algorithm, keyId: "fixture-key", privateKey: key.getPrivate() })
    try {
      ow.test.assert(client.authenticate().access_token, "assertion-result")
      var parts = received.split(".")
      var decoder = java.util.Base64.getUrlDecoder()
      var header = JSON.parse(af.fromBytes2String(decoder.decode(parts[0])))
      var claims = JSON.parse(af.fromBytes2String(decoder.decode(parts[1])))
      var verifier = java.security.Signature.getInstance(signatureAlgorithm)
      verifier.initVerify(key.getPublic())
      verifier.update(af.fromString2Bytes(parts[0] + "." + parts[1]))
      ow.test.assert(Boolean(verifier.verify(decoder.decode(parts[2]))), true)
      ow.test.assert(header.alg, algorithm)
      ow.test.assert(header.typ, "client-authentication+jwt")
      ow.test.assert(isArray(claims.aud) ? claims.aud : [claims.aud], [base + "/issuer"])
      ow.test.assert(claims.sub, "fixture")
    } finally { client.close() }
  }
  try {
    check("RS256", ow.server.jwt.genKey("RS256"), "SHA256withRSA")
    ;["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"].forEach(id => {
      if (java.security.Security.getProviders("KeyPairGenerator." + id) !== null || getEnv("OPENAF_REQUIRE_MLDSA") === "true") {
        check(id, ow.server.jwt.genKey(id), id)
      }
    })
  } finally { httpd.stop(server) }
}

// Local token endpoint fixture. The production issuer remains Java-only.
exports.fixture = function(impl, signingId, assertionId, proofId, publicURL) {
  ow.loadServer()
  ow.loadObj()
  var h = ow.server.httpd, jwt = ow.server.jwt, oauth = ow.server.oauth
  var port = findRandomOpenPort(), issuer = "http://127.0.0.1:" + port, resource = publicURL || issuer + "/reports"
  var assertion = jwt.genKey(assertionId), opaque = signingId === "opaque", signing = opaque ? __ : jwt.genKey(signingId)
  var policy = { mode: "required", methods: ["dpop"], dpopAlgorithms: [proofId] }
  var verifier = oauth.__proofVerifier(policy, issuer + "/token", true)
  var jwks = Packages.io.jsonwebtoken.security.Jwks
  var key = opaque ? __ : signingId === "RS256"
    ? JSON.parse(String(jwks.json(jwks.builder().key(signing.getPublic()).algorithm(signingId).id("current").build())))
    : Object.assign({ kid: "current" }, jwt.toJWK(signing.getPublic()))
  var sizes = {}, issued, claims, seen = new java.util.concurrent.ConcurrentHashMap()
  var client = oauth.client({ issuer: issuer, tokenURL: issuer + "/token", resource: resource, allowLoopbackHTTP: true,
    clientId: "machine", tokenEndpointAuthMethod: "private_key_jwt", algorithm: assertionId, keyId: "client",
    privateKey: assertion.getPrivate(), senderConstraint: { type: "dpop", algorithm: proofId } })
  var config = Object.assign({ issuer: issuer, resource: resource, allowLoopbackHTTP: true, senderConstraint: policy },
    opaque ? { validation: "introspection", introspectionURL: issuer + "/introspect", clientId: "resource",
      clientSecretEnv: "PATH" } : { algorithms: [signingId], jwksURI: issuer + "/jwks" })
  var rs = h.oauthResourceServer(config)
  var server = h.start(port, "127.0.0.1", __, __, __, __, 5000, impl, __, 32768)

  // Validate both signed inputs, including the nonce retry and assertion uniqueness.
  h.route(server, {
    "/token": req => {
      var form = impl === "java" ? ow.server.rest.parseQuery(req.data) : req.params
      var signed = form.client_assertion, verified = jwt.verify(assertion.getPublic(), signed)
      if (verified.headers.alg !== assertionId || verified.claims.sub !== "machine" ||
          seen.putIfAbsent(verified.claims.jti, true) !== null) return h.reply({}, 401)
      var proof = verifier.validate(req, req.header.dpop)
      if (proof.error === "use_dpop_nonce") return h.reply({ error: proof.error }, 400, "application/json", { "DPoP-Nonce": verifier.nonce })
      if (!proof.thumbprint) return h.reply({}, 400)
      sizes.assertion = signed.length
      sizes.form = Number(req.header["content-length"])
      sizes.postProof = req.header.dpop.length
      var time = Math.floor(now() / 1000)
      claims = { iss: issuer, aud: resource, sub: "machine", client_id: "machine", iat: time, exp: time + 120,
        jti: genUUID(), cnf: { jkt: proof.thumbprint } }
      issued = opaque ? genUUID() : jwt.sign(signing.getPrivate(), { algorithm: signingId,
        headers: { typ: "at+jwt", kid: "current" }, claims: claims })
      return h.reply({ access_token: issued, token_type: "DPoP", expires_in: 120 }, 200, "application/json")
    },
    "/jwks": () => h.reply({ keys: [key] }, 200, "application/json"),
    "/introspect": req => {
      var form = impl === "java" ? ow.server.rest.parseQuery(req.data) : req.params
      return h.reply(Object.assign({ active: form.token === issued, token_type: "DPoP" }, claims), 200, "application/json")
    },
    "/reports": rs.wrap(() => h.reply("ok", 200, "text/plain"))
  })
  return { port: port, sizes: sizes, config: config, sign: suffix => oauth.__clients.get(client)(resource + (suffix || ""), "GET"),
    close: () => { client.close(); rs.close(); h.stop(server) } }
}

exports.matrix = function() {
  var exchange = require("http-request-head.js").exchange, assert = ow.test.assert.bind(ow.test)
  var cases = ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"].map(id => [id, id, id])
  cases.push(["RS256", "ML-DSA-65", "ML-DSA-87"], ["ML-DSA-87", "ML-DSA-44", "ES256"], ["opaque", "ML-DSA-87", "ML-DSA-87"])
  ;["nwu", "nwu2", "java"].forEach(impl => cases.forEach(ids => {
    var f = exports.fixture(impl, ids[0], ids[1], ids[2])
    try {
      // Measure literal field lines and the entire request, including the final CRLF.
      var head = (auth, extra) => {
        var authorization = "Authorization: " + auth.authorization + "\r\n", dpop = "DPoP: " + auth.proof + "\r\n"
        var raw = "GET /reports HTTP/1.1\r\nHost: 127.0.0.1:" + f.port + "\r\n" + authorization + dpop + (extra || "") + "Connection: close\r\n\r\n"
        Object.assign(f.sizes, { authorization: authorization.length, dpop: dpop.length, head: raw.length })
        return raw
      }
      var first = f.sign(), challenge = exchange(f.port, [head(first)])
      assert(challenge.includes("401 "), true, impl + " nonce challenge")
      first.acceptNonce(/DPoP-Nonce: ([^\r\n]+)/i.exec(challenge)[1])
      var next = f.sign(), raw = head(next)
      log([impl].concat(ids).join(" ") + " bytes " + JSON.stringify(f.sizes))
      assert(f.sizes.assertion <= 8192 && f.sizes.form <= 16384 && f.sizes.postProof <= 16384, true)
      // A real, valid request above the legacy budget must fail before authentication.
      if (impl !== "java" && raw.length > 8192) {
        var h = ow.server.httpd, small = h.start(findRandomOpenPort(), "127.0.0.1", __, __, __, __, 5000, impl, __, 8192)
        try {
          h.route(small, { "/reports": () => h.reply("unexpected", 200, "text/plain") })
          assert(exchange(small.getPort(), [raw]).startsWith("HTTP/1.1 431"), true, "8 KiB head")
        } finally { h.stop(small) }
      }
      assert(exchange(f.port, [raw.slice(0, 2048), raw.slice(2048)]).startsWith("HTTP/1.1 200"), true, "Valid " + impl)
      assert(exchange(f.port, [raw]).startsWith("HTTP/1.1 401"), true, "Replay")

      // Read ahead can include part of a second head. Each request gets a fresh budget.
      var keep = head(f.sign()).replace("Connection: close", "Connection: keep-alive")
      var following = head(f.sign())
      var replies = exchange(f.port, [keep + following.slice(0, 100), following.slice(100)])
      assert(replies.match(/HTTP\/1.1 [0-9]+/g), ["HTTP/1.1 200", "HTTP/1.1 200"], "Signed keep-alive")
      if (impl !== "java") {
        var oversize = head(f.sign(), "X-Pad: " + "x".repeat(32768) + "\r\n")
        var rejected = exchange(f.port, [keep, oversize])
        assert(rejected.match(/HTTP\/1.1 [0-9]+/g), ["HTTP/1.1 401", "HTTP/1.1 431"], "Replay then overflow")
      }

      assert(exchange(f.port, [head(f.sign(), "aUtHoRiZaTiOn: DPoP other\r\n")]).startsWith("HTTP/1.1 400"), true, "Duplicate credential")
      assert(exchange(f.port, [head(f.sign(), "dPoP: other\r\n")]).startsWith("HTTP/1.1 400"), true, "Duplicate proof")
    } finally { f.close() }
  }))
}

// Grow a signed private claim up to the last encodable size, then cross the bound.
function boundary(limit, make, check) {
  var n = Math.floor((limit - make("").length) * 0.75)
  while (make("x".repeat(n)).length > limit) n--
  while (make("x".repeat(n + 1)).length <= limit) n++
  var good = make("x".repeat(n)), bad = make("x".repeat(n + 1))
  ow.test.assert(good.length <= limit && bad.length > limit, true)
  check(good, true)
  check(bad, false)
}

exports.limits = function() {
  ow.loadObj()
  var h = ow.server.httpd, jwt = ow.server.jwt, oauth = ow.server.oauth, id = "ML-DSA-87"
  var port = findRandomOpenPort(), root = "http://127.0.0.1:" + port, resource = root + "/api"
  var pair = jwt.genKey(id), key = Object.assign({ kid: "current" }, jwt.toJWK(pair.getPublic()))
  var as = oauth.authorizationServer({ issuer: root, allowLoopbackHTTP: true,
    clients: { machine: { tokenEndpointAuthMethod: "private_key_jwt", algorithm: id, publicKey: pair.getPublic(),
      keyId: "current", resources: { [resource]: [] } } }, resources: { [resource]: { scopes: [] } } })
  var server = h.start(port, "127.0.0.1", __, __, __, __, 5000, "java"), http = new ow.obj.http()
  var keys = [key], padding = ""
  var rs = h.oauthResourceServer({ issuer: root, resource: resource, allowLoopbackHTTP: true, jwksURI: root + "/keys", algorithms: [id] })
  try {
    as.mount(server)
    h.route(server, { "/keys": () => h.reply(JSON.stringify({ keys: keys }) + padding, 200, "application/json") })
    sleep(1100, true)
    var time = Math.floor(now() / 1000)
    var sign = (aud, pad) => jwt.sign(pair.getPrivate(), { headers: { kid: "current", typ: aud === root ? "client-authentication+jwt" : "at+jwt" },
      claims: { iss: aud === root ? "machine" : root, sub: "machine", aud: aud, iat: time, exp: time + 60,
        client_id: "machine", jti: genUUID(), pad: pad } })

    // Exercise the real issuer with valid signatures, including duplicate fields and replay.
    http.setThrowExceptions(false)
    var form = token => ow.obj.rest.writeQuery({ grant_type: "client_credentials", resource: resource, client_id: "machine",
      client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: token })
    var post = body => Number(http.exec(root + "/token", "POST", body, { "Content-Type": "application/x-www-form-urlencoded" }).responseCode)
    boundary(8192, pad => sign(root, pad), (token, valid) => ow.test.assert(post(form(token)), valid ? 200 : 401, "Assertion bound"))
    var data = form(sign(root, "")) + "&pad="
    data += "a".repeat(16384 - data.length)
    ow.test.assert(post(data + "b"), 400)
    ow.test.assert(post(data), 200)
    ow.test.assert(post(data), 401)
    ow.test.assert(post(form(sign(root, "")) + "&client_id=machine"), 400)

    // Bound a signed access token and full JWKS before selecting the verification key.
    var authenticate = token => rs.authenticate({ header: { authorization: "Bearer " + token } })
    boundary(16384, pad => sign(resource, pad), (token, valid) => ow.test.assert(authenticate(token).ok, valid, "Token bound"))
    var token = sign(resource, "")
    for (var i = 1; i < 64; i++) keys.push(Object.assign({ kid: "k" + i }, jwt.toJWK(jwt.genKey(id).getPublic())))
    var size = JSON.stringify({ keys: keys }).length
    log("64 ML-DSA-87 JWKS keys, bytes " + size)
    padding = " ".repeat(262144 - size)
    var refresh = valid => {
      rs.invalidate()
      ow.test.assert(authenticate(token).ok, valid, "JWKS bound")
    }
    refresh(true)
    padding += " "
    refresh(false)
    padding = ""
    keys.push(Object.assign({}, key, { kid: "extra" }))
    refresh(false)

    // An enabled PQ algorithm must never raise the ES256 proof cap.
    ;[id, "ES256"].forEach(alg => {
      var proofKey = jwt.genKey(alg), jose = Packages.io.jsonwebtoken
      var policy = oauth.__proofVerifier({ mode: "required", methods: ["dpop"], dpopAlgorithms: [id, "ES256"] }, resource, true)
      var proof = pad => {
        var b = jose.Jwts.builder().header().type("dpop+jwt").and().id(genUUID()).claim("iat", time)
          .claim("htm", "GET").claim("htu", resource).claim("nonce", policy.nonce).claim("pad", pad)
        var signer = jwt.__algorithm(alg)
        if (alg === id) Packages.openaf.oauth.AkpProof.attach(b, signer, proofKey.getPublic())
        else b.header().add("jwk", jose.security.Jwks.builder().key(proofKey.getPublic()).build()).and()
        return String(b.signWith(proofKey.getPrivate(), signer).compact())
      }
      boundary(alg === id ? 16384 : 4096, proof, (value, valid) => {
        var result = policy.validate({ uri: "/api", method: "GET" }, value)
        ow.test.assert(isDef(result.thumbprint), valid, alg + " proof bound")
      })
    })
  } finally { http.close(); rs.close(); as.close(); h.stop(server) }
}

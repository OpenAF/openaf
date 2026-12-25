var ids = ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"]
var reject = (fn, label) => {
  var failed = false
  try { fn() } catch(e) { failed = true }
  ow.test.assert(failed, true, label)
}

// Probe JCA independently of the adapter. Partial provider support must surface failures.
function capable() {
  ow.loadServer()
  var available = ids.some(id => ["Signature", "KeyFactory", "KeyPairGenerator"].some(service =>
    java.security.Security.getProviders(service + "." + id) !== null))
  if (!available) {
    ow.test.assert(getEnv("OPENAF_REQUIRE_MLDSA") === "true", false, "ML-DSA provider required")
    ids.forEach(id => reject(() => ow.server.jwt.genKey(id), "No provider for " + id))
    log("No ML-DSA services installed. Checked rejection of all three key generators.")
  }
  return available
}

exports.testJWT = function() {
  ow.loadServer()
  ow.loadObj()
  ow.loadJava()
  var jwt = ow.server.jwt, cipher = new ow.java.cipher()
  var secret = "classical-signature-fixture"
  ow.test.assert(jwt.verify(secret, jwt.sign(secret, { subject: "legacy" })).headers.alg, "HS256")
  reject(() => jwt.sign(secret, { algorithm: "ML-DSA-44" }), "Never downgrade to HMAC")
  reject(() => jwt.genKey("ML-DSA-99"), "Unsupported algorithm")
  if (!capable()) return

  ids.forEach((id, i) => {
    var pair = jwt.genKey(id), other = jwt.genKey(id), wrong = ids[(i + 1) % 3]
    var priv = jwt.toJWK(pair), pub = jwt.toJWK(pair.getPublic())
    ow.test.assert(pub.alg, id)
    ow.test.assert(pub.kty, "AKP")
    ow.test.assert(pub.pub.length, [1750, 2603, 3456][i])
    ow.test.assert(priv.priv.length, 43)
    ow.test.assert(Object.keys(pub).includes("priv"), false)

    // Import both JWK and OpenAF key files and check signature binding.
    var signer = jwt.fromJWK(priv, true).getPrivate(), verifier = jwt.fromJWK(pub)
    var token = jwt.sign(signer, { subject: "fixture", headers: { kid: "current" } })
    var parts = token.split(".")
    ow.test.assert(jwt.verify(verifier, token).headers.alg, id)
    ow.test.assert(java.util.Base64.getUrlDecoder().decode(parts[2]).length, [2420, 3309, 4627][i])
    var encoded = cipher.saveKey2String(signer, true, id)
    var restored = cipher.readKey4String(encoded, true, id)
    ow.test.assert(jwt.verify(verifier, jwt.sign(restored, { subject: "file", algorithm: id })).claims.sub, "file")

    // Reject HMAC substitution, incorrect headers and altered signatures.
    var mac = jwt.sign(String(java.util.Base64.getEncoder().encodeToString(verifier.getEncoded())), { subject: "fixture" })
    reject(() => jwt.verify(verifier, mac), "Symmetric algorithm with an asymmetric key")
    reject(() => jwt.verify(verifier, token + "="), "Padded signature")
    reject(() => jwt.verify(verifier, jwt.sign(jwt.genKey(wrong).getPrivate(), { subject: "fixture" })), "Wrong ML-DSA level")
    reject(() => jwt.verify(other.getPublic(), token), "Wrong key")
    reject(() => jwt.verify(verifier, parts[0] + ".e30." + parts[2]), "Tampered payload")
    reject(() => jwt.verify(verifier, token.slice(0, -4)), "Truncated signature")
    reject(() => jwt.sign(signer, { algorithm: wrong }), "Algorithm mismatch")
    reject(() => jwt.sign(signer, { headers: { alg: "HS256" } }), "Header mismatch")

    // Reject malformed AKP material and incompatible policy.
    reject(() => jwt.fromJWK(Object.assign({}, pub, { use: "enc" })), "Encryption key")
    reject(() => jwt.fromJWK(Object.assign({}, pub, { key_ops: ["verify", "verify"] })), "Duplicate operations")
    reject(() => jwt.fromJWK(priv), "Private material in a public key")
    reject(() => jwt.fromJWK(Object.assign({}, pub, { alg: wrong })), "Wrong parameter set")
    reject(() => jwt.fromJWK(Object.assign({}, pub, { pub: pub.pub + "=" })), "Padded base64url")
    reject(() => jwt.fromJWK(Object.assign({}, priv, { priv: priv.priv.slice(1) }), true), "Short seed")
    reject(() => jwt.fromJWK(Object.assign({}, priv, { pub: jwt.toJWK(other.getPublic()).pub }), true), "Unrelated seed")

    // Signed maps and oJobs share the JWT adapter.
    var signed = ow.obj.sign(signer, { jobs: [], todo: [] })
    ow.test.assert(ow.obj.signVerify(verifier, signed), true)
    signed.todo.push("unexpected")
    ow.test.assert(ow.obj.signVerify(verifier, signed), false)
  })
}

exports.testOAuth = function() {
  if (!capable()) return
  var httpd = ow.server.httpd, jwt = ow.server.jwt
  ids.forEach(id => {
    var port = findRandomOpenPort(), root = "http://127.0.0.1:" + port
    var issuer = root + "/issuer", resource = root + "/reports"
    var signing = jwt.genKey(id), assertion = jwt.genKey(id), previous = jwt.genKey(id)
    reject(() => ow.server.oauth.client({ issuer: issuer, allowLoopbackHTTP: true, clientId: "machine",
      tokenEndpointAuthMethod: "private_key_jwt", algorithm: id, privateKey: assertion.getPublic(), keyId: "client" }),
      "Assertion requires the correct private key")
    var as = ow.server.oauth.authorizationServer({
      issuer: issuer, allowLoopbackHTTP: true, tokenFormat: "jwt", dpopAlgorithms: [id],
      signingKey: { id: "current", algorithm: id, keyPair: signing },
      verificationKeys: [{ id: "previous", algorithm: id, publicKey: previous.getPublic() }],
      clients: { machine: { tokenEndpointAuthMethod: "private_key_jwt", algorithm: id,
        keyId: "client", publicKey: assertion.getPublic(), senderConstraint: "dpop", resources: { [resource]: ["read"] } } },
      resources: { [resource]: { scopes: ["read"] } }
    })
    var rs = httpd.oauthResourceServer({ issuer: issuer, resource: resource, allowLoopbackHTTP: true,
      algorithms: [id], requiredScopes: ["read"], senderConstraint: { mode: "required", methods: ["dpop"], dpopAlgorithms: [id] } })
    var client = ow.server.oauth.client({ issuer: issuer, clientId: "machine", tokenEndpointAuthMethod: "private_key_jwt",
      algorithm: id, privateKey: assertion.getPrivate(), keyId: "client", resource: resource, scope: "read",
      allowLoopbackHTTP: true, senderConstraint: { type: "dpop", algorithm: id } })
    var server = httpd.start(port, "127.0.0.1", __, __, __, __, 30000, "java"), previousRequest
    try {
      as.mount(server)
      httpd.route(server, { "/reports": req => {
        var result = rs.authenticate(req)
        if (!result.ok) return rs.challenge(result.error)
        previousRequest = req
        return httpd.reply({ subject: result.context.subject }, 200, "application/json")
      } })

      // Inspect metadata and publication before crossing the issuer's replay epoch.
      var http = $rest({ throwExceptions: true })
      var metadata = http.get(root + "/.well-known/oauth-authorization-server/issuer")
      ow.test.assert(metadata.token_endpoint_auth_signing_alg_values_supported, [id])
      ow.test.assert(metadata.dpop_signing_alg_values_supported, [id])
      ow.test.assert(rs.metadata().dpop_signing_alg_values_supported, [id])
      var keys = http.get(issuer + "/jwks").keys
      ow.test.assert(keys.map(k => k.kid), ["current", "previous"])
      keys.forEach(k => ow.test.assert(isUnDef(k.priv) && k.kty === "AKP" && k.alg === id, true))
      sleep(1100, true)
      var token = client.authenticate()
      ow.test.assert(token.token_type, "DPoP")
      ow.test.assert(jwt.verify(signing.getPublic(), token.access_token).headers.alg, id)

      // The first resource request obtains a nonce. The next one must verify both signatures.
      var rest = $rest({ auth: client, throwExceptions: true })
      reject(() => rest.get(resource), "Resource nonce required")
      ow.test.assert(rest.get(resource).subject, "service:machine", id + " protected resource")
      var proof = previousRequest.header.dpop
      var embedded = JSON.parse(af.fromBytes2String(java.util.Base64.getUrlDecoder().decode(proof.split(".")[0]))).jwk
      ow.test.assert(Object.keys(embedded).sort(), ["alg", "kty", "pub"])
      var canonical = JSON.stringify({ alg: id, kty: "AKP", pub: embedded.pub })
      var digest = java.security.MessageDigest.getInstance("SHA-256").digest(af.fromString2Bytes(canonical))
      ow.test.assert(jwt.decode(token.access_token).claims.cnf.jkt,
        String(java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(digest)), "RFC 9964 thumbprint")
      ow.test.assert(rs.authenticate(previousRequest).error, "invalid_dpop_proof", "Replayed proof")
    } finally {
      client.close()
      rs.close()
      as.close()
      httpd.stop(server)
    }
  })
}

exports.testRotation = function() {
  if (!capable()) return
  var httpd = ow.server.httpd, jwt = ow.server.jwt, port = findRandomOpenPort()
  var issuer = "http://127.0.0.1:" + port, resource = issuer + "/api"
  var server = httpd.start(port, "127.0.0.1", __, __, __, __, 30000, "java")
  var keys = [], config = { issuer: issuer, resource: resource, allowLoopbackHTTP: true, jwksURI: issuer + "/keys" }
  var rs = httpd.oauthResourceServer(Object.assign({}, config, { algorithms: ids, refreshCooldownMs: 100 }))
  var defaults = httpd.oauthResourceServer(config)
  var issue = (id, kid) => {
    var pair = jwt.genKey(id), time = Math.floor(now() / 1000)
    var token = jwt.sign(pair.getPrivate(), { headers: { typ: "at+jwt", kid: kid },
      claims: { iss: issuer, aud: resource, exp: time + 120, iat: time, jti: kid, sub: "local", client_id: "local" } })
    return { jwk: Object.assign({ kid: kid }, jwt.toJWK(pair.getPublic())), request: { header: { authorization: "Bearer " + token } } }
  }
  try {
    httpd.route(server, { "/keys": () => httpd.reply({ keys: keys }, 200, "application/json") })
    var old = issue(ids[0], "old"), fresh = issue(ids[2], "new")
    keys = [old.jwk]
    ow.test.assert(defaults.authenticate(old.request).ok, false, "Opt-in required")
    ow.test.assert(rs.authenticate(old.request).ok, true, "Initial key")

    // A new kid triggers a fresh fetch and evicts the old key.
    sleep(150, true)
    keys = [fresh.jwk]
    ow.test.assert(rs.authenticate(fresh.request).ok, true, "Rotated key")
    ow.test.assert(rs.authenticate(old.request).ok, false, "Retired key")
    ;[{ priv: "invalid" }, { alg: ids[1] }, { kty: "EC" }, { key_ops: ["sign"] }, { alg: __ }].forEach(change => {
      keys = [Object.assign({}, fresh.jwk, change)]
      rs.invalidate()
      ow.test.assert(rs.authenticate(fresh.request).ok, false, "Invalid public JWK")
    })
    keys = [fresh.jwk, fresh.jwk]
    rs.invalidate()
    ow.test.assert(rs.authenticate(fresh.request).error, "unavailable", "Ambiguous key")
  } finally { defaults.close(); rs.close(); httpd.stop(server) }
}

exports.testConsumers = function() {
  if (!capable()) return
  var dir = io.createTempDir("ml-dsa-"), jwt = ow.server.jwt
  var run = (code, args) => $sh([String(java.lang.System.getProperty("java.home")) + "/bin/java", "-jar", getOpenAFJar(),
    "-c", code, "-e", args || ""]).get(0)
  var cli = args => run('__flags.OAFP.libs=[]; load(getOpenAFJar()+"::js/oafp.js")', args)
  try {
    // Exercise the packaged CLI with the largest signature and a mismatched algorithm.
    var pair = jwt.genKey("ML-DSA-87")
    io.writeFileJSON(dir + "/private.json", jwt.toJWK(pair))
    io.writeFileJSON(dir + "/public.json", jwt.toJWK(pair.getPublic()))
    io.writeFileJSON(dir + "/claims.json", { subject: "fixture" })
    var fallback = cli("in=json file=" + dir + "/claims.json out=jwt jwtalg=ML-DSA-87 jwtsecret=fixture")
    ow.test.assert(fallback.exitcode !== 0, true, "Explicit ML-DSA cannot fall back to a secret")
    var signed = cli("in=json file=" + dir + "/claims.json out=jwt jwtalg=ML-DSA-87 jwtprivkey=" + dir + "/private.json")
    ow.test.assert(signed.exitcode, 0)
    io.writeFileString(dir + "/token.txt", signed.stdout.trim())
    var verify = id => JSON.parse(cli("in=jwt file=" + dir + "/token.txt out=json injwtverify=true injwtalg=" + id +
      " injwtpubkey=" + dir + "/public.json").stdout).__verified
    ow.test.assert(verify("ML-DSA-87"), true)
    ow.test.assert(verify("ML-DSA-65"), false)

    // Isolate strict oJob globals from other tests.
    ow.loadObj()
    var job = ow.obj.sign(pair.getPrivate(), { jobs: [{ name: "fixture", exec: "print(1)" }], todo: [] })
    io.writeFileJSON(dir + "/job.json", job)
    job.jobs[0].name = "tampered"
    io.writeFileJSON(dir + "/invalid.json", job)
    var result = run('ow.loadServer(); ow.loadOJob(); var dir=' + JSON.stringify(dir) +
      '; OJOB_SIGNATURE_KEY=ow.server.jwt.fromJWK(io.readFileJSON(dir+"/public.json")); OJOB_SIGNATURE_STRICT=true' +
      '; print(ow.oJob.__loadFile(dir+"/job.json").jobs[0].name); print(ow.oJob.__loadFile(dir+"/invalid.json").jobs.length)')
    ow.test.assert(result.exitcode, 0, result.stderr)
    ow.test.assert(result.stdout.trim().split(/\r?\n/).slice(-2), ["fixture", "0"], "Strict oJob signatures")
  } finally { io.rm(dir) }
}

exports.testTransport = function() {
  if (capable()) require("mldsa-transport.js").matrix()
}

exports.testLimits = function() {
  if (capable()) require("mldsa-transport.js").limits()
}

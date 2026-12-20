(function() {
// Validate the authority before handing a URL to the HTTP stack.
function oauthURL(value, loopback) {
  try {
    var uri = new java.net.URI(value), host = String(uri.getHost()).toLowerCase()
    var scheme = String(uri.getScheme()).toLowerCase()
    if (uri.getHost() !== null && uri.getRawUserInfo() === null && uri.getRawFragment() === null &&
        (scheme === "https" || (loopback && scheme === "http" && ["127.0.0.1", "::1", "[::1]", "localhost"].indexOf(host) >= 0))) {
      return Packages.okhttp3.HttpUrl.get(value)
    }
  } catch(e) {}
  throw new Error("Invalid OAuth URL")
}

function oauthOrigin(url) {
  return String(url.scheme()) + "://" + String(url.host()) + ":" + String(url.port())
}

// Bound metadata reads and reject redirects before interpreting a document.
function oauthMetadata(url, tls) {
  var builder = new Packages.okhttp3.OkHttpClient.Builder().followRedirects(false).followSslRedirects(false)
    .retryOnConnectionFailure(false).callTimeout(10, java.util.concurrent.TimeUnit.SECONDS)
  if (isDef(tls)) builder.sslSocketFactory(tls.getSocketFactory(), tls.getTrustManager())
  var client = builder.build(), response
  try {
    response = client.newCall(new Packages.okhttp3.Request.Builder().url(url).header("Accept", "application/json").build()).execute()
    if (response.code() === 404) return
    if (response.code() !== 200) throw new Error("OAuth discovery failed")
    var bytes = response.body().byteStream().readNBytes(262145)
    if (bytes.length > 262144) throw new Error("OAuth metadata too large")
    var document = JSON.parse(String(new java.lang.String(bytes, java.nio.charset.StandardCharsets.UTF_8)))
    if (!isMap(document)) throw new Error("Invalid OAuth metadata")
    return document
  } catch(e) {
    throw new Error("OAuth discovery failed")
  } finally {
    if (isDef(response)) response.close()
    client.connectionPool().evictAll()
  }
}

function oauthWellKnown(url, name, suffix) {
  var path = String(url.encodedPath()).replace(/\/$/, "")
  return url.newBuilder().encodedPath(suffix ? path + "/.well-known/" + name : "/.well-known/" + name + path)
    .query(null).build()
}

// Use JOSE for proof signing, JWK parsing and signature verification.
var jose = Packages.io.jsonwebtoken
var b64 = java.util.Base64.getUrlEncoder().withoutPadding()
var randomId = () => String(java.util.UUID.randomUUID())
var tokenHash = token => String(b64.encodeToString(java.security.MessageDigest.getInstance("SHA-256")
  .digest(af.fromString2Bytes(token))))
var tokenTarget = (url, loopback) => String(oauthURL(url, loopback).newBuilder().query(null).build())
var proofHeader = jwt => JSON.parse(String(new java.lang.String(
  java.util.Base64.getUrlDecoder().decode(jwt.split(".")[0]), java.nio.charset.StandardCharsets.UTF_8)))
var safeNonce = value => isString(value) && /^[A-Za-z0-9._~+\/-]{1,512}={0,2}$/.test(value)

function proofKey(options, client) {
  var id = isMap(options) && Object.prototype.hasOwnProperty.call(options, "algorithm") ? options.algorithm : "ES256"
  var pq = ow.server.jwt.__isMLDSA(id)
  if (!isMap(options) || options.type !== "dpop" || (!pq && id !== "ES256") ||
      (isDef(options.keyPair) && !(options.keyPair instanceof java.security.KeyPair)) ||
      (isDef(options.keyPair) && isDef(options.keyStore))) {
    throw new Error("Unsupported OAuth DPoP algorithm or key source")
  }
  var pair = options.keyPair, alg = ow.server.jwt.__algorithm(id)
  if (isDef(options.keyStore)) {
    var config = options.keyStore
    if (!isMap(config) || config.type !== "sec" || !isString(config.profile) || !config.profile.length ||
        !isString(client.issuer) || !isString(client.resource)) throw new Error("Persistent DPoP requires an issuer, resource and key profile")
    var identity = [config.profile, client.issuer, client.clientId, client.resource]
    if (pq) identity.push(id)
    var key = "oauth-dpop-v1-" + sha256(JSON.stringify(identity))
    var store = ow.server.httpd.__oauth2SecTokenStore(config, "oauth-dpop")
    try {
      store.withLock(key, () => {
        var record = store.load(key)
        if (isUnDef(record)) {
          pair = ow.server.jwt.genKey(id)
          var encoder = java.util.Base64.getEncoder()
          store.save(key, { version: 1, publicKey: String(encoder.encodeToString(pair.getPublic().getEncoded())),
            privateKey: String(encoder.encodeToString(pair.getPrivate().getEncoded())) })
        } else {
          if (!isMap(record) || record.version !== 1 || !isString(record.publicKey) || !isString(record.privateKey) ||
              record.publicKey.length > (pq ? 4096 : 1024) || record.privateKey.length > (pq ? 8192 : 1024)) throw new Error("Invalid DPoP key record")
          var decoder = java.util.Base64.getDecoder(), factory = java.security.KeyFactory.getInstance(pq ? id : "EC")
          pair = new java.security.KeyPair(factory.generatePublic(new java.security.spec.X509EncodedKeySpec(decoder.decode(record.publicKey))),
            factory.generatePrivate(new java.security.spec.PKCS8EncodedKeySpec(decoder.decode(record.privateKey))))
        }
      })
    } catch(e) { throw new Error("OAuth DPoP key storage failed") }
  }
  if (isUnDef(pair)) pair = ow.server.jwt.genKey(id)
  var jwk
  if (pq) alg.checkPair(pair)
  else jwk = jose.security.Jwks.builder().key(pair.getPublic()).build()
  return (url, method, nonce, token) => {
    var builder = jose.Jwts.builder().header().type("dpop+jwt").and()
      .id(randomId()).claim("iat", Math.floor(now() / 1000)).claim("htm", method).claim("htu", url)
    if (pq) Packages.openaf.oauth.AkpProof.attach(builder, alg, pair.getPublic())
    else builder.header().add("jwk", jwk).and()
    if (safeNonce(nonce)) builder.claim("nonce", nonce)
    if (isDef(token)) builder.claim("ath", tokenHash(token))
    return String(builder.signWith(pair.getPrivate(), alg).compact())
  }
}

function proofVerifier(options, resource, loopback) {
  if (!isMap(options) || ["required", "optional"].indexOf(options.mode) < 0 ||
      !isArray(options.methods) || options.methods.length !== 1 || options.methods[0] !== "dpop") {
    throw new Error("Unsupported OAuth sender constraint policy")
  }
  // RFC 9449 requires an explicitly acceptable asymmetric JWS algorithm.
  var algorithms = typeof options.dpopAlgorithms === "undefined" ? ["ES256"] : options.dpopAlgorithms
  if (!isArray(algorithms) || !algorithms.length ||
      !algorithms.every(id => id === "ES256" || ow.server.jwt.__isMLDSA(id))) throw new Error("Invalid DPoP algorithms")
  algorithms = Array.from(new Set(algorithms))
  algorithms.filter(ow.server.jwt.__isMLDSA).forEach(id => ow.server.jwt.__algorithm(id).requireVerifier())
  var proofLimit = algorithms.some(ow.server.jwt.__isMLDSA) ? 16384 : 4096
  var target = tokenTarget(resource, loopback)
  var path = options.internalPath || String(oauthURL(target, loopback).encodedPath())
  var maxAge = _$(options.proofMaxAgeSeconds).isNumber().default(60)
  var capacity = _$(options.replayCapacity).isNumber().default(10000)
  if (!Number.isInteger(maxAge) || maxAge < 1 || maxAge > 300 ||
      !Number.isInteger(capacity) || capacity < 1 || capacity > 1000000 ||
      !isString(path) || !/^\/[A-Za-z0-9_~./-]*$/.test(path) ||
      !/^\/[A-Za-z0-9_~./-]*$/.test(String(oauthURL(target, loopback).encodedPath()))) {
    throw new Error("Invalid OAuth DPoP proof policy")
  }
  var shared = options.replayStore
  if (isDef(shared) && (!isMap(shared) || !isFunction(shared.claim))) throw new Error("Invalid OAuth replay store")
  if (isUnDef(shared) && options.nonceRequired === false) throw new Error("Memory replay protection requires a server nonce")
  var nonce = isUnDef(shared) || options.nonceRequired === true ? randomId() : __
  var replay = new java.util.LinkedHashMap(), mutex = new java.util.concurrent.locks.ReentrantLock()
  var claim = (key, expiresAt) => {
    if (isDef(shared)) {
      var accepted = shared.claim(target, key, expiresAt)
      if (!isBoolean(accepted)) throw new Error("OAuth replay store unavailable")
      return accepted
    }
    mutex.lock()
    try {
      var iterator = replay.entrySet().iterator(), time = now()
      while (iterator.hasNext()) {
        if (Number(iterator.next().getValue()) < time) iterator.remove()
      }
      if (replay.containsKey(key)) return false
      if (replay.size() >= capacity) throw new Error("OAuth replay store exhausted")
      replay.put(key, expiresAt)
      return true
    } finally { mutex.unlock() }
  }
  return {
    required: options.mode === "required", nonce: nonce, algorithms: algorithms,
    validate: (request, proof, digest, token) => {
      // Only an exact configured route can supply the public request target.
      if (!isString(request.uri) || request.uri.split("?")[0] !== path ||
          !isString(proof) || proof.length > proofLimit || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(proof)) return { error: "invalid_dpop_proof" }
      var h, claims, thumb, issued
      try {
        h = proofHeader(proof)
        if (!isMap(h) || h.typ !== "dpop+jwt" || algorithms.indexOf(h.alg) < 0 || !isMap(h.jwk) ||
            ["crit", "zip", "b64", "jku", "x5u", "x5c"].some(key => Object.prototype.hasOwnProperty.call(h, key))) {
          return { error: "invalid_dpop_proof" }
        }

        // Hash only the required public members in RFC 9964 section 6 order.
        var publicKey
        if (ow.server.jwt.__isMLDSA(h.alg)) {
          if (h.jwk.alg !== h.alg || Object.keys(h.jwk).some(key =>
              ["kty", "alg", "pub", "kid", "use", "key_ops"].indexOf(key) < 0)) return { error: "invalid_dpop_proof" }
          publicKey = ow.server.jwt.fromJWK(h.jwk)
          thumb = tokenHash(JSON.stringify(ow.server.jwt.toJWK(publicKey)))
        } else {
          if (proof.length > 4096 || h.jwk.kty !== "EC" || h.jwk.crv !== "P-256" ||
              !isString(h.jwk.x) || !isString(h.jwk.y) || !/^[\w-]{43}$/.test(h.jwk.x) || !/^[\w-]{43}$/.test(h.jwk.y) ||
              Object.keys(h.jwk).some(key => ["kty", "crv", "x", "y", "alg", "kid", "use", "key_ops"].indexOf(key) < 0) ||
              (isDef(h.jwk.alg) && h.jwk.alg !== "ES256")) return { error: "invalid_dpop_proof" }
          var jwk = jose.security.Jwks.parser().build().parse(JSON.stringify(h.jwk))
          publicKey = jwk.toKey()
          thumb = String(jwk.thumbprint())
        }
        if (isDef(digest) && thumb !== digest) return { error: "invalid_dpop_proof" }
        claims = ow.server.jwt.__publicVerifier(publicKey, h.alg, 0, true)(proof).getPayload()
        var iat = claims.getIssuedAt()
        if (iat === null) return { error: "invalid_dpop_proof" }
        issued = Number(iat.getTime())
        if (issued > now() + 5000 || issued + maxAge * 1000 < now() ||
            String(claims.get("htm")) !== request.method || String(claims.get("htu")) !== target ||
            (isDef(token) ? String(claims.get("ath")) !== tokenHash(token) : claims.get("ath") !== null) || claims.getId() === null ||
            !/^[\x21-\x7e]{1,128}$/.test(String(claims.getId()))) return { error: "invalid_dpop_proof" }
        if (isDef(nonce) && String(claims.get("nonce")) !== nonce) return { error: "use_dpop_nonce" }
      } catch(e) { return { error: "invalid_dpop_proof" } }
      if (!claim(sha256(JSON.stringify([thumb, String(claims.getId())])), issued + maxAge * 1000)) return { error: "invalid_dpop_proof" }
      return { thumbprint: thumb }
    }
  }
}

// Validate the local assertion policy before consulting a stored credential or endpoint.
function assertionSigner(options) {
  var id = Object.prototype.hasOwnProperty.call(options, "algorithm") ? options.algorithm : "RS256"
  if (ow.server.jwt.__isMLDSA(id)) {
    var alg = ow.server.jwt.__algorithm(id)
    if (!(options.privateKey instanceof java.security.PrivateKey)) throw new Error("OAuth assertion requires a private key")
    alg.checkKey(options.privateKey)
    java.security.Signature.getInstance(id)
    return alg
  }
  if (["RS256", "PS256", "ES256"].indexOf(id) < 0) throw new Error("Unsupported OAuth assertion algorithm")
  return ow.server.jwt.__algorithm(id)
}

// Use an isolated client for control-plane requests, without application cookies or authentication.
function oauthExchange(options, endpoint, parameters, legacy, binding, retried, tls) {
  ow.loadObj()
  var timeout = _$(options.tokenTimeoutMs, "tokenTimeoutMs").isNumber().default(60000)
  if (!isFinite(timeout) || timeout <= 0) throw new Error("Invalid OAuth token timeout")
  var params = Object.assign({}, options.extraParams || {}, parameters, { client_id: options.clientId })
  var method = options.tokenEndpointAuthMethod || (isDef(options.clientSecret) ? "client_secret_post" : "none")
  var headers = { "Content-Type": "application/x-www-form-urlencoded" }
  var secret = options.clientSecret
  var encode = value => String(java.net.URLEncoder.encode(String(value), "UTF-8"))

  // Only the configured authentication method may supply credentials.
  delete params.client_secret
  delete params.client_assertion
  delete params.client_assertion_type
  if (method === "client_secret_basic" || method === "client_secret_post") {
    if (!isString(secret) || !secret.length) throw new Error("OAuth client authentication requires a secret")
    if (method === "client_secret_post") params.client_secret = secret
    else headers.Authorization = "Basic " + String(java.util.Base64.getEncoder().encodeToString(
      af.fromString2Bytes(encode(options.clientId) + ":" + encode(secret))))
  } else if (method === "private_key_jwt") {
    if (!isString(options.issuer) || !isString(options.keyId) || !isJavaObject(options.privateKey)) {
      throw new Error("OAuth client assertion requires an issuer, key ID and private key")
    }
    var time = Math.floor(now() / 1000), jwt = Packages.io.jsonwebtoken
    var signing = assertionSigner(options)
    params.client_assertion_type = "urn:ietf:params:oauth:client-assertion-type:jwt-bearer"
    try {
      params.client_assertion = String(jwt.Jwts.builder().header().type("client-authentication+jwt").keyId(options.keyId).and()
        .issuer(options.clientId).subject(options.clientId).claim("aud", options.issuer).claim("iat", time)
        .claim("exp", time + 60).id(String(java.util.UUID.randomUUID()))
        .signWith(options.privateKey, signing).compact())
    } catch(e) {
      throw new Error("OAuth client assertion signing failed for configured algorithm")
    }
  } else if (["tls_client_auth", "self_signed_tls_client_auth"].indexOf(method) >= 0) {
    if (!(tls instanceof Packages.openaf.oauth.ClientCertificateTlsProfile)) throw new Error("OAuth client certificate is required")
  } else if (method !== "none") {
    throw new Error("Unsupported OAuth client authentication method")
  }

  ;["scope", "resource", "audience"].forEach(key => {
    if (isDef(options[key])) params[key] = options[key]
  })

  // Bind token requests to the same key used for protected resource requests.
  if (isDef(binding)) headers.DPoP = binding.sign(tokenTarget(endpoint, options.allowLoopbackHTTP === true), "POST", binding.nonce)

  // Keep the configured legacy factory for the existing MCP and callback APIs.
  var connection = legacy ? ow.obj.rest.connectionFactory() : new ow.obj.http()
  var response, body, code
  try {
    var transport = connection.client.newBuilder().followRedirects(false).followSslRedirects(false)
      .retryOnConnectionFailure(false).callTimeout(timeout, java.util.concurrent.TimeUnit.MILLISECONDS)
    if (isDef(tls)) transport.sslSocketFactory(tls.getSocketFactory(), tls.getTrustManager())
    connection.client = transport.build()
    connection.setThrowExceptions(false)
    response = connection.__exec(endpoint, "POST", ow.obj.rest.writeQuery(params), headers, false, timeout, true)
    code = connection.responseCode()
    if (isDef(binding)) {
      var nonce = connection.responseHeaders()["dpop-nonce"]
      if (safeNonce(nonce)) binding.nonce = nonce
    }
    var bytes = response.readNBytes(262145)
    if (bytes.length > 262144) throw new Error("OAuth response too large")
    body = JSON.parse(String(new java.lang.String(bytes, java.nio.charset.StandardCharsets.UTF_8)))
  } catch(e) {
    throw new Error("OAuth token request failed; check connectivity and provider configuration")
  } finally {
    try { if (isDef(response)) response.close() } finally { connection.close() }
  }
  if (isDef(binding) && !retried && code === 400 && isMap(body) &&
      body.error === "use_dpop_nonce" && safeNonce(nonce)) return oauthExchange(options, endpoint, parameters, legacy, binding, true, tls)
  if (code < 200 || code >= 300 || !isMap(body) || !isString(body.access_token) || !body.access_token.length) {
    var error = new Error("OAuth token request failed; provider did not return an access token")
    if (isMap(body) && ["invalid_client", "invalid_grant", "interaction_required", "invalid_scope", "temporarily_unavailable"].indexOf(body.error) >= 0) {
      error.oauthError = body.error
    }
    throw error
  }
  return body
}

// Claim proofs transactionally across JVMs using a dedicated PostgreSQL database.
function postgresReplayStore(options) {
  if (!isMap(options) || !isString(options.url) ||
      !/^jdbc:postgresql:\/\/[A-Za-z0-9._:\[\]-]+\/[A-Za-z0-9_]+$/.test(options.url) ||
      !isString(options.user) || !isString(options.passwordEnv)) throw new Error("Invalid OAuth replay database configuration")
  var password = getEnv(options.passwordEnv)
  var limit = _$(options.maxEntries).isNumber().default(100000)
  if (!isString(password) || !password.length || !Number.isInteger(limit) || limit < 1 || limit > 1000000) {
    throw new Error("Invalid OAuth replay database credentials or capacity")
  }
  var local = options.allowLoopbackPlaintext === true &&
    /^jdbc:postgresql:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\//.test(options.url)
  var properties = new java.util.Properties()
  properties.setProperty("user", options.user)
  properties.setProperty("password", password)
  properties.setProperty("sslmode", local ? "disable" : "verify-full")
  properties.setProperty("connectTimeout", "5")
  properties.setProperty("socketTimeout", "5")
  var driver = new Packages.org.postgresql.Driver(), connection
  var lock = new java.util.concurrent.locks.ReentrantLock()
  var closed = false
  var useConnection = fn => {
    if (!lock.tryLock(5000, java.util.concurrent.TimeUnit.MILLISECONDS)) throw new Error("OAuth replay database busy")
    try {
      if (closed) throw new Error("OAuth replay store closed")
      if (isUnDef(connection) || connection.isClosed()) connection = driver.connect(options.url, properties)
      return fn(connection)
    } catch(e) {
      if (isDef(connection)) {
        try { connection.close() } catch(ignored) {}
        connection = __
      }
      throw new Error("OAuth replay database unavailable")
    } finally { lock.unlock() }
  }
  var statement = (conn, sql, fn) => {
    var query = conn.prepareStatement(sql)
    try { query.setQueryTimeout(5); return fn(query) } finally { query.close() }
  }
  var execute = (conn, sql) => statement(conn, sql, query => query.execute())
  var table = "openaf_oauth_proof_replay"
  useConnection(conn => {
    conn.setAutoCommit(false)
    try {
      execute(conn, "SELECT pg_advisory_xact_lock(1285222727, 1)")
      execute(conn, "CREATE TABLE IF NOT EXISTS " + table +
        " (namespace VARCHAR(64) NOT NULL, proof_id VARCHAR(64) NOT NULL, expiration BIGINT NOT NULL, PRIMARY KEY (namespace, proof_id))")
      execute(conn, "CREATE INDEX IF NOT EXISTS openaf_oauth_proof_replay_expiration ON " + table + " (expiration)")
      conn.commit()
    } finally { if (!conn.isClosed()) { conn.rollback(); conn.setAutoCommit(true) } }
  })
  return Object.freeze({
    claim: (namespace, key, expiresAt) => useConnection(conn => {
      if (!isString(namespace) || !isString(key) || !Number.isFinite(expiresAt)) throw new Error("Invalid OAuth replay claim")
      conn.setAutoCommit(false)
      try {
        // Serialize cleanup and admission with a transaction-scoped lock shared by all replicas.
        execute(conn, "SELECT pg_advisory_xact_lock(1285222727, 1)")
        var time = statement(conn, "SELECT floor(extract(epoch from clock_timestamp()) * 1000)", query => {
          var row = query.executeQuery()
          try { row.next(); return Number(row.getLong(1)) }
          finally { row.close() }
        })
        statement(conn, "DELETE FROM " + table + " WHERE expiration <= ?", query => {
          query.setLong(1, time)
          query.executeUpdate()
        })
        var full = statement(conn, "SELECT count(*) FROM " + table, query => {
          var row = query.executeQuery()
          try { row.next(); return Number(row.getLong(1)) >= limit }
          finally { row.close() }
        })
        if (full) throw new Error("OAuth replay capacity exhausted")
        var accepted = statement(conn, "INSERT INTO " + table + " VALUES (?, ?, ?) ON CONFLICT DO NOTHING", query => {
          query.setString(1, sha256(namespace))
          query.setString(2, sha256(key))
          // Retain a proof through the largest supported verification window across replicas.
          query.setLong(3, Math.ceil(Math.max(expiresAt, time + 335000)))
          return query.executeUpdate() === 1
        })
        conn.commit()
        return accepted
      } finally { if (!conn.isClosed()) { conn.rollback(); conn.setAutoCommit(true) } }
    }),
    close: () => {
      lock.lock()
      try {
        closed = true
        if (isDef(connection)) connection.close()
      } finally { lock.unlock() }
    }
  })
}

OpenWrap.server.prototype.oauth = {
  __exchange: oauthExchange,
  __proofVerifier: proofVerifier,
  postgresReplayStore: postgresReplayStore,
  __clients: new WeakMap(),

  /**
   * <odoc format="markdown">
   * <key>ow.server.oauth.client(options) : Object</key>
   * Creates an OAuth client for a configured issuer or token endpoint.
   * For `private_key_jwt`, configure `algorithm`, `keyId` and `privateKey`. Set `senderConstraint.algorithm`
   * independently for DPoP. Both support ML-DSA-44, ML-DSA-65 and ML-DSA-87 with a capable JCA provider.
   * </odoc>
   */
  client: function(options) {
    options = Object.assign({}, _$(options, "OAuth options").isMap().$_())
    var oauth = this, loopback = options.allowLoopbackHTTP === true
    var required = name => _$(options[name], name).isString().$_()
    required("clientId")
    if (options.tokenEndpointAuthMethod === "private_key_jwt") assertionSigner(options)
    if (isMap(options.extraParams)) {
      var reserved = ["grant_type", "client_id", "client_secret", "client_assertion", "client_assertion_type",
        "scope", "resource", "audience", "refresh_token", "code", "code_verifier", "redirect_uri"]
      if (Object.keys(options.extraParams).some(key => reserved.indexOf(key) >= 0)) throw new Error("Reserved OAuth token parameter")
      options.extraParams = Object.assign({}, options.extraParams)
    }
    var tls
    if (isDef(options.tlsProfile)) {
      if (options.tlsProfile !== "x25519mlkem768" || loopback) throw new Error("Invalid OAuth hybrid TLS profile")
      try { tls = new Packages.openaf.oauth.HybridTlsProfile() }
      catch(e) { throw new Error("OAuth hybrid TLS profile is unavailable") }
    }
    var mtls = isMap(options.senderConstraint) && options.senderConstraint.type === "mtls"
    if (mtls) {
      if (isDef(tls) || loopback) throw new Error("Invalid OAuth mutual TLS profile")
      var profile = options.senderConstraint
      var keyPassword = isString(profile.keyStorePasswordEnv) ? getEnv(profile.keyStorePasswordEnv) : __
      var trustPassword = isString(profile.trustStorePasswordEnv) ? getEnv(profile.trustStorePasswordEnv) : __
      if (!isString(profile.keyStore) || !isString(keyPassword) ||
          (isDef(profile.trustStore) && (!isString(profile.trustStore) || !isString(trustPassword)))) {
        throw new Error("Invalid OAuth client certificate configuration")
      }
      try {
        tls = new Packages.openaf.oauth.ClientCertificateTlsProfile(profile.keyStore, keyPassword,
          isDef(profile.trustStore) ? profile.trustStore : null, isString(trustPassword) ? trustPassword : null)
      } catch(e) { throw new Error("OAuth client certificate configuration failed") }
      if (isUnDef(options.tokenEndpointAuthMethod)) options.tokenEndpointAuthMethod = "tls_client_auth"
    }
    var binding = isDef(options.senderConstraint) && !mtls ? { sign: proofKey(options.senderConstraint, options) } : __
    var resourceNonce
    if ([options.clientSecret, options.clientSecretEnv, options.clientSecretSec].filter(isDef).length > 1) {
      throw new Error("Configure only one OAuth client secret")
    }
    if (isDef(options.clientSecretEnv)) {
      options.clientSecret = getEnv(required("clientSecretEnv"))
      if (!isString(options.clientSecret) || !options.clientSecret.length) throw new Error("OAuth client secret is unavailable")
    }
    if (isDef(options.clientSecretSec)) {
      var ref = options.clientSecretSec, bucket
      if (!isMap(ref) || !isString(ref.key) || !isString(ref.repo) || ref.repo === "system") {
        throw new Error("Invalid OAuth secret reference")
      }
      try {
        ow.loadSec()
        bucket = $sec(ref.repo, ref.bucket, ref.lockSecret, ref.mainSecret, ref.file)
        options.clientSecret = bucket.get(ref.key)
        if (!isString(options.clientSecret) || !options.clientSecret.length) throw new Error("Invalid secret")
      } catch(e) { throw new Error("OAuth client secret is unavailable") }
      finally { if (isDef(bucket)) bucket.close() }
    }
    var grant = options.grantType || "client_credentials"
    var endpoint = isDef(options.tokenURL) ? oauthURL(options.tokenURL, loopback) : __
    var issuer = isDef(options.issuer) ? oauthURL(options.issuer, loopback) : __
    var resource = isDef(options.resource) ? oauthURL(options.resource, loopback) : __
    var checkEndpoint = url => {
      if (isDef(issuer) && (issuer.query() !== null || oauthOrigin(issuer) !== oauthOrigin(url))) {
        throw new Error("OAuth endpoint origin is outside the configured issuer")
      }
    }
    if (isDef(endpoint)) checkEndpoint(endpoint)

    // Accept implicit issuer discovery only on the already selected resource origin.
    var discover = needAuth => {
      if (isDef(endpoint) && (!needAuth || isDef(options.authURL))) return
      if (isUnDef(issuer)) {
        if (isUnDef(resource)) throw new Error("OAuth discovery requires a resource or issuer")
        var metadata = oauthMetadata(oauthWellKnown(resource, "oauth-protected-resource"), tls) ||
          oauthMetadata(resource.newBuilder().encodedPath("/.well-known/oauth-protected-resource").query(null).build(), tls)
        if (!isMap(metadata) || !isString(metadata.resource) ||
            String(oauthURL(metadata.resource, loopback)) !== String(resource) ||
            !isArray(metadata.authorization_servers) || metadata.authorization_servers.length !== 1) {
          throw new Error("Invalid OAuth protected resource metadata")
        }
        var discovered = oauthURL(metadata.authorization_servers[0], loopback)
        if (oauthOrigin(discovered) !== oauthOrigin(resource)) throw new Error("OAuth discovery requires an explicit cross-origin issuer")
        options.issuer = metadata.authorization_servers[0]
        options.resource = metadata.resource
        issuer = discovered
      }
      var server = oauthMetadata(oauthWellKnown(issuer, "oauth-authorization-server"), tls) ||
        oauthMetadata(oauthWellKnown(issuer, "openid-configuration", true), tls)
      if (!isMap(server) || server.issuer !== options.issuer ||
          (isUnDef(endpoint) && !isString(server.token_endpoint))) {
        throw new Error("Invalid OAuth authorization server metadata")
      }
      if (isUnDef(endpoint)) {
        var tokenEndpoint = oauthURL(server.token_endpoint, loopback)
        checkEndpoint(tokenEndpoint)
        endpoint = tokenEndpoint
      }
      if (needAuth && isUnDef(options.authURL)) {
        var authEndpoint = oauthURL(server.authorization_endpoint, loopback)
        checkEndpoint(authEndpoint)
        options.authURL = String(authEndpoint)
      }
      if (needAuth && server.authorization_response_iss_parameter_supported === true) options.authorizationResponseIssuerRequired = true
    }
    var lock = new java.util.concurrent.locks.ReentrantLock()
    var cached, closed = false, retryAt = 0, persistence
    var controller

    // Delegate interactive login to the existing PKCE and credential-storage controller.
    var prepareController = () => {
      if (isDef(controller)) return controller
      discover(true)
      controller = ow.server.httpd.oauth2(Object.assign({ tokenStore: false }, options, {
        tokenURL: String(endpoint), interactive: options.interactive === true
      }))
      return controller
    }
    if (grant === "authorization_code") {
      if (isDef(binding) || isDef(tls)) throw new Error("OAuth transport profile currently requires client credentials")
      if (isDef(options.authURL)) checkEndpoint(oauthURL(options.authURL, loopback))
      if (isDef(options.authURL) && isDef(endpoint)) prepareController()
    } else {
      if (grant !== "client_credentials") throw new Error("Unsupported OAuth grant")
      if (!mtls && !isDef(options.clientSecret) && options.tokenEndpointAuthMethod !== "private_key_jwt" ||
          options.tokenEndpointAuthMethod === "none") throw new Error("OAuth client credentials require confidential client authentication")
      if (isDef(options.tokenStore) && options.tokenStore !== false) {
        var config = options.tokenStore
        if (!isMap(config) || !isString(config.profile) || !config.profile.length || isUnDef(resource) || isDef(tls) || isDef(binding)) {
          throw new Error("Persistent OAuth client credentials require an explicit resource and profile with bearer authentication")
        }
        persistence = Object.assign({}, config)
      }
    }

    var withLock = fn => {
      if (!lock.tryLock(60, java.util.concurrent.TimeUnit.SECONDS)) throw new Error("OAuth client is busy")
      try { return fn() } finally { lock.unlock() }
    }
    var bind = url => {
      var target = oauthURL(url, loopback)
      if (isUnDef(resource)) resource = target.newBuilder().query(null).build()
      var path = String(resource.encodedPath()), targetPath = String(target.encodedPath())
      if (oauthOrigin(resource) !== oauthOrigin(target) ||
          (targetPath !== path && !targetPath.startsWith(path.endsWith("/") ? path : path + "/")) ||
          /%(?:2f|5c|25)/i.test(targetPath)) throw new Error("OAuth request is outside the configured resource")
    }
    // Isolate persisted credentials by their exact grant and resource characteristics.
    var withStore = (operation, clearing) => {
      if (isUnDef(persistence)) return operation()
      discover()
      var scope = isString(options.scope) ? Array.from(new Set(options.scope.split(" ").filter(Boolean))).sort() : []
      var fingerprint = sha256(JSON.stringify([persistence.profile, options.issuer, String(endpoint), options.clientId,
        grant, String(resource), options.audience, scope, options.tokenEndpointAuthMethod, options.keyId, options.algorithm]))
      var key = "oauth-m2m-v1-" + fingerprint
      var store = persistence.type === "sec" ? ow.server.httpd.__oauth2SecTokenStore(persistence, "oauth-client") : persistence
      if (!["withLock", "load", "save", "clear"].every(name => isFunction(store[name]))) {
        throw new Error("Invalid OAuth credential store adapter")
      }
      var result, called = false, completed = false, active = true, failure
      try {
        store.withLock(key, () => {
          if (!active || called) throw new Error("OAuth store lock callback invoked more than once")
          called = true
          try {
            if (clearing) store.clear(key)
            else {
              var record = store.load(key)
              if (isDef(record) && (!isMap(record) || record.version !== 1 || record.fingerprint !== fingerprint ||
                  !isMap(record.token) || record.token.token_type !== "Bearer" ||
                  !isString(record.token.access_token) || !Number.isFinite(record.expiresAt) ||
                  !Number.isFinite(record.renewAt) || record.renewAt > record.expiresAt)) {
                throw new Error("Invalid stored OAuth credential")
              }
              cached = isDef(record) ? { token: record.token, expiresAt: record.expiresAt, renewAt: record.renewAt } : __
            }
          } catch(e) {
            failure = new Error("OAuth credential storage failed")
            throw failure
          }
          try {
            var previous = cached
            result = operation()
            if (!clearing && cached !== previous) {
              try { store.save(key, Object.assign({ version: 1, fingerprint: fingerprint }, cached)) }
              catch(e) {
                cached = __
                throw new Error("OAuth credential storage write failed")
              }
            }
            completed = true
          } catch(e) { failure = e; throw e }
        })
      } catch(e) {
        if (isDef(failure)) throw failure
        throw new Error("OAuth credential storage lock failed")
      } finally { active = false }
      if (!completed) throw (isDef(failure) ? failure : new Error("OAuth store lock callback must run synchronously"))
      return result
    }
    var acquire = () => {
      if (grant === "authorization_code") return prepareController().authenticate()
      if (isDef(cached) && now() < cached.renewAt) return cached.token
      if (now() < retryAt) throw new Error("OAuth token acquisition is temporarily unavailable")
      try {
        discover()
        var params = { grant_type: "client_credentials" }
        if (isDef(options.resource)) params.resource = options.resource
        var token = oauthExchange(options, String(endpoint), params, false, binding, false, tls)
        var ttl = Number(token.expires_in) * 1000
        if (!isDef(token.expires_in)) ttl = 60000
        if (!isFinite(ttl) || ttl <= 0) throw new Error("Invalid OAuth access token lifetime")
        var windowMs = _$(options.refreshWindowMs, "refreshWindowMs").isNumber().default(30000)
        if (!isFinite(windowMs) || windowMs < 0) throw new Error("Invalid OAuth renewal window")
        var scheme = isDef(binding) ? "DPoP" : "Bearer"
        if (String(token.token_type || "Bearer").toLowerCase() !== scheme.toLowerCase() ||
            !/^[A-Za-z0-9._~+\/-]+=*$/.test(token.access_token)) throw new Error("Invalid OAuth access token scheme or credential")
        token = { access_token: token.access_token, token_type: scheme, expires_in: ttl / 1000 }
        var expiresAt = now() + Math.min(ttl, 86400000)
        cached = { token: token, expiresAt: expiresAt, renewAt: expiresAt - Math.min(windowMs, ttl / 2) }
        return token
      } catch(e) {
        retryAt = now() + 1000
        throw e
      }
    }
    var getToken = () => {
      if (closed) throw new Error("OAuth client is closed")
      return withStore(acquire)
    }
    var client = Object.freeze({
      authenticate: () => withLock(() => Object.assign({}, getToken())),
      getAuthStatus: () => withLock(() => isDef(controller) ? controller.getAuthStatus() :
        { authenticated: !closed && isDef(cached) && now() < cached.expiresAt, expiresAt: isDef(cached) ? cached.expiresAt : null }),
      clearAuth: () => withLock(() => withStore(() => {
        cached = __; retryAt = 0
        if (isDef(controller)) return controller.clearAuth()
        return { authenticated: false, expiresAt: null }
      }, true)),
      cancel: () => { if (isDef(controller)) controller.cancel() },
      close: () => {
        if (isDef(controller)) controller.cancel()
        withLock(() => { closed = true; cached = __ })
      }
    })
    oauth.__clients.set(client, (url, method) => withLock(() => {
      bind(url)
      var token = getToken(), scheme = isDef(binding) ? "DPoP" : "Bearer"
      if (String(token.token_type || "Bearer").toLowerCase() !== scheme.toLowerCase() ||
          !/^[A-Za-z0-9._~+\/-]+=*$/.test(token.access_token)) throw new Error("Invalid OAuth access token scheme or credential")
      return {
        authorization: scheme + " " + token.access_token,
        tls: tls,
        proof: isDef(binding) ? binding.sign(tokenTarget(url, loopback), method, resourceNonce, token.access_token) : __,
        acceptNonce: value => {
          if (isDef(binding) && safeNonce(value)) withLock(() => { resourceNonce = value })
        }
      }
    }))
    return client
  }
}

})()

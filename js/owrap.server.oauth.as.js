(function() {
  var jose = Packages.io.jsonwebtoken
  var unit = java.util.concurrent.TimeUnit.MILLISECONDS
  var secretBytes = value => af.fromString2Bytes(value)
  var digest = value => java.security.MessageDigest.getInstance("SHA-256").digest(secretBytes(value))
  var random = new java.security.SecureRandom()
  var encode = java.util.Base64.getUrlEncoder().withoutPadding()
  var own = (map, key) => Object.prototype.hasOwnProperty.call(map, key)
  var names = value => isString(value) && /^[A-Za-z0-9._~-]{1,128}$/.test(value)
  var identifier = value => isString(value) && value.length > 0 && value.length <= 2048 && !/[\x00-\x20\x7f]/.test(value)
  var invalid = name => { throw new Error("Invalid OAuth issuer configuration: " + name) }
  var secret = () => {
    var bytes = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 32)
    random.nextBytes(bytes)
    return String(encode.encodeToString(bytes))
  }
  var scopeSet = value => {
    if (isString(value)) value = value.length ? value.split(" ") : []
    if (!isArray(value) || value.length > 64 || !value.every(s => isString(s) && /^[\x21\x23-\x5b\x5d-\x7e]{1,128}$/.test(s))) return
    return Array.from(new Set(value))
  }

  OpenWrap.server.prototype.oauth.authorizationServer = function(options) {
    // All public endpoint URLs derive from the configured issuer.
    if (!isMap(options) || !identifier(options.issuer)) invalid("issuer")
    if (isDef(options.grants) && (!isArray(options.grants) || options.grants.length !== 1 ||
        options.grants[0] !== "client_credentials")) invalid("grants")
    if (isDef(options.storage) && (!isMap(options.storage) || options.storage.type !== "memory")) invalid("storage")
    var issuer = options.issuer, uri = new java.net.URI(issuer), scheme = String(uri.getScheme())
    var host = String(uri.getHost()), path = String(uri.getRawPath()).replace(/\/$/, "")
    if (uri.getHost() === null || uri.getRawUserInfo() !== null || uri.getRawQuery() !== null ||
        uri.getRawFragment() !== null || !/^(?:\/[A-Za-z0-9._~-]+)*$/.test(path) ||
        String(uri.normalize().getRawPath()) !== String(uri.getRawPath()) ||
        (scheme !== "https" && !(options.allowLoopbackHTTP === true && scheme === "http" &&
          ["127.0.0.1", "localhost", "[::1]"].indexOf(host) >= 0))) invalid("issuer")
    var ttl = _$(options.accessTokenTTL).isNumber().default(300)
    var maximum = _$(options.maxTokens).isNumber().default(10000)
    if (!Number.isInteger(ttl) || ttl < 1 || ttl > 3600 || !Number.isInteger(maximum) || maximum < 1 || maximum > 1000000) {
      invalid("token limits")
    }
    var tokenFormat = options.tokenFormat || "opaque", signing = options.signingKey
    if (tokenFormat !== "opaque" && tokenFormat !== "jwt") invalid("token format")
    if (tokenFormat === "jwt" && (!isMap(signing) || !names(signing.id) ||
        !(signing.keyPair instanceof java.security.KeyPair) ||
        !(signing.keyPair.getPrivate() instanceof java.security.interfaces.RSAPrivateKey) ||
        !(signing.keyPair.getPublic() instanceof java.security.interfaces.RSAPublicKey) ||
        signing.keyPair.getPrivate().getModulus().bitLength() < 2048 ||
        signing.keyPair.getPrivate().getModulus().compareTo(signing.keyPair.getPublic().getModulus()) !== 0)) invalid("signing key")
    var publicKey
    if (tokenFormat === "jwt") publicKey = jose.security.Jwks.builder().key(signing.keyPair.getPublic())
      .algorithm("RS256").id(signing.id).build()

    // Validate the deployment's pre-registered resource and client policies.
    if (!isMap(options.resources) || !isMap(options.clients)) invalid("clients and resources")
    var resources = Object.create(null), clients = Object.create(null), allScopes = new Set()
    Object.keys(options.resources).forEach(resource => {
      var policy = options.resources[resource]
      var scopes = isMap(policy) ? scopeSet(policy.scopes) : __
      if (!identifier(resource) || !new java.net.URI(resource).isAbsolute() ||
          new java.net.URI(resource).getRawFragment() !== null || isUnDef(scopes)) invalid("resource policy")
      if (isDef(policy.audience) && !identifier(policy.audience)) invalid("resource audience")
      resources[resource] = { audience: policy.audience || resource, scopes: scopes }
      scopes.forEach(scope => allScopes.add(scope))
    })
    Object.keys(options.clients).forEach(id => {
      var client = options.clients[id]
      if (!names(id) || !isMap(client) || !isMap(client.resources)) invalid("client policy")
      var method = client.tokenEndpointAuthMethod || "client_secret_basic"
      var verifier, assertionVerifier
      if (method === "private_key_jwt") {
        if (!names(client.keyId) || !(client.publicKey instanceof java.security.interfaces.RSAPublicKey) ||
            client.publicKey.getModulus().bitLength() < 2048) invalid("client assertion key")
        assertionVerifier = jose.Jwts.parser().verifyWith(client.publicKey).build()
      } else {
        if (["client_secret_basic", "client_secret_post"].indexOf(method) < 0 ||
            !isString(client.clientSecretEnv) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(client.clientSecretEnv)) invalid("client authentication")
        var credential = getEnv(client.clientSecretEnv)
        if (!isString(credential) || credential.length < 24) invalid("client secret")
        verifier = digest(credential)
      }
      var allowed = Object.create(null)
      Object.keys(client.resources).forEach(resource => {
        var scopes = scopeSet(client.resources[resource])
        if (!own(resources, resource) || isUnDef(scopes) ||
            !scopes.every(scope => resources[resource].scopes.indexOf(scope) >= 0)) invalid("client scopes")
        allowed[resource] = scopes
      })
      clients[id] = { method: method, verifier: verifier, assertionVerifier: assertionVerifier, keyId: client.keyId,
        resources: allowed, introspection: client.introspection === true }
    })

    var lock = new java.util.concurrent.locks.ReentrantLock()
    var tokens = new java.util.LinkedHashMap(), assertions = new java.util.LinkedHashMap(), state = { mounted: false, closed: false }
    var httpd = ow.server.httpd
    var run = fn => {
      if (!lock.tryLock(5000, unit)) return reply({ error: "temporarily_unavailable" }, 503)
      try {
        if (state.closed) return reply({ error: "temporarily_unavailable" }, 503)
        return fn()
      } finally { lock.unlock() }
    }
    var reply = (data, status, extra) => httpd.reply(data, status, "application/json",
      Object.assign({ "Cache-Control": "no-store", Pragma: "no-cache" }, extra || {}))
    var oauthError = (code, status) => reply({ error: code }, status || 400)
    var form = req => {
      var header = req.header || {}
      if (req.method !== "POST" || !isString(header["content-type"]) ||
          !/^application\/x-www-form-urlencoded(?: *;|$)/i.test(header["content-type"]) ||
          String(req.uri).indexOf("?") >= 0 || !isString(req.data) || req.data.length > 16384) return
      var values = Object.create(null)
      try {
        req.data.split("&").forEach(field => {
          var eq = field.indexOf("="), decode = value => decodeURIComponent(value.replace(/\+/g, " "))
          if (eq < 1) throw new Error("Invalid form")
          var name = decode(field.slice(0, eq))
          if (own(values, name)) throw new Error("Duplicate form field")
          values[name] = decode(field.slice(eq + 1))
        })
      } catch(e) { return }
      return values
    }
    var dummy = digest(secret())
    // An assertion accepted by a previous process must precede this process's issuance epoch.
    var assertionEpoch = (Math.floor(now() / 1000) + 1) * 1000
    var authenticateAssertion = (id, fields) => {
      var client = clients[id], assertion = fields.client_assertion
      if (isUnDef(client) || client.method !== "private_key_jwt" ||
          fields.client_assertion_type !== "urn:ietf:params:oauth:client-assertion-type:jwt-bearer" ||
          !isString(assertion) || assertion.length > 8192) return
      var claims, expiry, jti
      try {
        var segments = assertion.split(".")
        if (segments.length !== 3 || !segments.every(part => /^[\w-]+$/.test(part))) return
        var decoded = java.util.Base64.getUrlDecoder()
        var header = JSON.parse(af.fromBytes2String(decoded.decode(segments[0])))
        if (header.alg !== "RS256" || header.kid !== client.keyId ||
            (isDef(header.typ) && header.typ !== "client-authentication+jwt") ||
            ["crit", "jwk", "jku", "x5u", "x5c", "zip", "b64"].some(name => own(header, name))) return
        claims = client.assertionVerifier.parseSignedClaims(assertion).getPayload()
        var audience = claims.getAudience(), issued = claims.getIssuedAt()
        if (claims.getExpiration() === null || issued === null || claims.getId() === null || audience === null) return
        expiry = Number(claims.getExpiration().getTime())
        jti = String(claims.getId())
        if (String(claims.getIssuer()) !== id || String(claims.getSubject()) !== id ||
            audience.size() !== 1 || !audience.contains(issuer) || expiry <= now() ||
            Number(issued.getTime()) < Math.max(assertionEpoch, now() - 120000) || Number(issued.getTime()) > now() ||
            expiry > Number(issued.getTime()) + 120000 || !identifier(jti)) return
      } catch(e) { return }
      // Mounting creates one issuer with one lock. Claims are consumed across its endpoints.
      var entries = assertions.entrySet().iterator(), time = now()
      while (entries.hasNext()) if (Number(entries.next().getValue()) <= time) entries.remove()
      var key = sha256(JSON.stringify([id, jti]))
      if (assertions.containsKey(key) || assertions.size() >= maximum) return
      assertions.put(key, expiry)
      return { id: id, client: client }
    }
    var authenticate = (req, fields) => {
      var header = req.header.authorization, id = fields.client_id, password = fields.client_secret
      var method = "client_secret_post"
      if (isDef(req.header.dpop)) return
      if (isDef(fields.client_assertion) || isDef(fields.client_assertion_type)) {
        if (isDef(header) || isDef(password)) return
        return authenticateAssertion(id, fields)
      }
      if (isDef(header)) {
        if (isDef(password) || !isString(header) || header.length > 8192) return
        var auth = /^Basic ([A-Za-z0-9+/]+=*)$/i.exec(header)
        if (auth === null) return
        try {
          var value = af.fromBytes2String(java.util.Base64.getDecoder().decode(auth[1]))
          var split = value.indexOf(":")
          if (split < 0) return
          var basicId = decodeURIComponent(value.slice(0, split).replace(/\+/g, " "))
          if (isDef(id) && id !== basicId) return
          id = basicId
          password = decodeURIComponent(value.slice(split + 1).replace(/\+/g, " "))
          method = "client_secret_basic"
        } catch(e) { return }
      }
      var client = clients[id]
      if (!isString(password) || !java.security.MessageDigest.isEqual(digest(password),
          isDef(client) && isDef(client.verifier) ? client.verifier : dummy) ||
          isUnDef(client) || client.method !== method) return
      return { id: id, client: client }
    }
    var endpoint = handler => req => run(() => {
      var fields = form(req)
      if (isUnDef(fields)) return oauthError("invalid_request")
      var client = authenticate(req, fields)
      if (isUnDef(client)) return reply({ error: "invalid_client" }, 401, { "WWW-Authenticate": 'Basic realm="oauth"' })
      return handler(client, fields)
    })
    var tokenKey = value => String(encode.encodeToString(digest(value)))
    var removeExpired = expires => {
      var entries = tokens.values().iterator()
      while (entries.hasNext()) if (entries.next().exp <= expires) entries.remove()
    }

    // Issue credentials only from the intersection of client and resource policies.
    var issue = endpoint((auth, fields) => {
      if (fields.grant_type !== "client_credentials") return oauthError("unsupported_grant_type")
      if (auth.client.introspection) return oauthError("unauthorized_client")
      var resource = fields.resource, allowed = auth.client.resources[resource]
      if (isUnDef(allowed) || isDef(fields.audience)) return oauthError("invalid_target")
      var scopes = scopeSet(fields.scope || "")
      if (isUnDef(scopes) || !scopes.every(scope => allowed.indexOf(scope) >= 0)) return oauthError("invalid_scope")
      var iat = Math.floor(now() / 1000)
      removeExpired(iat)
      if (tokens.size() >= maximum) return oauthError("temporarily_unavailable", 503)
      var claims = { iss: issuer, sub: "service:" + auth.id, aud: resources[resource].audience,
        iat: iat, exp: iat + ttl, jti: secret(), client_id: auth.id, scope: scopes.join(" ") }
      var token = tokenFormat === "jwt" ? String(jose.Jwts.builder().header().type("at+jwt").keyId(signing.id).and()
        .claims(af.toJavaMap(claims)).signWith(signing.keyPair.getPrivate(), jose.Jwts.SIG.RS256).compact()) : secret()
      tokens.put(tokenKey(token), Object.assign({ resource: resource }, claims))
      return reply({ access_token: token, token_type: "Bearer", expires_in: ttl, scope: claims.scope }, 200)
    })
    var inspect = endpoint((auth, fields) => {
      if (!auth.client.introspection) return oauthError("unauthorized_client", 403)
      var record = isString(fields.token) ? tokens.get(tokenKey(fields.token)) : null
      if (record === null || record.exp <= Math.floor(now() / 1000) || !own(auth.client.resources, record.resource)) {
        return reply({ active: false }, 200)
      }
      var result = Object.assign({ active: true, token_type: "Bearer" }, record)
      delete result.resource
      return reply(result, 200)
    })
    var revoke = endpoint((auth, fields) => {
      if (!isString(fields.token) || !fields.token.length) return oauthError("invalid_request")
      var key = tokenKey(fields.token), record = tokens.get(key)
      if (record !== null && record.client_id === auth.id) tokens.remove(key)
      return reply("", 200)
    })
    var methods = Array.from(new Set(Object.keys(clients).map(id => clients[id].method)))
    var origin = scheme + "://" + String(uri.getRawAuthority()), resourceURL = origin + path
    var discovery = { issuer: issuer, token_endpoint: resourceURL + "/token",
      introspection_endpoint: resourceURL + "/introspect", revocation_endpoint: resourceURL + "/revoke",
      grant_types_supported: ["client_credentials"], response_types_supported: [], scopes_supported: Array.from(allScopes),
      token_endpoint_auth_methods_supported: methods }
    if (methods.indexOf("private_key_jwt") >= 0) discovery.token_endpoint_auth_signing_alg_values_supported = ["RS256"]
    var metadata = req => req.method === "GET" ? reply(discovery, 200) : reply("", 405, { Allow: "GET" })
    var routes = Object.create(null)
    routes["/.well-known/oauth-authorization-server" + path] = metadata
    routes[path + "/token"] = issue
    routes[path + "/introspect"] = inspect
    routes[path + "/revoke"] = revoke
    if (isDef(publicKey)) {
      discovery.jwks_uri = resourceURL + "/jwks"
      routes[path + "/jwks"] = req => req.method === "GET" ?
        reply({ keys: [JSON.parse(String(jose.security.Jwks.json(publicKey)))] }, 200) : reply("", 405, { Allow: "GET" })
    }
    var routePaths = Object.keys(routes)
    return Object.freeze({
      mount: server => run(() => {
        if (state.mounted) throw new Error("OAuth issuer already mounted")
        if (String(server.getImpl()) !== "java") throw new Error("OAuth issuer requires the Java HTTP listener")
        // HTTP route reservation detects collisions under the server's route lock.
        var exact = Object.create(null)
        routePaths.forEach(route => {
          exact[route] = req => req.uri === route ? routes[route](req) : reply("", 404)
        })
        httpd.route(server, exact, httpd.getDefaultRoute(server), __, __, routePaths)
        state.mounted = true
        return true
      }),
      status: () => ({ issuer: issuer, mounted: state.mounted, closed: state.closed, tokenFormat: tokenFormat }),
      close: () => {
        lock.lock()
        try {
          state.closed = true
          tokens.clear()
          assertions.clear()
        } finally { lock.unlock() }
      }
    })
  }
})()

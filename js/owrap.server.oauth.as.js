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

  // Persist access-token digests and their validated claims with a single writer.
  function tokenStore(configuration, issuer) {
    if (isUnDef(configuration) || configuration.type === "memory") {
      var values = new java.util.LinkedHashMap()
      return {
        load: key => values.get(key),
        save: (key, claims) => values.put(key, claims),
        remove: key => values.remove(key),
        purge: expires => {
          var entries = values.values().iterator()
          while (entries.hasNext()) if (entries.next().exp <= expires) entries.remove()
        },
        size: () => Number(values.size()),
        close: () => values.clear()
      }
    }
    if (!isString(configuration.file) || !configuration.file.length || /[;\x00]/.test(configuration.file)) invalid("H2 file")
    var file = new java.io.File(configuration.file).getCanonicalPath()
    if (/[;\x00]/.test(file)) invalid("H2 file")
    var ownership, lease, connection
    try {
      ownership = new java.io.RandomAccessFile(file + ".oauth-lock", "rw")
      lease = ownership.getChannel().tryLock()
      if (lease === null) throw new Error("OAuth database already in use")
      var properties = new java.util.Properties()
      properties.setProperty("user", "sa")
      connection = new Packages.org.h2.Driver().connect("jdbc:h2:file:" + file + ";AUTO_SERVER=FALSE;LOCK_TIMEOUT=5000", properties)
      var schema = connection.createStatement()
      try {
        schema.execute("CREATE TABLE IF NOT EXISTS oauth_access (token_id VARCHAR(43) PRIMARY KEY, expires_at BIGINT NOT NULL, claims VARCHAR(32768) NOT NULL)")
        schema.execute("CREATE TABLE IF NOT EXISTS oauth_owner (owner_id INTEGER PRIMARY KEY, issuer VARCHAR(2048) NOT NULL)")
      } finally { schema.close() }
      var statement = connection.prepareStatement("SELECT issuer FROM oauth_owner WHERE owner_id = 1")
      var recorded
      try {
        var row = statement.executeQuery()
        try { if (row.next()) recorded = String(row.getString(1)) }
        finally { row.close() }
      } finally { statement.close() }
      if (isDef(recorded) && recorded !== issuer) throw new Error("OAuth database belongs to another issuer")
      if (isUnDef(recorded)) {
        statement = connection.prepareStatement("INSERT INTO oauth_owner (owner_id, issuer) VALUES (1, ?)")
        try { statement.setString(1, issuer); statement.executeUpdate() }
        finally { statement.close() }
      }
    } catch(e) {
      try { if (isDef(connection)) connection.close() }
      finally { if (isDef(ownership)) ownership.close() }
      throw new Error("OAuth issuer database unavailable")
    }

    var execute = (sql, params, handler) => {
      var query = connection.prepareStatement(sql)
      try {
        query.setQueryTimeout(5)
        params.forEach((value, i) => {
          if (isNumber(value)) query.setLong(i + 1, value)
          else query.setString(i + 1, value)
        })
        return handler(query)
      } finally { query.close() }
    }
    var select = (sql, params, handler) => execute(sql, params, query => {
      var row = query.executeQuery()
      try { return handler(row) } finally { row.close() }
    })
    var mutate = (sql, params) => execute(sql, params, query => query.executeUpdate())
    return {
      load: key => select("SELECT claims FROM oauth_access WHERE token_id = ?", [key],
        row => row.next() ? JSON.parse(String(row.getString(1))) : null),
      save: (key, claims) => mutate("INSERT INTO oauth_access (token_id, expires_at, claims) VALUES (?, ?, ?)",
        [key, claims.exp, JSON.stringify(claims)]),
      remove: key => mutate("DELETE FROM oauth_access WHERE token_id = ?", [key]),
      purge: expires => mutate("DELETE FROM oauth_access WHERE expires_at <= ?", [expires]),
      size: () => select("SELECT COUNT(*) FROM oauth_access", [], row => { row.next(); return Number(row.getLong(1)) }),
      close: () => {
        try { connection.close() }
        finally { ownership.close() }
      }
    }
  }

  /**
   * <odoc format="markdown">
   * <key>ow.server.oauth.authorizationServer(options) : Object</key>
   * Creates an OAuth issuer. For JWT access tokens set `tokenFormat: "jwt"` and supply `signingKey`
   * with `id`, `keyPair` and `algorithm` (RS256 by default). For RFC 9964, configure ML-DSA-44,
   * ML-DSA-65 or ML-DSA-87 separately for signing, client assertions and `dpopAlgorithms`.
   * Use `verificationKeys` for public overlap keys during rotation.
   * </odoc>
   */
  OpenWrap.server.prototype.oauth.authorizationServer = function(options) {
    // All public endpoint URLs derive from the configured issuer.
    if (!isMap(options) || !identifier(options.issuer)) invalid("issuer")
    var grants = isDef(options.grants) ? options.grants : ["client_credentials"]
    if (!isArray(grants) || !grants.length || new Set(grants).size !== grants.length ||
        !grants.every(grant => ["client_credentials", "authorization_code", "refresh_token"].indexOf(grant) >= 0)) invalid("grants")
    var interactive = grants.indexOf("authorization_code") >= 0
    var refreshEnabled = grants.indexOf("refresh_token") >= 0
    if (interactive && !isFunction(options.identityProvider) || refreshEnabled && !interactive) invalid("identity or refresh grants")
    var parEnabled = options.par === true || options.requirePAR === true
    if (parEnabled && !interactive) invalid("PAR without an authorization endpoint")
    if (isDef(options.storage) && (!isMap(options.storage) || ["memory", "h2"].indexOf(options.storage.type) < 0)) invalid("storage")
    if (refreshEnabled && isDef(options.storage) && options.storage.type !== "memory") invalid("refresh storage")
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
    var registration = options.registration, registrationVerifier
    if (isDef(registration)) {
      if (!interactive || !isMap(registration) || !isFunction(registration.allowRedirect) ||
          !isString(registration.initialAccessTokenEnv) ||
          (isDef(options.storage) && options.storage.type !== "memory")) invalid("registration")
      var initialToken = getEnv(registration.initialAccessTokenEnv)
      if (!isString(initialToken) || initialToken.length < 24) invalid("registration access token")
      registrationVerifier = digest(initialToken)
    }
    var maxClients = _$(options.maxClients).isNumber().default(1024)
    if (!Number.isInteger(maxClients) || maxClients < 1 || maxClients > 10000) invalid("client capacity")
    var tokenFormat = options.tokenFormat || "opaque", signing = options.signingKey
    if (tokenFormat !== "opaque" && tokenFormat !== "jwt") invalid("token format")

    // Bind each issuer or client key to one permitted algorithm before accepting requests.
    var publicAlgorithm = (key, id) => {
      if (id === "RS256") {
        if (!(key instanceof java.security.interfaces.RSAPublicKey) || key.getModulus().bitLength() < 2048) invalid("RSA key")
        return jose.Jwts.SIG.RS256
      }
      if (!ow.server.jwt.__isMLDSA(id) || !(key instanceof java.security.PublicKey)) invalid("signature algorithm")
      var alg = ow.server.jwt.__algorithm(id)
      alg.requireVerifier()
      alg.checkKey(key)
      return alg
    }
    var publicKeys = [], signingAlgorithm
    if (tokenFormat === "jwt") {
      if (!isMap(signing) || !names(signing.id) || !(signing.keyPair instanceof java.security.KeyPair)) invalid("signing key")
      signing = { id: signing.id, keyPair: signing.keyPair, algorithm: own(signing, "algorithm") ? signing.algorithm : "RS256" }
      var pair = signing.keyPair
      signingAlgorithm = publicAlgorithm(pair.getPublic(), signing.algorithm)
      if (signing.algorithm === "RS256") {
        if (!(pair.getPrivate() instanceof java.security.interfaces.RSAPrivateKey) ||
            pair.getPrivate().getModulus().compareTo(pair.getPublic().getModulus()) !== 0) invalid("signing key")
      } else signingAlgorithm.checkPair(pair)

      // Publish only public material, including optional overlap keys during rotation.
      var overlap = own(options, "verificationKeys") ? options.verificationKeys : []
      if (!isArray(overlap) || overlap.length > 63) invalid("verification keys")
      var publish = (id, key, alg) => {
        if (!names(id) || publicKeys.some(entry => entry.kid === id)) invalid("signing key ID")
        if (alg === "RS256") {
          var jwk = jose.security.Jwks.builder().key(key).algorithm(alg).id(id).build()
          publicKeys.push(JSON.parse(String(jose.security.Jwks.json(jwk))))
        } else publicKeys.push(Object.assign({ kid: id }, ow.server.jwt.toJWK(key)))
      }
      publish(signing.id, pair.getPublic(), signing.algorithm)
      overlap.forEach(entry => {
        if (!isMap(entry)) invalid("verification key")
        publicAlgorithm(entry.publicKey, entry.algorithm)
        publish(entry.id, entry.publicKey, entry.algorithm)
      })
    }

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
    var addClient = (id, client, generation) => {
      if (!names(id) || !isMap(client) || !isMap(client.resources) || own(clients, id) ||
          Object.keys(clients).length >= maxClients) invalid("client policy")
      var method = client.tokenEndpointAuthMethod || "client_secret_basic"
      var verifier, assertionVerifier, assertionAlgorithm
      if (method === "private_key_jwt") {
        if (!names(client.keyId)) invalid("client assertion key")
        assertionAlgorithm = own(client, "algorithm") ? client.algorithm : "RS256"
        publicAlgorithm(client.publicKey, assertionAlgorithm)
        assertionVerifier = ow.server.jwt.__publicVerifier(client.publicKey, assertionAlgorithm, 0)
      } else if (method === "none") {
        if (!interactive || client.introspection) invalid("public client authentication")
      } else if (method === "tls_client_auth" || method === "self_signed_tls_client_auth") {
        if (!isString(client.certificateThumbprint) || !/^[\w-]{43}$/.test(client.certificateThumbprint)) invalid("client certificate")
      } else {
        if (["client_secret_basic", "client_secret_post"].indexOf(method) < 0 ||
            !isString(client.clientSecretEnv) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(client.clientSecretEnv)) invalid("client authentication")
        var credential = getEnv(client.clientSecretEnv)
        if (!isString(credential) || credential.length < 24) invalid("client secret")
        verifier = digest(credential)
      }
      var redirects = client.redirectURIs || []
      if (!isArray(redirects) || redirects.length > 32 || !redirects.every(url => {
        if (!identifier(url)) return false
        try {
          var redirect = new java.net.URI(url)
          var redirectHost = String(redirect.getHost())
          return redirect.getHost() !== null && redirect.getRawUserInfo() === null && redirect.getRawFragment() === null &&
            (String(redirect.getScheme()) === "https" || (String(redirect.getScheme()) === "http" && redirect.getPort() > 0 &&
              ["127.0.0.1", "[::1]"].indexOf(redirectHost) >= 0))
        } catch(e) { return false }
      })) invalid("client redirects")
      if (redirects.length && !interactive) invalid("interactive client grants")
      var sender = client.senderConstraint
      if (isDef(sender) && ["dpop", "mtls"].indexOf(sender) < 0) invalid("client sender constraint")
      if ((method === "tls_client_auth" || method === "self_signed_tls_client_auth") && isUnDef(sender)) sender = "mtls"
      var allowed = Object.create(null)
      Object.keys(client.resources).forEach(resource => {
        var scopes = scopeSet(client.resources[resource])
        if (!own(resources, resource) || isUnDef(scopes) ||
            !scopes.every(scope => resources[resource].scopes.indexOf(scope) >= 0)) invalid("client scopes")
        allowed[resource] = scopes
      })
      clients[id] = { method: method, verifier: verifier, assertionVerifier: assertionVerifier, assertionAlgorithm: assertionAlgorithm, keyId: client.keyId,
        resources: allowed, introspection: client.introspection === true, senderConstraint: sender,
        certificateThumbprint: client.certificateThumbprint, redirects: redirects.slice(), allowRefresh: client.allowRefresh === true,
        generation: generation }
    }
    Object.keys(options.clients).forEach(id => addClient(id, options.clients[id], "configured:" + id))

    // Validate proof policy before acquiring persistent storage.
    var origin = scheme + "://" + String(uri.getRawAuthority()), resourceURL = origin + path
    var dpop = ow.server.oauth.__proofVerifier({ mode: "required", methods: ["dpop"], nonceRequired: true,
      dpopAlgorithms: options.dpopAlgorithms },
      resourceURL + "/token", options.allowLoopbackHTTP === true)

    var lock = new java.util.concurrent.locks.ReentrantLock()
    var tokens = tokenStore(options.storage, issuer), assertions = new java.util.LinkedHashMap(), state = { mounted: false, closed: false }
    ow.loadObj()
    var httpd = ow.server.httpd
    var authRequests = new java.util.LinkedHashMap(), codes = new java.util.LinkedHashMap()
    var pushedRequests = new java.util.LinkedHashMap()
    var refreshTokens = new java.util.LinkedHashMap(), refreshFamilies = new java.util.LinkedHashMap()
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
      return parseForm(req.data)
    }
    var parseForm = data => {
      if (!isString(data) || data.length > 16384) return
      var values = Object.create(null)
      try {
        data.split("&").forEach(field => {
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
      if (isUnDef(client) || client.disabled || client.method !== "private_key_jwt" ||
          fields.client_assertion_type !== "urn:ietf:params:oauth:client-assertion-type:jwt-bearer" ||
          !isString(assertion) || assertion.length > 8192) return
      var claims, expiry, jti
      try {
        var segments = assertion.split(".")
        if (segments.length !== 3 || !segments.every(part => /^[\w-]+$/.test(part))) return
        var decoded = java.util.Base64.getUrlDecoder()
        var header = JSON.parse(af.fromBytes2String(decoded.decode(segments[0])))
        if (header.alg !== client.assertionAlgorithm || header.kid !== client.keyId ||
            (isDef(header.typ) && header.typ !== "client-authentication+jwt") ||
            ["crit", "jwk", "jku", "x5u", "x5c", "zip", "b64"].some(name => own(header, name))) return
        claims = client.assertionVerifier(assertion).getPayload()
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
      if (isDef(client) && client.disabled) return
      if (isDef(client) && client.method === "none" && isUnDef(header) && isUnDef(password)) return { id: id, client: client }
      if (isDef(client) && ["tls_client_auth", "self_signed_tls_client_auth"].indexOf(client.method) >= 0) {
        if (isDef(header) || isDef(password) ||
            String(Packages.openaf.plugins.HTTPServer.oauthPeerThumbprint(req)) !== client.certificateThumbprint) return
        return { id: id, client: client }
      }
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
      try { return handler(client, fields, req) }
      catch(e) { return oauthError("temporarily_unavailable", 503) }
    })
    var tokenKey = value => String(encode.encodeToString(digest(value)))


    // Issue credentials only from the intersection of client and resource policies.
    var saveToken = (auth, resource, scopes, subject, confirmation, tokenType) => {
      var iat = Math.floor(now() / 1000)
      tokens.purge(iat)
      if (tokens.size() >= maximum) return
      var claims = { iss: issuer, sub: subject, aud: resources[resource].audience,
        iat: iat, exp: iat + ttl, jti: secret(), client_id: auth.id, scope: scopes.join(" ") }
      if (isDef(confirmation)) claims.cnf = confirmation
      var token = tokenFormat === "jwt" ? String(jose.Jwts.builder().header().type("at+jwt").keyId(signing.id).and()
        .claims(af.toJavaMap(claims)).signWith(signing.keyPair.getPrivate(), signingAlgorithm).compact()) : secret()
      tokens.save(tokenKey(token), Object.assign({ resource: resource, token_type: tokenType, clientGeneration: auth.client.generation }, claims))
      return { access_token: token, token_type: tokenType, expires_in: ttl, scope: claims.scope }
    }
    var expire = (map, time) => {
      var entries = map.values().iterator()
      while (entries.hasNext()) if (entries.next().expires <= time) entries.remove()
    }
    var redactFamily = family => {
      family.revoked = true
      family.access.forEach(key => tokens.remove(key))
      family.access = []
    }
    var saveRefresh = (grant, familyId, response, refresh) => {
      var time = now()
      var family = refreshFamilies.get(familyId)
      if (family === null) {
        family = { expires: time + 86400000, revoked: false, access: [] }
        refreshFamilies.put(familyId, family)
      }
      family.access = family.access.filter(key => {
        var record = tokens.load(key)
        return record !== null && record.exp * 1000 > time
      })
      family.access.push(tokenKey(response.access_token))
      refreshTokens.put(tokenKey(refresh), { grant: grant, familyId: familyId, used: false,
        expires: family.expires, activeUntil: Math.min(family.expires, time + 3600000) })
      response.refresh_token = refresh
    }
    var exchangeDelegated = (auth, fields) => {
      // Redeem a single-use code or rotate the family's current refresh credential under the issuer lock.
      var time = now(), isCode = fields.grant_type === "authorization_code"
      expire(codes, time)
      expire(refreshTokens, time)
      expire(refreshFamilies, time)
      var credential = isCode ? fields.code : fields.refresh_token
      if (!isString(credential) || !/^[\w-]{43}$/.test(credential)) return oauthError("invalid_grant")
      var key = tokenKey(credential)
      var record = (isCode ? codes : refreshTokens).get(key)
      if (record === null || record.grant.client !== auth.id || record.grant.generation !== auth.client.generation) return oauthError("invalid_grant")
      var grant = record.grant, familyId = isCode ? __ : record.familyId
      if (!isCode) {
        var family = refreshFamilies.get(familyId)
        if (family === null || family.revoked) return oauthError("invalid_grant")
        if (record.used) {
          redactFamily(family)
          return oauthError("invalid_grant")
        }
        if (record.activeUntil <= time) return oauthError("invalid_grant")
      }
      if (isCode && (fields.redirect_uri !== grant.redirect || !isString(fields.code_verifier) ||
          !/^[A-Za-z0-9._~-]{43,128}$/.test(fields.code_verifier) ||
          !java.security.MessageDigest.isEqual(secretBytes(grant.challenge),
            secretBytes(String(encode.encodeToString(digest(fields.code_verifier))))))) return oauthError("invalid_grant")
      if (isDef(fields.audience) || (isDef(fields.resource) && fields.resource !== grant.resource)) return oauthError("invalid_target")
      var scopes = isDef(fields.scope) ? scopeSet(fields.scope) : grant.scopes
      if (isUnDef(scopes) || !scopes.every(scope => grant.scopes.indexOf(scope) >= 0)) return oauthError("invalid_scope")
      var refresh = refreshEnabled && auth.client.allowRefresh && scopes.indexOf("offline_access") >= 0
      if (refresh && (refreshTokens.size() >= maximum || isCode && refreshFamilies.size() >= maximum)) {
        return oauthError("temporarily_unavailable", 503)
      }
      if (isCode) codes.remove(key)
      else record.used = true
      var response = saveToken(auth, grant.resource, scopes, grant.subject, __, "Bearer")
      if (isUnDef(response)) return oauthError("temporarily_unavailable", 503)
      if (refresh) saveRefresh(Object.assign({}, grant, { scopes: scopes }), familyId || secret(), response, secret())
      return reply(response, 200)
    }
    var issue = endpoint((auth, fields, req) => {
      if (grants.indexOf(fields.grant_type) < 0) return oauthError("unsupported_grant_type")
      if (auth.client.introspection) return oauthError("unauthorized_client")
      if (fields.grant_type !== "client_credentials") {
        if (!auth.client.redirects.length || isDef(auth.client.senderConstraint) || isDef(req.header.dpop)) return oauthError("unauthorized_client")
        return exchangeDelegated(auth, fields)
      }
      if (auth.client.method === "none") return oauthError("unauthorized_client")
      var resource = fields.resource, allowed = auth.client.resources[resource]
      if (isUnDef(allowed) || isDef(fields.audience)) return oauthError("invalid_target")
      var scopes = scopeSet(fields.scope || "")
      if (isUnDef(scopes) || !scopes.every(scope => allowed.indexOf(scope) >= 0)) return oauthError("invalid_scope")

      // Bind issuance to the registered client's required sender mechanism.
      var confirmation, tokenType = "Bearer"
      if (auth.client.senderConstraint === "dpop") {
        var proof = dpop.validate(req, req.header.dpop)
        if (isDef(proof.error)) return reply({ error: proof.error }, 400, { "DPoP-Nonce": dpop.nonce })
        confirmation = { jkt: proof.thumbprint }
        tokenType = "DPoP"
      } else if (auth.client.senderConstraint === "mtls") {
        var certificate = Packages.openaf.plugins.HTTPServer.oauthPeerThumbprint(req)
        if (certificate === null) return oauthError("invalid_client", 401)
        confirmation = { "x5t#S256": String(certificate) }
      } else if (isDef(req.header.dpop)) return oauthError("invalid_dpop_proof")

      var response = saveToken(auth, resource, scopes, "service:" + auth.id, confirmation, tokenType)
      return isUnDef(response) ? oauthError("temporarily_unavailable", 503) : reply(response, 200)
    })
    var htmlEscape = value => String(value).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";")
    var redirect = (grant, values) => {
      values.iss = issuer
      if (isDef(grant.state)) values.state = grant.state
      var location = grant.redirect + (grant.redirect.indexOf("?") >= 0 ? "&" : "?") + ow.obj.rest.writeQuery(values)
      return reply("", 303, { Location: location, "Referrer-Policy": "no-referrer" })
    }
    var identity = req => {
      var verified = options.identityProvider(req)
      if (!isMap(verified) || !identifier(verified.subject) || !identifier(verified.sessionId) || !isMap(verified.resources)) return
      return { subject: "user:" + verified.subject, session: tokenKey(verified.sessionId), resources: verified.resources }
    }
    var authorizationFields = ["client_id", "redirect_uri", "response_type", "resource", "state", "scope",
      "code_challenge", "code_challenge_method"]
    var allowedRequest = (fields, client) => isDef(client) && !client.disabled && !client.senderConstraint && !client.introspection &&
      client.redirects.indexOf(fields.redirect_uri) >= 0 && isString(fields.code_challenge) &&
      /^[\w-]{43}$/.test(fields.code_challenge) && fields.code_challenge_method === "S256" &&
      (!isDef(fields.state) || identifier(fields.state))
    var parPrefix = "urn:ietf:params:oauth:request_uri:"
    var pushAuthorization = endpoint((auth, fields) => {
      if (!allowedRequest(fields, auth.client) || fields.response_type !== "code" ||
          isDef(fields.request_uri) || isDef(fields.request)) return oauthError("invalid_request")
      var time = now()
      expire(pushedRequests, time)
      if (pushedRequests.size() >= maximum) return oauthError("temporarily_unavailable", 503)
      var handle = secret(), request = Object.create(null)
      authorizationFields.forEach(field => { if (isDef(fields[field])) request[field] = fields[field] })
      pushedRequests.put(tokenKey(handle), { fields: request, expires: time + 60000 })
      return reply({ request_uri: parPrefix + handle, expires_in: 60 }, 201)
    })
    var authorise = req => run(() => {
      // Build the consent transaction only after validating the registered redirect and PKCE parameters.
      var time = now()
      expire(authRequests, time)
      expire(codes, time)
      if (req.method === "GET") {
        var query = String(req.uri).indexOf("?")
        var fields = query >= 0 ? parseForm(req.uri.slice(query + 1)) : __
        if (isUnDef(fields)) return oauthError("invalid_request")
        if (isDef(fields.request_uri)) {
          if (!parEnabled || Object.keys(fields).length !== 2 || !isString(fields.request_uri) ||
              !fields.request_uri.startsWith(parPrefix) || !/^[\w-]{43}$/.test(fields.request_uri.substring(parPrefix.length))) {
            return oauthError("invalid_request")
          }
          expire(pushedRequests, time)
          var reference = tokenKey(fields.request_uri.substring(parPrefix.length))
          var pushed = pushedRequests.get(reference)
          if (pushed === null || fields.client_id !== pushed.fields.client_id) return oauthError("invalid_request")
          pushedRequests.remove(reference)
          fields = pushed.fields
        } else if (options.requirePAR === true || isDef(fields.request)) return oauthError("invalid_request")
        var client = clients[fields.client_id]
        if (!allowedRequest(fields, client)) return oauthError("invalid_request")
        var grant = { redirect: fields.redirect_uri, state: fields.state, client: fields.client_id,
          challenge: fields.code_challenge, resource: fields.resource, generation: client.generation }
        if (fields.response_type !== "code") return redirect(grant, { error: "unsupported_response_type" })
        var verified = identity(req)
        if (isUnDef(verified)) return reply({ error: "login_required" }, 401)
        var scopes = scopeSet(fields.scope || ""), allowed = client.resources[fields.resource]
        var userScopes = scopeSet(own(verified.resources, fields.resource) ? verified.resources[fields.resource] : __)
        if (isUnDef(allowed) || isUnDef(userScopes)) return redirect(grant, { error: "invalid_target" })
        if (isUnDef(scopes) || !scopes.every(scope => allowed.indexOf(scope) >= 0 && userScopes.indexOf(scope) >= 0)) {
          return redirect(grant, { error: "invalid_scope" })
        }
        if (authRequests.size() >= maximum) return oauthError("temporarily_unavailable", 503)
        var handle = secret()
        grant.scopes = scopes
        grant.subject = verified.subject
        authRequests.put(tokenKey(handle), { grant: grant, session: verified.session, expires: time + 300000 })
        return httpd.reply("<!doctype html><meta charset=utf-8><title>Authorize access</title><h1>Authorize access</h1>" +
          "<p>Client " + htmlEscape(grant.client) + " requests " + htmlEscape(scopes.join(", ")) + " for " +
          htmlEscape(grant.resource) + '.</p><form method="post" action="' + htmlEscape(path + "/authorize") +
          '"><input type="hidden" name="request" value="' + handle + '">' +
          '<button name="decision" value="allow">Allow</button> <button name="decision" value="deny">Deny</button></form>',
          200, "text/html; charset=utf-8", { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
            "Content-Security-Policy": "default-src 'none'; form-action 'self'; frame-ancestors 'none'" })
      }
      if (req.method !== "POST") return reply("", 405, { Allow: "GET, POST" })
      var fields = form(req)
      if (isUnDef(fields) || req.header.origin !== origin || !isString(fields.request) ||
          !/^[\w-]{43}$/.test(fields.request) || ["allow", "deny"].indexOf(fields.decision) < 0) return oauthError("invalid_request")
      var key = tokenKey(fields.request), record = authRequests.get(key), verified = identity(req)
      if (record === null || isUnDef(verified) || record.session !== verified.session ||
          record.grant.subject !== verified.subject || !own(clients, record.grant.client) ||
          clients[record.grant.client].disabled || clients[record.grant.client].generation !== record.grant.generation) {
        return oauthError("invalid_request")
      }
      authRequests.remove(key)
      if (fields.decision === "deny") return redirect(record.grant, { error: "access_denied" })
      var allowed = scopeSet(own(verified.resources, record.grant.resource) ? verified.resources[record.grant.resource] : __)
      if (isUnDef(allowed) || !record.grant.scopes.every(scope => allowed.indexOf(scope) >= 0)) {
        return redirect(record.grant, { error: "access_denied" })
      }
      if (codes.size() >= maximum) return oauthError("temporarily_unavailable", 503)
      var code = secret()
      codes.put(tokenKey(code), { grant: record.grant, expires: time + 60000 })
      return redirect(record.grant, { code: code })
    })
    var inspect = endpoint((auth, fields) => {
      if (!auth.client.introspection) return oauthError("unauthorized_client", 403)
      var record = isString(fields.token) ? tokens.load(tokenKey(fields.token)) : null
      if (record === null || record.exp <= Math.floor(now() / 1000) || !own(auth.client.resources, record.resource) ||
          !own(clients, record.client_id) || clients[record.client_id].disabled ||
          clients[record.client_id].generation !== record.clientGeneration) {
        return reply({ active: false }, 200)
      }
      var result = Object.assign({ active: true, token_type: "Bearer" }, record)
      delete result.resource
      delete result.clientGeneration
      return reply(result, 200)
    })
    var revoke = endpoint((auth, fields) => {
      if (!isString(fields.token) || !fields.token.length) return oauthError("invalid_request")
      var key = tokenKey(fields.token), record = tokens.load(key)
      if (record !== null && record.client_id === auth.id) tokens.remove(key)
      var refresh = refreshTokens.get(key)
      if (refresh !== null && refresh.grant.client === auth.id) {
        var family = refreshFamilies.get(refresh.familyId)
        if (family !== null) redactFamily(family)
      }
      return reply("", 200)
    })
    var register = req => run(() => {
      var header = req.header || {}
      var bearer = isString(header.authorization) && header.authorization.length <= 2048 ?
        /^Bearer ([A-Za-z0-9._~+\/-]+=*)$/i.exec(header.authorization) : null
      if (bearer === null || !java.security.MessageDigest.isEqual(digest(bearer[1]), registrationVerifier)) {
        return reply({ error: "invalid_token" }, 401, { "WWW-Authenticate": "Bearer" })
      }
      if (req.method !== "POST" || !isString(req.data) || req.data.length > 16384 ||
          !isString(header["content-type"]) || !/^application\/json(?: *;|$)/i.test(header["content-type"])) return oauthError("invalid_client_metadata")
      var metadata
      try { metadata = JSON.parse(req.data) } catch(e) { return oauthError("invalid_client_metadata") }
      if (!isMap(metadata) || Object.keys(metadata).some(key => ["redirect_uris", "token_endpoint_auth_method",
          "grant_types", "response_types", "client_name"].indexOf(key) < 0) ||
          metadata.token_endpoint_auth_method !== "none" ||
          (isDef(metadata.grant_types) && (!isArray(metadata.grant_types) || metadata.grant_types.join(" ") !== "authorization_code")) ||
          (isDef(metadata.response_types) && (!isArray(metadata.response_types) || metadata.response_types.join(" ") !== "code")) ||
          !isArray(metadata.redirect_uris) || metadata.redirect_uris.length < 1 || metadata.redirect_uris.length > 32 ||
          !metadata.redirect_uris.every(uri => identifier(uri))) return oauthError("invalid_client_metadata")
      if (!metadata.redirect_uris.every(uri => registration.allowRedirect(uri) === true)) return oauthError("invalid_redirect_uri")
      if (Object.keys(clients).length >= maxClients) return oauthError("temporarily_unavailable", 503)
      var id = secret()
      try {
        // Registration alone acquires no resource privileges.
        addClient(id, { resources: {}, redirectURIs: metadata.redirect_uris, tokenEndpointAuthMethod: "none" }, secret())
      } catch(e) { return oauthError("invalid_redirect_uri") }
      return reply({ client_id: id, redirect_uris: metadata.redirect_uris, token_endpoint_auth_method: "none",
        grant_types: ["authorization_code"], response_types: ["code"] }, 201)
    })
    var admin = fn => {
      if (isDef(options.storage) && options.storage.type !== "memory") throw new Error("Runtime client management requires the memory issuer profile")
      if (!lock.tryLock(5000, unit)) throw new Error("OAuth issuer busy")
      try {
        if (state.closed) throw new Error("OAuth issuer closed")
        return fn()
      } finally { lock.unlock() }
    }
    var methods = Array.from(new Set(Object.keys(clients).map(id => clients[id].method)))
    var discovery = { issuer: issuer, token_endpoint: resourceURL + "/token",
      introspection_endpoint: resourceURL + "/introspect", revocation_endpoint: resourceURL + "/revoke",
      grant_types_supported: grants.slice(), response_types_supported: interactive ? ["code"] : [], scopes_supported: Array.from(allScopes),
      token_endpoint_auth_methods_supported: isDef(registrationVerifier) ? Array.from(new Set(methods.concat("none"))) : methods }
    var metadata = req => {
      if (req.method !== "GET") return reply("", 405, { Allow: "GET" })
      if (state.closed) return oauthError("temporarily_unavailable", 503)
      var advertised = Object.assign({}, discovery)
      var activeMethods = Object.keys(clients).filter(id => !clients[id].disabled).map(id => clients[id].method)
      if (isDef(registrationVerifier)) activeMethods.push("none")
      advertised.token_endpoint_auth_methods_supported = Array.from(new Set(activeMethods))
      if (Object.keys(clients).some(id => !clients[id].disabled && clients[id].senderConstraint === "dpop")) {
        advertised.dpop_signing_alg_values_supported = dpop.algorithms.slice()
      }
      if (activeMethods.indexOf("private_key_jwt") >= 0) {
        advertised.token_endpoint_auth_signing_alg_values_supported = Array.from(new Set(Object.keys(clients)
          .filter(id => !clients[id].disabled && clients[id].method === "private_key_jwt").map(id => clients[id].assertionAlgorithm)))
      }
      return reply(advertised, 200)
    }
    var routes = Object.create(null)
    routes["/.well-known/oauth-authorization-server" + path] = metadata
    if (interactive) {
      discovery.authorization_endpoint = resourceURL + "/authorize"
      discovery.code_challenge_methods_supported = ["S256"]
      discovery.authorization_response_iss_parameter_supported = true
      routes[path + "/authorize"] = authorise
    }
    if (parEnabled) {
      discovery.pushed_authorization_request_endpoint = resourceURL + "/par"
      discovery.require_pushed_authorization_requests = options.requirePAR === true
      routes[path + "/par"] = pushAuthorization
    }
    if (isDef(registrationVerifier)) {
      discovery.registration_endpoint = resourceURL + "/register"
      routes[path + "/register"] = register
    }
    routes[path + "/token"] = issue
    routes[path + "/introspect"] = inspect
    routes[path + "/revoke"] = revoke
    if (publicKeys.length) {
      discovery.jwks_uri = resourceURL + "/jwks"
      routes[path + "/jwks"] = req => req.method === "GET" ?
        reply({ keys: publicKeys }, 200) : reply("", 405, { Allow: "GET" })
    }
    var routePaths = Object.keys(routes)
    return Object.freeze({
      mount: server => run(() => {
        if (state.mounted) throw new Error("OAuth issuer already mounted")
        if (String(server.getImpl()) !== "java") throw new Error("OAuth issuer requires the Java HTTP listener")
        // HTTP route reservation detects collisions under the server's route lock.
        var exact = Object.create(null)
        routePaths.forEach(route => {
          exact[route] = req => req.uri.split("?")[0] === route ? routes[route](req) : reply("", 404)
        })
        httpd.route(server, exact, httpd.getDefaultRoute(server), __, __, routePaths)
        state.mounted = true
        return true
      }),
      status: () => ({ issuer: issuer, mounted: state.mounted, closed: state.closed, tokenFormat: tokenFormat }),
      admin: Object.freeze({
        createClient: (id, policy) => admin(() => { addClient(id, policy, secret()); return { clientId: id } }),
        grantResource: (id, resource, grantedScopes) => admin(() => {
          var scopes = scopeSet(grantedScopes)
          if (!own(clients, id) || !own(resources, resource) || isUnDef(scopes) ||
              !scopes.every(scope => resources[resource].scopes.indexOf(scope) >= 0)) invalid("client resource policy")
          clients[id].generation = secret()
          clients[id].resources[resource] = scopes
        }),
        disableClient: id => admin(() => {
          if (!own(clients, id)) return false
          clients[id].disabled = true
          return true
        }),
        deleteClient: id => admin(() => delete clients[id]),
        rotateClientSecret: id => admin(() => {
          if (!own(clients, id) || !isDef(clients[id].verifier) || clients[id].disabled) invalid("client secret rotation")
          var fresh = secret()
          clients[id].verifier = digest(fresh)
          clients[id].generation = secret()
          return { clientId: id, clientSecret: fresh }
        })
      }),
      close: () => {
        lock.lock()
        try {
          if (state.closed) return
          state.closed = true
          try { tokens.close() } finally {
            assertions.clear()
            codes.clear()
            pushedRequests.clear()
            authRequests.clear()
            refreshTokens.clear()
            refreshFamilies.clear()
          }
        } finally { lock.unlock() }
      }
    })
  }
})()

# OAuth 2.0 resource servers

Use `ow.server.httpd.oauthResourceServer(options)` to protect OpenAF HTTP routes with access tokens issued by a trusted external authorization server. The same API works with REST, JSON-RPC, and MCP. It validates tokens and publishes protected resource metadata. Authorization, consent, client registration, PKCE, token issuance and refresh take place at the external provider and client.

| OpenAF API | Role |
| --- | --- |
| `ow.server.httpd.oauthResourceServer()` | Validate inbound access tokens, enforce scopes and describe the protected resource. |
| `ow.server.httpd.authOAuth()` | Sign users into an OpenAF web app and maintain browser sessions. |
| `ow.server.httpd.oauth2()` | Obtain outbound OAuth credentials with a loopback browser callback and optional encrypted token storage. |
| `$mcp()` with `auth.type: "oauth2"` | Discover an MCP server's authentication configuration and obtain outbound access tokens. See [MCP client OAuth](mcp-oauth.md). |

## Protect an HTTP route

```javascript
ow.loadServer()
var http = ow.server.httpd
var hs = http.start(17878, "127.0.0.1")
var oauth = http.oauthResourceServer({
  issuer: "https://id.example.org/realms/openaf",
  resource: "https://api.example.org/report",
  scopesSupported: ["reports:read"],
  requiredScopes: ["reports:read"]
})
var routes = {}
routes["/report"] = oauth.wrap((req, server, auth) => {
  if (req.method !== "GET") return http.reply("", 405, "text/plain", { Allow: "GET" })
  return http.reply({ report: "ready", subject: auth.subject }, 200, "application/json", { "Cache-Control": "no-store" })
})
routes[oauth.metadataPath()] = oauth.metadataHandler
http.route(hs, routes, __, __, __, ["/report", oauth.metadataPath()])
addOnOpenAFShutdown(oauth.close)
ow.server.daemon()
```

Terminate HTTPS at the ingress and forward both `/report` and `/.well-known/oauth-protected-resource/report` to this listener. Set `resource` to the canonical public URL. For a resource with a different internal mount, route the metadata handler at the internal path that the ingress forwards. The service uses the configured identifier and ignores request host and forwarding headers for OAuth trust.

For JSON-RPC, use an equivalent route configured for the public RPC URL:

```javascript
routes["/rpc"] = oauth.wrap((req, server, auth) =>
  http.replyJSONRPC(server, req, { describe: () => ({ principal: auth.principal }) }),
  ["rpc:describe"])
```

Use a separate instance and a distinct audience for each logical protected resource. Register the corresponding metadata handler on the same origin. OAuth-aware clients can follow the `resource_metadata` challenge or retrieve the path-specific RFC 9728 URI directly. If a global HTTP pre-router implements its own authentication, exempt the public metadata route.

## API

| Member | Contract |
| --- | --- |
| `authenticate(request)` | Checks the `Authorization` header and returns `{ ok: true, context }` or `{ ok: false, error }`. Header keys are case-insensitive. Supply the HTTP request's `params` so conflicting `access_token` query or form input can be rejected. |
| `authorize(context, scopes)` | Rechecks expiry and requires all global and supplied scopes. Use the context returned by the same live instance. Returns `{ ok: true }` or `{ ok: false, error }`. |
| `challenge(error, scopes)` | Produces the HTTPd reply map for a failed authentication or authorization. Combines the supplied and global scopes in the challenge. |
| `normalizeScopes(scopes)` | Validates and de-duplicates a list or space-delimited scope string for configuration. |
| `metadata()`, `metadataURI()`, `metadataPath()` | Describe the protected resource and derive the RFC 9728 URL and path. |
| `metadataHandler(request)` | Serves public metadata on GET and HEAD. Mount separately from the protected handler. |
| `wrap(handler, scopes)` | Authenticates and authorizes before calling `handler(request, httpd, context)`. The callback receives a copy with credential headers removed. |
| `stats()` | Snapshots instance counters for authentication, authorization, JWKS and introspection cache activity, and total introspection time in milliseconds. Use these counters from trusted operational code. |
| `invalidate()`, `close()` | Clear cached keys and introspection results. Close also cancels outbound calls and rejects future requests. Operations already in progress may finish before invalidation takes effect. |

Contexts contain `authenticated`, `method`, `issuer`, `subject`, `principal`, `audience`, `scopes`, `expiresAt` (epoch milliseconds) and `claims`. `principal` is a stable SHA-256 identifier of the exact issuer and subject. Configure a provider that issues a stable `sub` for service accounts if you use machine credentials. Treat the context as sensitive and expose only the application fields callers need. The original credential is absent from the context.

| Condition | HTTP status | Bearer challenge |
| --- | --- | --- |
| Missing Authorization | 401 | Metadata URI and configured required scopes |
| Invalid or expired token | 401 | `invalid_token`, metadata URI and required scopes |
| Insufficient scopes | 403 | `insufficient_scope`, metadata URI and all scopes needed for the operation |
| Malformed bearer header or conflicting `access_token` parameter | 400 | `invalid_request` |
| Provider or validation infrastructure unavailable | 503 | Retry according to application policy |

Replies to failed authentication use `Cache-Control: no-store`. Use the same policy for user-specific responses. Cache inspection APIs and claim samples belong on trusted administrative paths.

## Configuration

| Option | Default and behavior |
| --- | --- |
| `issuer` | Required exact trusted issuer URL, including any tenant path or trailing slash. |
| `resource` | Required public HTTP resource identifier. HTTPS is required in production. The scheme and authority are used to construct metadata URLs. |
| `audience` | Defaults to `resource`. Override with the provider's identifier for this same resource. Accepts a single expected value. A token can contain an array of audiences. |
| `validation` | `jwt` or `introspection`. Each instance uses the selected mode. |
| `discovery` | `true`. Tries RFC 8414 followed by OIDC well-known URLs on HTTP 404 or 405. A fetched document must identify the exact configured issuer. |
| `metadataURL` | Optional explicit authorization-server metadata URL. Applies when discovery is used to find the validator endpoint. |
| `jwksURI`, `introspectionURL` | Optional explicit validator endpoint for the selected mode. Supplying it bypasses discovery. Required when `discovery: false`. |
| `discoveredEndpointOrigins` | Trusted HTTPS origins in addition to the issuer's origin, for discovered validator URLs. Include the port when it is nondefault. Explicit endpoints are trusted configuration. |
| `scopesSupported`, `requiredScopes` | Empty. The former is advertised, the latter enforced. Accept arrays or space-delimited strings. Scopes are case-sensitive and use exact matching. |
| `algorithms` | `["RS256"]`. Also accepts explicit RS384, RS512, PS256, PS384, PS512, ES256, ES384, ES512, ML-DSA-44, ML-DSA-65 and ML-DSA-87. |
| `jwtProfile` | `rfc9068`, `keycloak`, `typed`, `entra-v2-delegated` or `entra-v2-app`. See token rules below. |
| `accessTokenClaim`, `accessTokenValue` | Required for `typed`. A named signed claim and exact string value reserved for access tokens by the provider. |
| `scopeClaim` | `scope`. Exact name of the claim that supplies permissions. Values can be arrays or space-delimited strings. |
| `claimAllowlist` | Empty. Exposes named scalar claims or arrays of scalars. |
| `clockSkew` | 30 seconds for JWTs, range 0–300. Introspection expiration has zero grace so cache entries never outlive token expiry. |
| `allowLoopbackHTTP` | `false`. Development exception for `127.0.0.1`, `::1` and `localhost` only. |
| `timeoutMs` | 3000 per outbound HTTP call and for waiting on a refresh lock, range 50–30000. Discovery can make multiple calls. |
| `maxResponseBytes` | 262144 decompressed bytes per provider response, range 1024–4194304. |
| `maxTokenBytes` | 16384, range 256–65536. |
| `jwksCacheTTL` | 300000 ms, range 100–86400000. Also bounds discovered introspection endpoint reuse. |
| `maxJwksKeys` | 64, range 1–256. Oversized JWKS documents fail closed. |
| `refreshCooldownMs` | 3000 ms, range 100–60000. Bounds refresh attempts triggered by unknown keys or provider failures. |
| `introspectionCacheTTL` | 0 ms, range 0–3600000. A positive value enables bounded LRU caching. |
| `introspectionCacheMax` | 256, range 1–10000. |
| `maxIntrospectionRequests` | 16 in flight per instance, range 1–128. Extra requests fail closed with HTTP 503. |
| `introspectionAuthMethod` | `client_secret_basic`; explicitly select `client_secret_post` if required by the provider. |
| `clientId`, `clientIdEnv` | Supply one client ID or environment variable name in introspection mode. |
| `clientSecretEnv`, `clientSecretSec` | Required alternative secret references in introspection mode. The former names an environment variable. The latter is a file-backed `$sec` reference with `repo`, `key`, and optional `bucket`, `file`, `mainSecret` and `lockSecret` options. The entry must contain a string. |

### JWT and JWKS rules

The default RFC 9068 profile requires explicit `at+jwt` or `application/at+jwt` typing, exact issuer and audience, and the `sub`, `exp`, `iat`, `jti` and `client_id` claims. It also checks `nbf` when present. The explicit Keycloak profile accepts a JOSE type of `JWT` or `at+jwt` with the signed Keycloak `typ: "Bearer"` claim. The `typed` profile accepts the same JOSE types and requires the configured signed access-token discriminator. Ordinary ID-token claims such as `sub`, `aud` or a username cannot provide reliable separation. Configure the authorization server to emit the discriminator exclusively on access tokens.

The Entra v2 profiles require a tenant-specific issuer URL ending in the tenant
GUID and `/v2.0`, the API application's GUID audience, RS256, and the matching
signed `tid`. The delegated profile requires a nonempty `scp`; the app profile
requires `idtyp: "app"` and nonempty `roles`. The profiles derive authorization
from `scp` and `roles` respectively. The signing key's issuer must match the
configured issuer exactly or match after substituting the configured tenant into
a `{tenantid}` key-issuer template. These profiles require separate instances
for delegated and application tokens and use tenant-specific discovery.
[Microsoft Entra token validation](https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens)

[RFC 9964](jwt-ml-dsa.md) requires an AKP public JWK with a matching `alg` and raw `pub`. Configure `algorithms` explicitly. A JWK containing `priv` cannot be used for verification.

Every JWT needs a bounded `kid` and a permitted asymmetric algorithm. RSA public keys must have a modulus of 2048–8192 bits and EC keys must match the algorithm's curve. EdDSA is deferred. If multiple allowed algorithms could use a key, set its JWK `alg` explicitly. Duplicate compatible key IDs and conflicting key algorithm bindings invalidate the new key set. Embedded token keys, token-supplied key URLs, compression and critical extensions are rejected. Tokens containing a confirmation key (`cnf`) are rejected because bearer validation does not establish proof of possession.

Public keys are cached per resource server and its trust policy. A recognized key in a fresh cache needs no outbound call. An unknown key can trigger a single coalesced refresh after the cooldown. The new key set replaces the old one as a unit. Rotate to a new `kid`, publish the new key before issuing tokens, and keep old keys during the provider's planned overlap. After expiry the server requires a successful refresh. Fresh trusted keys may still verify during a provider outage. JWT revocation takes effect when the token expires or its key is removed and the replacement set is loaded.

### Introspection rules

The credential is sent only to the configured or trusted discovered endpoint over verified TLS (apart from the explicit development exception). That endpoint must provide boolean `active: true`, a matching `aud`, a stable `sub` and a future `exp`. When the response includes `iss`, it must match. When it omits `iss`, the endpoint's trusted configuration supplies the issuer. `token_type`, when present, must be Bearer. The provider must restrict its results to access tokens for this resource. The endpoint must report sender binding when it can introspect sender-constrained credentials so the resource server can reject them.

Positive cache entries contain a digest and verified context. Expiration is bounded by the token's expiry and the configured TTL. Enabling the cache delays recognition of revocation for up to that TTL. Failure results are never cached as successful authentication. JWT errors never trigger introspection.

## Operational guidance

Use HTTPS in production and explicitly configure the resource, issuer and any cross-origin validator endpoint. Discovery follows no redirects and never uses an unverified claim or JWT header to choose a network location. Use explicit endpoints with private identity services and allow the relevant destinations in network policy. A configured trusted issuer may live on a private network. Keep the listener private behind a TLS terminator when it serves HTTP, forward Authorization unchanged, and avoid logging credentials at the proxy.

If a newly rotated key produces 401, check the exact issuer, audience, allowed algorithm, provider `kid` and discovery URL. Allow the unknown-key cooldown to elapse. A 503 indicates the validator could not obtain a trustworthy response. Check HTTPS trust, provider reachability, key or response limits and the introspection client credentials. For 403, inspect the scope challenge and compare the token's provider-issued permissions with the required scopes.

The implementation covers resource-server behavior from RFC 6750, RFC 7517, RFC 7519, RFC 7662, RFC 8414, RFC 8725, RFC 9068 and RFC 9728. RFC 6749, RFC 8707 and RFC 9700 also guide the boundary with the OAuth client and authorization server. The implementation uses the selected parts of the [MCP 2026-07-28 authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization). Provider configuration and client features determine which login flows interoperate.

## DPoP for a single protected route

To require ES256 DPoP proofs, configure the resource server with
`senderConstraint: { mode: "required", methods: ["dpop"] }`. Use
`mode: "optional"` to also accept ordinary bearer tokens. The verifier
checks the configured public resource URL, the request method, access-token
hash, key thumbprint and proof freshness. Set `internalPath` when a trusted
reverse proxy maps that public resource to a different fixed internal path.
The configuration accepts simple exact paths. Query strings are excluded
from proof matching. To accept an ML-DSA proof, set e.g.
`senderConstraint.dpopAlgorithms: ["ML-DSA-44"]`. See [header limits](jwt-ml-dsa.md#dpop-and-size-limits).

The default replay store lives in the resource process and requires a
server-generated nonce. Configure a shared adapter implementing atomic
`claim(namespace, key, expiresAt)` for a multi-instance deployment.
Use the same public resource configuration on each replica.

A PostgreSQL-backed replay adapter is available as
`ow.server.oauth.postgresReplayStore({ url, user, passwordEnv, maxEntries })`.
Each verifier connects to the same database and uses the same canonical public
resource URL. Supply the adapter as `senderConstraint.replayStore` and close it
when the application shuts down. Deploy the database with verified TLS and
permissions to create and maintain the replay table and index.

For certificate-bound tokens, use `senderConstraint: { mode: "required",
methods: ["mtls"] }`. Start the Java HTTPS listener with its dedicated mTLS
profile as the ninth argument to `ow.server.httpd.start`. The profile declares
`trustStore` and `trustStorePasswordEnv`. In oJob-common the `httpdStart`
shortcut accepts the same map as `tlsProfile`. The listener obtains the
certificate from its authenticated TLS session. Use direct TLS or TCP
passthrough to that listener.

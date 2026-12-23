# OAuth for REST clients

Use `$rest()` to acquire and renew OAuth 2.0 bearer tokens for a service account.

```javascript
var reports = $rest({
  throwExceptions: true,
  auth: {
    type: "oauth2",
    issuer: "https://id.example.org/realms/services",
    clientId: "service-a",
    clientSecretEnv: "SERVICE_A_SECRET",
    tokenEndpointAuthMethod: "client_secret_basic",
    scope: "reports:read",
    resource: "https://api.example.org/reports"
  }
})
var result = reports.get("https://api.example.org/reports")
```

OpenAF discovers the token endpoint from the configured issuer. You can provide
`tokenURL` explicitly. Discovered token endpoints must share the configured
issuer's origin. If you also omit the issuer, OpenAF looks for protected resource
metadata and accepts a single issuer on the resource origin. Configure the issuer
explicitly for a resource served on a different origin.

Call `ow.loadServer()` and create an `ow.server.oauth.client(options)` to
control the client lifecycle explicitly. Pass the instance as `$rest({ auth:
client })` to reuse its in-memory credential across REST callers.
`getAuthStatus()` reports local credential status. `clearAuth()` discards the
cached credential so the next call acquires a fresh one. `close()` releases the
client. Use a separate client for each logical resource and credential profile.

The default grant is `client_credentials`. The client obtains a fresh access
token when it renews. To authenticate with a signing key, configure
`tokenEndpointAuthMethod: "private_key_jwt"`, a Java `privateKey`, its
`keyId`, and the exact `issuer`. OpenAF uses the issuer as the assertion's
sole audience. Providers that require the token endpoint as the audience need
a different authentication method. Set `algorithm` to `ML-DSA-44`, `ML-DSA-65` or
`ML-DSA-87` with a [capable JCA provider](jwt-ml-dsa.md#runtime-and-provider).
The authorization server must explicitly support this algorithm.

For a browser login with explicit endpoints, set
`grantType: "authorization_code"`, `authURL`, `tokenURL`, a registered
loopback `redirectURI` and `interactive: true`. The existing loopback helper
handles PKCE and optional encrypted `tokenStore` configuration.

The OAuth client checks the final request URL after REST hooks. With a configured
resource, it confines credentials to that origin and path and its descendants.
Without a configured resource, it binds to the first target. Authenticated calls
disable automatic redirects and request retries. Use HTTPS for services.
`allowLoopbackHTTP: true` explicitly permits plain HTTP to loopback for local
development.

For a machine client whose issuer supports ES256 DPoP, add
`senderConstraint: { type: "dpop" }`. OpenAF generates an ephemeral key and
uses it for both token and resource proofs. Supply a Java ES256 `keyPair` in
that map to reuse a managed key. A resource nonce challenge updates the client
for its next request. The application decides whether the original operation
can be repeated. For [RFC 9964 proofs](jwt-ml-dsa.md#dpop-and-size-limits), select
`senderConstraint.algorithm` independently and use a matching key pair. Both servers
must accept the chosen proof algorithm.

For client credentials, an optional `tokenStore: { type: "sec", profile: "…" }`
stores bearer credentials for an explicitly configured resource. A custom store
supplies `withLock`, `load`, `save` and `clear`. Use a profile specific to the
deployment and keep the profile stable across cooperating processes.

Set `tlsProfile: "x25519mlkem768"` on a machine client to require TLS 1.3
hybrid key exchange for discovery, token acquisition and resource calls. The TLS
profile uses SunJSSE and the JVM trust store. The peer must support
`X25519MLKEM768`. ML-DSA assertion signing and hybrid TLS are configured
independently.

For direct mutual TLS, use `senderConstraint: { type: "mtls", keyStore,
keyStorePasswordEnv, trustStore, trustStorePasswordEnv }`. The two stores use
PKCS12 and the identity keystore contains one private-key entry. The default
token endpoint authentication method for this profile is `tls_client_auth`.
Use a separate client when rotating the certificate.

To preserve a DPoP key across restarts, set `senderConstraint.keyStore` to
`{ type: "sec", profile: "…" }` and configure the exact issuer and resource.

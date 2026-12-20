# OpenAF machine-to-machine authorization server

Use `ow.server.oauth.authorizationServer(options)` to issue short-lived access
tokens to pre-registered machine clients. The issuer provides authorization
server metadata, token issuance, introspection and revocation. Select
`tokenFormat: "jwt"` and supply a signing key pair and key ID to issue
typed JWT access tokens and publish JWKS. RS256 remains the default. See
[ML-DSA configuration and rotation](jwt-ml-dsa.md#oauth-configuration) for RFC 9964
signing keys, per-client assertion algorithms, DPoP and public overlap keys.

For a local demonstration, set `REPORTS_CLIENT_SECRET` and
`REPORTS_VERIFIER_SECRET` to separate generated secrets. Start the server with
this script.

```javascript
ow.loadServer()
var issuer = "http://127.0.0.1:17880"
var resource = "https://api.example.org/reports"
var server = ow.server.oauth.authorizationServer({
  issuer: issuer,
  allowLoopbackHTTP: true,
  resources: { [resource]: { scopes: ["reports:read"] } },
  clients: {
    reports: {
      clientSecretEnv: "REPORTS_CLIENT_SECRET",
      resources: { [resource]: ["reports:read"] }
    },
    verifier: {
      clientSecretEnv: "REPORTS_VERIFIER_SECRET",
      introspection: true,
      resources: { [resource]: [] }
    }
  }
})
var listener = ow.server.httpd.start(17880, "127.0.0.1", __, __, __, __, 30000, "java")
server.mount(listener)
addOnOpenAFShutdown(server.close)
ow.server.daemon()
```

With the same machine secret in the client process, request a token for the
registered resource.

```javascript
ow.loadServer()
var client = ow.server.oauth.client({
  issuer: "http://127.0.0.1:17880",
  resource: "https://api.example.org/reports",
  clientId: "reports",
  clientSecretEnv: "REPORTS_CLIENT_SECRET",
  tokenEndpointAuthMethod: "client_secret_basic",
  scope: "reports:read",
  allowLoopbackHTTP: true
})
var status
try {
  client.authenticate()
  status = client.getAuthStatus()
} finally {
  client.close()
}
print(status)
```

Configure the resource server with `validation: "introspection"`, the
issuer's introspection endpoint, its own client credentials and the required
scopes. Introspection identities can only inspect tokens for their assigned
resources. A machine client can revoke its own credentials. For JWT access
tokens, online validation reflects revocation and offline validation relies on
the token's expiration.

The example uses `client_credentials`, configured clients, and an in-memory
token store on one Java HTTP listener. Restarting this example clears online
token state. Use HTTPS for a deployed issuer. In oJob-common, include
`oJobOAuth.yaml` and supply the issuer map to the `oauthServerStart` shortcut
as its `oauth` argument.

For single-process access-token persistence, set `storage: { type: "h2", file:
"/private/path/tokens" }`. Give one running issuer exclusive ownership of the
database and back up the file under the same issuer configuration. Supply
the same signing key across restarts when using JWTs.

To enable interactive consent, add `authorization_code` to `grants` and
supply an application identity callback. The callback receives the issuer
request and returns a verified `{ subject, sessionId, resources }` or an
undefined value if the requester has no authenticated session. The application
authenticates the session before returning a subject or permissions.
Register the client's exact redirect URIs and use S256 PKCE. With the memory
store, enable `refresh_token` and set `allowRefresh: true` on clients that can
request `offline_access`. Refresh credentials rotate and replay revokes the
family's online access tokens. Restart clears memory-backed consent and refresh
state.

Select `senderConstraint: "dpop"` or `"mtls"` on a machine client registration
to bind tokens at issuance. A registered mutual TLS client supplies its
certificate thumbprint and uses a direct, client-authenticated Java HTTPS
listener.

Set `par: true` to enable `/par`, or `requirePAR: true` to require the
pushed request flow. The issuer binds each short-lived request URI to its
client and accepts it once. Dynamic registration is disabled by default.
To enable the public-client registration profile, configure
`registration.initialAccessTokenEnv` and an `allowRedirect(uri)` policy.
Registering a client does not grant resource access. Use the issuer's local
`admin.grantResource` operation to provision its allowed scopes.

The in-memory issuer's `admin` handle can create and disable clients,
remove them, change resource grants and rotate client secrets. Keep this
handle in trusted application code and keep newly generated secrets out of
logs. A deployment that uses HTTPS with oJob can configure a keystore and
`passwordEnv`. Add a `tlsProfile` for direct mutual TLS.

# OpenAF machine-to-machine authorization server

Use `ow.server.oauth.authorizationServer(options)` to issue short-lived access
tokens to pre-registered machine clients. The issuer provides authorization
server metadata, token issuance, introspection and revocation. Select
`tokenFormat: "jwt"` and supply an RSA signing key pair and key ID to issue
typed JWT access tokens and publish JWKS.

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

This issuer profile supports `client_credentials`, configured clients, and an
in-memory token store on one Java HTTP listener. Restarting clears online token
state. Use HTTPS for a deployed issuer. In oJob-common, include
`oJobOAuth.yaml` and supply the issuer map to the `oauthServerStart` shortcut
as its `oauth` argument.

# ow.server.oauth

[Home](../../../index.md) / [All APIs](../../../all-apis.md) / [ow](../../index.md) / [ow.server](../index.md) / [ow.server.oauth](index.md)

<a id="api-ow-server-oauth-authorizationserver-d4cbcba0"></a>

## ow.server.oauth.authorizationServer

### ow.server.oauth.authorizationServer(options) : Object

Creates an OAuth issuer. For JWT access tokens set `tokenFormat: "jwt"` and supply `signingKey`
with `id`, `keyPair` and `algorithm` (RS256 by default). For RFC 9964, configure ML-DSA-44,
ML-DSA-65 or ML-DSA-87 separately for signing, client assertions and `dpopAlgorithms`.
Use `verificationKeys` for public overlap keys during rotation.

Sources:

- js/owrap.server.oauth.as.js:106

<a id="api-ow-server-oauth-client-4c04ea08"></a>

## ow.server.oauth.client

### ow.server.oauth.client(options) : Object

Creates an OAuth client for a configured issuer or token endpoint.
For `private_key_jwt`, configure `algorithm`, `keyId` and `privateKey`. Set `senderConstraint.algorithm`
independently for DPoP. Both support ML-DSA-44, ML-DSA-65 and ML-DSA-87 with a capable JCA provider.

Sources:

- js/owrap.server.oauth.js:399


# ow.server.jwt

[Home](../../../index.md) / [All APIs](../../../all-apis.md) / [ow](../../index.md) / [ow.server](../index.md) / [ow.server.jwt](index.md)

<a id="api-ow-server-jwt-decode-32257ef9"></a>

## ow.server.jwt.decode

### ow.server.jwt.decode(aToken) : Map

Tries to decode the JWT aToken provided.

Sources:

- js/owrap.server.js:6276

<a id="api-ow-server-jwt-fromjwk-d385afed"></a>

## ow.server.jwt.fromJWK

### ow.server.jwt.fromJWK(jwk, includePrivate) : JavaObject

Imports a public RFC 9964 AKP JWK. Set `includePrivate` to true to require a matching seed and return a Java KeyPair.

Sources:

- js/owrap.server.js:6130

<a id="api-ow-server-jwt-genkey-038400cc"></a>

## ow.server.jwt.genKey

### ow.server.jwt.genKey(aAlgorithm) : JavaObject

Generates an HMAC key (HS256 by default, HS384 or HS512) or a Java KeyPair for ES256/384/512,
RS256/384/512, PS256/384/512 or RFC 9964 ML-DSA-44, ML-DSA-65 and ML-DSA-87.
Use `.getPrivate()` to sign and `.getPublic()` to verify. ML-DSA requires a capable JCA provider.

Sources:

- js/owrap.server.js:6149

<a id="api-ow-server-jwt-sign-01fc276a"></a>

## ow.server.jwt.sign

### ow.server.jwt.sign(aKey, aData) : String

Signs a JWT using `aKey` (either a string or java.security.Key) returning the corresponding encoded JWT. To
add specific claims use `aData` map where you can add custom headers and/or custom claims or used the standard fields.
Expected keys for `aData`:

- `algorithm` (optional JWS identifier, ML-DSA is inferred from the private key)
- `audience` (String)
- `claims` (Map)
- `expiration` (Date)
- `headers` (Map)
- `issuer` (String)
- `id` (String)
- `issuedAt` (Date)
- `issuer` (String)
- `notBefore` (Date)
- `subject` (String)

Sources:

- js/owrap.server.js:6209

<a id="api-ow-server-jwt-tojwk-497e665f"></a>

## ow.server.jwt.toJWK

### ow.server.jwt.toJWK(key) : Map

Exports an ML-DSA public key as an RFC 9964 AKP JWK. Pass a Java KeyPair only for private export including the seed.

Sources:

- js/owrap.server.js:6111

<a id="api-ow-server-jwt-verify-ba4a1f75"></a>

## ow.server.jwt.verify

### ow.server.jwt.verify(aSecret1, aToken) : Map

Verifies the JWT provided with aToken using aSecret1 (key (either a string or java.security.Key)). Returns the converted json headers and claims. ML-DSA verification is pinned to the public key parameter set. If any verification fails it will throw a JavaException.

Sources:

- js/owrap.server.js:6177


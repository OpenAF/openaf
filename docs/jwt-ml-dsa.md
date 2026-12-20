# ML-DSA signatures for JWTs and OAuth

OpenAF supports the three pure ML-DSA JWS algorithms in [RFC 9964](https://www.rfc-editor.org/rfc/rfc9964.html).
They use an empty context. HashML-DSA and legacy Dilithium identifiers are unsupported.
Enabling signatures leaves TLS settings unchanged. Each signing key, verifier and DPoP policy is configured independently.

## Runtime and provider

This checkout targets Java 21 or newer. Use Java 25 or a Java 21 build with the ML-DSA backport.
OpenAF asks JCA for the exact parameter set. A working configuration needs the corresponding
`KeyPairGenerator`, `KeyFactory` and `Signature` services for generation, import and signing or verification.
A missing service or mismatched key raises an error. No algorithm is substituted.

A registered Bouncy Castle provider can supply missing services. For example, put the separately obtained
`bcprov-jdk18on` JAR on the application class path and, if needed, register it once at process startup
with `java.security.Security.addProvider(new Packages.org.bouncycastle.jce.provider.BouncyCastleProvider())`.
Appending it preserves existing provider precedence. OpenAF does not install providers or bundle BC.
Use a provider version with pure ML-DSA and RFC 9881 seed support. The standalone adapter and JJWT
tests passed with BC 1.87 on Temurin 8, 11, 17, 21 and 25. Native services also passed on the tested
17.0.21.1, 21.0.13.1 and 25.0.4.1 builds. Java 8–17 results cover the Java adapter only.

## Keys and JWTs

```javascript
ow.loadServer()
var jwt = ow.server.jwt
var id = "ML-DSA-65"
var pair = jwt.genKey(id)
var publicJwk = jwt.toJWK(pair.getPublic())
var token = jwt.sign(pair.getPrivate(), {
  algorithm: id, subject: "service-a", headers: { kid: "service-a-1" },
  expiration: new Date(now() + 60000)
})
var verified = jwt.verify(jwt.fromJWK(publicJwk), token)
```

Omit `algorithm` to infer ML-DSA from the key. `genKey()` still defaults to HS256.
Verification uses the trusted key's parameter set. `decode()` alone does not authenticate a token.
For signed maps use `ow.obj.sign(pair.getPrivate(), map)` and `ow.obj.signVerify(pair.getPublic(), map)`.
Set `OJOB_SIGNATURE_KEY` to the trusted Java public key and `OJOB_SIGNATURE_STRICT = true`
before loading signed oJob definitions.

Public JWKs contain `kty: "AKP"`, the exact `alg`, and the unpadded base64url raw public key in `pub`.
**Passing the whole pair to `jwt.toJWK(pair)` exports a secret.** Its `priv` member contains a
32-byte seed. Keep private JWKs in secret storage. Import one with `jwt.fromJWK(privateJwk, true)`.
OpenAF checks that the derived private key matches the supplied public key. An expanded private key
alone cannot be exported as a JWK. Key conversion requires exportable [RFC 9881](https://www.rfc-editor.org/rfc/rfc9881.html)
encodings supported by the provider.

## OAuth configuration

The example uses separate keys for the issuer, the machine's client assertion and the DPoP proof.
Provision the private keys in their respective processes and distribute only the public keys.
Use stable keys across restarts. The following example constructs the options together to show the bindings.

```javascript
ow.loadServer()
var issuer = "https://id.example.org/issuer", resource = "https://api.example.org/reports"
var alg = "ML-DSA-65", proof = "ML-DSA-44"
var signing = ow.server.jwt.genKey(alg), assertion = ow.server.jwt.genKey(alg)
var as = ow.server.oauth.authorizationServer({
  issuer: issuer, tokenFormat: "jwt",
  signingKey: { id: "issuer-1", algorithm: alg, keyPair: signing },
  dpopAlgorithms: [proof],
  resources: { [resource]: { scopes: ["read"] } },
  clients: {
    reports: {
      tokenEndpointAuthMethod: "private_key_jwt", algorithm: alg,
      keyId: "client-1", publicKey: assertion.getPublic(),
      senderConstraint: "dpop", resources: { [resource]: ["read"] }
    }
  }
})
var client = ow.server.oauth.client({
  issuer: issuer, resource: resource, scope: "read", clientId: "reports",
  tokenEndpointAuthMethod: "private_key_jwt", algorithm: alg,
  keyId: "client-1", privateKey: assertion.getPrivate(),
  senderConstraint: { type: "dpop", algorithm: proof }
})
var rs = ow.server.httpd.oauthResourceServer({
  issuer: issuer, resource: resource, algorithms: [alg], requiredScopes: ["read"],
  senderConstraint: { mode: "required", methods: ["dpop"], dpopAlgorithms: [proof] }
})
```

Mount the [issuer](oauth-authorization-server.md) on the Java listener, protect the exact
[resource route](oauth-resource-server.md) with `rs.wrap`, and use the [client](oauth-client.md)
through `$rest({ auth: client })`. Close all three objects on shutdown.
For bearer tokens omit the three `senderConstraint` entries and the issuer's `dpopAlgorithms`.
The issuer defaults to opaque access tokens. Its JWT signing and assertion policies default to RS256.
The resource server accepts RS256 by default. Entra profiles retain their RS256 restriction.

For rotation, prepublish the next public key under a new ID with the issuer option
`verificationKeys: [{ id: "issuer-2", algorithm: alg, publicKey: next.getPublic() }]`.
Allow time for JWKS caches to refresh. Deploy the new signing key, moving the previous public key
to `verificationKeys` until its tokens have expired. Then remove it. Each deployment accepts
one active signing pair and up to 63 extra public keys. Rotation is configuration-based.

## DPoP and size limits

[RFC 9449 sections 4.2 and 4.3](https://www.rfc-editor.org/rfc/rfc9449.html#section-4.2)
allow registered asymmetric JWS algorithms accepted by local policy. For ML-DSA, the protected
header carries a public AKP JWK. The SHA-256 thumbprint covers `alg`, `kty` and `pub` in that order.
The proof uses the existing method, URI, freshness, nonce, replay and access-token hash checks.
ES256 remains the default. Select ML-DSA only when both servers accept the algorithm and AKP headers.
JJWT 0.13 does not parse AKP natively. OpenAF uses JJWT's JSON hooks for the embedded proof key
and registers the signature algorithm on each relevant parser. Other JJWT applications need their own AKP support.

| Algorithm | Raw public key bytes | Signature bytes | Compact signature characters |
| --- | ---: | ---: | ---: |
| ML-DSA-44 | 1,312 | 2,420 | 3,227 |
| ML-DSA-65 | 1,952 | 3,309 | 4,412 |
| ML-DSA-87 | 2,592 | 4,627 | 6,170 |

The issuer keeps its 8,192-character assertion and 16,384-character form limits.
Keep issuer URLs, IDs and scopes short enough to fit. Resource defaults remain 16 KiB per token,
4,096 encoded header characters, 64 JWKS keys and 256 KiB per fetched document.
Only ML-DSA-enabled DPoP policies admit proofs up to 16 KiB. ES256 proofs retain the 4 KiB cap.
An ML-DSA-87 proof alone can exceed 11 KiB. Check both individual field and total request limits
at every proxy and listener, including Authorization and DPoP together. Prefer the Java listener.
NanoHTTPD's default 8 KiB request buffer may be insufficient. If required, set `__flags.HTTPD_BUFSIZE`
before starting NanoHTTPD and account for its process-wide effect. No HTTP defaults change automatically.

## Regression checks

Run the OpenAF jobs from `tests/` with `OPENAF_REQUIRE_MLDSA=true` to require all parameter sets.
The standalone check uses [RFC 9964 Appendix A.1](https://www.rfc-editor.org/rfc/rfc9964.html#appendix-A.1)
JWK and JWS values with line wrapping removed. From the repository root, compile once and select the target JRE.

```sh
classes=$(mktemp -d)
javac --release 8 -cp 'lib/*' -d "$classes" src/openaf/oauth/MLDSA*.java src/openaf/oauth/AkpProof.java tests/java/MLDSATest.java
java -cp "$classes:lib/*" MLDSATest native tests/java/rfc9964.json
java -cp "$classes:lib/*:$BC_JAR" MLDSATest bc tests/java/rfc9964.json
```

Use `absent` in place of `native` only when testing a runtime expected to lack ML-DSA.
It fails if key generation unexpectedly succeeds.

For an independent two-way signature check with an ML-DSA-capable OpenSSL, run
`python3 tests/ml-dsa-openssl.py openaf.jar`. This creates temporary PEM keys and
checks the compact signing input with both OpenSSL and the built JAR.

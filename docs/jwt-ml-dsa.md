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

### Sizing the listener

Use the Java listener for the built-in authorization server. For a dedicated resource listener,
start with **32 KiB** for the measured requests below. Budget for your largest claims, scopes,
public URL, cookies, tracing fields and headers added by intermediaries. Size each hop separately.
A 16 KiB token and a 16 KiB proof together need more than 32 KiB once framing is included.
Use 64 KiB only if measurements justify the additional memory per connection and the upstream
field limits allow it. Keep unrelated listeners at their existing limits.

```javascript
ow.loadServer()
// The ninth argument is the optional Java OAuth TLS profile.
var hs = ow.server.httpd.start(8080, "127.0.0.1", __, __, __, __, 30000, "nwu2", __, 32768)
```

The optional last argument `maxHeaderBytes` accepts integers from 1 through 1,048,576.
Set it when creating a dedicated listener. Reusing an existing port with an explicit limit fails.
For `nwu` and `nwu2`, omission snapshots `__flags.HTTPD_BUFSIZE` (8,192 by default) at startup.
Later starts cannot resize existing listeners. Direct Java callers can still set the Nano
default with `setBufSize` before construction. The limit includes the request line, field lines
and final blank line. The delimiter can end on the last allowed byte. A full unterminated
head gets 431 and connection close. Partial EOF gets 400 and close. A timeout closes the socket.
Neither case reaches the route. Clients can see a reset after the response if input remains unread.

### Java listener and premature EOF

The JDK HTTP server can dispatch an HTTP/1.1 request when the client closes its send
stream before the final blank line. In loopback tests on Java 21, 25 and 27, EOF during
the last field value or just after its CRLF reached the handler over both HTTP and HTTPS.
With TLS the client sometimes received no response even though the handler ran.

The JDK parses the request before invoking a filter or OpenAF handler. For a bodyless GET,
the complete and truncated requests exposed identical fields and an empty body.
`maxHeaderBytes` checks the normalized request line and fields after parsing. It cannot
recover the original delimiters or raise JDK limits. A body read, timeout or TLS alone
cannot establish that the header block was complete.

- Keep the Java authorization server private. Bind to loopback for a local proxy or
  restrict the backend port to trusted ingress hosts. Prevent direct client access.
- Terminate HTTP at an ingress that rejects incomplete requests before forwarding.
  TCP passthrough leaves HTTP parsing to the backend. For direct client-certificate
  authentication, preserve end-to-end TLS and account for this limitation separately.
  Never substitute a forwarded certificate header for the authenticated TLS session.
- For resource routes that must accept HTTP/1.1 directly, use `nwu` or `nwu2` with
  an appropriate listener limit. The built-in authorization server requires Java.
- Reject repeated Authorization and DPoP fields at ingress. Preserve one complete value
  per field. A proxy that selects only the first or last copy hides duplicates from the application.

[RFC 9449 section 4.3](https://www.rfc-editor.org/rfc/rfc9449.html#section-4.3) requires a single proof.

### Measured transport sizes

Bytes from the loopback transport test on JDK 27 with a five-digit port. The field columns
include the name, separator and CRLF. The GET total includes the request line, Host,
Authorization, DPoP, Connection and terminating blank line. The POST proof column is the
compact value alone. The assertion is inside the encoded form body.

| Token / assertion / proof | Assertion | Form | POST proof | Authorization | DPoP | GET total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| ML-DSA-44 throughout | 3,511 | 3,713 | 5,887 | 3,649 | 5,965 | 9,681 |
| ML-DSA-65 throughout | 4,696 | 4,898 | 8,210 | 4,834 | 8,288 | 13,189 |
| ML-DSA-87 throughout | 6,454 | 6,656 | 11,105 | 6,592 | 11,183 | 17,842 |
| RS256 / ML-DSA-65 / ML-DSA-87 | 4,696 | 4,898 | 11,105 | 759 | 11,183 | 12,009 |
| ML-DSA-87 / ML-DSA-44 / ES256 | 3,511 | 3,713 | 522 | 6,592 | 600 | 7,259 |
| Opaque / ML-DSA-87 / ML-DSA-87 | 6,454 | 6,656 | 11,105 | 58 | 11,183 | 11,308 |

All three same-algorithm GETs exceed the Nano default. Even the ML-DSA-65 POST proof
alone exceeds it. Changing to an opaque access token leaves proof size essentially unchanged.
The 64-key ML-DSA-87 JWKS fixture measured 224,581 bytes. Keep application limits independent
of listener sizing. Test rotation overlap and long identifiers against your actual documents.
Never retry with a weaker algorithm or an unbound token after rejection.

### NGINX and Envoy

Run `tests/mldsa-proxy/run.sh` from the checkout after building. It requires Bash, Docker,
OpenSSL with `-addext` and the rebuilt JAR. The script runs a Java 25 fixture and two independent
resource validators on shared container loopback. It publishes no ports. It verifies TLS,
the actual HTTP/1.1 and HTTP/2 versions, duplicate rejection, a 401 nonce challenge,
a successful retry, cross-listener replay rejection, a fresh proof and a wrong public target.
For each proxy, the suite also sends raw HTTP/1.1 over TLS to a separate `/framing` route
backed by an unmodified Java listener. It ends the stream after the last field value,
after CR, after CRLF and after CRLF followed by CR. A closed connection or a 4xx response
is acceptable only if the Java callback count stays unchanged. Complete requests before
and after the four probes must each increment the count once. These delimiter checks
apply to HTTP/1.1. HTTP/2 uses binary framing.

The fixture shares an atomic in-memory replay map within one process. It cannot verify
a production distributed store.

The [NGINX example](../tests/mldsa-proxy/nginx.conf) uses `large_client_header_buffers 4 16k`.
Each field must fit one buffer. The [Envoy example](../tests/mldsa-proxy/envoy.yaml) sets
`max_request_headers_kb: 32`. Both terminate TLS and forward HTTP/1.1, rewriting
`https://public.test:8443/reports` to `/internal`. Set `resource` to the canonical public URL
and `senderConstraint.internalPath` to the private route. Never derive the trusted target from
client-supplied forwarding headers. Preserve Authorization, DPoP, WWW-Authenticate and DPoP-Nonce.
Disable credential logging, caching of challenges and automatic retries of signed requests.
The replica selector and test certificate are for the isolated fixture only.

### AWS ALB and WAF validation procedure

1. Use a staging HTTPS listener with HTTP/2 enabled, forwarding to private HTTP/1.1 targets.
   Use a forward action for these routes. [ALB native JWT validation](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/listener-verify-jwt.html)
   supports RS256 only. Keep JWT or introspection validation, algorithm allowlists, proof binding
   and replay checks in OpenAF. Set the public resource URL explicitly, including nonstandard ports.
2. Check [fixed ALB quotas](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-limits.html).
   The request line and **each field** have separate 16 K caps. The entire request header has a
   **64 K** cap. Compression on the client connection is no substitute for budgeting decoded fields.
   Include the scheme and field overhead. A token at the application cap may already be too large.
3. Review [WAF oversize handling](https://docs.aws.amazon.com/waf/latest/developerguide/waf-oversize-request-components.html).
   All-header inspection sees up to 8,192 bytes or 200 headers, whichever comes first.
   Single-header inspection can inspect a named field in full without those aggregate restrictions.
   ALB body inspection defaults to 8 KiB. Check the web ACL's configured body inspection size separately.
   Stage rules in Count mode with synthetic markers before and after the inspection boundary.
   Check rules using Continue, Match or No match against their actual action. A blanket oversize
   block can deny valid proofs. Partial inspection cannot establish authentication. Redact credentials
   in logs, samples and traces.
4. Force HTTP/1.1 and HTTP/2 separately with curl `--http1.1` and `--http2`, checking
   `%{http_version}` each time. Use fresh short-lived staging credentials in private header files.
   Exercise token POST and protected GET with each parameter set. Capture response status, field
   lengths, target ID and WAF rule outcome. Confirm the nonce and challenge survive both hops.
   Re-sign with that nonce and a new `jti`. Require success only for the public `htu` without query
   or fragment, correct method, key and access-token hash. Test a wrong target, wrong hash and
   duplicate fields. Require denial without protected-handler execution.
5. Direct the same signed GET to replica A then B using staging target groups and an unchanged
   public URL. Use a [shared atomic replay store](oauth-resource-server.md) and verify that B
   rejects the consumed proof but accepts a fresh one. Isolate replay from node-specific nonce
   mismatches by checking store claims. With a shared store, nonce enforcement can be tested
   separately on a single target. Test simultaneous delivery for exactly one success and store
   outage for denial. Stickiness alone cannot enforce replay protection.
6. Vary harmless padding around 16 K per field and 64 K total, keeping each other limit clear.
   Test the smaller listener limit separately. Correlate ALB access logs, WAF counts and target
   counters to locate rejection. An ingress rejection may have a different status or reset
   the stream before OpenAF can send 431. Confirm no partial dispatch, then remove test routes
   and temporary credentials.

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

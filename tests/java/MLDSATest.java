import com.google.gson.Gson;
import io.jsonwebtoken.*;
import openaf.oauth.*;

import java.io.FileReader;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.Base64;

/** Standalone JJWT checks, also runnable on pre-21 JREs. See docs/jwt-ml-dsa.md. */
public class MLDSATest {
    private static class Vector {
        String kid, alg, pub, priv, jws;
    }

    private static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        if ("bc".equals(args[0])) {
            Security.insertProviderAt((Provider) Class.forName("org.bouncycastle.jce.provider.BouncyCastleProvider")
                .getDeclaredConstructor().newInstance(), 1);
        }

        // RFC 9964 Appendix A.1, copied without display line breaks.
        try (FileReader file = new FileReader(args[1])) {
            Vector[] cases = new Gson().fromJson(file, Vector[].class);
            check(cases.length == 3);
            for (Vector v : cases) {
                MLDSA alg = MLDSA.forId(v.alg);
                if ("absent".equals(args[0])) {
                    try {
                        alg.keyPair().build();
                        throw new AssertionError("Unexpected provider");
                    } catch (IllegalStateException expected) {
                        check(expected.getCause() instanceof NoSuchAlgorithmException);
                    }
                    continue;
                }

                // Verify published JWS bytes and the corresponding seed/public pair.
                alg.requireVerifier();
                alg.checkCompact(v.jws);
                KeyPair pair = alg.decodePair(v.pub, v.priv);
                check(v.pub.equals(alg.encodePublic(pair.getPublic())));
                check(v.priv.equals(alg.encodeSeed(pair.getPrivate())));
                JwtParserBuilder parser = Jwts.parser().verifyWith(pair.getPublic());
                parser.sig().clear().add(alg).and();
                check(v.kid.equals(parser.build().parseSignedContent(v.jws).getHeader().getKeyId()));

                // Independently verify JJWT output and the AKP thumbprint.
                String canonical = new Gson().toJson(alg.publicJwk(pair.getPublic()));
                check(v.kid.equals(Base64.getUrlEncoder().withoutPadding().encodeToString(
                    MessageDigest.getInstance("SHA-256").digest(canonical.getBytes(StandardCharsets.US_ASCII)))));
                JwtBuilder builder = Jwts.builder().header().type("dpop+jwt").and().id("test");
                AkpProof.attach(builder, alg, pair.getPublic());
                String proof = builder.signWith(pair.getPrivate(), alg).compact();
                String[] parts = proof.split("\\.");
                Signature signature = Signature.getInstance(v.alg);
                signature.initVerify(pair.getPublic());
                signature.update((parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII));
                check(signature.verify(Base64.getUrlDecoder().decode(parts[2])));
                AkpProof.configure(parser, alg, pair.getPublic());
                check("test".equals(parser.build().parseSignedClaims(proof).getPayload().getId()));

                // Test freshly generated keys and reject cross-pair imports.
                KeyPair fresh = alg.keyPair().random(new SecureRandom()).build();
                alg.decodePair(alg.encodePublic(fresh.getPublic()), alg.encodeSeed(fresh.getPrivate()));
                try {
                    alg.decodePair(v.pub, alg.encodeSeed(fresh.getPrivate()));
                    throw new AssertionError("Mismatched key accepted");
                } catch (InvalidKeyException expected) {
                    check(expected.getMessage().contains("Mismatched"));
                }
                System.out.println(v.alg + " passed " + signature.getProvider());
            }
        }
        System.out.println(System.getProperty("java.version") + " passed " + args[0]);
    }
}

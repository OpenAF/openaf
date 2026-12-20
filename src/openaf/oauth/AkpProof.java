package openaf.oauth;

import io.jsonwebtoken.Header;
import io.jsonwebtoken.JwtBuilder;
import io.jsonwebtoken.JwtParserBuilder;
import io.jsonwebtoken.gson.io.GsonDeserializer;
import io.jsonwebtoken.gson.io.GsonSerializer;

import java.io.Reader;
import java.io.OutputStream;
import java.security.PublicKey;
import java.util.LinkedHashMap;
import java.util.Map;

/** Bridge AKP protected headers until JJWT's built-in JWK converter recognizes RFC 9964. */
public final class AkpProof {
    private AkpProof() {
    }

    public static void attach(JwtBuilder builder, MLDSA algorithm, PublicKey key) {
        Map<String, Object> jwk = algorithm.publicJwk(key);

        // Serialize the public key into the protected bytes before JJWT signs them.
        builder.json(new GsonSerializer<Map<String, ?>>() {
            @Override
            protected void doSerialize(Map<String, ?> value, OutputStream output) {
                if (value instanceof Header) {
                    Map<String, Object> header = new LinkedHashMap<>(value);
                    header.put("jwk", jwk);
                    value = header;
                }
                super.doSerialize(value, output);
            }
        });
    }

    public static void configure(JwtParserBuilder builder, MLDSA algorithm, PublicKey key) {
        String pub = algorithm.encodePublic(key);
        // Only for a single DPoP parse. JJWT verifies the original compact signing input.
        builder.json(new GsonDeserializer<Map<String, ?>>() {
            private boolean header = true;

            @Override
            protected Map<String, ?> doDeserialize(Reader reader) {
                Map<String, ?> value = super.doDeserialize(reader);
                if (header) {
                    header = false;
                    Object embedded = value.remove("jwk");
                    if (!(embedded instanceof Map)) throw new IllegalArgumentException("Expected AKP proof key");
                    Map<?, ?> jwk = (Map<?, ?>) embedded;
                    if (!"AKP".equals(jwk.get("kty")) || !algorithm.getId().equals(jwk.get("alg"))
                            || !pub.equals(jwk.get("pub")) || jwk.containsKey("priv")) {
                        throw new IllegalArgumentException("Mismatched AKP proof key");
                    }
                }
                return value;
            }
        });
    }
}

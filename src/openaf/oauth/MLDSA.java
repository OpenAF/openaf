package openaf.oauth;

import io.jsonwebtoken.security.KeyPairBuilder;
import io.jsonwebtoken.security.SecureRequest;
import io.jsonwebtoken.security.SignatureAlgorithm;
import io.jsonwebtoken.security.SignatureException;
import io.jsonwebtoken.security.VerifySecureDigestRequest;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.InvalidKeyException;
import java.security.InvalidParameterException;
import java.security.Key;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.Provider;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.spec.AlgorithmParameterSpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

/** RFC 9964 pure ML-DSA with the default empty context, using installed JCA providers. */
public class MLDSA implements SignatureAlgorithm {
    private static final MLDSA ML44 = new MLDSA(44, 17, 1312, 2560, 2420);
    private static final MLDSA ML87 = new MLDSA(87, 19, 2592, 4896, 4627);
    private static final Base64.Encoder URL = Base64.getUrlEncoder().withoutPadding();
    private final String id;
    private final int publicSize;
    private final int signatureSize;
    private final byte[] spki;
    private final byte[] seed;
    private final byte[] both;
    private final int expandedSize;

    MLDSA(int level, int oid, int publicSize, int expandedSize, int signatureSize) {
        this.id = "ML-DSA-" + level;
        this.publicSize = publicSize;
        this.expandedSize = expandedSize;
        this.signatureSize = signatureSize;

        // RFC 9881 DER prefixes. AlgorithmIdentifier has absent parameters and a fixed NIST OID.
        byte[] alg = {48, 11, 6, 9, 96, (byte) 134, 72, 1, 101, 3, 4, 3, (byte) oid};
        spki = ByteBuffer.allocate(22).putShort((short) 0x3082).putShort((short) (publicSize + 18))
            .put(alg).putShort((short) 0x0382).putShort((short) (publicSize + 1)).put((byte) 0).array();
        seed = ByteBuffer.allocate(22).put(new byte[]{48, 52, 2, 1, 0}).put(alg).putInt(0x04228020).array();

        // Some providers export PKCS#8 with both the seed and expanded key.
        both = ByteBuffer.allocate(30).putShort((short) 0x3082).putShort((short) (expandedSize + 62))
            .put(new byte[]{2, 1, 0}).put(alg).putShort((short) 0x0482).putShort((short) (expandedSize + 42))
            .putShort((short) 0x3082).putShort((short) (expandedSize + 38)).putShort((short) 0x0420).array();
    }

    public static MLDSA forId(String id) {
        if (ML44.id.equals(id)) return ML44;
        if ("ML-DSA-65".equals(id)) return MLDSA65.INSTANCE;
        if (ML87.id.equals(id)) return ML87;
        throw new IllegalArgumentException("Unsupported ML-DSA algorithm");
    }

    @Override
    public String getId() {
        return id;
    }

    public void requireVerifier() throws GeneralSecurityException {
        Signature.getInstance(id);
        KeyFactory.getInstance(id);
    }

    // SUN reports the family name for all parameter sets. Bind the exact OID before signing.
    public static MLDSA forKey(Key key) {
        String name = key.getAlgorithm();
        if (!"ML-DSA".equals(name)) return name.startsWith("ML-DSA-") ? forId(name) : null;
        byte[] encoded = key.getEncoded();
        for (MLDSA alg : new MLDSA[]{ML44, MLDSA65.INSTANCE, ML87}) {
            if (key instanceof PublicKey ? matches(encoded, alg.spki, alg.publicSize)
                    : matches(encoded, alg.seed, 32) || matches(encoded, alg.both, alg.expandedSize + 36)) return alg;
        }
        throw new IllegalArgumentException("Unknown ML-DSA key parameters");
    }

    public void checkKey(Key key) {
        if (forKey(key) != this) throw new IllegalArgumentException("Expected a " + id + " key");
    }

    @Override
    public KeyPairBuilder keyPair() {
        return new KeyPairBuilder() {
            private Provider provider;
            private SecureRandom random;

            public KeyPairBuilder provider(Provider value) {
                provider = value;
                return this;
            }

            public KeyPairBuilder random(SecureRandom value) {
                random = value;
                return this;
            }

            public KeyPair build() {
                try {
                    KeyPairGenerator generator = provider == null ? KeyPairGenerator.getInstance(id)
                        : KeyPairGenerator.getInstance(id, provider);
                    if (random != null) initialize(generator, random);
                    KeyPair pair = generator.generateKeyPair();
                    checkKey(pair.getPrivate());
                    checkKey(pair.getPublic());
                    return pair;
                } catch (GeneralSecurityException e) {
                    throw new IllegalStateException(id + " key generation unavailable", e);
                }
            }
        };
    }

    // Parameter-specific SUN generators use -1. BC requires its named spec even on Java 8.
    private void initialize(KeyPairGenerator generator, SecureRandom random) throws GeneralSecurityException {
        try {
            generator.initialize(-1, random);
        } catch (InvalidParameterException e) {
            if (!"BC".equals(generator.getProvider().getName())) throw e;
            try {
                Class<?> spec = generator.getProvider().getClass().getClassLoader()
                    .loadClass("org.bouncycastle.jcajce.spec.MLDSAParameterSpec");
                generator.initialize((AlgorithmParameterSpec) spec.getMethod("fromName", String.class).invoke(null, id), random);
            } catch (ReflectiveOperationException ex) {
                throw new GeneralSecurityException("Unavailable BC parameter set " + id, ex);
            }
        }
    }

    private static boolean matches(byte[] encoded, byte[] prefix, int size) {
        return encoded != null && encoded.length == prefix.length + size
            && Arrays.equals(prefix, Arrays.copyOf(encoded, prefix.length));
    }

    private static byte[] wrap(byte[] prefix, String value, int size) {
        if (value == null || value.length() != (size * 8 + 5) / 6) throw new IllegalArgumentException("Invalid AKP size");
        byte[] raw = Base64.getUrlDecoder().decode(value);
        if (raw.length != size || !URL.encodeToString(raw).equals(value)) throw new IllegalArgumentException("Invalid AKP encoding");
        return ByteBuffer.allocate(prefix.length + size).put(prefix).put(raw).array();
    }

    // Keep RFC 9964 section 6 member order for JWK thumbprints.
    public Map<String, Object> publicJwk(PublicKey key) {
        Map<String, Object> jwk = new LinkedHashMap<>();
        jwk.put("alg", id);
        jwk.put("kty", "AKP");
        jwk.put("pub", encodePublic(key));
        return jwk;
    }

    public String encodePublic(PublicKey key) {
        byte[] encoded = key.getEncoded();
        if (!matches(encoded, spki, publicSize)) throw new IllegalArgumentException("Invalid " + id + " public key");
        return URL.encodeToString(Arrays.copyOfRange(encoded, spki.length, encoded.length));
    }

    public String encodeSeed(PrivateKey key) {
        byte[] encoded = key.getEncoded();
        int offset;
        if (matches(encoded, seed, 32)) offset = seed.length;
        else if (matches(encoded, both, expandedSize + 36)) offset = both.length;
        else throw new IllegalArgumentException("No exportable " + id + " seed");
        return URL.encodeToString(Arrays.copyOfRange(encoded, offset, offset + 32));
    }

    public PublicKey decodePublic(String pub) throws GeneralSecurityException {
        return KeyFactory.getInstance(id).generatePublic(new X509EncodedKeySpec(wrap(spki, pub, publicSize)));
    }

    public KeyPair decodePair(String pub, String priv) throws GeneralSecurityException {
        PublicKey key = decodePublic(pub);
        PrivateKey secret = KeyFactory.getInstance(id).generatePrivate(new PKCS8EncodedKeySpec(wrap(seed, priv, 32)));
        KeyPair pair = new KeyPair(key, secret);
        checkPair(pair);
        return pair;
    }

    // Validate the binding without relying on provider-specific public-key derivation APIs.
    public void checkPair(KeyPair pair) throws GeneralSecurityException {
        checkKey(pair.getPrivate());
        checkKey(pair.getPublic());
        Signature proof = Signature.getInstance(id);
        proof.initSign(pair.getPrivate());
        proof.update(spki);
        byte[] signed = proof.sign();
        proof.initVerify(pair.getPublic());
        proof.update(spki);
        if (!proof.verify(signed)) throw new InvalidKeyException("Mismatched " + id + " key pair");
    }

    // JJWT decoders can accept padding or alternate spellings of the last base64url byte.
    public void checkCompact(String token) {
        int start = token.lastIndexOf('.') + 1;
        if (start == 0 || token.length() - start != (signatureSize * 8 + 5) / 6) {
            throw new SignatureException("Invalid " + id + " signature size");
        }
        String encoded = token.substring(start);
        if (!URL.encodeToString(Base64.getUrlDecoder().decode(encoded)).equals(encoded)) {
            throw new SignatureException("Invalid " + id + " signature encoding");
        }
    }

    private Signature signature(Provider provider) throws GeneralSecurityException {
        return provider == null ? Signature.getInstance(id) : Signature.getInstance(id, provider);
    }

    @Override
    public byte[] digest(SecureRequest<InputStream, PrivateKey> request) {
        try {
            checkKey(request.getKey());
            Signature signature = signature(request.getProvider());
            signature.initSign(request.getKey(), request.getSecureRandom());
            update(signature, request.getPayload());
            byte[] result = signature.sign();
            if (result.length != signatureSize) throw new SignatureException("Invalid " + id + " signature size");
            return result;
        } catch (GeneralSecurityException | IOException e) {
            throw new SignatureException(id + " signing failed", e);
        }
    }

    @Override
    public boolean verify(VerifySecureDigestRequest<PublicKey> request) {
        try {
            if (request.getDigest().length != signatureSize) return false;
            checkKey(request.getKey());
            Signature signature = signature(request.getProvider());
            signature.initVerify(request.getKey());
            update(signature, request.getPayload());
            return signature.verify(request.getDigest());
        } catch (GeneralSecurityException | IOException e) {
            throw new SignatureException(id + " verification failed", e);
        }
    }

    private static void update(Signature signature, InputStream input) throws GeneralSecurityException, IOException {
        byte[] buffer = new byte[4096];
        int count;
        while ((count = input.read(buffer)) != -1) signature.update(buffer, 0, count);
    }
}

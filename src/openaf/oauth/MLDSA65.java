package openaf.oauth;

import io.jsonwebtoken.security.KeyPairBuilder;
import io.jsonwebtoken.security.SecureRequest;
import io.jsonwebtoken.security.SignatureAlgorithm;
import io.jsonwebtoken.security.SignatureException;
import io.jsonwebtoken.security.VerifySecureDigestRequest;

import java.io.IOException;
import java.io.InputStream;
import java.security.GeneralSecurityException;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;

/** Adapts the RFC 9964 ML-DSA-65 JWS algorithm to a JCA provider. */
public final class MLDSA65 implements SignatureAlgorithm {
    public static final MLDSA65 INSTANCE = new MLDSA65();

    private MLDSA65() {
    }

    @Override
    public String getId() {
        return "ML-DSA-65";
    }

    @Override
    public KeyPairBuilder keyPair() {
        throw new UnsupportedOperationException("Supply an ML-DSA-65 key from a JCA key provider");
    }

    @Override
    public byte[] digest(SecureRequest<InputStream, PrivateKey> request) {
        try {
            // Use pure ML-DSA with the provider's default empty context.
            Signature signature = request.getProvider() == null
                ? Signature.getInstance(getId())
                : Signature.getInstance(getId(), request.getProvider());
            signature.initSign(request.getKey(), request.getSecureRandom());
            update(signature, request.getPayload());
            return signature.sign();
        } catch (GeneralSecurityException | IOException e) {
            throw new SignatureException("ML-DSA-65 signing failed", e);
        }
    }

    @Override
    public boolean verify(VerifySecureDigestRequest<PublicKey> request) {
        try {
            Signature signature = request.getProvider() == null
                ? Signature.getInstance(getId())
                : Signature.getInstance(getId(), request.getProvider());
            signature.initVerify(request.getKey());
            update(signature, request.getPayload());
            return signature.verify(request.getDigest());
        } catch (GeneralSecurityException | IOException e) {
            throw new SignatureException("ML-DSA-65 verification failed", e);
        }
    }

    private static void update(Signature signature, InputStream input) throws GeneralSecurityException, IOException {
        byte[] buffer = new byte[4096];
        int count;
        while ((count = input.read(buffer)) != -1) {
            signature.update(buffer, 0, count);
        }
    }
}

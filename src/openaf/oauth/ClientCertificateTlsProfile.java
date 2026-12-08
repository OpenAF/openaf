package openaf.oauth;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.TrustManagerFactory;
import javax.net.ssl.X509TrustManager;

/** Isolates an OAuth client certificate and TLS trust configuration. */
public final class ClientCertificateTlsProfile {
    private final X509TrustManager trustManager;
    private final SSLSocketFactory sockets;

    public ClientCertificateTlsProfile(String file, String password, String trustFile, String trustPassword)
            throws GeneralSecurityException, IOException {
        KeyStore keys = loadPkcs12(file, password);
        List<String> keyEntries = new ArrayList<>();
        for (String alias : Collections.list(keys.aliases())) {
            if (keys.isKeyEntry(alias)) keyEntries.add(alias);
        }
        // One client identity per TLS context avoids ambiguous certificate selection.
        if (keyEntries.size() != 1 || keys.getCertificate(keyEntries.get(0)) == null) {
            throw new GeneralSecurityException("The OAuth TLS profile requires one client certificate");
        }
        KeyManagerFactory managers = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        managers.init(keys, password.toCharArray());
        TrustManager[] trust = trustManagers(trustFile, trustPassword);
        if (trust.length != 1 || !(trust[0] instanceof X509TrustManager)) {
            throw new GeneralSecurityException("No X.509 trust manager available");
        }
        trustManager = (X509TrustManager) trust[0];
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(managers.getKeyManagers(), trust, null);
        sockets = context.getSocketFactory();
    }

    public static TrustManager[] trustManagers(String file, String password) throws GeneralSecurityException, IOException {
        TrustManagerFactory factory = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        factory.init(file == null ? null : loadPkcs12(file, password));
        return factory.getTrustManagers();
    }

    private static KeyStore loadPkcs12(String file, String password) throws GeneralSecurityException, IOException {
        KeyStore keys = KeyStore.getInstance("PKCS12");
        try (InputStream input = Files.newInputStream(Path.of(file))) {
            keys.load(input, password.toCharArray());
        }
        return keys;
    }

    public X509TrustManager getTrustManager() {
        return trustManager;
    }

    public SSLSocketFactory getSocketFactory() {
        return sockets;
    }
}

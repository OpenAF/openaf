package openaf.oauth;

import java.io.IOException;
import java.net.InetAddress;
import java.net.Socket;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.TrustManagerFactory;
import javax.net.ssl.X509TrustManager;

/** Isolates an RFC 10024 TLS profile from the JVM-wide TLS defaults. */
public final class HybridTlsProfile extends SSLSocketFactory {
    private static final String GROUP = "X25519MLKEM768";

    private final X509TrustManager trustManager;
    private final SSLSocketFactory delegate;

    public HybridTlsProfile() throws GeneralSecurityException, IOException {
        // Use the VM's trusted roots and give the profile its own TLS session cache.
        TrustManagerFactory factory = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        factory.init((KeyStore) null);
        TrustManager[] managers = factory.getTrustManagers();
        if (managers.length != 1 || !(managers[0] instanceof X509TrustManager)) {
            throw new GeneralSecurityException("No default X.509 trust manager available");
        }
        trustManager = (X509TrustManager) managers[0];
        SSLContext context = SSLContext.getInstance("TLSv1.3", "SunJSSE");
        context.init(null, managers, null);
        delegate = context.getSocketFactory();

        try (Socket probe = createSocket()) {
            // Validate that the provider accepts the per-socket configuration.
        }
    }

    public SSLSocketFactory getSocketFactory() {
        return this;
    }

    public X509TrustManager getTrustManager() {
        return trustManager;
    }

    private Socket configure(Socket socket) throws IOException {
        try {
            SSLSocket ssl = (SSLSocket) socket;
            SSLParameters parameters = ssl.getSSLParameters();
            parameters.setProtocols(new String[] { "TLSv1.3" });
            parameters.setNamedGroups(new String[] { GROUP });
            parameters.setEndpointIdentificationAlgorithm("HTTPS");
            ssl.setSSLParameters(parameters);
            return ssl;
        } catch (RuntimeException e) {
            socket.close();
            throw new IOException("Hybrid TLS socket configuration failed", e);
        }
    }

    @Override
    public String[] getDefaultCipherSuites() {
        return delegate.getDefaultCipherSuites();
    }

    @Override
    public String[] getSupportedCipherSuites() {
        return delegate.getSupportedCipherSuites();
    }

    @Override
    public Socket createSocket() throws IOException {
        return configure(delegate.createSocket());
    }

    @Override
    public Socket createSocket(Socket socket, String host, int port, boolean autoClose) throws IOException {
        return configure(delegate.createSocket(socket, host, port, autoClose));
    }

    @Override
    public Socket createSocket(String host, int port) throws IOException {
        return configure(delegate.createSocket(host, port));
    }

    @Override
    public Socket createSocket(String host, int port, InetAddress localAddress, int localPort) throws IOException {
        return configure(delegate.createSocket(host, port, localAddress, localPort));
    }

    @Override
    public Socket createSocket(InetAddress host, int port) throws IOException {
        return configure(delegate.createSocket(host, port));
    }

    @Override
    public Socket createSocket(InetAddress host, int port, InetAddress localAddress, int localPort) throws IOException {
        return configure(delegate.createSocket(host, port, localAddress, localPort));
    }
}

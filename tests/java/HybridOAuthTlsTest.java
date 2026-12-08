import java.io.InputStream;
import java.net.InetAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLException;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLServerSocket;
import javax.net.ssl.SSLSocket;
import openaf.oauth.HybridTlsProfile;

/** Run with a local PKCS12 localhost key and a trust store containing its certificate. */
public class HybridOAuthTlsTest {
    private static void exchange(SSLContext context, HybridTlsProfile profile, String group, boolean expected)
            throws Exception {
        try (SSLServerSocket listener = (SSLServerSocket) context.getServerSocketFactory()
                .createServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
            // Restrict the peer to a single group so the handshake proves the selected policy.
            SSLParameters parameters = listener.getSSLParameters();
            parameters.setNamedGroups(new String[] { group });
            parameters.setProtocols(new String[] { "TLSv1.3" });
            listener.setSSLParameters(parameters);
            listener.setSoTimeout(5000);

            FutureTask<Boolean> peer = new FutureTask<>(() -> {
                try (SSLSocket connection = (SSLSocket) listener.accept()) {
                    connection.setSoTimeout(5000);
                    connection.startHandshake();
                    return true;
                } catch (SSLException e) {
                    return false;
                }
            });
            Thread.ofVirtual().start(peer);

            boolean connected;
            try (SSLSocket attempt = (SSLSocket) profile.createSocket("localhost", listener.getLocalPort())) {
                attempt.setSoTimeout(5000);
                attempt.startHandshake();
                connected = true;
            } catch (SSLException e) {
                connected = false;
            }
            if (connected != expected || peer.get(5, TimeUnit.SECONDS) != expected) {
                throw new AssertionError("Unexpected handshake result for " + group);
            }
        }
    }

    public static void main(String[] args) throws Exception {
        char[] password = args[1].toCharArray();
        KeyStore keys = KeyStore.getInstance("PKCS12");
        try (InputStream input = Files.newInputStream(Path.of(args[0]))) {
            keys.load(input, password);
        }
        KeyManagerFactory managers = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        managers.init(keys, password);
        SSLContext context = SSLContext.getInstance("TLSv1.3", "SunJSSE");
        context.init(managers.getKeyManagers(), null, null);

        HybridTlsProfile profile = new HybridTlsProfile();
        exchange(context, profile, "X25519MLKEM768", true);
        exchange(context, profile, "x25519", false);
        System.out.println("PASS hybrid-only and classical-only handshakes");
    }
}

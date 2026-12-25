package openaf.plugins;

/**
 * 
 * Copyright 2025 Nuno Aguiar
 * 
 * HTTPServer plugin with dual implementation support:
 * 1. Legacy NWU HTTPd implementation (default)
 * 2. Java built-in HttpServer implementation
 * 
 * To use Java implementation, set: HTTPServer.USE_JAVA_HTTP_SERVER = true
 * 
 * Features supported by both implementations:
 * - HTTP and HTTPS support
 * - Custom request handlers
 * - Static file serving
 * - Echo and status endpoints
 * - Session management
 * 
 * Features only supported by NWU implementation:
 * - WebSocket support
 * - XDT Server
 * - Direct access to underlying HTTP server object
 *
 */
import java.io.IOException;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.InvocationTargetException;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.logging.Level;
import java.lang.String;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpsExchange;
import com.sun.net.httpserver.HttpsParameters;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLPeerUnverifiedException;
import java.security.MessageDigest;
import java.security.cert.Certificate;
import java.util.Base64;
import java.util.Collections;
import java.util.WeakHashMap;
import openaf.oauth.ClientCertificateTlsProfile;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpsServer;
import javax.net.ssl.SSLContext;
import org.mozilla.javascript.Context;
import org.mozilla.javascript.Function;
import org.mozilla.javascript.NativeJavaObject;
import org.mozilla.javascript.Scriptable;
import org.mozilla.javascript.ScriptableObject;
import org.mozilla.javascript.Undefined;
import org.mozilla.javascript.UniqueTag;
import org.mozilla.javascript.annotations.JSConstructor;
import org.mozilla.javascript.annotations.JSFunction;

import openaf.AFCmdBase;
import openaf.SimpleLog;
import openaf.SimpleLog.logtype;

public class HTTPServer extends ScriptableObject {

	/**
	 * 
	 */
	private static final long serialVersionUID = -8638106468713717782L;
	
	// Flag to control which HTTP server implementation to use
	// // public static String DEFAULT_HTTP_SERVER = "java"; // Use Java built-in HttpServer
	public static String DEFAULT_HTTP_SERVER = "nwu2";
	protected boolean USE_JAVA_HTTP_SERVER = DEFAULT_HTTP_SERVER.equals("java") ? true: false;
	protected boolean USE_NWU2 = DEFAULT_HTTP_SERVER.equals("nwu2") ? true : false;
	
	// NWU implementation fields
	protected com.nwu.httpd.IHTTPd httpd;
	protected com.nwu2.httpd.IHTTPd httpd2;

	// Java implementation fields  
	protected HttpServer javaHttpServer;
	protected HttpsServer javaHttpsServer;
    private ExecutorService javaExecutor;
    private int maxHeaderBytes;

    // Apply optional limits to the parsed JDK request before any route reads the body.
    private HttpHandler checkedHeaders(HttpHandler handler) {
        return exchange -> {
            long bytes = exchange.getRequestMethod().length() + exchange.getRequestURI().toASCIIString().length()
                    + exchange.getProtocol().length() + 6L;
            int status = 0;
            for (var field : exchange.getRequestHeaders().entrySet()) {
                if ("Authorization".equalsIgnoreCase(field.getKey()) && field.getValue().size() != 1) status = 400;
                for (String value : field.getValue()) {
                    bytes += field.getKey().length() + value.length() + 4L;
                    if ("DPoP".equalsIgnoreCase(field.getKey()) &&
                            (field.getValue().size() != 1 || value.indexOf(',') >= 0)) status = 400;
                }
            }
            if (maxHeaderBytes > 0 && bytes > maxHeaderBytes) status = 431;
            if (status != 0) {
                exchange.getResponseHeaders().set("Connection", "close");
                exchange.sendResponseHeaders(status, -1);
                exchange.close();
                return;
            }
            handler.handle(exchange);
        };
    }

    private volatile int maxRequestBodySize = javaHttpSetting("maxBodyBytes", 8 * 1024 * 1024);

    private static int javaHttpSetting(String name, int fallback) {
        int value = Integer.parseInt(System.getProperty("openaf.http.java." + name, Integer.toString(fallback)));
        if (value < 1) throw new IllegalArgumentException("Java HTTP limit must be positive: " + name);
        return value;
    }

    private static ExecutorService newJavaExecutor() {
        int workers = javaHttpSetting("maxWorkers", 8);
        int queue = javaHttpSetting("maxQueuedRequests", 64);
        return new java.util.concurrent.ThreadPoolExecutor(workers, workers, 0L,
                java.util.concurrent.TimeUnit.MILLISECONDS,
                new java.util.concurrent.ArrayBlockingQueue<Runnable>(queue));
    }

    /**
     * <odoc><key>HTTPd.setMaxRequestBodySize(bytes)</key>
     * Sets the positive maximum inbound body size for Java-mode custom and echo routes.
     * The default is 8 MiB. Oversized requests receive 413 before callbacks run.
     * </odoc>
     */
    @JSFunction
    public void setMaxRequestBodySize(int bytes) {
        if (bytes < 1) throw new IllegalArgumentException("Request body limit must be positive");
        maxRequestBodySize = bytes;
    }

    private static final class RequestBodyException extends IOException {
        final int status;
        RequestBodyException(int status) { super(status == 413 ? "Request body too large" : "Invalid Content-Length"); this.status = status; }
    }

    private byte[] readRequestBody(HttpExchange exchange) throws IOException {
        int limit = maxRequestBodySize;
        String length = exchange.getRequestHeaders().getFirst("Content-Length");
        if (length != null) {
            long declared;
            try { declared = Long.parseLong(length); }
            catch (NumberFormatException invalid) { throw new RequestBodyException(400); }
            if (declared < 0) throw new RequestBodyException(400);
            if (declared > limit) throw new RequestBodyException(413);
        }
        InputStream in = exchange.getRequestBody();
        ByteArrayOutputStream out = new ByteArrayOutputStream(Math.min(limit, 8192));
        byte[] buffer = new byte[8192];
        int n;
        while ((n = in.read(buffer, 0, (int) Math.min(buffer.length, (long) limit - out.size() + 1))) != -1) {
            // Do not close/drain an unfinished body before sending the rejection.
            if (n > limit - out.size()) throw new RequestBodyException(413);
            out.write(buffer, 0, n);
        }
        in.close();
        return out.toByteArray();
    }

    private static void rejectRequestBody(HttpExchange exchange, RequestBodyException failure) throws IOException {
        byte[] response = failure.getMessage().getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Connection", "close");
        exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=utf-8");
        try {
            exchange.sendResponseHeaders(failure.status, response.length);
            try (OutputStream out = exchange.getResponseBody()) { out.write(response); }
        } finally { exchange.close(); }
    }
	protected String impl;
	protected boolean isSecure = false;
    private boolean oauthMutualTls = false;
    private static final Map<Scriptable, String> OAUTH_TLS_PEERS = Collections.synchronizedMap(new WeakHashMap<>());

    public static String oauthPeerThumbprint(Scriptable request) {
        return OAUTH_TLS_PEERS.get(request);
    }
	protected Map<String, HttpHandler> javaHandlers = new ConcurrentHashMap<>();
	protected String defaultHandler = null;
	
	protected static HashMap<String, Object> sessions = new HashMap<String, Object>();
	protected String id;
	protected int serverport;
    public static Map<String, Function> callbacks = new ConcurrentHashMap<String, Function>();

	/**
	 * 
	 * @return
	 */
	@Override
	public String getClassName() {
		return "HTTPd";
	}
	
	public class HLog extends com.nwu.log.Log {
		protected int port; 
        protected Function callback = null;
		
		public HLog(int port, Object f) {
			super(false);
			this.port = port;
            if (f != null && f instanceof Function)
                this.callback = (Function) f;
		}
		
		protected void SimpleLoglog(SimpleLog.logtype type, String message, Exception e) {
			if (callback == null) {
				switch(type) {
				case DEBUG:
					SimpleLog.log(logtype.DEBUG, "[HTTPD " + port + "]" + message, e);
					break;
				case ERROR:
					SimpleLog.log(logtype.ERROR, "[HTTPD " + port + "]" + message, e);
					break;
				case INFO:
					SimpleLog.log(logtype.INFO, "[HTTPD " + port + "]" + message, e);
					break;
				default:
					break;
				}
			} else {
				Context cx = (Context) AFCmdBase.jse.enterContext();
				try {
					callback.call(cx, (Scriptable) AFCmdBase.jse.getGlobalscope(), cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope()), new Object[] { type, message, e });
				} catch(Exception ee) {
					throw ee;
				} finally {
					AFCmdBase.jse.exitContext();
				}
			}
				
		}

		@Override
		public void log(com.nwu.log.Log.Type type, String message) {
			switch (type) {
			case DEBUG:
				SimpleLoglog(logtype.DEBUG, "[HTTPD " + port + "]" + message, null);
				break;
			case ERROR:
				SimpleLoglog(logtype.ERROR, "[HTTPD " + port + "]" + message, null);
				break;
			case INFO:
				SimpleLoglog(logtype.INFO, "[HTTPD " + port + "]" + message, null);
				break;
			case OFF:
				break;
			default:
				break;
			}
		}
		
		@Override
		public void log(com.nwu.log.Log.Type type, String message, Exception e) {
			switch (type) {
			case DEBUG:
				SimpleLoglog(logtype.DEBUG, "[HTTPD " + port + "]" + message, e);
				break;
			case ERROR:
				SimpleLoglog(logtype.ERROR, "[HTTPD " + port + "]" + message, e);
				break;
			case INFO:
				SimpleLoglog(logtype.INFO, "[HTTPD " + port + "]" + message, e);
				break;
			case OFF:
				break;
			default:
				break;
			}			
		}
		
		@Override
		public void log(Level type, String message, Exception e) {
			if (type == Level.WARNING) log(Type.DEBUG, message, e);
			if (type == Level.SEVERE) log(Type.ERROR, message, e);
			if (type == Level.INFO) log(Type.INFO, message, e);
		}	
		
		@Override
		public void log(Type type, long id, String message) {
			switch (type) {
			case DEBUG:
				SimpleLoglog(logtype.DEBUG, "[HTTPD " + port + "]|" + id + "|" + message, null);
				break;
			case ERROR:
				SimpleLoglog(logtype.ERROR, "[HTTPD " + port + "]|" + id + "|" + message, null);
				break;
			case INFO:
				SimpleLoglog(logtype.INFO, "[HTTPD " + port + "]|" + id + "|" + message, null);
				break;
			case OFF:
				break;
			default:
				break;
			}			
		}
		
	}
	
	public class HLog2 extends com.nwu2.log.Log {
		protected int port; 
        protected Function callback = null;
		
		public HLog2(int port, Object f) {
			super(false);
			this.port = port;
            if (f != null && f instanceof Function)
                this.callback = (Function) f;
		}
		
		protected void SimpleLoglog(SimpleLog.logtype type, String message, Exception e) {
			if (callback == null) {
				switch(type) {
				case DEBUG:
					SimpleLog.log(logtype.DEBUG, "[HTTPD " + port + "]" + message, e);
					break;
				case ERROR:
					SimpleLog.log(logtype.ERROR, "[HTTPD " + port + "]" + message, e);
					break;
				case INFO:
					SimpleLog.log(logtype.INFO, "[HTTPD " + port + "]" + message, e);
					break;
				default:
					break;
				}
			} else {
				Context cx = (Context) AFCmdBase.jse.enterContext();
				try {
					callback.call(cx, (Scriptable) AFCmdBase.jse.getGlobalscope(), cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope()), new Object[] { type, message, e });
				} catch(Exception ee) {
					throw ee;
				} finally {
					AFCmdBase.jse.exitContext();
				}
			}
				
		}

		@Override
		public void log(Type type, String message) {
			switch (type) {
			case DEBUG:
				SimpleLoglog(logtype.DEBUG, "[HTTPD " + port + "]" + message, null);
				break;
			case ERROR:
				SimpleLoglog(logtype.ERROR, "[HTTPD " + port + "]" + message, null);
				break;
			case INFO:
				SimpleLoglog(logtype.INFO, "[HTTPD " + port + "]" + message, null);
				break;
			case OFF:
				break;
			default:
				break;
			}
		}
		
		@Override
		public void log(Type type, String message, Exception e) {
			switch (type) {
			case DEBUG:
				SimpleLoglog(logtype.DEBUG, "[HTTPD " + port + "]" + message, e);
				break;
			case ERROR:
				SimpleLoglog(logtype.ERROR, "[HTTPD " + port + "]" + message, e);
				break;
			case INFO:
				SimpleLoglog(logtype.INFO, "[HTTPD " + port + "]" + message, e);
				break;
			case OFF:
				break;
			default:
				break;
			}			
		}
		
		@Override
		public void log(Level type, String message, Exception e) {
			if (type == Level.WARNING) log(Type.DEBUG, message, e);
			if (type == Level.SEVERE) log(Type.ERROR, message, e);
			if (type == Level.INFO) log(Type.INFO, message, e);
		}	
		
		@Override
		public void log(Type type, long id, String message) {
			switch (type) {
			case DEBUG:
				SimpleLoglog(logtype.DEBUG, "[HTTPD " + port + "]|" + id + "|" + message, null);
				break;
			case ERROR:
				SimpleLoglog(logtype.ERROR, "[HTTPD " + port + "]|" + id + "|" + message, null);
				break;
			case INFO:
				SimpleLoglog(logtype.INFO, "[HTTPD " + port + "]|" + id + "|" + message, null);
				break;
			case OFF:
				break;
			default:
				break;
			}			
		}
		
	}

    // Preserve both Java entry points used before listener-specific limits.
    public void newHTTPd(int port, Object host, String keyStorePath, Object password, Object errorFunction,
            Object ws, int timeout, String impl) throws IOException {
        newHTTPd(port, host, keyStorePath, password, errorFunction, ws, timeout, impl, null, null);
    }

    public void newHTTPd(int port, Object host, String keyStorePath, Object password, Object errorFunction,
            Object ws, int timeout, String impl, Object tlsProfile) throws IOException {
        newHTTPd(port, host, keyStorePath, password, errorFunction, ws, timeout, impl, tlsProfile, null);
    }

	/**
     * <odoc format="markdown">
	 * <key>HTTPd.HTTPd(aPort, aLocalInteface, keyStorePath, keyStorePassword, logFunction, webSockets, aTimeout, aImpl, tlsProfile, maxHeaderBytes)</key>
     * <![CDATA[
	 * Creates a HTTP server instance on the provided port and optionally on the identified local interface.
     * If the port provided is 0 or negative a random port will be assigned. To determine what this port is
	 * you can use the function HTTPServer.getPort().
     * After the optional Java OAuth `tlsProfile`, `maxHeaderBytes` sets a listener limit of 1–1048576 bytes.
     * Nano counts the raw request line and headers. Java counts the normalized head after JDK parsing.
     * If `aImpl` = "java" is provided the Java built-in HttpServer implementation will be used.
     * If `keyStorePath` is defined, the corresponding SSL Key Store will be used (connections will be https) with
     * the provided `keyStorePassword`. Do note that the `keyStorePath` should be included in the OpenAF classpath.
     * The `logFunction`, if defined, will be called by the server whenever there is any logging to be performed
     * by the HTTPServer. This function will receive 3 arguments. Example:
     *
     * ```javascript
     * plugin("HTTPServer");
     * var s = new HTTPd(8091, void 0, void 0, void 0, function(aType, aMsg, anException) {
     *    if(aType.toString() != "DEBUG" && anException.getMessage() != "Broken pipe")
     *       logErr("Type: " + aType + " | Message: " + aMsg + anException.printStackTrace());
     * });
	 * s.addEcho("/echo");
     * s.add("/stuff", function(req) {
     *    print(beautifier(req));
     *    return s.replyOKText("Stuff!!");
     * });
     * s.setDefault("/stuff");
     * ```
     *
     * To generate a SSL key store you can use Java's keytool:
     *
     * ```sh
     * keytool -genkey -keyalg RSA -alias selfsigned -keystore keystore.jks -storepass password -validity 360 -keysize 2048 -ext SAN=DNS:localhost,IP:127.0.0.1  -validity 9999
     * ```
     *
     * And then add keystore.jks to the openaf.jar and have `keyStorePath` = "/keystore.jks".
     *
     * To support websockets you need to build IWebSock object and provide a timeout. For example:
     *
     * ```javascript
     * plugin("HTTPServer");
     * var webSock = new Packages.com.nwu2.httpd.IWebSock({
     *    // onOpen callback
     *    oOpen: _ws => { log("Connection open") },
     *    // onClose callback
     *    oClose: (_ws, aCode, aReason, hasInitByRemote) => { log("Connection close: " + String(aReason)) },
     *    // onMessage callback
     *    oMessage: (_ws, aMessage) => { _ws.send(aMessage.getTextPayload()); },
     *    // onPong callback
     *    oPong: (_ws, aPong) => { },
     *    // onException callback
     *    oException: (_ws, anException) => { logErr(String(anException)); }
     * });
     * var s = new HTTPd(8091, "127.0.0.1", void 0, void 0, void 0, webSock, 30000); // 30 seconds timeout
     * s.addWS("/websocket");  // makes it available at ws://127.0.0.1:8091/websocket
     * ```
     * ]]>
	 * </odoc>
	 */
	@JSConstructor
	public void newHTTPd(int port, Object host, String keyStorePath, Object password, Object errorFunction, Object ws, int timeout, String aImpl, Object tlsProfile, Object headerBytes) throws IOException {
        if (headerBytes != null && !(headerBytes instanceof Undefined)) {
            if (!(headerBytes instanceof Number)) throw new IllegalArgumentException("Expected numeric maxHeaderBytes");
            maxHeaderBytes = openaf.core.HttpRequestHeaders.limit(((Number) headerBytes).doubleValue());
        }

        Scriptable profile = tlsProfile instanceof Scriptable && !(tlsProfile instanceof Undefined) ? (Scriptable) tlsProfile : null;
        boolean oauthTls = profile != null;
        Object requireClientAuth = oauthTls ? ScriptableObject.getProperty(profile, "clientAuth") : null;
        oauthMutualTls = oauthTls && !Boolean.FALSE.equals(requireClientAuth);
        if (oauthTls && (!"java".equals(aImpl) || keyStorePath == null || "undefined".equals(keyStorePath)
                || password == null || password instanceof Undefined)) {
            throw new IOException("OAuth TLS configuration requires a Java HTTPS listener");
        }
        if (port <= 0 && (!"java".equals(aImpl) || (keyStorePath != null && !keyStorePath.equals("undefined")))) {
			port = findRandomOpenPortOnAllLocalInterfaces();
		}

		if (!oauthTls && (keyStorePath != null && !keyStorePath.equals("undefined") && password != null && !(password instanceof Undefined))) {
			USE_JAVA_HTTP_SERVER = false;
			USE_NWU2 = true;
			this.impl = "nwu2"; // Default to NWU2 if keyStorePath is provided
		} else {
			String _impl = DEFAULT_HTTP_SERVER;
			if (aImpl != null && aImpl instanceof String) _impl = (String) aImpl;
			switch(_impl) {
			case "java": this.impl = "java"; USE_JAVA_HTTP_SERVER = true; USE_NWU2 = false; break;
			case "nwu" : this.impl = "nwu"; USE_JAVA_HTTP_SERVER = false; USE_NWU2 = false; break;
			case "nwu2": this.impl = "nwu2"; USE_JAVA_HTTP_SERVER = false; USE_NWU2 = true; break;
			default    : this.impl = "nwu2"; USE_JAVA_HTTP_SERVER = false; USE_NWU2 = false; break;
			}
		}

		serverport = port;
		
		if (USE_JAVA_HTTP_SERVER) {
			// Use Java built-in HTTP server implementation
            initializeJavaHttpServer(Math.max(0, port), host, keyStorePath, password, errorFunction, profile);
            port = serverport;
		} else {
			// Use existing NWU implementation
			initializeNWUHttpServer(port, host, keyStorePath, password, errorFunction, ws, timeout);
		}
		
		id = Integer.toString(port) + this.hashCode();
	}
	
	private void initializeJavaHttpServer(int port, Object host, String keyStorePath, Object password, Object errorFunction, Scriptable tlsProfile) throws IOException {
		InetSocketAddress address;
		if (host == null || host instanceof Undefined) {
			address = new InetSocketAddress(port);
		} else {
			address = new InetSocketAddress((String) host, port);
		}
		
        javaHttpSetting("maxWorkers", 8);
        javaHttpSetting("maxQueuedRequests", 64);
		if (keyStorePath != null && !keyStorePath.equals("undefined") && 
			password != null && !(password instanceof Undefined)) {
			// HTTPS server
			javaHttpsServer = HttpsServer.create(address, 0);
            serverport = javaHttpsServer.getAddress().getPort();
			
			try {
				// Create SSL context
				SSLContext sslContext = SSLContext.getInstance("TLS");
				
				// Load keystore
				java.security.KeyStore ks = java.security.KeyStore.getInstance("JKS");
				char[] passwordChars = AFCmdBase.afc.dIP(((String) password)).toCharArray();
				
				if ((new java.io.File(keyStorePath)).exists()) {
					try (java.io.FileInputStream fis = new java.io.FileInputStream(keyStorePath)) {
						ks.load(fis, passwordChars);
					}
				} else {
					try (InputStream is = HTTPServer.class.getResourceAsStream(keyStorePath)) {
						ks.load(is, passwordChars);
					}
				}
				
				javax.net.ssl.KeyManagerFactory kmf = javax.net.ssl.KeyManagerFactory.getInstance("SunX509");
				kmf.init(ks, passwordChars);
				
                // Client identity is established by JSSE before serving the HTTP request.
                if (oauthMutualTls) {
                    Object file = ScriptableObject.getProperty(tlsProfile, "trustStore");
                    Object passwordEnv = ScriptableObject.getProperty(tlsProfile, "trustStorePasswordEnv");
                    if (!(file instanceof CharSequence) || !(passwordEnv instanceof CharSequence)) {
                        throw new IOException("OAuth mutual TLS requires a client trust store");
                    }
                    String trustPassword = System.getenv(passwordEnv.toString());
                    if (trustPassword == null) throw new IOException("OAuth client trust store password unavailable");
                    sslContext.init(kmf.getKeyManagers(), ClientCertificateTlsProfile.trustManagers(file.toString(), trustPassword), null);
                    javaHttpsServer.setHttpsConfigurator(new HttpsConfigurator(sslContext) {
                        @Override
                        public void configure(HttpsParameters parameters) {
                            SSLParameters ssl = getSSLContext().getDefaultSSLParameters();
                            ssl.setNeedClientAuth(true);
                            parameters.setSSLParameters(ssl);
                        }
                    });
                } else {
                    sslContext.init(kmf.getKeyManagers(), null, null);
                    javaHttpsServer.setHttpsConfigurator(new HttpsConfigurator(sslContext));
                }
				
                javaExecutor = newJavaExecutor();
                javaHttpsServer.setExecutor(javaExecutor);
				javaHttpsServer.start();
				isSecure = true;
				
			} catch (Exception e) {
                javaHttpsServer.stop(0);
                if (javaExecutor != null) javaExecutor.shutdownNow();
				throw new IOException("Failed to configure HTTPS", e);
			}
		} else {
			// HTTP server
			javaHttpServer = HttpServer.create(address, 0);
            serverport = javaHttpServer.getAddress().getPort();
            javaExecutor = newJavaExecutor();
            javaHttpServer.setExecutor(javaExecutor);
			javaHttpServer.start();
			isSecure = false;
		}
	}
	
	private void initializeNWUHttpServer(int port, Object host, String keyStorePath, Object password, Object errorFunction, Object ws, int timeout) throws IOException {
		if (ws instanceof NativeJavaObject) ws = ((NativeJavaObject) ws).unwrap();
		
		if (this.USE_NWU2) {
            String bind = host instanceof Undefined ? null : (String) host;
            int limit = maxHeaderBytes == 0 ? com.nwu2.httpd.NanoHTTPD.getBufSize() : maxHeaderBytes;
            HLog2 logger = new HLog2(port, errorFunction);
            if (ws == null || ws instanceof Undefined)
                httpd2 = new com.nwu2.httpd.HTTPd(logger, bind, port, limit);
            else
                httpd2 = new com.nwu2.httpd.HTTPWSd(logger, bind, port, (com.nwu2.httpd.IWebSock) ws, timeout, limit);

			if (keyStorePath != null && !keyStorePath.equals("undefined") &&
				password != null && !(password instanceof Undefined)) {
				httpd2.stop();
				httpd2.setAsyncRunner(new com.nwu2.httpd.NanoHTTPD.DefaultAsyncRunner());
				if ((new java.io.File(keyStorePath)).exists()) {
					httpd2.makeSecure(com.nwu2.httpd.HTTPd.makeLocalSSLSocketFactory(keyStorePath, AFCmdBase.afc.dIP(((String) password)).toCharArray()), null);
				} else {
					httpd2.makeSecure(com.nwu2.httpd.HTTPd.makeSSLSocketFactory(keyStorePath, AFCmdBase.afc.dIP(((String) password)).toCharArray()), null);
				}
				
				httpd2.start();
			}
			httpd2.addToGzipAccept("text/plain");
			httpd2.addToGzipAccept("application/javascript");
			httpd2.addToGzipAccept("text/css");
			httpd2.addToGzipAccept("application/json");
			httpd2.addToGzipAccept("application/xml");
			httpd2.addToGzipAccept("text/richtext");
			httpd2.addToGzipAccept("text/html");
		} else {
            String bind = host instanceof Undefined ? null : (String) host;
            int limit = maxHeaderBytes == 0 ? com.nwu.httpd.NanoHTTPD.getBufSize() : maxHeaderBytes;
            HLog logger = new HLog(port, errorFunction);
            if (ws == null || ws instanceof Undefined)
                httpd = new com.nwu.httpd.HTTPd(logger, bind, port, limit);
            else
                httpd = new com.nwu.httpd.HTTPWSd(logger, bind, port, (com.nwu.httpd.IWebSock) ws, timeout, limit);

			if (keyStorePath != null && !keyStorePath.equals("undefined") &&
				password != null && !(password instanceof Undefined)) {
				httpd.stop();
				if ((new java.io.File(keyStorePath)).exists()) {
					httpd.makeSecure(com.nwu.httpd.HTTPd.makeLocalSSLSocketFactory(keyStorePath, AFCmdBase.afc.dIP(((String) password)).toCharArray()), null);
				} else {
					httpd.makeSecure(com.nwu.httpd.HTTPd.makeSSLSocketFactory(keyStorePath, AFCmdBase.afc.dIP(((String) password)).toCharArray()), null);
				}
				
				httpd.start();
			}
			httpd.addToGzipAccept("text/plain");
			httpd.addToGzipAccept("application/javascript");
			httpd.addToGzipAccept("text/css");
			httpd.addToGzipAccept("application/json");
			httpd.addToGzipAccept("application/xml");
			httpd.addToGzipAccept("text/richtext");
			httpd.addToGzipAccept("text/html");
		}

	}
	
	private Integer findRandomOpenPortOnAllLocalInterfaces() throws IOException {
		try (ServerSocket socket = new ServerSocket(0)) {
			return socket.getLocalPort();
		}
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.getImpl() : string</key>
	 * Returns the implementation used by the HTTP server instance.
	 * Possible values are "java" for Java built-in HttpServer, "nwu2" for NWU2 HTTP server, and "nwu" for legacy NWU HTTP server.
	 * </odoc>
	 */
	@JSFunction
	public String getImpl() {
		if (USE_JAVA_HTTP_SERVER) {
			return "java";
		} else if (USE_NWU2) {
			return "nwu2";
		} else {
			return "nwu";
		}
	}

	/**
	 * <odoc>
	 * <key>HTTPd.getPort() : number</key>
	 * Returns the listen port of the HTTP server instance.
	 * </odoc>
	 */
	@JSFunction
	public int getPort() {
		return serverport;
	}

	/**
	 * <odoc>
	 * <key>HTTPd.stop()</key>
	 * Tries to stop the currently running HTTP server instance.
	 * </odoc>
	 */
	@JSFunction
	public void stop() {
		if (USE_JAVA_HTTP_SERVER) {
            try {
                if (javaHttpServer != null) javaHttpServer.stop(0);
                if (javaHttpsServer != null) javaHttpsServer.stop(0);
            } finally {
                // HttpServer.stop does not release its caller-supplied executor.
                if (javaExecutor != null) javaExecutor.shutdownNow();
            }
		} else {
			if (USE_NWU2) {
				if (httpd2 != null) {
					httpd2.stop();
				}
			} else if (httpd != null) {
				httpd.stop();
			}
		}
	}

	@JSFunction
	public boolean isAlive() {
		if (USE_JAVA_HTTP_SERVER) {
			if (isSecure && javaHttpsServer != null) {
				return javaHttpsServer.getAddress() != null;
			} else if (javaHttpServer != null) {
				return javaHttpServer.getAddress() != null;
			}
			return false;
		} else {
			if (USE_NWU2) {
				return httpd2 != null && httpd2.isAlive();
			}
			return httpd != null && httpd.isAlive();
		}
	}

	@JSFunction
	public void addWS(String uri) {
		if (USE_JAVA_HTTP_SERVER) {
			// WebSocket support would require additional implementation
			// Log a warning to inform users about the limitation
			SimpleLog.log(logtype.ERROR, "WebSocket support is not implemented for the Java HTTP server. This operation will be ignored.", null);
		} else {
			if (USE_NWU2) {
				if (httpd2 != null) {
					httpd2.addToWsAccept(uri);
				}
			} else if (httpd != null) {
				httpd.addToWsAccept(uri);
			}
		}
	}

	@JSFunction
	public com.nwu.httpd.IHTTPd getHTTPObj() {
		if (USE_JAVA_HTTP_SERVER) {
			throw new UnsupportedOperationException("getHTTPObj() not available for Java HTTP server implementation");
		}
		return httpd;
	}

	@JSFunction
	public com.nwu2.httpd.IHTTPd getHTTPObj2() {
		if (USE_JAVA_HTTP_SERVER) {
			throw new UnsupportedOperationException("getHTTPObj2() not available for Java HTTP server implementation");
		}
		return httpd2;
	}

	/**
	 * <odoc>
	 * <key>HTTPd.addEcho(aURI)</key>
	 * Adds a echo responder to the provided URI. Useful for debugging http requests to 
	 * a server instance. 
	 * </odoc>
	 */
	@JSFunction
	public void addEcho(String uri) {
		// Ensure URI starts with a slash
		if (!uri.startsWith("/")) uri = "/" + uri;

		if (USE_JAVA_HTTP_SERVER) {
			// Remove previous handler/context if already exists for this URI
			if (javaHandlers.containsKey(uri)) {
				if (isSecure && javaHttpsServer != null) {
					javaHttpsServer.removeContext(uri);
				} else if (javaHttpServer != null) {
					javaHttpServer.removeContext(uri);
				}
				javaHandlers.remove(uri);
			}

			HttpHandler echoHandler = new HttpHandler() {
				@Override
				public void handle(HttpExchange exchange) throws IOException {
					StringBuilder response = new StringBuilder();
					response.append("Method: ").append(exchange.getRequestMethod()).append("\n");
					response.append("URI: ").append(exchange.getRequestURI()).append("\n");
					response.append("Headers:\n");
					exchange.getRequestHeaders().forEach((key, values) -> {
						response.append("  ").append(key).append(": ").append(String.join(", ", values)).append("\n");
					});
					
                    byte[] body;
                    try { body = readRequestBody(exchange); }
                    catch (RequestBodyException failure) { rejectRequestBody(exchange, failure); return; }
                    if (body.length > 0) response.append("Body:\n").append(new String(body, StandardCharsets.UTF_8));

					
					byte[] responseBytes = response.toString().getBytes(StandardCharsets.UTF_8);
					exchange.getResponseHeaders().set("Content-Type", "text/plain");
					exchange.sendResponseHeaders(200, responseBytes.length);
					try (OutputStream os = exchange.getResponseBody()) {
						os.write(responseBytes);
					}
				}
			};
			
			if (isSecure && javaHttpsServer != null) {
				javaHttpsServer.createContext(uri, checkedHeaders(echoHandler));
			} else if (javaHttpServer != null) {
				javaHttpServer.createContext(uri, checkedHeaders(echoHandler));
			}
		} else {
			if (USE_NWU2) {
				httpd2.registerURIResponse(uri, com.nwu2.httpd.responses.EchoResponse.class, null);
			} else {
				httpd.registerURIResponse(uri, com.nwu.httpd.responses.EchoResponse.class, null);
			}
		}
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.addStatus(aURI)</key>
	 * Adds a status responder to the provided URI. Useful for debugging proposes
	 * </odoc>
	 */
	@JSFunction
	public void addStatus(String uri) {
		// Ensure URI starts with a slash
		if (!uri.startsWith("/")) uri = "/" + uri;

		if (USE_JAVA_HTTP_SERVER) {
			// Remove previous handler/context if already exists for this URI
			if (javaHandlers.containsKey(uri)) {
				if (isSecure && javaHttpsServer != null) {
					javaHttpsServer.removeContext(uri);
				} else if (javaHttpServer != null) {
					javaHttpServer.removeContext(uri);
				}
				javaHandlers.remove(uri);
			}

			HttpHandler statusHandler = new HttpHandler() {
				@Override
				public void handle(HttpExchange exchange) throws IOException {
					String response = "Server Status: OK\nPort: " + serverport + "\nTimestamp: " + new java.util.Date();
					byte[] responseBytes = response.getBytes(StandardCharsets.UTF_8);
					exchange.getResponseHeaders().set("Content-Type", "text/plain");
					exchange.sendResponseHeaders(200, responseBytes.length);
					try (OutputStream os = exchange.getResponseBody()) {
						os.write(responseBytes);
					}
				}
			};
			
			if (isSecure && javaHttpsServer != null) {
				javaHttpsServer.createContext(uri, checkedHeaders(statusHandler));
			} else if (javaHttpServer != null) {
				javaHttpServer.createContext(uri, checkedHeaders(statusHandler));
			}
		} else {
			if (USE_NWU2)
				httpd2.registerURIResponse(uri, com.nwu2.httpd.responses.StatusResponse.class, null);
			else
				httpd.registerURIResponse(uri, com.nwu.httpd.responses.StatusResponse.class, null);
		}
	}
	

	/**
     * <odoc format="markdown">
	 * <key>HTTPd.add(aURI, aFunction)</key>
     * <![CDATA[
     * Adds a custom responder to the provided URI. Any call to the URI will trigger a call to
     * the provided function. The function will receive the request as an argument. For example:
     *
     * ```javascript
     * var hs = new HTTPd(1234);
     * hs.add("/example", function(req) { return hs.replyOKText(beautifier(req)); });
     * ```
     * ]]>
	 * </odoc>
	 */
	@JSFunction
    public void add(String auri, Function callback) {
		// Ensure URI starts with a slash
		String uri = (!auri.startsWith("/")) ? "/" + auri : auri;

		callbacks.put(this.serverport + ":" + uri, callback);
		
		if (USE_JAVA_HTTP_SERVER) {
			// Remove previous handler/context if already exists for this URI
			if (javaHandlers.containsKey(uri)) {
				if (isSecure && javaHttpsServer != null) {
					javaHttpsServer.removeContext(uri);
				} else if (javaHttpServer != null) {
					javaHttpServer.removeContext(uri);
				}
				javaHandlers.remove(uri);
			}

			JavaHttpHandler handler = new JavaHttpHandler(uri, callback, serverport);
			javaHandlers.put(uri, handler);

			if (isSecure && javaHttpsServer != null) {
				javaHttpsServer.createContext(uri, checkedHeaders(handler));
			} else if (javaHttpServer != null) {
				javaHttpServer.createContext(uri, checkedHeaders(handler));
			}
		} else {
			Map<String, String> props = new HashMap<String, String>();
			props.put("uri", uri);
			
			if (this.USE_NWU2)
				httpd2.registerURIResponse(uri, openaf.plugins.HTTPd.JSResponse2.class, props);
			else
				httpd.registerURIResponse(uri, openaf.plugins.HTTPd.JSResponse.class, props);
		}
	}
	
	/**
     * <odoc format="markdown">
	 * <key>HTTPd.setDefault(aURI)</key>
     * <![CDATA[
     * Sets the default URI to redirect all requests that don't have a responder associated. For example:
     *
     * ```javascript
     * var hs = new HTTPd(1234);
     * hs.addEcho("/echo");
     * hs.setDefault("/echo");
     * ```
     * ]]>
	 * </odoc>
	 */
	@JSFunction
	public void setDefault(String auri) {		
		// Ensure URI starts with a slash
		String uri = (!auri.startsWith("/")) ? "/" + auri : auri;

		if (USE_JAVA_HTTP_SERVER) {
			defaultHandler = uri;
			HttpHandler defaultRedirectHandler = new HttpHandler() {
				@Override
				public void handle(HttpExchange exchange) throws IOException {
					String location = uri;
					exchange.getResponseHeaders().set("Location", location);
					exchange.sendResponseHeaders(302, -1);
				}
			};

			// Remove previous handler/context for "/" if it exists
			if (javaHandlers.containsKey("/")) {
				if (isSecure && javaHttpsServer != null) {
					javaHttpsServer.removeContext("/");
				} else if (javaHttpServer != null) {
					javaHttpServer.removeContext("/");
				}
				javaHandlers.remove("/");
			}

			if (javaHandlers.containsKey(uri)) {
				defaultRedirectHandler = javaHandlers.get(uri);
			}

			javaHandlers.put("/", defaultRedirectHandler);

			if (isSecure && javaHttpsServer != null) {
				javaHttpsServer.createContext("/", checkedHeaders(defaultRedirectHandler));
			} else if (javaHttpServer != null) {
				javaHttpServer.createContext("/", checkedHeaders(defaultRedirectHandler));
			}
		} else {
			if (USE_NWU2) {
				httpd2.setDefaultResponse(auri);
			} else {
				httpd.setDefaultResponse(auri);
			}
		}
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.addFileBrowse(aURI, aFilepath)</key>
	 * Adds a responder to the provided URI that provides a very basic file browse to the provided
	 * aFilepath. Warning: keep in mind that this will expose files without any credential checking.
	 * </odoc>
	 */
	@JSFunction
	public void addFileBrowse(String auri, String filepath) {
		// Ensure URI starts with a slash
		String uri = (!auri.startsWith("/")) ? "/" + auri : auri;

		if (USE_JAVA_HTTP_SERVER) {
			// Remove previous handler/context if already exists for this URI
			if (javaHandlers.containsKey(uri)) {
				if (isSecure && javaHttpsServer != null) {
					javaHttpsServer.removeContext(uri);
				} else if (javaHttpServer != null) {
					javaHttpServer.removeContext(uri);
				}
				javaHandlers.remove(uri);
			}

			HttpHandler fileHandler = new HttpHandler() {
				@Override
				public void handle(HttpExchange exchange) throws IOException {
					String path = exchange.getRequestURI().getPath();
					String relativePath = path.substring(uri.length());
					if (relativePath.startsWith("/")) {
						relativePath = relativePath.substring(1);
					}
					
                    java.io.File root;
                    java.io.File file;
                    try {
                        root = new java.io.File(filepath).getCanonicalFile();
                        file = new java.io.File(root, relativePath);
                        if (!file.exists()) {
                            String response = "File not found";
                            exchange.sendResponseHeaders(404, response.length());
                            try (OutputStream os = exchange.getResponseBody()) {
                                os.write(response.getBytes(StandardCharsets.UTF_8));
                            }
                            return;
                        }
                        file = file.getCanonicalFile();
                    } catch (IOException | SecurityException e) {
                        String response = "File not found";
                        exchange.sendResponseHeaders(404, response.length());
                        try (OutputStream os = exchange.getResponseBody()) {
                            os.write(response.getBytes(StandardCharsets.UTF_8));
                        }
                        return;
                    }
					
                    if (!file.toPath().startsWith(root.toPath())) {
						String response = "File not found";
						exchange.sendResponseHeaders(404, response.length());
						try (OutputStream os = exchange.getResponseBody()) {
							os.write(response.getBytes(StandardCharsets.UTF_8));
						}
						return;
					}
					
					if (file.isDirectory()) {
						// List directory contents
						StringBuilder response = new StringBuilder();
						response.append("<html><body><h2>Directory: ").append(relativePath).append("</h2><ul>");
						java.io.File[] files = file.listFiles();
						if (files != null) {
							for (java.io.File f : files) {
								String name = f.getName();
								if (f.isDirectory()) {
									name += "/";
								}
								response.append("<li><a href=\"").append(name).append("\">").append(name).append("</a></li>");
							}
						}
						response.append("</ul></body></html>");
						
						byte[] responseBytes = response.toString().getBytes(StandardCharsets.UTF_8);
						exchange.getResponseHeaders().set("Content-Type", "text/html");
						exchange.sendResponseHeaders(200, responseBytes.length);
						try (OutputStream os = exchange.getResponseBody()) {
							os.write(responseBytes);
						}
					} else {
						// Serve file
						String contentType = java.net.URLConnection.guessContentTypeFromName(file.getName());
						if (contentType == null) {
							contentType = "application/octet-stream";
						}
						
						exchange.getResponseHeaders().set("Content-Type", contentType);
						exchange.sendResponseHeaders(200, file.length());
						
						try (OutputStream os = exchange.getResponseBody();
							 java.io.FileInputStream fis = new java.io.FileInputStream(file)) {
							byte[] buffer = new byte[8192];
							int bytesRead;
							while ((bytesRead = fis.read(buffer)) != -1) {
								os.write(buffer, 0, bytesRead);
							}
						}
					}
				}
			};
			
			if (isSecure && javaHttpsServer != null) {
				javaHttpsServer.createContext(uri, checkedHeaders(fileHandler));
			} else if (javaHttpServer != null) {
				javaHttpServer.createContext(uri, checkedHeaders(fileHandler));
			}
		} else {
			Map<String, String> props = new HashMap<String, String>();
			props.put("publichtml", filepath);

			if (USE_NWU2)
				httpd2.registerURIResponse(uri, com.nwu2.httpd.responses.FileResponse.class, props);
			else
				httpd.registerURIResponse(uri, com.nwu.httpd.responses.FileResponse.class, props);
		}
	}
	
	/**
     * <odoc format="markdown">
	 * <key>HTTPd.addXDTServer(aURI, aAuthFunction, aOpsBrokerFunction)</key>
     * <![CDATA[
     * Adds a WeDo XDT server responder to the provided URI with authentication provided by the `aAuthFunction`
     * and operations provided by the `aOpsBrokerFunction`. For example:
     *
     * ```javascript
     * var hs = new HTTPd(1234);
     * hs.addXDTServer('/xdt',
     *   function(auth) {
     *      if (auth.getUser() == 'adm' && auth.getPass() == 'Password1') {
     *         return true;
     *      } else {
     *      	 return false;
     *      }
     *   },
     *   function(sessionId, operation, paramIn, request) {
     *      switch(operation) {
     *         case "HelloWorld":
     *            return {"hello": "world!"};
     *         case "Ping":
     *            return paramIn;
     *         default:
     *            return paramIn;
     *      }
     *   }
     * );
     * ```
     * ]]>
	 * </odoc>
	 * @throws ClassNotFoundException 
	 * @throws SecurityException 
	 * @throws NoSuchMethodException 
	 * @throws InvocationTargetException 
	 * @throws IllegalArgumentException 
	 * @throws IllegalAccessException 
	 */
	@JSFunction
    public void addXDTServer(String uri, Function authFunction, Function opsBroker) throws ClassNotFoundException, IllegalAccessException, IllegalArgumentException, InvocationTargetException, NoSuchMethodException, SecurityException {
		if (USE_JAVA_HTTP_SERVER) {
			throw new UnsupportedOperationException("XDT Server not implemented for Java HTTP server");
		} else {
			Map<String, String> props = new HashMap<String, String>();
			props.put("uri", uri);
			
			if (AFCmdBase.afcmd.equals("AFCmdWeDo")) {
				Class<?> cl = Class.forName("openaf.plugins.HTTPd.XDTServerResponse");
                cl.getDeclaredMethod("setAuthfunction", Function.class).invoke(this, authFunction);
                cl.getDeclaredMethod("setOpsfunction", Function.class).invoke(this, opsBroker);
				
				if (USE_NWU2)
					httpd2.registerURIResponse(uri, cl, props);
				else
					httpd.registerURIResponse(uri, cl, props);
			}
		}
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.replyOKText(data, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return a text mimetype with the provided data and a HTTP code of OK. Also you can provide the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object replyOKText(String data, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();
		
		no.put("status", no, 200);
		no.put("mimetype", no, com.nwu.httpd.Codes.MIME_PLAINTEXT);
		no.put("data", no, data);
		no.put("header", no, headers);
		
		return no;
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.replyOKXML(data, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return a XML mimetype with the provided data (in string format) and a HTTP code of OK. Also you can provide the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object replyOKXML(String data, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();
		
		no.put("status", no, 200);
		no.put("mimetype", no, "text/xml");
		no.put("data", no, data);
		no.put("header", no, headers);
		
		return no;
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.replyOKHTML(data, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return a HTML mimetype with the provided data (in string format) and a HTTP code of OK. Also you can provide the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object replyOKHTML(String data, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();
		
		no.put("status",  no, 200);
		no.put("mimetype", no, com.nwu.httpd.Codes.MIME_HTML);
		no.put("data", no, data);
		no.put("header", no, headers);
		
		return no;
	}

	/**
	 * <odoc>
	 * <key>HTTPd.replyOKJSON(data, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return a JSON mimetype with the provided data (in string format) and a HTTP code of OK. Also you can provide the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object replyOKJSON(String data, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();
		
		no.put("status", no, 200);
		no.put("mimetype", no, com.nwu.httpd.Codes.MIME_JSON);
		no.put("data", no, data);
		no.put("header", no, headers);

		return no;
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.replyOKBin(data, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return application/octet-stream mimetype with the provided data (as an array of bytes) and a HTTP code of OK.  Also you can provide the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object replyOKBin(String data, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();

		no.put("status", no, 200);
		no.put("mimetype", no, com.nwu.httpd.Codes.MIME_DEFAULT_BINARY);
		no.put("data", no, data);
		no.put("header", no, headers);

		return no;
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.reply(data, aMimetype, aHTTPCode, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return aMimetype (string representation) with the provided data (string format) and the aHTTPCode and the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object reply(String data, String mimetype, int code, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();

		if(mimetype == null || mimetype.equals("undefined")) mimetype = com.nwu.httpd.Codes.MIME_DEFAULT_BINARY;
		if(code <= 0) code = 200;
		
		no.put("status", no, code);
		no.put("mimetype", no, mimetype);
		no.put("data", no, data);
		no.put("header", no, headers);
		
		return no;	
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.replyBytes(data, aMimetype, aHTTPCode, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return aMimetype (string representation) with the provided data (as an array of bytes), the aHTTPCode and the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object replyBytes(Object data, String mimetype, int code, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();
		if (data instanceof org.mozilla.javascript.NativeJavaArray) {
			data = ((org.mozilla.javascript.NativeJavaArray) data).unwrap();
		}

		if(mimetype == null || mimetype.equals("undefined")) mimetype = com.nwu.httpd.Codes.MIME_DEFAULT_BINARY;
		if(code <= 0) code = 200;
		
		no.put("status", no, code);
		no.put("mimetype", no, mimetype);
		no.put("data", no, (byte[]) data);
		no.put("header", no, headers);
		
		return no;			
	}

	/**
	 * <odoc>
	 * <key>HTTPd.replyStream(stream, aMimetype, aHTTPCode, aMapOfHeaders) : Object</key>
	 * Builds a response object suitable to provide a reply to a HTTP request for a function used with the HTTPServer.add method.
	 * It will return aMimetype (string representation) with the provided input stream, the aHTTPCode and the map
	 * of extra HTTP headers.
	 * </odoc>
	 */
	@JSFunction
	public Object replyStream(Object data, String mimetype, int code, Object headers) {
		Context cx = (Context) AFCmdBase.jse.enterContext();
		Scriptable no = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
		AFCmdBase.jse.exitContext();

		if(mimetype == null || mimetype.equals("undefined")) mimetype = com.nwu.httpd.Codes.MIME_DEFAULT_BINARY;
		if(code <= 0) code = 200;

		if (data instanceof NativeJavaObject) data = ((NativeJavaObject) data).unwrap();
		
		no.put("status", no, code);
		no.put("mimetype", no, mimetype);
		no.put("stream", no, data);
		no.put("header", no, headers);
		
		return no;			
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.addSession(aSessionID)</key>
	 * Provides a simple session track mechanism adding the session ID provided. See HTTPServer.setSession to add data.
	 * </odoc>
	 */
	@JSFunction
	public static void addSession(String session) {
		setSession(session, null);
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.getSession(aSessionID) : Object</key>
	 * Retrieves the current data stored for the provided session ID.
	 * </odoc>
	 */
	@JSFunction
	public static Object getSession(String session) {
		return sessions.get(session);
	}

	/**
	 * <odoc>
	 * <key>HTTPd.setSession(aSessionID, anObject)</key>
	 * Sets the provided anObject as the session data for the session ID provided.
	 * </odoc>
	 */
	@JSFunction
	public static void setSession(String session, Object obj) {
		sessions.put(session, obj);
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.delSession(aSessionID)</key>
	 * Removes the provided session ID data from memory.
	 * </odoc>
	 */
	@JSFunction
	public static void delSession(String session) {
		sessions.remove(session);
	}
	
	/**
	 * <odoc>
	 * <key>HTTPd.hasSession(aSessionID) : boolean</key>
	 * Returns true if the provided session ID was add to memory. False otherwise.
	 * </odoc>
	 */
	@JSFunction
	public static boolean hasSession(String session) {
		return sessions.containsKey(session);
	}
	
	public static com.nwu.httpd.NanoHTTPD.Response.IStatus translateToNanoHTTPD(int code) {
		return com.nwu.httpd.NanoHTTPD.Response.Status.lookup(code);
	}

	public static com.nwu2.httpd.NanoHTTPD.Response.IStatus translateToNanoHTTPD2(int code) {
		return com.nwu2.httpd.NanoHTTPD.Response.Status.lookup(code);
	}
	
	/**
	 * Custom HttpHandler implementation for Java HTTP server
	 */
	public class JavaHttpHandler implements HttpHandler {
        private final Function callback;
		
        public JavaHttpHandler(String uri, Function callback, int port) {
			this.callback = callback;
		}
		
		@Override
		public void handle(HttpExchange exchange) throws IOException {
			try {
				// Convert HttpExchange to request object similar to NWU implementation
				Object request = convertHttpExchangeToRequest(exchange);
				
				// Call the JavaScript callback
				Context cx = (Context) AFCmdBase.jse.enterContext();
				Object result = null;
				try {
					result = callback.call(cx, (Scriptable) AFCmdBase.jse.getGlobalscope(), 
						cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope()), new Object[] { request });
				} finally {
					AFCmdBase.jse.exitContext();
				}
				
				// Convert result to HTTP response
				sendResponse(exchange, result);
				
            } catch (RequestBodyException failure) {
                rejectRequestBody(exchange, failure);
			} catch (Exception e) {
                // Once streaming has started a second status line cannot be sent.
                if (exchange.getResponseCode() < 0) {
                    byte[] response = ("Internal Server Error: " + e.getMessage()).getBytes(StandardCharsets.UTF_8);
                    exchange.sendResponseHeaders(500, response.length);
                    try (OutputStream os = exchange.getResponseBody()) {
                        os.write(response);
                    }
                } else {
                    exchange.close();
				}
				SimpleLog.log(logtype.ERROR, "Error handling request: " + e.getMessage(), e);
			}
		}
		
        private Object convertHttpExchangeToRequest(HttpExchange exchange) throws IOException {
			Context cx = (Context) AFCmdBase.jse.enterContext();
			Scriptable request = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
			AFCmdBase.jse.exitContext();
			
			// Basic request properties
			request.put("method", request, exchange.getRequestMethod());
			request.put("uri", request, exchange.getRequestURI().toString());
			request.put("path", request, exchange.getRequestURI().getPath());
			request.put("query", request, exchange.getRequestURI().getQuery());
			
            // The thumbprint is available only for a TLS-authenticated exchange.
            if (oauthMutualTls && exchange instanceof HttpsExchange) {
                try {
                    Certificate[] peer = ((HttpsExchange) exchange).getSSLSession().getPeerCertificates();
                    if (peer.length > 0) {
                        byte[] digest = MessageDigest.getInstance("SHA-256").digest(peer[0].getEncoded());
                        OAUTH_TLS_PEERS.put(request, Base64.getUrlEncoder().withoutPadding().encodeToString(digest));
                    }
                } catch (SSLPeerUnverifiedException ignored) {
                    // Requests without verified evidence cannot use a certificate-bound token.
                } catch (java.security.GeneralSecurityException e) {
                    throw new IOException("Cannot obtain OAuth TLS peer identity", e);
                }
            }

			// Headers
			Scriptable headers = cx.newObject((Scriptable) AFCmdBase.jse.getGlobalscope());
			exchange.getRequestHeaders().forEach((key, values) -> {
				if (values.size() == 1) {
					headers.put(key.toLowerCase(), headers, values.get(0));
				} else {
					headers.put(key.toLowerCase(), headers, values.toArray(new String[0]));
				}
			});
			request.put("header", request, headers);
			
			// Body (if any)
            byte[] body = readRequestBody(exchange);
            if (body.length > 0) {
                request.put("data", request, new String(body, StandardCharsets.UTF_8));
                request.put("bytes", request, body);
            }

			
			return request;
		}
		
		private void sendResponse(HttpExchange exchange, Object result) throws IOException {
			if (result instanceof Scriptable) {
				Scriptable response = (Scriptable) result;
				
				// Get status code
				int status = 200;
				Object statusObj = response.get("status", response);
				if (statusObj instanceof Number) {
					status = ((Number) statusObj).intValue();
				}
				
				// Get content type
				String contentType = "text/plain";
				Object mimeObj = response.get("mimetype", response);
				if (mimeObj instanceof String) {
					contentType = (String) mimeObj;
				}
				
				// Set headers
				exchange.getResponseHeaders().set("Content-Type", contentType);
				Object headerObj = response.get("header", response);
				if (headerObj instanceof Scriptable) {
					Scriptable headers = (Scriptable) headerObj;
					for (Object key : headers.getIds()) {
						if (key instanceof String) {
							String headerName = (String) key;
							Object headerValue = headers.get(headerName, headers);
							exchange.getResponseHeaders().set(headerName, headerValue.toString());
						}
					}
				}
				
				// Send response
				byte[] responseBytes = null;
				Object dataObj = response.get("data", response);
				Object streamObj = response.get("stream", response);
				
				if (streamObj != null && !(streamObj instanceof Undefined) && !(streamObj instanceof UniqueTag)) {
					// Handle stream
					if (streamObj instanceof InputStream) {
						try (InputStream is = (InputStream) streamObj) {
                            boolean noBody = "HEAD".equals(exchange.getRequestMethod()) || status < 200
                                    || status == 204 || status == 205 || status == 304;
                            String lengthHeader = exchange.getResponseHeaders().getFirst("Content-Length");
                            long length = lengthHeader == null ? -1 : Long.parseLong(lengthHeader);
                            if (length < -1) throw new IOException("Invalid response Content-Length");
                            exchange.sendResponseHeaders(status, noBody || length == 0 ? -1 : Math.max(0, length));
                            try (OutputStream os = exchange.getResponseBody()) {
                                if (!noBody && length != 0) {
                                    byte[] buffer = new byte[8192];
                                    long remaining = length;
                                    while (remaining != 0) {
                                        int count = is.read(buffer, 0, remaining < 0 ? buffer.length : (int) Math.min(buffer.length, remaining));
                                        if (count < 0) break;
                                        if (count == 0) continue;
                                        os.write(buffer, 0, count);
                                        os.flush();
                                        if (remaining > 0) remaining -= count;
                                    }
                                }
                            }
						}
                        return;
					}
				} else if (dataObj != null && !(dataObj instanceof Undefined) && !(dataObj instanceof UniqueTag)) {
					if (dataObj instanceof byte[]) {
						responseBytes = (byte[]) dataObj;
					} else {
						responseBytes = dataObj.toString().getBytes(StandardCharsets.UTF_8);
					}
				}
				
				if (responseBytes == null) {
					responseBytes = new byte[0];
				}
				
				exchange.sendResponseHeaders(status, responseBytes.length);
				try (OutputStream os = exchange.getResponseBody()) {
					os.write(responseBytes);
				}
			} else {
				// Default response
				String response = (result != null) ? result.toString() : "";
				exchange.sendResponseHeaders(200, response.length());
				try (OutputStream os = exchange.getResponseBody()) {
					os.write(response.getBytes(StandardCharsets.UTF_8));
				}
			}
		}
	}
}

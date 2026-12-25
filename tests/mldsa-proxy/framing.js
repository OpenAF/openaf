// Trust only the generated certificate and verify the public TLS hostname.
function socketFactory() {
  var store = java.security.KeyStore.getInstance("PKCS12")
  store.load(null, null)
  var input = new java.io.FileInputStream("/cert.pem")
  try {
    var cert = java.security.cert.CertificateFactory.getInstance("X.509").generateCertificate(input)
    store.setCertificateEntry("proxy", cert)
  } finally { input.close() }

  var ssl = javax.net.ssl
  var trust = ssl.TrustManagerFactory.getInstance(ssl.TrustManagerFactory.getDefaultAlgorithm())
  trust.init(store)
  var context = ssl.SSLContext.getInstance("TLS")
  context.init(null, trust.getTrustManagers(), null)
  return context.getSocketFactory()
}

exports.check = function(calls) {
  var factory = socketFactory(), before = Number(calls.get())
  var head = "GET /framing HTTP/1.1\r\nHost: public.test:8443\r\nConnection: close\r\nX-Test: hello"
  var complete = "\r\n\r\n"

  // Send literal HTTP/1.1 bytes. Only the incomplete requests half-close the TLS stream.
  function send(ending) {
    var tcp = new java.net.Socket("127.0.0.1", 8443)
    try {
      var socket = factory.createSocket(tcp, "public.test", 8443, true)
      socket.setSoTimeout(3000)
      var params = socket.getSSLParameters()
      params.setEndpointIdentificationAlgorithm("HTTPS")
      socket.setSSLParameters(params)
      socket.startHandshake()

      var out = socket.getOutputStream()
      out.write(af.fromString2Bytes(head + ending))
      out.flush()
      if (ending !== complete) socket.shutdownOutput()
      return String(af.fromBytes2String(socket.getInputStream().readAllBytes()))
    } finally { tcp.close() }
  }

  // Bracket the failures with positive controls so a broken upstream cannot pass.
  function control(expected) {
    var response = send(complete)
    if (!response.startsWith("HTTP/1.1 200 ") || !response.endsWith("\r\n\r\n" + expected) ||
        Number(calls.get()) !== expected) throw new Error("Unexpected Java framing callback count " + calls.get())
  }
  control(before + 1)
  ;["", "\r", "\r\n", "\r\n\r"].forEach(ending => {
    var response = send(ending)
    if ((response !== "" && !/^HTTP\/1\.1 4\d\d /.test(response)) || Number(calls.get()) !== before + 1) {
      throw new Error("Proxy forwarded or mishandled incomplete headers ending in " + JSON.stringify(ending))
    }
  })
  control(before + 2)
}

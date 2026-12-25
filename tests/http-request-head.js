// Send literal ASCII requests, retaining duplicates and optional fragment boundaries.
exports.exchange = function(port, chunks, eof) {
  var socket = new java.net.Socket("127.0.0.1", port)
  try {
    socket.setSoTimeout(5000)
    socket.setTcpNoDelay(true)
    chunks.forEach((chunk, index) => {
      if (index) sleep(15, true)
      socket.getOutputStream().write(af.fromString2Bytes(chunk))
    })
    if (eof) socket.shutdownOutput()

    // A close with unconsumed input can send a TCP reset after the error response.
    var response = "", input = socket.getInputStream(), buf = af.fromString2Bytes(" ".repeat(2048))
    try {
      var n
      while ((n = input.read(buf)) !== -1) response += String(new java.lang.String(buf, 0, n, "US-ASCII"))
    } catch(e) {
      if (!/Connection reset/.test(String(e)) || !/HTTP\/1.1 431 .*\r\n[\s\S]*\r\n\r\n/.test(response)) throw e
    }
    return response
  } finally { socket.close() }
}

exports.testHeaders = function() {
  ow.loadServer()
  var h = ow.server.httpd, saved = __flags.HTTPD_BUFSIZE
  var prefix = "GET /test HTTP/1.1\r\nHost: localhost\r\n", close = "Connection: close\r\n\r\n"
  var padded = n => prefix + "X: " + "a".repeat(n - prefix.length - close.length - 5) + "\r\n" + close
  var check = (response, codes) => ow.test.assert((response.match(/HTTP\/1\.1 \d+/g) || []).map(x => Number(x.slice(-3))), codes)

  // Keep two differently sized servers active to detect mutable global limits.
  ;["nwu", "nwu2", "java"].forEach(impl => {
    var start = size => h.start(findRandomOpenPort(), "127.0.0.1", __, __, __, __, 5000, impl, __, size)
    var calls = new java.util.concurrent.atomic.AtomicInteger()
    var routes = { "/test": req => {
      calls.incrementAndGet()
      return h.reply("ok", 200, "text/plain")
    } }
    var small, large
    try {
      ;[0, -1, 1.5, 1048577].forEach(size => {
        var rejected = false
        try { h.stop(start(size)) } catch(e) { rejected = true }
        ow.test.assert(rejected, true)
      })
      __flags.HTTPD_BUFSIZE = 8192
      small = start(impl === "java" ? 8192 : __)
      __flags.HTTPD_BUFSIZE = 32768
      large = start(impl === "java" ? 32768 : __)
      h.route(small, routes)
      h.route(large, routes)
      var send = (chunks, eof) => exports.exchange(small.getPort(), chunks, eof)
      check(exports.exchange(large.getPort(), [padded(20000)]), [200])
      check(send([padded(8191)]), [200])
      var exact = padded(8192)
      check(send([exact.slice(0, -3), "\n", "\r", "\n"]), [200])
      check(send([prefix + "Content-Length: 0\r\n\r\n" + prefix + close]), [200, 200])

      // No rejected message or trailing request may reach the callback.
      var before = calls.get()
      var overflow = send([padded(8193) + prefix + close])
      check(overflow, [431])
      ow.test.assert(/connection: close/i.test(overflow), true)
      ;["DPoP: one\r\ndPoP: two", "DPoP: one, two", "DPoP: one\r\nDPoP: one"].forEach(fields =>
        check(send([prefix + fields + "\r\n\r\n" + prefix + close]), [400]))
      if (impl !== "java") {
        check(send([prefix + "X: partial"], true), [400])
        check(send([prefix + "X: " + "x".repeat(8192 - prefix.length - 3)]), [431])
        check(send([prefix + "Content-Length: 1\r\nContent-Length: 2\r\n\r\n"]), [400])
        check(send([prefix + "Transfer-Encoding: chunked\r\nContent-Length: 0\r\n\r\n"]), [400])
      }
      ow.test.assert(calls.get(), before, impl + " rejected before dispatch")
    } finally {
      __flags.HTTPD_BUFSIZE = saved
      if (large) h.stop(large)
      if (small) h.stop(small)
    }
  })
}

var pools = java.lang.management.ManagementFactory.getMemoryPoolMXBeans()
function peakHeap() {
  var bytes = 0
  pools.forEach(pool => {
    if (String(pool.getType()) == "Heap memory") bytes += Number(pool.getPeakUsage().getUsed())
  })
  return bytes
}
// Loopback HTTP/1.1 fixture. Count distinct remote TCP ports.
ow.loadAI()
ow.loadObj()
var server = com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1",0),0)
var ports = new java.util.concurrent.ConcurrentHashMap(), attempts = $atomic()
var pool = java.util.concurrent.Executors.newFixedThreadPool(8)
server.setExecutor(pool)
server.createContext("/", new JavaAdapter(com.sun.net.httpserver.HttpHandler, {
  handle: function(x) {
    ports.put(String(x.getRemoteAddress()),true)
    x.getRequestBody().close()
    var bytes = af.fromString2Bytes('{"ok":true}')
    x.getResponseHeaders().add("Content-Type","application/json")
    var path = String(x.getRequestURI().getPath())
    if (path == "/partial") {
      attempts.inc()
      x.sendResponseHeaders(200,100)
      x.getResponseBody().write(bytes)
      x.getResponseBody().flush()
      sleep(100,true)
      try { x.getResponseBody().close() } catch(e) {}
      x.close()
      return
    }
    if (path == "/slow") {
      attempts.inc()
      sleep(500,true)
      x.close()
      return
    }
    var code = path == "/" || attempts.getAdd(1) > 0 ? 200 : Number(path.slice(1))
    x.getResponseHeaders().add("Retry-After","0")
    x.sendResponseHeaders(code,bytes.length)
    x.getResponseBody().write(bytes)
    x.close()
  }
}))
server.start()
var url = "http://127.0.0.1:" + server.getAddress().getPort() + "/"
try {
  var transport = typeof ow.ai.transport == "function" && !java.lang.Boolean.getBoolean("legacy") ? ow.ai.transport({maxConcurrent:32}) : __
  ;[1,4,8,32].forEach(workers => {
    for (var run = 0; run < 3; run++) {
      ports.clear()
      pools.forEach(pool => pool.resetPeakUsage())
      var start = nowNano()
      var times = parallel4Array(Array.from({length:128}, (_,i) => i), () => {
        var t = nowNano()
        var h = new ow.obj.http()
        var res = ow.ai.__httpRequest(h,{httpClient:h},"GET",url,{},false,true,transport)
        if (!res.ok) throw "bad response"
        return (nowNano()-t)/1e6
      },workers)
      var ms = (nowNano()-start)/1e6
      if (times.length != 128) throw "lost requests"
      times.sort((a,b) => a-b)
      if (run) print(stringify({workers:workers,run:run,peak:peakHeap(),ms:ms,rate:128000/ms,connections:Number(ports.size()),p50:times[64],p95:times[121],p99:times[126]},__,""))
    }
  })
  // The same server refuses the first request on each test path.
  if (transport) {
    var retry = ow.ai.transport({retries:1,maxConcurrent:1,maxPending:0})
    function request(status,data,stream,custom,timeout) {
      attempts.set(0)
      var h = new ow.obj.http(__,__,__,__,__,__,__,{timeout:timeout || 5000})
      return ow.ai.__httpRequest(h,{httpClient:h},"GET",url+status,data,stream,true,custom || retry)
    }
    try {
      ;[429,503].forEach(code => {
        if (!request(code,{},false).ok || attempts.get() != 2) throw "retry missing " + code
      })
      try { request(503,{toolsExecuted:true},false) } catch(e) {}
      if (attempts.get() != 1) throw "side effect replay"
      var stream = request(200,{},true)
      var full = false
      try { request(200,{},false) } catch(e) { full = String(e).includes("queue full") }
      if (!full) throw "queue admitted while stream held permit"
      stream.close()
      if (!request(200,{},false).ok) throw "stream permit leak"
      var partial = request("partial",{},true), interrupted = false
      if (!(partial instanceof java.io.InputStream)) throw "Expected stream: " + stringify(partial)
      try { while (partial.read() >= 0) {} } catch(e) { interrupted = true } finally { partial.close() }
      if (!interrupted || attempts.get() != 1) throw "partial stream failure"
      var timed = false
      try { var reply = request("slow",{},false,__,100); timed = !reply.ok } catch(e) { timed = true }
      if (!timed || attempts.get() > 1) throw "timeout replay"

      // Two identities must not share a connection even at the same origin.
      var other = ow.ai.transport({failureThreshold:1})
      try {
        ports.clear()
        request(200,{},false,retry)
        request(200,{},false,other)
        if (ports.size() != 2) throw "provider pools crossed"
        try { request(429,{},false,other) } catch(e) {}
        var open = false
        try { request(200,{},false,other) } catch(e) { open = String(e).includes("unavailable") }
        if (!open || attempts.get()) throw "circuit did not open"
      } finally { other.close() }
      // Each adapter reuses its own connection at the same mock origin.
      ports.clear()
      ;["openai","gemini","ollama","anthropic"].forEach(provider => {
        var client = new ow.ai.gpt(provider,{url:url.slice(0,-1),key:"local-fixture",transport:{maxConcurrent:1}})
        try {
          for (var i = 0; i < 2; i++) {
            if (!client.model._request("200",{},"GET").ok) throw "adapter response " + provider
          }
          if (client.model.transportStats().requests != 2) throw "adapter bypass " + provider
        } finally { client.model.closeTransport() }
      })
      if (ports.size() != 4) throw "unexpected adapter connection count " + ports.size()
      print("transport checks passed")
    } finally { retry.close() }
  }
} finally {
  server.stop(0)
  pool.shutdownNow()
  if (transport) transport.close()
}

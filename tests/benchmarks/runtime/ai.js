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
  var transport = typeof ow.ai.transport == "function" ? ow.ai.transport({maxConcurrent:32}) : __
  ;[1,4,8,32].forEach(workers => {
    for (var run = 0; run < 3; run++) {
      ports.clear()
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
      if (run) print(stringify({workers:workers,run:run,ms:ms,rate:128000/ms,connections:Number(ports.size()),p50:times[64],p95:times[121],p99:times[126]},__,""))
    }
  })
  // The same server refuses the first request on each test path.
  if (transport) {
    var retry = ow.ai.transport({retries:1,maxConcurrent:1,maxPending:0})
    function request(status,data,stream) {
      attempts.set(0)
      var h = new ow.obj.http()
      return ow.ai.__httpRequest(h,{httpClient:h},"GET",url+status,data,stream,true,retry)
    }
    try {
      ;[429,503].forEach(code => {
        if (!request(code,{},false).ok || attempts.get() != 2) throw "retry missing " + code
      })
      try { request(503,{toolsExecuted:true},false) } catch(e) {}
      if (attempts.get() != 1) throw "side effect replay"
      var stream = request(200,{},true)
      stream.close()
      if (!request(200,{},false).ok) throw "stream permit leak"
      print("transport checks passed")
    } finally { retry.close() }
  }
} finally {
  server.stop(0)
  pool.shutdownNow()
  if (transport) transport.close()
}

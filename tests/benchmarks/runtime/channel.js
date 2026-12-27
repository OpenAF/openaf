var pools = java.lang.management.ManagementFactory.getMemoryPoolMXBeans()
function allocated() {
  var bean = java.lang.management.ManagementFactory.getThreadMXBean()
  return typeof bean.getTotalThreadAllocatedBytes == "function" ? Number(bean.getTotalThreadAllocatedBytes()) : 0
}
function peakHeap() {
  var bytes = 0
  pools.forEach(pool => {
    if (String(pool.getType()) == "Heap memory") bytes += Number(pool.getPeakUsage().getUsed())
  })
  return bytes
}
// Fixed keys keep channel storage independent of event count.
ow.loadCh()
function bench(n, kind) {
  var warmup = Number(java.lang.System.getProperty("warmup","1"))
  var runs = Number(java.lang.System.getProperty("runs","2"))
  for (var run = 1-warmup; run <= runs; run++) {
    var c = $ch(genUUID()).create(1,"simple"), count = $atomic(), latency = [], bad = $atomic()
    c.subscribe((name, op, k, v) => {
      if (count.getAdd(1) != v.i) bad.inc()
      if (kind == "slow" && v.i % 100 == 0) sleep(1,true)
      latency.push((nowNano() - v.t) / 1e6)
      if (kind == "fail" && v.i % 100 == 0) throw "fixture"
    },true,__,typeof ow.ch.subscriberStats == "function" && java.lang.Boolean.getBoolean("bounded") ? {maxPending:n} : __)
    pools.forEach(pool => pool.resetPeakUsage())
    var before = allocated(), start = nowNano(), peak = 0
    for (var i = 0; i < n; i++) {
      c.set({k:1},{i:i,t:nowNano()})
      peak = Math.max(peak,i+1-count.get())
    }
    c.waitForJobs(60000)
    var ms = (nowNano()-start)/1e6
    if (count.get() != n || bad.get() || latency.length != n) throw "delivery failure " + count.get() + "/" + n + " order " + bad.get()
    latency.sort((a,b) => a-b)
    if (run > 0) print(stringify({kind:kind,n:n,run:run,bytes:allocated()-before,peak:peakHeap(),ms:ms,rate:n*1000/ms,peakPending:peak,p50:latency[n/2],p95:latency[n*.95],p99:latency[n*.99]},__,""))
    c.destroy()
  }
}
;[1000,10000,100000,1000000].filter(n => n <= Number(java.lang.System.getProperty("maxN","1000000"))).forEach(n => ["fast","slow","fail"].forEach(k => bench(n,k)))

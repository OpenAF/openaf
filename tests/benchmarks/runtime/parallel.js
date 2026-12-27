// Fixed contiguous inputs, four partitions, one warmup and three measured calls.
var mgmt = java.lang.management.ManagementFactory, bean = mgmt.getThreadMXBean()
function sample() {
  var gc = 0, peak = 0
  mgmt.getGarbageCollectorMXBeans().forEach(b => gc += Number(b.getCollectionCount()))
  mgmt.getMemoryPoolMXBeans().forEach(b => {
    if (String(b.getType()) == "Heap memory") peak += Number(b.getPeakUsage().getUsed())
  })
  return { gc: gc, peak: peak, allocated: Number(bean.getTotalThreadAllocatedBytes()) }
}
function measure(n, kind) {
  var input = Array.from({length:n}, (_, i) => i)
  var file = new java.io.File("openaf.jar")
  function work(x) {
    if (kind == "io" && !file.exists()) throw "missing jar"
    var count = kind == "uneven" ? x % 53 : 10
    for (var k = 0; k < count; k++) x = (x * 31 + k) | 0
    return x
  }

  var expected = input.map(work).sort((a,b) => a-b)
  for (var run = 0; run < 4; run++) {
    mgmt.getMemoryPoolMXBeans().forEach(b => b.resetPeakUsage())
    var before = sample(), start = nowNano()
    var result = parallel4Array(input, work, 4)
    var ms = (nowNano() - start) / 1e6, after = sample()
    result.sort((a,b) => a-b)
    if (result.length != n || expected.some((x,i) => result[i] !== x)) throw "incorrect result"
    if (run) print(stringify({kind:kind,n:n,run:run,ms:ms,rate:n*1000/ms,peak:after.peak,bytes:after.allocated-before.allocated,gc:after.gc-before.gc},__, ""))
  }
}
;[1000,10000,100000,1000000].filter(n => n <= Number(java.lang.System.getProperty("maxN","1000000"))).forEach(n => ["cpu","io","uneven"].forEach(k => measure(n,k)))

// Deterministic overflow using a blocked first delivery.
ow.loadCh()
ow.loadTest()
;["dropOldest","dropNewest","deadLetter"].forEach(policy => {
  var name = genUUID(), dl = genUUID(), c = $ch(name).create(), dead = $ch(dl).create()
  var entered = new java.util.concurrent.CountDownLatch(1), release = new java.util.concurrent.CountDownLatch(1)
  var seen = [], attempts = 0, report = {}
  c.set({k:0},{n:0})
  var id = c.subscribe((ch,op,k,v) => {
    if (v.n == 0) {
      entered.countDown()
      release.await(10,java.util.concurrent.TimeUnit.SECONDS)
    }
    if (v.n == 3 && !attempts++) throw "retry"
    seen.push(v.n)
  },false,__,{maxPending:1,retries:1,overflow:policy,deadLetter:dl})
  try {
    ow.test.assert(entered.await(5,java.util.concurrent.TimeUnit.SECONDS),true,"replay")
    c.set({k:1},{n:1})
    c.set({k:2},{n:2})
    c.waitForJobs(1,report)
    ow.test.assert(report.timedOut,true,"bounded wait")
    release.countDown()
    c.waitForJobs(5000)
    c.set({k:3},{n:3})
    c.waitForJobs(5000)
    ow.test.assert(seen,[0,policy == "dropOldest" ? 2 : 1,3],"order")
    ow.test.assert(ow.ch.subscriberStats(name,id).retried,1,"retry")
    ow.test.assert(dead.size(),policy == "deadLetter" ? 1 : 0,"dead letters")
    c.unsubscribe(id)
  } finally {
    release.countDown()
    c.destroy()
    dead.destroy()
  }
})
print("subscriber checks passed")

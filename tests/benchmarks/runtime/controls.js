// Exercise public controls without touching external services.
ow.loadTest()
ow.loadCh()
var values = Array.from({length:400},(_,i) => i)
var errors = $atomic(), metrics = {}, control = {}
var out = parallel4Array(values,(v,i) => {
  if (i == 42) throw "expected error"
  return v+i
},4,__,{ordered:true,metrics:metrics,onError:() => errors.inc()})
ow.test.assert(errors.get(),1,"one callback error")
ow.test.assert(isUnDef(out[42]) && out[43] === 86,true,"ordered error slot")
parallel4Array(values,(v,i) => i,8,control,{maxWorkers:2})
ow.test.assert(control.uuids.length,2,"worker cap")
ow.test.assert(control.__numThreads,2,"thread controls")
if (getNumberOfCores() >= 3 && !__flags.PFOREACH.forceSeq) {
  out = parallel4Array(values,(v,i) => {
    if (!i) sleep(3000,true)
    return i
  },4,__,{ordered:true,execution:"parallel",metrics:metrics,timeoutMs:100,onError:() => errors.inc()})
  ow.test.assert(metrics.timedOut,true,"timeout")
  ow.test.assert(out.length,values.length,"cancelled partition placeholders")
}

// A subscriber may publish to its own channel. Wait from outside the callback.
var name = genUUID(), c = $ch(name).create(), seen = [], count = $atomic()
var id = c.subscribe((ch,op,key,value) => {
  seen.push(op)
  if (op == "set" && value.i == 0) c.set({i:1},{i:1})
},true,__,{maxPending:8})
try {
  c.set({i:0},{i:0})
  c.waitForJobs(5000)
  c.unset({i:1})
  c.setAll(["i"],[{i:2},{i:3}])
  c.unsetAll(["i"],[{i:2},{i:3}])
  c.waitForJobs(5000)
  ow.test.assert(seen,["set","set","unset","setall","unsetall"],"mutation events")
  c.unsubscribe(id)

  // Multiple publishers exercise the admission lock and worker retirement.
  var next = c.subscribe(() => count.inc(),true,__,{maxPending:500,ordered:false,concurrency:3})
  var produced = parallel4Array(values,v => {
    c.set({i:v},{i:v})
    return v
  },4)
  c.waitForJobs(30000)
  ow.test.assert(produced.length,400,"publisher count")
  ow.test.assert(count.get(),400,"all deliveries")
  ow.test.assert(ow.ch.subscriberStats(name,next).pending,0,"drained")
  ow.test.assert(seen.length,5,"unsubscribed")
  c.stopJobs()
} finally { c.destroy() }
print("controls passed")

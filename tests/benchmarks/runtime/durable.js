// Exercise policy boundaries against a real on-disk backend.
ow.loadOJob()
ow.loadTest()
var dir = String(java.nio.file.Files.createTempDirectory("durable-test-"))
var opts = {file:dir+"/jobs.db",id:"workflow",workers:2,leaseMs:200}
var spec = {jobs:[
  {name:"a",exec:"return 2",typeArgs:{durable:{output:true}}},
  {name:"b",exec:"if (args.attempt == 1) throw 'temporary'; return 3",typeArgs:{durable:{idempotent:true,retries:1,backoffMs:1,output:true}}},
  {name:"sum",deps:["a","b"],exec:"return args.outputs.a+args.outputs.b",typeArgs:{durable:{output:true}}}
],todo:["sum"]}
function reject(def,opts,reason) {
  var failed = false
  try { ow.oJob.runDurable(def,opts) } catch(e) { failed = String(e).includes(reason) }
  ow.test.assert(failed,true,reason)
}
try {
  ow.test.assert(ow.oJob.runDurable(spec,opts).outputs.sum,5,"branch results")
  reject(spec,opts,"exists")
  opts.resume = true
  ow.test.assert(ow.oJob.runDurable(spec,opts).reused,3,"completed jobs")
  spec.jobs[0].exec = "return 4"
  reject(spec,opts,"checkpoint")
  spec.jobs[0].deps = ["sum"]
  reject(spec,opts,"cycle")

  // Losing a completion must never silently replay the job.
  delete spec.jobs[0].deps
  spec.jobs[0].exec = "return 2"
  var store = $ch(genUUID()).create(false,"mvs",{file:opts.file,closeOnShutdown:false})
  store.unset({job:"sum"})
  store.destroy()
  reject(spec,opts,"Missing job checkpoint")

  // Reject unsafe outputs and default to manual intervention after interruption.
  var one = {jobs:[{name:"effect",exec:"return 'secret'",typeArgs:{durable:{output:true}}}],todo:["effect"]}
  var other = {id:"effect",file:dir+"/second.db",leaseMs:100}
  reject(one,other,"Failed durable")
  other.file = dir+"/deadline.db"
  one.jobs[0].exec = "sleep(1000,true)"
  one.jobs[0].typeArgs.durable = {timeoutMs:10}
  reject(one,other,"Deadline")
  sleep(150,true)
  other.resume = true
  reject(one,other,"Manual recovery")
  // A second local owner cannot acquire the execution lock.
  var duplicate = {id:"duplicate",file:dir+"/duplicate.db"}
  var handle = new java.io.RandomAccessFile(duplicate.file+".lock","rw")
  var held = handle.getChannel().lock()
  try { reject(one,duplicate,"OverlappingFileLockException") } finally {
    held.release()
    handle.close()
  }

  // Cancellation before dispatch leaves all pending records resumable.
  duplicate.cancel = $atomic(true,"boolean")
  one.jobs[0].exec = "return 7"
  one.jobs[0].typeArgs.durable = {output:true}
  reject(one,duplicate,"Execution cancelled")
  duplicate.cancel.set(false)
  duplicate.resume = true
  ow.test.assert(ow.oJob.runDurable(one,duplicate).outputs.effect,7,"resume after cancel")

  // Exhaust the explicit retry budget and keep failure terminal on resume.
  global.__retryCount = $atomic()
  one.jobs[0].exec = "global.__retryCount.inc(); throw 'failure'"
  one.jobs[0].typeArgs.durable = {idempotent:true,retries:2,backoffMs:1}
  var exhausted = {id:"failed",file:dir+"/failed.db"}
  reject(one,exhausted,"Failed durable")
  exhausted.resume = true
  reject(one,exhausted,"Manual recovery")
  ow.test.assert(global.__retryCount.get(),3,"retry exhaustion")
  print("durable checks passed")
} finally { io.rm(dir) }

// Fixed independent jobs. Same JS body for the ordinary and checkpointed paths.
ow.loadOJob()
global.__completed = $atomic()
var durable = typeof ow.oJob.runDurable == "function" && !java.lang.Boolean.getBoolean("legacy")
var dir = String(java.nio.file.Files.createTempDirectory("jobs-benchmark-"))
try {
  ;[10,100,1000].forEach(n => {
    for (var run = 0; run < 3; run++) {
      var jobs = Array.from({length:n}, (_,i) => ({name:"step"+i,exec:"global.__completed.inc()"}))
      var definition = {jobs:jobs,todo:jobs.map(j => j.name)}
      var id = "run"+n+"-"+run, file = dir+"/"+id+".db"
      var options = {id:id,file:file,workers:4}
      global.__completed.set(0)
      var start = nowNano()
      if (durable) ow.oJob.runDurable(definition,options)
      else {
        ow.oJob.load(jobs,definition.todo,{sequential:true,shareArgs:false,logToConsole:false},{},id)
        ow.oJob.start({},false,id)
      }
      var ms = (nowNano()-start)/1e6
      if (global.__completed.get() != n) throw "job count " + global.__completed.get() + "/" + n
      var result = {n:n,run:run,ms:ms}
      if (durable) {
        result.size = io.fileInfo(file).size
        options.resume = true
        start = nowNano()
        result.reused = ow.oJob.runDurable(definition,options).reused
        result.recoveryMs = (nowNano()-start)/1e6
        if (global.__completed.get() != n || result.reused != n) throw "duplicate execution"
      }
      if (run) print(stringify(result,__,""))
    }
  })
} finally { io.rm(dir) }

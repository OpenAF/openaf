// Isolate registration as in tests/opack-integrity.js. Use real archives and promotion.
var source = io.readFileString("js/opack.js")
eval(source.substring(0,source.indexOf("// MAIN\n")))
var dir = String(java.nio.file.Files.createTempDirectory("opack-benchmark-"))
var registered = {}, sources = {}, payload = "fixed payload"
log = logWarn = checkOpenAFinDB = () => {}
findLocalDBByName = n => registered[n]
findLocalDBByTarget = t => __
addLocalDB = (p,t) => registered[p.name] = p
function fixture(name, deps) {
  var z = new ZIP(), file = name + ".opack"
  sources[name] = file
  z.putFile(PACKAGEJSON,af.fromString2Bytes(stringify({name:name,version:"1",dependencies:deps,
    files:[PACKAGEJSON,"value"],filesHash:{value:String(sha256(af.fromString2Bytes(payload)))},scripts:{}})))
  z.putFile("value",af.fromString2Bytes(payload))
  io.writeFileBytes(dir+"/"+file,z.generate(__,true))
  z.close()
}
try {
  fixture("Leaf",{})
  fixture("Root",{Leaf:">=1"})
  var spec = dir+"/sources.json", lock = dir+"/opack.lock.json", cache = dir+"/cache"
  io.writeFileJSON(spec,{root:"Root",sources:sources})
  var locked = typeof opackLock == "function" && !java.lang.Boolean.getBoolean("legacy")
  if (locked) opackLock("lock",spec,lock,cache)
  ;(locked ? ["cold","warm","offline"] : ["legacy"]).forEach(mode => {
    for (var run = 0; run < 4; run++) {
      registered = {}
      var start = nowNano(), stats = {}
      if (locked) stats = opackLock("frozen",__,lock,mode == "cold" ? cache+run : cache,mode == "offline",dir)
      else ["Leaf","Root"].forEach(n => {
        var res = install([dir+"/"+sources[n],"-d",dir+"/"+n])
        if (res.installed != 1) throw "legacy install failed"
      })
      var ms = (nowNano()-start)/1e6
      if (io.readFileString(dir+"/Root/value") != payload || !registered.Leaf) throw "incorrect installation"
      if (run) print(stringify({mode:mode,run:run,ms:ms,hits:stats.hits || 0,requests:stats.requests || 0,bytes:stats.bytes || 0},__,""))
    }
  })
  if (locked) {
    var original = io.readFileString(lock)
    opackLock("lock-update",spec,lock,cache)
    if (io.readFileString(lock) !== original) throw "non-deterministic lock"
    var entry = io.readFileJSON(lock).packages[0]
    io.writeFileString(cache+"/"+entry.sha256,"bad")
    var rejected = false
    try { opackLock("verify-lock",__,lock,cache,true) } catch(e) { rejected = true }
    if (!rejected) throw "corrupt cache accepted"
    ;[{Leaf:">=2"},{Root:">=1"}].forEach(deps => {
      fixture("Root",deps)
      var failed = false
      try { opackLock("lock-update",spec,lock,cache) } catch(e) { failed = true }
      if (!failed || io.readFileString(lock) !== original) throw "invalid graph replaced lock"
    })
    print("lock checks passed")
  }
} finally { io.rm(dir) }

// Run in the isolated process started by autoTestAll.oPack.js.
(function() {
  var root = getEnv("OAF_HOME")
  if (!root || !io.fileExists(root + "/lookup-fixture")) throw new Error("Missing isolated lookup fixture")
  __OpenAFJar = root + "/runtime/"
  __flags.OPACK_LOCALDB_CACHE = true
  __flags.OAF_PRECOMPILE_LEVEL = 0
  plugin("ZIP")

  // Create deterministic databases without touching the runtime or user installation.
  var system = __OpenAFJar + ".opack.db", home = root + "/.openaf-opack.db"
  var first = __OpenAFJar + "first", second = __OpenAFJar + "second", stamp = now()
  io.mkdir(__OpenAFJar)
  io.mkdir(first)
  io.mkdir(second)
  function writeDB(file, entries) {
    var zip = new ZIP()
    try {
      zip.putFile("packages.json", af.fromString2Bytes(JSON.stringify(entries)))
      io.writeFileBytes(file, zip.generate())
      new java.io.File(file).setLastModified(stamp += 2000)
    } finally {
      zip.close()
    }
  }
  function check(ok, message) {
    if (!ok) throw new Error(message)
  }

  // Verify normalization, duplicate order and isolation on both cold and warm reads.
  writeDB(system, {
    "$DIR/first": { name: "One", data: { version: 1 } },
    "$DIR/second": { name: "Two" },
    obsolete: { name: "OpenAF", version: "old" }
  })
  var db = getOPackLocalDB(), paths = getOPackPaths()
  check(paths.One == first && paths.Two == second, "Relative targets")
  check(paths.OpenAF == "OpenAF" && db.OpenAF.version == getVersion() && !db.obsolete, "Bundled OpenAF")
  db[first].data.version = 2
  db.OpenAF.version = "changed"
  paths.One = "changed"
  paths.extra = "extra"
  var next = getOPackLocalDB()
  check(next[first].data.version == 1 && next.OpenAF.version == getVersion(), "Manifest mutation leaked")
  check(getOPackPath("One") == first && isUnDef(getOPackPath("extra")), "Path mutation leaked")

  // Count reads of the index and fail on any attempt to clone or traverse manifests.
  var snapshot = __opackLocalDBCache, index = snapshot.paths, reads = 0
  Object.defineProperty(snapshot, "paths", { get: function() { reads++; return index } })
  Object.defineProperty(snapshot, "packages", { get: function() { throw new Error("Unexpected manifest read") } })
  check(getOPackPath("One") == first && getOPackPaths().Two == second && reads == 2, "Warm path reads")
  io.writeFileString(first + "/choice.js", "module.exports = 1")
  io.writeFileString(second + "/choice.js", "module.exports = 2")
  check(require("choice.js") == 2 && reads == 3, "require must use one index and the last match")
  var missing = false
  try { require("missing-lookup-fixture.js") } catch(e) { missing = true }
  check(missing && reads == 4, "Missing require must scan only once")

  // One source execution for all aliases, with a separate callback for forced reloads.
  global.__lookupRuns = []
  var callbacks = 0, callback = () => callbacks++
  io.writeFileString(first + "/alias.js", "global.__lookupRuns.push(1)")
  io.writeFileString(second + "/alias.js", "global.__lookupRuns.push(2)")
  check(loadLib("alias.js", false, callback), "Bare load")
  check(!loadLib("@One/alias.js", false, callback), "Named alias")
  check(!loadLib(first + "/alias.js", false, callback), "Absolute alias")
  check(!loadLib(first + "/./alias.js", false, callback), "Normalized alias")
  check(callbacks == 1 && String(__lookupRuns) == "1", "Repeated execution or callback")

  // Strict signature checks must run even for an already loaded name.
  OAF_SIGNATURE_STRICT = true
  var rejected = false
  try { loadLib("alias.js") } catch(e) { rejected = String(e).indexOf("signature format is defined") >= 0 }
  OAF_SIGNATURE_STRICT = false
  check(rejected, "Cached name bypassed strict policy")

  // Detect user DB creation, replacement and removal, including name collisions.
  writeDB(home, { user: { name: "User" }, duplicate: { name: "One" } })
  check(getOPackPath("User") == "user" && getOPackPath("One") == first, "Merge order")
  writeDB(home, { updated: { name: "User" } })
  check(getOPackPath("User") == "updated", "User database change")
  io.rm(home)
  check(isUnDef(getOPackPath("User")), "User database removal")

  // A move changes lookups immediately. Already loaded names stay loaded until forced.
  writeDB(system, { "$DIR/second": { name: "One" } })
  check(getOPackPath("One") == second && isUnDef(getOPackPath("Two")), "System database change")
  check(!loadLib("@One/alias.js") && !loadLib("alias.js"), "Unexpected automatic reload")
  check(loadLib("@One/alias.js", true, callback), "Forced reload")
  check(callbacks == 2 && String(__lookupRuns) == "1,2", "Forced resolution or callback")
  load(second + "/alias.js")
  load(second + "/alias.js")
  check(String(__lookupRuns) == "1,2,2,2", "Direct load must be repeatable")
  io.writeFileString(second + "/repeat.js", "module.exports = global.__lookupRuns.push(3)")
  check(require("repeat.js") == 5 && require("repeat.js") == 6, "require must be repeatable")

  // Keep the database metadata identical while switching installation directories.
  __OpenAFJar = root + "/other/"
  io.mkdir(__OpenAFJar)
  var other = __OpenAFJar + ".opack.db"
  io.cp(system, other)
  new java.io.File(other).setLastModified(io.fileInfo(system).lastModified)
  check(getOPackPath("One") == __OpenAFJar + "second", "Database location omitted from key")

  // Readers racing on an invalidation should all observe the same rebuilt index.
  plugin("Threads")
  writeDB(other, { "$DIR/second": { name: "One" }, added: { name: "Added" } })
  var indexes = parallel4Array([1, 2, 3, 4], () => __getOPackSnapshot().paths, 4)
  check(indexes.length == 4 && indexes.every(p => p === __opackLocalDBCache.paths && p.Added == "added"),
    "Concurrent refresh published multiple indexes")

  // Bypass both cache reads and publication while disabled.
  __flags.OPACK_LOCALDB_CACHE = false
  var previous = __opackLocalDBCache
  previous.paths.One = "stale"
  check(getOPackPath("One") == __OpenAFJar + "second" && previous === __opackLocalDBCache, "Cache bypass")

  // Archive aliases share a file identity but distinct entries are independent.
  var archive = new ZIP(), bundle = root + "/bundle.zip"
  try {
    archive.putFile("one.js", af.fromString2Bytes("global.__lookupRuns.push(7)"))
    archive.putFile("two.js", af.fromString2Bytes("global.__lookupRuns.push(8)"))
    io.writeFileBytes(bundle, archive.generate())
  } finally {
    archive.close()
  }
  check(loadLib(bundle + "::one.js") && !loadLib(root + "/./bundle.zip::one.js"), "Archive alias")
  check(loadLib(bundle + "::two.js") && String(__lookupRuns.slice(-2)) == "7,8", "Archive entry collision")
  print("LOOKUP_OK")
})()

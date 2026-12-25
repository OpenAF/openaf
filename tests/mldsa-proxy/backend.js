// Only the test containers sharing this network namespace can reach the listeners.
var id = "ML-DSA-87", h = ow.loadServer().httpd
var f = require("mldsa-transport.js").fixture("java", id, id, id, "https://public.test:8443/reports")
var seen = new java.util.concurrent.ConcurrentHashMap()
var store = { claim: (target, key) => seen.putIfAbsent(target + ":" + key, true) === null }
var replicas = ["nwu", "nwu2"].map((impl, i) => {
  // A challenges for a nonce. B isolates replay rejection from any nonce mismatch.
  var constraint = Object.assign({}, f.config.senderConstraint, {
    nonceRequired: i === 0, replayStore: store, internalPath: "/internal"
  })
  var rs = h.oauthResourceServer(Object.assign({}, f.config, { senderConstraint: constraint }))
  var listener = h.start(9001 + i, "127.0.0.1", __, __, __, __, 5000, impl, __, 32768)
  h.route(listener, { "/internal": req => {
    var auth = rs.authenticate(req)
    var reply = auth.ok ? h.reply("ok", 200, "text/plain", {}) : rs.challenge(auth.error)
    reply.header["X-Replica"] = impl
    return reply
  } })
  return { listener: listener, rs: rs }
})

// Count all Java dispatches before any authentication decision.
var framing = h.start(9003, "127.0.0.1", __, __, __, __, 5000, "java")
var calls = new java.util.concurrent.atomic.AtomicInteger()
h.route(framing, { "/framing": () => h.reply(String(calls.incrementAndGet()), 200, "text/plain") })

// Exchange only short-lived fixture credentials through the private test directory.
function write(name, auth) {
  io.writeFileString("/work/" + name, "Authorization: " + auth.authorization + "\nDPoP: " + auth.proof + "\n")
}
try {
  for (var i = 0; i < 4; i++) {
    var first = f.sign()
    write("challenge" + i, first)
    io.writeFileString("/work/start" + i, "ready")
    var deadline = now() + 60000
    while (!io.fileExists("/work/nonce" + i)) {
      if (now() > deadline) throw new Error("Missing proxy nonce")
      sleep(50, true)
    }
    // The nonce challenge confirms that the current proxy is ready.
    if (i % 2 === 0) {
      require("mldsa-proxy/framing.js").check(calls)
      io.writeFileString("/work/framing" + i, "passed")
    }
    first.acceptNonce(io.readFileString("/work/nonce" + i).trim())
    write("proof" + i, f.sign())
    write("fresh" + i, f.sign())
    write("wrong" + i, f.sign("/wrong"))
    io.writeFileString("/work/ready" + i, "ready")
    first.acceptNonce("reset")
  }
  sleep(60000, true)
} finally {
  h.stop(framing)
  replicas.forEach(r => { r.rs.close(); h.stop(r.listener) })
  f.close()
}

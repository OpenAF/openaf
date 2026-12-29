// A host-owned, revision-pinned grant. Both transports use the same test provider.
var lazySkillFixture = function() {
  var name = "private-v1"
  var root = "skill://" + name + "/"
  var meta = { name: name, description: "Private instructions" }
  var files = {
    "SKILL.md": "---\n" + JSON.stringify(meta) + "\n---\nRead the checklist.",
    "references/guide one.md": "Check the café."
  }
  var manifest = Object.keys(files).map(path => {
    var bytes = af.fromString2Bytes(files[path], "UTF-8")
    return { path: path, size: bytes.length, digest: "sha256:" + sha256(bytes), ref: "internal-key" }
  })
  var item = { name: name, frontmatter: meta, files: manifest }
  var fixture = {
    root: root + "SKILL.md", attachment: root + "references/guide%20one.md",
    identity: { authenticated: true, principal: "owner", tenant: "one", session: "a",
      scopes: ["view"], tools: ["read", "blocked"], token: "secret" },
    files: files, item: item, contexts: [], events: [], reads: 0, revoked: false
  }

  // Reject other identities, changed sessions, stale grants and missing permissions.
  fixture.options = {
    auditSkill: event => fixture.events.push(event),
    resolveSkill: (uri, ctx) => {
      fixture.contexts.push(ctx)
      if (fixture.revoked || uri !== fixture.root || ctx.principal !== "owner" ||
          ctx.tenant !== "one" || ctx.session !== "a" || !ctx.scopes.includes("view") ||
          !ctx.tools.includes("read")) return
      return { catalog: [item], read: request => {
        fixture.reads++
        if (request.ref !== "internal-key") throw new Error("Missing provider ref")
        return files[request.path]
      } }
    }
  }
  return fixture
}

// A local host must explicitly bind its authenticated pipe identity.
ow.loadServer()
load("fixtures/mcp-lazy-skills.js")
var fixture = lazySkillFixture()
var bound
fixture.options.withSkillTool = (ctx, invoke) => {
  bound = ctx
  try { return invoke() } finally { bound = __ }
}
var catalog = ow.server.mcp.createSkillCatalog([], __, fixture.options)
ow.server.mcpStdio({ serverInfo: { name: "test", version: "1" } },
  [{ name: "read", description: "Test", inputSchema: { type: "object" } }],
  { read: () => bound && bound.session === "a" ? "bound" : "missing" }, __, { modern: true, skillCatalog: catalog, skillContext: fixture.identity,
    ttlMs: 2000, cacheScope: "public" })

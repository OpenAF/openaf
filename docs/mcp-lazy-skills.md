# Authenticated, unlisted MCP skills

Use an unlisted package when a trusted service has already issued a client a
specific, revision-bound skill URI. The client calls `skills/get` with
`skill://<name>/SKILL.md` and `resources/read` with a URI from that manifest.
The [MCP Skills extension](https://skills.extensions.modelcontextprotocol.io/)
uses the same operations for advertised and unlisted packages.

Check `ow.server.mcp.supportsSkillResolver === true` after `ow.loadServer()`.
On older runtimes keep using the existing retrieval tools. Do not issue direct
URIs until both the resolver and the host's authentication policy are active.
Keep restricted endpoints free of resolvers.

## Supply a provider on demand

The third argument of `createSkillCatalog(sources, baseDir, options)` is optional.
A resolver-only catalog uses an empty `sources` array. Hosts that forward an array
of sources, including oJobMCP's `Prepare MCP Skills`, can instead include the
options object as a dedicated JavaScript source. Configure only one resolver.
Do not deserialize functions from client input.

```js
ow.loadServer()
var mcp = ow.server.mcp

// grants, storage and recordAudit are trusted application services.
var options = {
  resolveSkill: function(rootUri, ctx) {
    if (!ctx.tenant || !ctx.session || !ctx.scopes || !ctx.scopes.includes("skills.read")) return
    if (!ctx.tools || !ctx.tools.includes("read")) return

    // Check expiry, issuer, tenant, session, package revision and current permissions.
    var grant = grants.authorize(rootUri, ctx)
    if (!grant) return
    return {
      catalog: [grant.manifest],
      read: file => storage.readPinned(grant, file.ref, ctx)
    }
  },
  auditSkill: event => recordAudit(event)
}
var catalog = mcp.createSkillCatalog([], __, options)
```

The resolver receives the canonical **root** even for an attachment read.
Return no value for an unknown or unauthorized URI. Return exactly one fixed
provider entry for an authorized package. Its `name` must match the URI,
`frontmatter` must include that name and a description, and `files` must include
`SKILL.md`. Each file has a relative `path`, UTF-8 or binary byte `size`,
`digest` in `sha256:<64 lowercase hex digits>` form and optional private `ref`.
The reader receives `{ skill, path, ref }` and returns text or `{ bytes, mimeType }`.
Use the authorized storage reference. Never join a client-supplied path to a
filesystem root. Dynamic manifests and directory scans are excluded.

The application owns issuance and revocation. Bind an opaque name to one
immutable revision and authenticated audience. Recheck access **on every
lookup**, including a direct read without a preceding get. Reject stale or
deleted revisions and issue a new URI on changes. OpenAF keeps no cross-request
record of the returned manifest, so replacing both the manifest and bytes under
the same URI defeats revision pinning. Recheck revocation at storage access if
permissions may change during I/O.

## Bind the transport

For HTTP, combine `catalog.methods` with the endpoint methods and use
`mcp.withSkills(description, catalog)` in discovery. Supply a fresh options
object to `replyJSONRPC` or `replyMCP` on each request. For example, inside a
trusted HTTP route with its normal authentication checks already complete,

```js
return ow.server.httpd.replyJSONRPC(server, request, methods, logFn, debugFn, {
  modern: true,
  skillContext: verifiedIdentity,
  tools: () => enabledToolMetadata,
  authorizeRequest: checkPolicy
})
```

`skillContext` accepts a host-verified identity or a zero-argument function
returning the current identity. Without that option, HTTP accepts the host's
authenticated `workflowIdentity` (such as oJobMCP OAuth). An owner label or
shared bearer alone does not establish an identity. Standard OAuth identity
does not automatically supply an application tenant or session. A host that
requires those fields must provide or verify them. Never use client parameters,
`_meta`, or an unverified session header as identity.

For `ow.server.mcpStdio`, pass `{ modern: true, skillCatalog: catalog,
skillContext: currentIdentity }` in the last argument. A dedicated resolver
source may instead provide `stdioContext` for a host-controlled pipe, including
oJobMCP. Authenticate the pipe's principal externally. There is no implicit
local permission. Explicit `skillContext` takes precedence even when it denies
access. For trusted in-process callers `catalog.methodsFor(identity)` returns a
bound method map. Only expose `catalog.methods` to transports.

## Request and disclosure boundaries

* An identity requires `authenticated: true` and a nonempty string `principal`.
  Optional `subject`, `issuer`, `tenant` and `session` are strings. `expiresAt`
  is a finite Unix timestamp in milliseconds. `scopes`, `tools` and `resources`
  are arrays of strings. The frozen snapshot also carries `method`, `transport`,
  `rootUri` and the exact requested `uri`. Credentials and raw requests stay out.
* Tool names are intersected with enabled tools and host authorization.
  `resources`, when supplied, must allow the whole manifest by exact URI.
  Check any required fields in the resolver and deny if absent. The HTTP
  `authorizeRequest` hook returns undefined to allow, or an HTTP response to
  deny. It must handle policy probes for tool names, package roots and manifest
  resources without invoking tools.
* Modern named requests with IDs can resolve misses. Listed names retain their
  entire namespace. Discovery, pagination and templates never invoke the
  resolver. A get validates metadata without reading bytes. A read validates
  membership, size, SHA-256 and, for the root, frontmatter. Existing package
  limits apply. No resolved entry is added to either list.
* Lazy replies use private scope and zero TTL. HTTP adds `Cache-Control: private,
  no-store`. Resolver denials, malformed packages and changed files share a
  generic error. Optional `auditSkill` receives a frozen event with `method`,
  `transport`, `allowed` and, when available, `uriHash` and `principalHash`.
  If auditing throws, the response fails closed. Audit authentication and
  policy rejections that happen before dispatch at the host boundary.

Run `ojob build.yaml` and then `cd tests && java -jar ../openaf.jar --ojob -e
autoTestAll.MCPAdvanced.yaml` with `oJobTest.yaml` available. The fixtures
exercise the catalog, both HTTP handlers and a separate STDIO process.

## Issue a URI from a tool

When `mcp.supportsSkillToolContext === true`, the same resolver source can
supply `withSkillTool(context, invoke)`. OpenAF calls this synchronous wrapper
around dispatched tools. The frozen context includes `tool` (the wire name)
in place of resource URIs. It uses the same identity and tool policy as lookup.
The OAuth adapter maps explicitly allowlisted `tenant` and `sid` claims to
`tenant` and `session` when those fields are absent. It omits all raw claims.

Call `invoke()` exactly once and return its result. An absent context means
the host could not establish authority for grants, including on legacy calls.
Keep normal tool behavior and omit direct URIs. Use a request-local binding,
clear it in `finally`, and never attach authority to the tool argument map.
Do not pass the binding to asynchronous work or share it between requests.
Recheck the audience, revision and expiry again in `resolveSkill`.

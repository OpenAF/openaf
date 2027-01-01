# ow.server.mcp

[Home](../../../index.md) / [All APIs](../../../all-apis.md) / [ow](../../index.md) / [ow.server](../index.md) / [ow.server.mcp](index.md)

<a id="api-ow-server-mcp-createskillcatalog-c7bd6861"></a>

## ow.server.mcp.createSkillCatalog

### ow.server.mcp.createSkillCatalog(sources, baseDir, options) : Map

Builds a Skills over MCP catalog from directories, inline files or providers.
A provider supplies a catalog array or function and a read function taking
`{ skill, path, ref }`. Catalog files supply path, size and SHA-256 digest.
Read functions return UTF-8 text or `{ bytes, mimeType }`.

Optional `options.resolveSkill(rootUri, context)` authorizes unlisted packages on
each modern get/read. Return one provider with a fixed, revision-pinned manifest
or no value to deny. The immutable context comes from the host's `skillContext`,
never RPC parameters. Check principal, tenant, session, tools and scopes before
accessing storage. The resolver may also be supplied as a dedicated source.
Optional synchronous `withSkillTool(context, invoke)` can bind this same verified
identity around a tool call. Always return `invoke()` once, including when
context is undefined (legacy or unauthenticated). Never issue grants then.
`auditSkill(event)` receives redacted outcomes. See docs/mcp-lazy-skills.md.

Sources:

- js/owrap.server.js:2266

<a id="api-ow-server-mcp-decodeheadervalue-5fcff2cf"></a>

## ow.server.mcp.decodeHeaderValue

### ow.server.mcp.decodeHeaderValue(aValue) : String

Decodes a MCP request metadata header value: a &#96;=?base64?&#123;UTF-8 Base64&#125;?=&#96; sentinel is decoded, any other value is returned unchanged. Returns &#95;&#95; if aValue is undefined or the sentinel isn't valid Base64.

Sources:

- js/owrap.server.js:1787

<a id="api-ow-server-mcp-discoverresult-e78d43db"></a>

## ow.server.mcp.discoverResult

### ow.server.mcp.discoverResult(initData, opts) : Map

Builds the mandatory server/discover response (modern era) advertising this server's supported protocol versions, capabilities and identity, plus the required caching hints from the optional opts map (&#123; ttlMs, cacheScope &#125;, normalized by &#96;ow.server.mcp.normalizeCacheHints&#96;; default 0 and "private").

Sources:

- js/owrap.server.js:2125

<a id="api-ow-server-mcp-encodeheadervalue-0009900e"></a>

## ow.server.mcp.encodeHeaderValue

### ow.server.mcp.encodeHeaderValue(aValue) : String

Encodes aValue for a MCP request metadata header (e.g. Mcp-Name). Values that are not plain printable ASCII, or that already look like the Base64 sentinel, are encoded as &#96;=?base64?&#123;UTF-8 Base64&#125;?=&#96;; other values are returned unchanged.

Sources:

- js/owrap.server.js:1773

<a id="api-ow-server-mcp-eraof-0403f521"></a>

## ow.server.mcp.eraOf

### ow.server.mcp.eraOf(reqObj) : String

Classifies a parsed JSON-RPC request as "modern" (carries a modern params.&#95;meta protocol version), "legacy-initialize" (an initialize handshake request) or "legacy-stateless" (any other request, handled statelessly per today's default behavior).

Sources:

- js/owrap.server.js:2054

<a id="api-ow-server-mcp-headerannotations-0f8cc98d"></a>

## ow.server.mcp.headerAnnotations

### ow.server.mcp.headerAnnotations(anInputSchema) : Map

Collects the &#96;x-mcp-header&#96; annotations of a tool's inputSchema (2026-07-28 Streamable HTTP custom headers). Returns &#123; valid, error, params &#125; where params is an array of &#123; header, path, type &#125;: header is the &#96;Mcp-Param-&#123;header&#125;&#96; name portion, path the chain of property names inside the tool arguments and type the property's JSON type. An annotation is invalid (valid false, error says why) unless it is reached only through &#96;properties&#96; keywords, is a non-empty HTTP token (RFC 9110 tchar), is case-insensitively unique and annotates a property of type "string", "integer" or "boolean".

Sources:

- js/owrap.server.js:1832

<a id="api-ow-server-mcp-headermismatcherror-78877ed6"></a>

## ow.server.mcp.headerMismatchError

### ow.server.mcp.headerMismatchError(anId, aMessage) : Map

Builds a JSON-RPC HeaderMismatch (-32020) error response.

Sources:

- js/owrap.server.js:1822

<a id="api-ow-server-mcp-headervalue-ae3a1ae1"></a>

## ow.server.mcp.headerValue

### ow.server.mcp.headerValue(aHeaders, aName) : String

Returns the value of the HTTP header aName from the aHeaders map using a case-insensitive name lookup (HTTP header names are case-insensitive), or &#95;&#95; if not present.

Sources:

- js/owrap.server.js:1759

<a id="api-ow-server-mcp-invalidparamserror-5d646fbc"></a>

## ow.server.mcp.invalidParamsError

### ow.server.mcp.invalidParamsError(anId, aMessage, aData) : Map

Builds a JSON-RPC Invalid Params (-32602) error response, used when a modern-era request is missing a required params.&#95;meta field (e.g. io.modelcontextprotocol/clientCapabilities).

Sources:

- js/owrap.server.js:2086

<a id="api-ow-server-mcp-ismodern-21ec9d17"></a>

## ow.server.mcp.isModern

### ow.server.mcp.isModern(aVersion) : boolean

Returns true if aVersion is a protocol version string on or after the modern (stateless, 2026-07-28+) era. Protocol version strings are YYYY-MM-DD so lexicographic comparison is a valid chronological ordering.

Sources:

- js/owrap.server.js:2003

<a id="api-ow-server-mcp-metaclientcapabilities-4b843ffe"></a>

## ow.server.mcp.metaClientCapabilities

### ow.server.mcp.metaClientCapabilities(reqObj) : Map

Extracts the per-request client capabilities from params.&#95;meta&#91;"io.modelcontextprotocol/clientCapabilities"&#93;, or &#95;&#95; if not present.

Sources:

- js/owrap.server.js:2040

<a id="api-ow-server-mcp-metaprotocolversion-061c895a"></a>

## ow.server.mcp.metaProtocolVersion

### ow.server.mcp.metaProtocolVersion(reqObj) : String

Extracts the modern per-request protocol version from a parsed JSON-RPC request's params.&#95;meta field (io.modelcontextprotocol/protocolVersion), or &#95;&#95; if not present.

Sources:

- js/owrap.server.js:2026

<a id="api-ow-server-mcp-namesourceof-209b15dc"></a>

## ow.server.mcp.nameSourceOf

### ow.server.mcp.nameSourceOf(reqObj) : String

Returns the request body value that the Mcp-Name header must mirror: params.name for tools/call and prompts/get, params.uri for resources/read, params.taskId for tasks/get, tasks/update and tasks/cancel (tasks extension), or &#95;&#95; for any other method.

Sources:

- js/owrap.server.js:1806

<a id="api-ow-server-mcp-normalizecachehints-79ba2cee"></a>

## ow.server.mcp.normalizeCacheHints

### ow.server.mcp.normalizeCacheHints(aTTL, aScope) : Map

Returns valid CacheableResult hints &#123; ttlMs, cacheScope &#125;: ttlMs is an integer &#62;= 0 (default 0) and cacheScope is "public" or "private" (default "private").

Sources:

- js/owrap.server.js:1990

<a id="api-ow-server-mcp-openworkflows-2d6c1c42"></a>

## ow.server.mcp.openWorkflows

### ow.server.mcp.openWorkflows(definitions, options) : Map

Opens an endpoint's durable MCP Tasks and form continuation store. Definitions
bind wire tool names to inline, managed or external callbacks. Close the returned
runtime when the endpoint stops. Use a private state file per endpoint.

Sources:

- js/owrap.server.js:2583

<a id="api-ow-server-mcp-paramheaders-86f4215b"></a>

## ow.server.mcp.paramHeaders

### ow.server.mcp.paramHeaders(anInputSchema, anArguments) : Map

Returns the &#96;Mcp-Param-&#123;Name&#125;&#96; request headers a client must send for a tools/call with anArguments given the tool's anInputSchema (strings as-is, integers in decimal, booleans as "true"/"false", Base64 sentinel encoded when needed). Absent or null arguments produce no header. Returns &#123;&#125; for invalid annotations.

Sources:

- js/owrap.server.js:1890

<a id="api-ow-server-mcp-paramvalueof-a88762f4"></a>

## ow.server.mcp.paramValueOf

### ow.server.mcp.paramValueOf(anArguments, aPath) : Object

Returns the tool argument value at aPath (array of property names) or &#95;&#95; if absent or null.

Sources:

- js/owrap.server.js:1875

<a id="api-ow-server-mcp-requestmeta-6de509e9"></a>

## ow.server.mcp.requestMeta

### ow.server.mcp.requestMeta(reqObj) : Map

Returns the request's params.&#95;meta map (per the spec, &#95;meta is nested inside params, not a top-level JSON-RPC envelope field), or &#95;&#95; if not present.

Sources:

- js/owrap.server.js:2014

<a id="api-ow-server-mcp-toolsof-67037054"></a>

## ow.server.mcp.toolsOf

### ow.server.mcp.toolsOf(mapOfFunctions, opts) : Function

Returns a function listing the server's tool definitions for &#96;Mcp-Param-&#123;Name&#125;&#96; validation: opts.tools (an array or a function returning one) when given, otherwise the tools returned by mapOfFunctions&#91;"tools/list"&#93; (following nextCursor), or &#95;&#95; when neither is available.

Sources:

- js/owrap.server.js:1966

<a id="api-ow-server-mcp-unsupportedversionerror-2edc1a52"></a>

## ow.server.mcp.unsupportedVersionError

### ow.server.mcp.unsupportedVersionError(anId, aRequestedVersion) : Map

Builds a JSON-RPC UnsupportedProtocolVersionError (-32022) response listing the versions this server supports.

Sources:

- js/owrap.server.js:2068

<a id="api-ow-server-mcp-validateheaders-122306c3"></a>

## ow.server.mcp.validateHeaders

### ow.server.mcp.validateHeaders(aHeaders, reqObj, aVersion, aTools) : Map

Validates the 2026-07-28 Streamable HTTP request metadata headers of a modern-era request against its body: MCP-Protocol-Version must equal aVersion (the params.&#95;meta protocol version), Mcp-Method must equal the JSON-RPC method and, for the methods listed in &#96;ow.server.mcp.nameSourceOf&#96;, Mcp-Name (Base64 sentinel decoded) must equal the corresponding params.name/params.uri/params.taskId. Header values are compared case-sensitively. For tools/call, when aTools (an array of tool definitions, or a function returning one) is given, every &#96;x-mcp-header&#96; annotated argument present in the body must be mirrored by its &#96;Mcp-Param-&#123;Name&#125;&#96; header and every such header must match its argument (integers compared numerically). Returns a HeaderMismatch (-32020) error response map, to be sent with HTTP 400, or &#95;&#95; if the headers are valid.

Sources:

- js/owrap.server.js:1908

<a id="api-ow-server-mcp-wrapresult-a07ccfbf"></a>

## ow.server.mcp.wrapResult

### ow.server.mcp.wrapResult(aBody, anEra, opts) : Map

Wraps a MCP result body per the negotiated era. Legacy eras ("legacy-initialize"/"legacy-stateless") return aBody unchanged -- zero behavior change for existing callers. The "modern" era merges in the required resultType ("complete"), and, when opts.isList is true (any cacheable method, see &#96;ow.server.mcp.cacheableMethods&#96;) and the result is complete, CacheableResult fields (ttlMs, cacheScope) normalized by &#96;ow.server.mcp.normalizeCacheHints&#96; (opts.ttlMs default 0, opts.cacheScope default "private"). Interim (e.g. input&#95;required) results carry no caching hints. When opts.serverInfo is given, it is advertised (SHOULD, per spec) as result.&#95;meta&#91;"io.modelcontextprotocol/serverInfo"&#93;.

Sources:

- js/owrap.server.js:2099


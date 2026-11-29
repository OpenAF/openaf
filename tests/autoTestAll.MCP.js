// Copyright 2023 Nuno Aguiar

(function() {
    var withOAuthMCPServer = function(testFn) {
        ow.loadServer();

        var port = findRandomOpenPort();
        var hs = ow.server.httpd.start(port, "127.0.0.1");
        var state = {
            tokenRequests: [],
            authorizeRequests: [],
            mcpAuthHeaders: []
        };
        var issuer = "http://127.0.0.1:" + port + "/as";
        var resource = "http://127.0.0.1:" + port + "/mcp";

        ow.server.httpd.route(hs, {
            "/.well-known/oauth-protected-resource/mcp": function(req) {
                return ow.server.httpd.reply({
                    resource: resource,
                    authorization_servers: [ issuer ]
                }, 200, "application/json", {});
            },
            "/.well-known/oauth-authorization-server/as": function(req) {
                return ow.server.httpd.reply({
                    issuer: issuer,
                    authorization_endpoint: issuer + "/authorize",
                    token_endpoint: issuer + "/token"
                }, 200, "application/json", {});
            },
            "/as/authorize": function(req) {
                state.authorizeRequests.push(req.params);
                return ow.server.httpd.reply("ok", 200, "text/plain", {});
            },
            "/as/token": function(req) {
                var body = (isDef(req.files) && isDef(req.files.postData)) ? req.files.postData : req.data;
                var params = isMap(req.params) ? clone(req.params) : {};
                if (isString(body) && body.length > 0) params = merge(params, ow.server.rest.parseQuery(body));
                state.tokenRequests.push(params);
                return ow.server.httpd.reply({
                    access_token: "token-" + state.tokenRequests.length,
                    token_type: "Bearer",
                    expires_in: 3600
                }, 200, "application/json", {});
            },
            "/mcp": function(req) {
                state.mcpAuthHeaders.push(req.header.authorization);

                var body = (isDef(req.files) && isDef(req.files.postData)) ? req.files.postData : req.data;
                var rpc = jsonParse(body);
                var isNotification = isUnDef(rpc.id) || isNull(rpc.id);
                var result;

                switch(rpc.method) {
                case "initialize":
                    result = {
                        protocolVersion: "2025-06-18",
                        capabilities: {},
                        serverInfo: { name: "OAuth MCP", version: "1.0.0" }
                    };
                    break;
                case "notifications/initialized":
                    return ow.server.httpd.reply("", 204, "text/plain", {});
                case "tools/list":
                    result = {
                        tools: [
                            {
                                name: "ping",
                                description: "Ping tool",
                                inputSchema: { type: "object", properties: {} }
                            }
                        ]
                    };
                    break;
                case "tools/call":
                    result = {
                        content: [{ type: "text", text: "pong" }],
                        isError: false
                    };
                    break;
                default:
                    result = {};
                }

                if (isNotification) return ow.server.httpd.reply("", 204, "text/plain", {});

                var responseHeaders = {};
                if (rpc.method == "initialize") responseHeaders["mcp-session-id"] = "test-session-1";

                return ow.server.httpd.reply({
                    jsonrpc: "2.0",
                    result: result,
                    id: rpc.id
                }, 200, "application/json", responseHeaders);
            }
        });

        try {
            testFn({
                port: port,
                hs: hs,
                issuer: issuer,
                resource: resource,
                state: state
            });
        } finally {
            ow.server.httpd.stop(hs);
        }
    };

    exports.testOAuthDiscoveryClientCredentials = function() {
        withOAuthMCPServer(function(ctx) {
            var client = $mcp({
                type: "remote",
                url: ctx.resource,
                auth: {
                    type: "oauth2",
                    grantType: "client_credentials",
                    clientId: "client-a",
                    clientSecret: "secret-a"
                }
            });

            try {
                client.initialize();
                var tools = client.listTools();
                ow.test.assert(tools.tools[0].name, "ping", "Discovered MCP OAuth client should list tools.");
                ow.test.assert(ctx.state.tokenRequests.length > 0, true, "OAuth token endpoint should be called.");
                ow.test.assert(ctx.state.tokenRequests[0].resource, ctx.resource, "OAuth token request should include the MCP resource.");
                ow.test.assert(ctx.state.tokenRequests[0].grant_type, "client_credentials", "OAuth token request should preserve client_credentials grant.");
                ow.test.assert(ctx.state.mcpAuthHeaders[0], "Bearer token-1", "MCP request should include the discovered bearer token.");
            } finally {
                client.destroy();
            }
        });
    };

    exports.testOAuthAuthorizationCodeBuildsAuthorizationURL = function() {
        withOAuthMCPServer(function(ctx) {
            var capturedURL;
            var client = $mcp({
                type: "remote",
                url: ctx.resource,
                auth: {
                    type: "oauth2",
                    grantType: "authorization_code",
                    clientId: "public-client",
                    redirectURI: "http://127.0.0.1/callback",
                    promptForCode: false,
                    disableOpenBrowser: true,
                    onAuthorizationURL: function(url) { capturedURL = url; }
                }
            });

            try {
                var failed = false;
                try {
                    client.initialize();
                } catch(e) {
                    failed = String(e).indexOf("authorization code required") >= 0;
                }

                ow.test.assert(failed, true, "Authorization code flow without a code should stop after building the authorization URL.");
                ow.test.assert(isDef(capturedURL), true, "Authorization URL callback should receive the generated URL.");
                ow.test.assert(capturedURL.indexOf(ctx.issuer + "/authorize") == 0, true, "Authorization URL should come from discovered metadata.");
                ow.test.assert(capturedURL.indexOf("resource=" + encodeURIComponent(ctx.resource)) >= 0, true, "Authorization URL should include the MCP resource parameter.");
                ow.test.assert(capturedURL.indexOf("code_challenge=") >= 0, true, "Authorization URL should include a PKCE code challenge.");
                ow.test.assert(capturedURL.indexOf("code_challenge_method=S256") >= 0, true, "Authorization URL should use S256 PKCE.");
            } finally {
                client.destroy();
            }
        });
    };

    exports.testOAuthCallbackUsesServerHelper = function() {
        withOAuthMCPServer(function(ctx) {
            var original = ow.server.httpd.oauth2, used = 0
            ow.server.httpd.oauth2 = function(options) {
                used++
                ow.test.assert(options.tokenStore, false, "MCP owns persistence without nested helper storage.")
                return original.call(this, options)
            }
            var config = {
                type: "remote", url: ctx.resource,
                auth: {
                    type: "oauth2", grantType: "authorization_code", clientId: "public-client",
                    redirectURI: "http://127.0.0.1:" + findRandomOpenPort() + "/callback",
                    callback: true, disableOpenBrowser: true, loginTimeoutMs: 1000,
                    onAuthorizationURL: function(url) {
                        var params = ow.server.rest.parseQuery(String(new java.net.URI(url).getRawQuery()))
                        $rest().get(config.auth.redirectURI + "?state=" + params.state + "&code=callback-code")
                    }
                }
            }
            var client = $mcp(config)
            try {
                client.initialize()
                ow.test.assert(client.callTool("ping", {}).content[0].text, "pong", "Callback-authenticated MCP tool call.")
                ow.test.assert(used, 1, "MCP delegates callback login to server helper once.")
                ow.test.assert(ctx.state.tokenRequests.length, 1, "One code exchange across initialization and tool call.")
                ow.test.assert(ctx.state.tokenRequests[0].code, "callback-code", "Callback code exchanged.")
                ow.test.assert(ctx.state.tokenRequests[0].resource, ctx.resource, "Discovered MCP resource passed to helper.")
                ow.test.assert(ctx.state.mcpAuthHeaders.every(function(h) { return h === "Bearer token-1"; }), true, "MCP requests use received token.")
            } finally {
                client.destroy()
                ow.server.httpd.oauth2 = original
            }
        })
    }

    exports.testOAuthAuthorizationCodeTokenExchange = function() {
        withOAuthMCPServer(function(ctx) {
            var client = $mcp({
                type: "remote",
                url: ctx.resource,
                auth: {
                    type: "oauth2",
                    grantType: "authorization_code",
                    clientId: "public-client",
                    redirectURI: "http://127.0.0.1/callback",
                    authorizationCode: "auth-code-123",
                    disableOpenBrowser: true
                }
            });

            try {
                client.initialize();
                var res = client.callTool("ping", {});
                ow.test.assert(res.content[0].text, "pong", "Authorization code flow should authenticate the MCP call.");
                ow.test.assert(ctx.state.tokenRequests.length > 0, true, "Authorization code flow should exchange the code for a token.");
                ow.test.assert(ctx.state.tokenRequests[0].grant_type, "authorization_code", "Authorization code grant should be used.");
                ow.test.assert(ctx.state.tokenRequests[0].resource, ctx.resource, "Authorization code token exchange should include the MCP resource.");
                ow.test.assert(isDef(ctx.state.tokenRequests[0].code_verifier), true, "Authorization code token exchange should include a PKCE verifier.");
                ow.test.assert(ctx.state.tokenRequests[0].code, "auth-code-123", "Authorization code token exchange should use the provided authorization code.");
                ow.test.assert(ctx.state.mcpAuthHeaders[0], "Bearer token-1", "Authorization code flow should send the bearer token to the MCP server.");
            } finally {
                client.destroy();
            }
        });
    };

    exports.testGetClientInfoIncludesJSONRPCMCPData = function() {
        withOAuthMCPServer(function(ctx) {
            var client = $mcp({
                type: "remote",
                strict: false,
                url: ctx.resource,
                auth: {
                    type: "oauth2",
                    grantType: "client_credentials",
                    clientId: "client-a",
                    clientSecret: "secret-a"
                }
            });

            try {
                client.initialize({ name: "TestClient", version: "9.9.9" });
                var info = client.getClientInfo();

                ow.test.assert(info.lastRequest.method, "initialize", "getClientInfo should include the last JSON-RPC method.");
                ow.test.assert(info.lastRequest.params.protocolVersion, "2025-06-18", "getClientInfo should include initialize protocolVersion.")
                ow.test.assert(info.lastRequest.params.clientInfo.name, "TestClient", "getClientInfo should include sent clientInfo.");
                ow.test.assert(info.lastResponse.jsonrpc, "2.0", "getClientInfo should include raw JSON-RPC response envelope.");
                ow.test.assert(info.lastResponse.result.serverInfo.name, "OAuth MCP", "getClientInfo should include JSON-RPC result data.");
                ow.test.assert(info.session.mcpSessionId, "test-session-1", "getClientInfo should include captured MCP session id.");
                ow.test.assert(info.initialize.protocolVersion, "2025-06-18", "getClientInfo should include initialize result data.")
            } finally {
                client.destroy()
            }
        })
    }

    exports.testRemoteMCPClosesRequestHTTPClients = function() {
        withOAuthMCPServer(function(ctx) {
            var originalFactory = ow.obj.rest.connectionFactory
            var clients = []
            var client
            var destroyed = false

            ow.obj.rest.connectionFactory = function() {
                var http = originalFactory()
                var originalClose = http.close
                http.close = function() {
                    clients.push(http)
                    return originalClose.apply(http, arguments)
                }
                return http
            }

            try {
                client = $mcp({ type: "remote", strict: false, url: ctx.resource })
                client.initialize({ name: "TestClient", version: "9.9.9" })
                client.destroy()
                destroyed = true
                ow.test.assert(clients.length, 2, "Remote MCP should close both the request and session DELETE HTTP clients.")
            } finally {
                ow.obj.rest.connectionFactory = originalFactory
                if (isDef(client) && !destroyed) client.destroy()
            }
        })
    }

    // Dual-era HTTP MCP server fixture: exercises the real ow.server.httpd.replyJSONRPC(..., {modern:true})
    // code path added for the 2026-07-28 protocol era, side-by-side with the legacy initialize handshake.
    var withDualEraMCPServer = function(testFn) {
        ow.loadServer()

        var port = findRandomOpenPort()
        var hs = ow.server.httpd.start(port, "127.0.0.1")
        var description = {
            serverInfo: { name: "Dual-Era MCP", version: "1.0.0" },
            capabilities: { tools: { listChanged: false } }
        }
        var rpcFns = {
            initialize: params => merge({ protocolVersion: "2025-06-18" }, description),
            "notifications/initialized": () => ({}),
            "tools/list": () => ({ tools: [{ name: "ping", description: "Ping tool", inputSchema: { type: "object", properties: {} } }] }),
            "tools/call": params => ({ content: [{ type: "text", text: "pong" }], isError: false }),
            "server/discover": () => ow.server.mcp.discoverResult(description)
        }

        var requests = []
        ow.server.httpd.route(hs, {
            "/mcp": req => {
                requests.push(req)
                return ow.server.httpd.replyJSONRPC(hs, req, rpcFns, function() {}, function() {}, { modern: true, serverInfo: description.serverInfo })
            }
        })

        try {
            testFn({ port: port, hs: hs, url: "http://127.0.0.1:" + port + "/mcp", fns: rpcFns, requests: requests })
        } finally {
            ow.server.httpd.stop(hs)
        }
    }

    exports.testMCPAutoClientNegotiatesModernEraWithDualEraServer = function() {
        withDualEraMCPServer(function(ctx) {
            var client = $mcp({ type: "remote", strict: false, url: ctx.url, protocolVersion: "auto" })
            try {
                client.initialize({ name: "TestClient", version: "9.9.9" })
                ow.test.assert(client.getClientInfo().era, "modern", "protocolVersion:'auto' should negotiate the modern era against a dual-era server.")

                var tools = client.listTools()
                ow.test.assert(tools.tools[0].name, "ping", "Modern-era client should still list tools normally.")
                ow.test.assert(tools.resultType, "complete", "Modern-era tools/list result should carry resultType.")
                ow.test.assert(isNumber(tools.ttlMs), true, "Modern-era tools/list result should carry ttlMs (CacheableResult).")
                ow.test.assert(isString(tools.cacheScope), true, "Modern-era tools/list result should carry cacheScope (CacheableResult).")

                var res = client.callTool("ping", {})
                ow.test.assert(res.content[0].text, "pong", "Modern-era callTool should still work.")
                ow.test.assert(res.resultType, "complete", "Modern-era tools/call result should carry resultType.")
            } finally {
                client.destroy()
            }
        })
    }

    exports.testMCPAutoClientFallsBackToLegacyServer = function() {
        withOAuthMCPServer(function(ctx) {
            // This fixture server (see withOAuthMCPServer above) has no server/discover method and answers
            // initialize with a fixed 2025-06-18, i.e. exactly the legacy-only server this task must not regress.
            var client = $mcp({ type: "remote", strict: false, url: ctx.resource, protocolVersion: "auto" })
            try {
                client.initialize({ name: "TestClient", version: "9.9.9" })
                ow.test.assert(client.getClientInfo().era, "legacy", "protocolVersion:'auto' should fall back to the legacy era against a legacy-only server.")

                var tools = client.listTools()
                ow.test.assert(tools.tools[0].name, "ping", "Legacy fallback should still list tools normally.")
                ow.test.assert(isUnDef(tools.resultType), true, "Legacy-era results must stay unwrapped (no resultType) -- zero behavior change.")
            } finally {
                client.destroy()
            }
        })
    }

    exports.testMCPLegacyClientUnaffectedByDualEraServer = function() {
        withDualEraMCPServer(function(ctx) {
            // A plain (non-"auto") client is the overwhelming majority case today: it must behave identically
            // whether or not the server it talks to has opted into modern-era support.
            var client = $mcp({ type: "remote", strict: false, url: ctx.url })
            try {
                client.initialize({ name: "TestClient", version: "9.9.9" })
                ow.test.assert(client.getClientInfo().era, "legacy", "Default client should stay on the legacy era even against a dual-era server.")

                var tools = client.listTools()
                ow.test.assert(tools.tools[0].name, "ping", "Legacy client should list tools normally against a dual-era server.")
                ow.test.assert(isUnDef(tools.resultType), true, "Legacy client's result must stay unwrapped against a dual-era server.")
            } finally {
                client.destroy()
            }
        })
    }

    exports.testMCPModernServerRejectsUnsupportedProtocolVersion = function() {
        withDualEraMCPServer(function(ctx) {
            var client = $mcp({ type: "remote", strict: false, url: ctx.url })
            try {
                var res = client.exec("tools/list", {
                    _meta: {
                        "io.modelcontextprotocol/protocolVersion": "1900-01-01",
                        "io.modelcontextprotocol/clientCapabilities": {}
                    }
                })
                ow.test.assert(isMap(res.error), true, "An unsupported modern protocol version should return a JSON-RPC error.")
                ow.test.assert(res.error.code, -32022, "Unsupported protocol version should use the reserved -32022 error code.")
                ow.test.assert(res.error.data.requested, "1900-01-01", "UnsupportedProtocolVersionError should echo the requested version.")
                ow.test.assert(res.error.data.supported.indexOf("2026-07-28") >= 0, true, "UnsupportedProtocolVersionError should list this server's supported versions.")
            } finally {
                client.destroy()
            }
        })
    }

    exports.testMCPServerDiscoverIsProbeableWithoutClientCapabilities = function() {
        withDualEraMCPServer(function(ctx) {
            // A client probing era support (per spec) may call server/discover before it knows what capabilities
            // to declare; server/discover must not itself require io.modelcontextprotocol/clientCapabilities.
            var client = $mcp({ type: "remote", strict: false, url: ctx.url })
            try {
                var res = client.exec("server/discover", {
                    _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" }
                })
                ow.test.assert(isDef(res.error), false, "A bare server/discover probe (no clientCapabilities yet) must not be rejected.")
                ow.test.assert(res.protocolVersions.indexOf("2026-07-28") >= 0, true, "server/discover should advertise the modern protocol version.")
            } finally {
                client.destroy();
            }
        });
    };

    // Calls replyJSONRPC directly with a synthetic HTTP request (header names as the HTTP server lowercases them)
    var replyRPC = function(fns, body, header, opts) {
        var r = ow.server.httpd.replyJSONRPC(__, { method: "POST", uri: "/mcp", header: header || {}, files: { postData: stringify(body, __, "") } }, fns, function() {}, function() {}, merge({ modern: true }, opts || {}))
        return { status: r.status, body: jsonParse(r.data) }
    }
    var modernMeta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} }

    exports.testMCPModernServerValidatesRequestHeaders = function() {
        ow.loadServer()
        var fns = {
            "tools/call": params => ({ content: [{ type: "text", text: "ok:" + params.name }], isError: false }),
            "tools/list": () => ({ tools: [] })
        }
        var call = name => ({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: name, arguments: {}, _meta: modernMeta } })
        var good = { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/call", "mcp-name": "ping" }

        // Valid headers
        var res = replyRPC(fns, call("ping"), good)
        ow.test.assert(res.status, 200, "Matching request headers should be accepted.")
        ow.test.assert(res.body.result.content[0].text, "ok:ping", "Matching request headers should reach the method.")
        res = replyRPC(fns, call("ping"), { "MCP-PROTOCOL-VERSION": "2026-07-28", "Mcp-Method": "tools/call", "MCP-NAME": "ping" })
        ow.test.assert(res.status, 200, "Header names should be matched case-insensitively.")
        res = replyRPC(fns, { jsonrpc: "2.0", id: 2, method: "tools/list", params: { _meta: modernMeta } }, { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/list" })
        ow.test.assert(res.status, 200, "Mcp-Name should only be required for tools/call, prompts/get and resources/read.")

        // Missing or mismatched headers
        var expectMismatch = (header, label) => {
            var r = replyRPC(fns, call("ping"), header)
            ow.test.assert(r.status, 400, label + " should be rejected with HTTP 400.")
            ow.test.assert(r.body.error.code, -32020, label + " should use the HeaderMismatch -32020 error code.")
            ow.test.assert(r.body.id, 1, label + " should keep the request id.")
            return r
        }
        expectMismatch(merge(good, { "mcp-method": __ }), "A missing Mcp-Method header")
        expectMismatch({ "mcp-protocol-version": "2026-07-28", "mcp-name": "ping" }, "An absent Mcp-Method header")
        expectMismatch({ "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/call" }, "An absent Mcp-Name header")
        expectMismatch({ "mcp-method": "tools/call", "mcp-name": "ping" }, "An absent MCP-Protocol-Version header")
        expectMismatch(merge(good, { "mcp-protocol-version": "2025-06-18" }), "A mismatched MCP-Protocol-Version header")
        expectMismatch(merge(good, { "mcp-method": "Tools/Call" }), "A differently-cased Mcp-Method value")
        var r = expectMismatch(merge(good, { "mcp-name": "pong" }), "A mismatched Mcp-Name header")
        ow.test.assert(r.body.error.message.indexOf("Mcp-Name") >= 0, true, "HeaderMismatch should name the mismatched header.")

        // Base64 sentinel encoding
        var encoded = ow.server.mcp.encodeHeaderValue("café ☕")
        ow.test.assert(encoded.indexOf("=?base64?") == 0, true, "Non-ASCII names should use the Base64 sentinel.")
        ow.test.assert(ow.server.mcp.decodeHeaderValue(encoded), "café ☕", "Base64 sentinel should round-trip UTF-8.")
        ow.test.assert(ow.server.mcp.encodeHeaderValue("=?base64?abc?="), "=?base64?" + String(java.util.Base64.getEncoder().encodeToString(new java.lang.String("=?base64?abc?=").getBytes("UTF-8"))) + "?=", "Sentinel-like ASCII values should be encoded too.")
        ow.test.assert(ow.server.mcp.encodeHeaderValue("ping"), "ping", "Plain ASCII values should stay unencoded.")
        res = replyRPC(fns, call("café ☕"), merge(good, { "mcp-name": encoded }))
        ow.test.assert(res.status, 200, "A Base64-encoded Mcp-Name should be decoded before comparison.")

        // Tasks extension: Mcp-Name carries params.taskId
        fns["tasks/get"] = params => ({ taskId: params.taskId, status: "working" })
        var taskGet = { jsonrpc: "2.0", id: 4, method: "tasks/get", params: { taskId: "t-1", _meta: modernMeta } }
        res = replyRPC(fns, taskGet, { "mcp-protocol-version": "2026-07-28", "mcp-method": "tasks/get", "mcp-name": "t-1" })
        ow.test.assert(res.status, 200, "tasks/get with Mcp-Name equal to params.taskId should be accepted.")
        res = replyRPC(fns, taskGet, { "mcp-protocol-version": "2026-07-28", "mcp-method": "tasks/get", "mcp-name": "t-2" })
        ow.test.assert([res.status, res.body.error.code], [400, -32020], "tasks/get with a mismatched Mcp-Name should be rejected.")

        // replyMCP applies the same validation
        var mcpRes = ow.server.httpd.replyMCP(__, { method: "POST", uri: "/mcp", header: merge(good, { "mcp-name": "pong" }), files: { postData: stringify(call("ping"), __, "") } }, fns, function() {}, function() {}, { modern: true })
        ow.test.assert([mcpRes.status, jsonParse(mcpRes.data).error.code], [400, -32020], "replyMCP should reject a mismatched Mcp-Name.")

        // Legacy era is not affected
        res = replyRPC(fns, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "ping", arguments: {} } }, {})
        ow.test.assert(res.status, 200, "Legacy-era requests should not require the modern request headers.")
        res = replyRPC(fns, call("ping"), {}, { modern: false })
        ow.test.assert(res.status, 200, "Servers that did not opt into the modern era should not validate the headers.")
    }

    exports.testMCPModernCacheHints = function() {
        ow.loadServer()

        // server/discover hints
        var d = ow.server.mcp.discoverResult({ serverInfo: { name: "x" } })
        ow.test.assert([d.ttlMs, d.cacheScope], [0, "private"], "server/discover should default to ttlMs 0 and private scope.")
        d = ow.server.mcp.discoverResult({}, { ttlMs: 60000, cacheScope: "public" })
        ow.test.assert([d.ttlMs, d.cacheScope], [60000, "public"], "server/discover should carry the configured caching hints.")
        d = ow.server.mcp.discoverResult({}, { ttlMs: -5, cacheScope: "shared" })
        ow.test.assert([d.ttlMs, d.cacheScope], [0, "private"], "Invalid caching hints should normalize to 0/private.")
        ow.test.assert(ow.server.mcp.normalizeCacheHints("1500.7", "public").ttlMs, 1500, "ttlMs should be an integer.")

        // Configured hints on HTTP results
        var fns = {
            "resources/read": params => params.uri == "ask:me" ? { resultType: "input_required", inputRequests: {} } : { contents: [{ uri: params.uri, text: "x" }] },
            "tools/call": () => ({ content: [], isError: false }),
            "tools/list": () => ({ tools: [] })
        }
        var opts = { ttlMs: 30000, cacheScope: "public" }
        var read = uri => replyRPC(fns, { jsonrpc: "2.0", id: 1, method: "resources/read", params: { uri: uri, _meta: modernMeta } }, { "mcp-protocol-version": "2026-07-28", "mcp-method": "resources/read", "mcp-name": uri }, opts)
        var res = read("data:item")
        ow.test.assert(res.status, 200, "resources/read with matching headers should succeed.")
        ow.test.assert([res.body.result.ttlMs, res.body.result.cacheScope], [30000, "public"], "resources/read should carry the configured caching hints.")
        res = read("ask:me")
        ow.test.assert(isUnDef(res.body.result.ttlMs) && isUnDef(res.body.result.cacheScope), true, "input_required results should carry no caching hints.")
        res = replyRPC(fns, { jsonrpc: "2.0", id: 2, method: "tools/list", params: { _meta: modernMeta } }, { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/list" }, opts)
        ow.test.assert([res.body.result.ttlMs, res.body.result.cacheScope], [30000, "public"], "tools/list should carry the configured caching hints.")
        res = replyRPC(fns, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "t", arguments: {}, _meta: modernMeta } }, { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/call", "mcp-name": "t" }, opts)
        ow.test.assert(isUnDef(res.body.result.ttlMs), true, "tools/call results should not be cacheable.")
    }

    // Modern-only HTTP MCP fixture with caching hints, counting requests per method and capturing headers
    var withCacheableMCPServer = function(replyOpts, testFn) {
        ow.loadServer()
        var port = findRandomOpenPort()
        var hs = ow.server.httpd.start(port, "127.0.0.1")
        var description = { serverInfo: { name: "Cacheable MCP", version: "1.0.0" }, capabilities: { tools: {}, resources: {} } }
        var hits = {}, requests = [], tools = [{ name: "ping", inputSchema: { type: "object", properties: {} } }]
        var count = (method, fn) => params => {
            hits[method] = (hits[method] || 0) + 1
            return fn(params)
        }
        var rpcFns = {
            "server/discover": count("server/discover", () => ow.server.mcp.discoverResult(description, replyOpts)),
            "tools/list": count("tools/list", () => ({ tools: tools })),
            "tools/call": count("tools/call", params => ({ content: [{ type: "text", text: "called:" + params.name }], isError: false })),
            "resources/read": count("resources/read", params => ({ contents: [{ uri: params.uri, text: "v" + hits["resources/read"] }] }))
        }
        ow.server.httpd.route(hs, {
            "/mcp": req => {
                requests.push(req)
                return ow.server.httpd.replyJSONRPC(hs, req, rpcFns, function() {}, function() {}, merge({ modern: true, serverInfo: description.serverInfo }, replyOpts))
            }
        })
        try {
            testFn({ url: "http://127.0.0.1:" + port + "/mcp", hits: hits, requests: requests, tools: tools })
        } finally {
            ow.server.httpd.stop(hs)
        }
    }

    exports.testMCPClientSendsSpecRequestHeaders = function() {
        withCacheableMCPServer({}, function(ctx) {
            var client = $mcp({ type: "remote", strict: false, url: ctx.url, protocolVersion: "auto" })
            try {
                client.initialize()
                ow.test.assert(client.getClientInfo().era, "modern", "The server/discover probe should pass strict header validation.")
                ow.test.assert(ctx.requests[0].header["mcp-protocol-version"], "2026-07-28", "The probe should send the per-request protocol version header.")
                ow.test.assert(ctx.requests[0].header["mcp-method"], "server/discover", "The probe should send Mcp-Method.")

                var lastOf = method => ctx.requests.filter(req => req.header["mcp-method"] == method).pop()
                ow.test.assert(client.callTool("café ☕", {}).content[0].text, "called:café ☕", "A non-ASCII tool name should pass strict header validation.")
                ow.test.assert(lastOf("tools/call").header["mcp-name"], ow.server.mcp.encodeHeaderValue("café ☕"), "A non-ASCII Mcp-Name should use the Base64 sentinel.")
                ow.test.assert(client.callTool("=?base64?abc?=", {}).content[0].text, "called:=?base64?abc?=", "A sentinel-like tool name should round-trip.")
                ow.test.assert(client.readResource("data:item").contents[0].uri, "data:item", "resources/read should pass strict header validation.")
                ow.test.assert(lastOf("resources/read").header["mcp-name"], "data:item", "resources/read should send params.uri as Mcp-Name.")
            } finally {
                client.destroy()
            }
        })
    }

    exports.testMCPClientOptInCache = function() {
        withCacheableMCPServer({ ttlMs: 60000, cacheScope: "private" }, function(ctx) {
            // Default: no cache
            var plain = $mcp({ type: "remote", strict: false, url: ctx.url, protocolVersion: "auto" })
            try {
                plain.initialize()
                plain.listTools()
                plain.listTools()
                ow.test.assert(ctx.hits["tools/list"], 2, "Without cache:true every list call should reach the server.")
            } finally {
                plain.destroy()
            }

            // Opt-in cache
            var opts = { type: "remote", strict: false, url: ctx.url, protocolVersion: "auto", cache: true, auth: { type: "bearer", token: "a" } }
            var client = $mcp(opts)
            try {
                client.initialize()
                ctx.hits["tools/list"] = 0
                var first = client.listTools()
                var second = client.listTools()
                ow.test.assert(ctx.hits["tools/list"], 1, "A fresh cached tools/list should not reach the server.")
                ow.test.assert(second.tools[0].name, "ping", "A cached tools/list should return the same tools.")
                ow.test.assert(second.ttlMs > 0 && second.ttlMs <= first.ttlMs, true, "A cached response should report its remaining lifetime.")

                // Notifications invalidate the related entries
                opts.onNotification({ jsonrpc: "2.0", method: "notifications/tools/list_changed" })
                client.listTools()
                ow.test.assert(ctx.hits["tools/list"], 2, "tools/list_changed should invalidate the cached tools/list.")
                ow.test.assert(client.readResource("data:item").contents[0].text, "v1", "First resources/read should reach the server.")
                ow.test.assert(client.readResource("data:item").contents[0].text, "v1", "Second resources/read should come from the cache.")
                opts.onNotification({ jsonrpc: "2.0", method: "notifications/resources/updated", params: { uri: "data:item" } })
                ow.test.assert(client.readResource("data:item").contents[0].text, "v2", "resources/updated should invalidate the cached resource.")

                // Private entries are not reused across authorization contexts
                opts.auth.token = "b"
                client.listTools()
                ow.test.assert(ctx.hits["tools/list"], 3, "A private cached response should not be reused for another credential.")

                // Different request _meta (e.g. client capabilities) must not reuse an entry
                var before = ctx.hits["tools/list"]
                client.listTools()
                ow.test.assert(ctx.hits["tools/list"], before, "An identical request should come from the cache.")
                client.onElicitationRequest(() => ({ action: "decline" }))
                client.listTools()
                ow.test.assert(ctx.hits["tools/list"], before + 1, "A request with different client capabilities should not reuse a cached response.")

                // Explicit clear
                var cleared = ctx.hits["tools/list"]
                client.clearCache()
                client.listTools()
                ow.test.assert(ctx.hits["tools/list"], cleared + 1, "clearCache() should drop cached responses.")

                // Non-cacheable methods
                client.callTool("ping", {})
                client.callTool("ping", {})
                ow.test.assert(ctx.hits["tools/call"], 2, "tools/call should never be cached.")
            } finally {
                client.destroy()
            }
        })

        // ttlMs 0 is never cached
        withCacheableMCPServer({}, function(ctx) {
            var client = $mcp({ type: "remote", strict: false, url: ctx.url, protocolVersion: "auto", cache: true })
            try {
                client.initialize()
                client.listTools()
                client.listTools()
                ow.test.assert(ctx.hits["tools/list"], 2, "A ttlMs 0 response should never be cached.")
            } finally {
                client.destroy()
            }
        })
    }

    var sqlTool = (header, extra) => ({
        name: "execute_sql",
        inputSchema: {
            type: "object",
            properties: merge({
                region: { type: "string", "x-mcp-header": header },
                query : { type: "string" }
            }, extra || {})
        }
    })

    exports.testMCPHeaderAnnotations = function() {
        ow.loadServer()
        var m = ow.server.mcp

        // Valid annotations, including nested ones reached through properties
        var ann = m.headerAnnotations({ type: "object", properties: {
            region: { type: "string", "x-mcp-header": "Region" },
            opts  : { type: "object", properties: { limit: { type: "integer", "x-mcp-header": "Limit" }, dry: { type: "boolean", "x-mcp-header": "Dry-Run" } } }
        } })
        ow.test.assert(ann.valid, true, "Annotations reached through properties should be valid.")
        ow.test.assert(ann.params.map(p => p.header + "=" + p.path.join(".")), ["Region=region", "Limit=opts.limit", "Dry-Run=opts.dry"], "Annotations should map headers to argument paths.")
        ow.test.assert(m.headerAnnotations({ type: "object", properties: { q: { type: "string" } } }).params.length, 0, "Schemas without annotations should have none.")
        ow.test.assert(m.headerAnnotations(__).valid, true, "A missing inputSchema has no annotations.")

        // Invalid annotations
        var invalid = (schema, label) => ow.test.assert(m.headerAnnotations(schema).valid, false, label)
        invalid({ type: "object", properties: { list: { type: "array", items: { type: "string", "x-mcp-header": "Item" } } } }, "Annotations under items should be invalid.")
        invalid({ type: "object", properties: { v: { anyOf: [{ type: "string", "x-mcp-header": "V" }] } } }, "Annotations under anyOf should be invalid.")
        invalid({ type: "object", properties: { v: { type: "string", "x-mcp-header": "Bad Name" } } }, "Non-token header names should be invalid.")
        invalid({ type: "object", properties: { v: { type: "string", "x-mcp-header": "" } } }, "Empty header names should be invalid.")
        invalid({ type: "object", properties: { a: { type: "string", "x-mcp-header": "Region" }, b: { type: "string", "x-mcp-header": "region" } } }, "Case-insensitive duplicates should be invalid.")
        invalid({ type: "object", properties: { n: { type: "number", "x-mcp-header": "N" } } }, "Number-typed properties should be invalid.")
        invalid({ type: "object", properties: { o: { type: "object", "x-mcp-header": "O" } } }, "Object-typed properties should be invalid.")

        // Value encoding (spec examples)
        var schema = { type: "object", properties: {
            region: { type: "string", "x-mcp-header": "Region" }, greeting: { type: "string", "x-mcp-header": "Greeting" },
            text: { type: "string", "x-mcp-header": "Text" }, val: { type: "string", "x-mcp-header": "Val" },
            count: { type: "integer", "x-mcp-header": "Count" }, dry: { type: "boolean", "x-mcp-header": "Dry" }, gone: { type: "string", "x-mcp-header": "Gone" }
        } }
        var h = m.paramHeaders(schema, { region: "us-west1", greeting: "Hello, 世界", text: " padded ", val: "=?base64?literal?=", count: -7, dry: false, gone: null })
        ow.test.assert(h["Mcp-Param-Region"], "us-west1", "Plain ASCII values should be sent as-is.")
        ow.test.assert(h["Mcp-Param-Greeting"], "=?base64?SGVsbG8sIOS4lueVjA==?=", "Non-ASCII values should be Base64 encoded.")
        ow.test.assert(h["Mcp-Param-Text"], "=?base64?IHBhZGRlZCA=?=", "Values with surrounding whitespace should be Base64 encoded.")
        ow.test.assert(h["Mcp-Param-Val"], "=?base64?PT9iYXNlNjQ/bGl0ZXJhbD89?=", "Sentinel-like values should be Base64 encoded.")
        ow.test.assert(m.paramHeaders(schema, { text: "line1\nline2" })["Mcp-Param-Text"], "=?base64?bGluZTEKbGluZTI=?=", "Values with control characters should be Base64 encoded.")
        ow.test.assert([h["Mcp-Param-Count"], h["Mcp-Param-Dry"]], ["-7", "false"], "Integers and booleans should be serialized as decimal and true/false.")
        ow.test.assert(Object.keys(h).indexOf("Mcp-Param-Gone"), -1, "Null arguments should omit the header.")
    }

    exports.testMCPServerValidatesParamHeaders = function() {
        ow.loadServer()
        var fns = {
            "tools/list": () => ({ tools: [sqlTool("Region", { limit: { type: "integer", "x-mcp-header": "Limit" } })] }),
            "tools/call": params => ({ content: [{ type: "text", text: "ok" }], isError: false })
        }
        var call = args => ({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "execute_sql", arguments: args, _meta: modernMeta } })
        var base = { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/call", "mcp-name": "execute_sql" }
        var expect = (args, header, status, label, opts) => {
            var r = replyRPC(fns, call(args), merge(base, header), opts)
            ow.test.assert(r.status, status, label)
            if (status == 400) ow.test.assert(r.body.error.code, -32020, label + " (HeaderMismatch)")
            return r
        }

        expect({ region: "us-west1", query: "q" }, { "mcp-param-region": "us-west1" }, 200, "Matching Mcp-Param headers should be accepted.")
        expect({ region: "us-west1", query: "q" }, {}, 400, "A missing Mcp-Param header for a present argument should be rejected.")
        expect({ region: "us-west1", query: "q" }, { "mcp-param-region": "eu-west1" }, 400, "A mismatched Mcp-Param header should be rejected.")
        expect({ query: "q" }, { "mcp-param-region": "us-west1" }, 400, "A Mcp-Param header without a body value should be rejected.")
        expect({ query: "q" }, {}, 200, "An absent argument needs no Mcp-Param header.")
        expect({ region: "us-west1", limit: 42 }, { "mcp-param-region": "us-west1", "mcp-param-limit": "42.0" }, 200, "Integer headers should be compared numerically.")
        expect({ region: "us-west1", limit: 42 }, { "mcp-param-region": "us-west1", "mcp-param-limit": "43" }, 400, "A different integer should be rejected.")
        expect({ region: "Hello, 世界" }, { "mcp-param-region": "=?base64?SGVsbG8sIOS4lueVjA==?=" }, 200, "Base64-encoded Mcp-Param values should be decoded.")
        expect({ region: "x" }, { "mcp-param-region": "x\u0001" }, 400, "Mcp-Param values with invalid characters should be rejected.")
        expect({ region: "us-west1" }, { "mcp-param-region": "us-west1", "mcp-param-unknown": "z" }, 200, "Unrecognized Mcp-Param headers should be ignored.")
        expect({ region: "us-west1" }, { "mcp-param-zone": "us-west1" }, 200, "Explicit opts.tools should override tools/list.", { tools: [sqlTool("Zone")] })
    }

    exports.testMCPClientMirrorsParamHeaders = function() {
        withCacheableMCPServer({}, function(ctx) {
            ctx.tools.length = 0
            ctx.tools.push(sqlTool("Region"), { name: "bad", inputSchema: { type: "object", properties: { a: { type: "number", "x-mcp-header": "A" } } } })
            var client = $mcp({ type: "remote", strict: false, url: ctx.url, protocolVersion: "auto" })
            try {
                client.initialize()
                var lastCall = () => ctx.requests.filter(req => req.header["mcp-method"] == "tools/call").pop()

                // Tools with invalid annotations are rejected
                ow.test.assert(client.listTools().tools.map(t => t.name), ["execute_sql"], "Tools with invalid x-mcp-header annotations should be excluded from listTools().")
                var rejected = false
                try { client.callTool("bad", { a: 1 }) } catch(e) { rejected = String(e).indexOf("rejected") >= 0 }
                ow.test.assert(rejected, true, "Calling a rejected tool should fail.")

                // Annotated arguments are mirrored and accepted by a strict server
                var res = client.callTool("execute_sql", { region: "us-west1", query: "SELECT 1" })
                ow.test.assert(res.content[0].text, "called:execute_sql", "A mirrored Mcp-Param header should pass strict validation.")
                ow.test.assert(lastCall().header["mcp-param-region"], "us-west1", "The annotated argument should be sent as Mcp-Param-Region.")
                ow.test.assert(isUnDef(lastCall().header["mcp-param-query"]), true, "Non-annotated arguments should not be mirrored.")

                // A tool called before listing gets a HeaderMismatch, a schema refresh and one retry
                var fresh = $mcp({ type: "remote", strict: false, url: ctx.url, protocolVersion: "auto" })
                try {
                    fresh.initialize()
                    var before = ctx.hits["tools/call"] || 0
                    ow.test.assert(fresh.callTool("execute_sql", { region: "ap-south1", query: "q" }).content[0].text, "called:execute_sql", "An unlisted annotated tool should succeed after one retry.")
                    ow.test.assert(lastCall().header["mcp-param-region"], "ap-south1", "The retry should mirror the learned annotation.")
                    ow.test.assert(ctx.hits["tools/call"], before + 1, "The unlisted tool should run only once.")
                } finally {
                    fresh.destroy()
                }

                // A changed schema triggers a HeaderMismatch, a schema refresh and one retry
                ctx.tools[0] = sqlTool("Zone")
                var calls = ctx.hits["tools/call"]
                res = client.callTool("execute_sql", { region: "eu-west1", query: "SELECT 1" })
                ow.test.assert(res.content[0].text, "called:execute_sql", "The client should retry after refreshing the tool schema.")
                ow.test.assert(lastCall().header["mcp-param-zone"], "eu-west1", "The retry should use the refreshed annotation.")
                ow.test.assert(ctx.hits["tools/call"], calls + 1, "The tool should run only once.")
            } finally {
                client.destroy()
            }
        })
    }

    exports.testOJobTplDescRendersAllToolMetadataStrings = function() {
        var tf = "ojob_mcp_tpldesc_" + genUUID() + ".yaml";

        io.writeFileYAML(tf, {
            jobs: [{
                name: "Ping",
                exec: "return { content: [{ type: 'text', text: 'pong' }], isError: false };"
            }],
            todo: [{
                fnsMeta: {
                    ping: {
                        name: "ping",
                        description: "Ping {{label}}",
                        annotations: {
                            title: "{{label}} Ping"
                        },
                        inputSchema: {
                            type: "object",
                            properties: {
                                value: {
                                    type: "string",
                                    description: "Value for {{label}}"
                                }
                            }
                        }
                    }
                },
                "fns ": {
                    ping: "Ping"
                }
            }]
        });

        var client = $mcp({
            type: "ojob",
            options: {
                job: tf,
                tplDesc: true,
                args: {
                    label: "Team wiki"
                }
            }
        });

        try {
            client.initialize();
            var tools = client.listTools();
            var ping = $from(tools.tools).equals("name", "ping").at(0);

            ow.test.assert(isDef(ping), true, "oJob MCP should expose the templated test tool.");
            ow.test.assert(ping.description, "Ping Team wiki", "tplDesc should render tool descriptions.");
            ow.test.assert(ping.annotations.title, "Team wiki Ping", "tplDesc should render non-description metadata strings.");
            ow.test.assert(ping.inputSchema.properties.value.description, "Value for Team wiki", "tplDesc should render nested metadata strings.");
        } finally {
            client.destroy();
            io.rm(tf);
        }
    };

    var withListClient = function(fn) {
        // Replace only the dummy server's list handlers after initialization, exercising the real
        // client pagination/auth dispatch without thousands of HTTP requests in the limit test.
        var options = { type: "dummy", blacklist: ["hidden"], options: { fns: {} } }
        var client = $mcp(options)
        try {
            client.initialize()
            fn(client, options.options.fns)
        } finally {
            client.destroy()
        }
    }

    exports.testMCPListMetadataAndPagination = function() {
        withListClient(function(client, fns) {
            ["tools", "prompts"].forEach(function(field) {
                var call = () => field == "tools" ? client.listTools() : client.listPrompts()
                var first = { resultType: "complete", ttlMs: 60000, cacheScope: "public", _meta: { server: "test" }, extension: "retained" }
                first[field] = [{ name: "one" }, { name: "hidden" }]
                fns[field + "/list"] = () => first
                var single = call()
                ow.test.assert(single.resultType, "complete", "List lost resultType")
                ow.test.assert(single.ttlMs, 60000, "Single-page lifetime changed")
                ow.test.assert(single.cacheScope, "public", "List lost scope")
                ow.test.assert(single._meta, first._meta, "List lost metadata")
                ow.test.assert(single.extension, "retained", "List lost extension fields")
                ow.test.assert(single[field].length, field == "tools" ? 1 : 2, "Tool filtering changed")
                ow.test.assert(first[field].length, 2, "Client mutated the server's response")

                var scopes = ["public", "public"], ttls = [60000, 30000], calls
                fns[field + "/list"] = function(params) {
                    var index = isDef(params.cursor) ? 1 : 0
                    calls.push(params.cursor)
                    var page = { resultType: "complete", ttlMs: ttls[index], cacheScope: scopes[index], _meta: { server: "test" } }
                    page[field] = [{ name: index == 0 ? "one" : "two" }]
                    if (index == 0) page.nextCursor = "second"
                    return page
                }
                calls = []
                var pages = call()
                ow.test.assert(calls.length, 2, "Pagination sent wrong number of requests")
                ow.test.assert(isUnDef(calls[0]), true, "First list request sent a cursor")
                ow.test.assert(calls[1], "second", "Pagination sent wrong cursor")
                ow.test.assert(pages[field].map(v => v.name), ["one", "two"], "Pagination lost order or items")
                ow.test.assert(isUnDef(pages.nextCursor), true, "Completed list retained a cursor")
                ow.test.assert(pages.ttlMs > 0 && pages.ttlMs <= 30000, true, "Aggregate extended cache validity")
                ow.test.assert(pages.cacheScope, "public", "Matching scopes changed")
                ow.test.assert(pages._meta, { server: "test" }, "Paged list lost metadata")
                scopes[1] = "private"; calls = []
                var privatePages = call()
                ow.test.assert(privatePages.cacheScope, "private", "Aggregate widened cache scope")
                ow.test.assert(privatePages.ttlMs, 0, "Conflicting scopes must disable aggregate caching")
                scopes[1] = "public"; ttls[1] = __; calls = []
                ow.test.assert(call().ttlMs, 0, "Missing page lifetime allowed aggregate caching")
                var legacyCalls = 0
                fns[field + "/list"] = function(params) {
                    var page = {}; page[field] = [{ name: String(++legacyCalls) }]
                    if (legacyCalls == 1) page.nextCursor = "second"
                    return page
                }
                var legacy = call()
                ow.test.assert(Object.keys(legacy), [field], "Legacy pagination gained modern metadata")
                ow.test.assert(legacy[field].length, 2, "Legacy pagination changed")
            })
        })
    }

    exports.testMCPListUnsuccessfulPages = function() {
        withListClient(function(client, fns) {
            ["tools", "prompts"].forEach(function(field) {
                var call = () => field == "tools" ? client.listTools() : client.listPrompts()
                var responses = [
                    { error: { code: -32603, message: "list failed" }, _meta: { trace: "error" } },
                    { resultType: "input_required", requests: [{ method: "elicitation/create" }], _meta: { trace: "input" } },
                    { unexpected: "malformed list" }
                ]
                responses.forEach(function(response) {
                    [0, 1].forEach(function(priorPages) {
                        var calls = 0
                        fns[field + "/list"] = function(params) {
                            if (calls++ < priorPages) {
                                var first = { nextCursor: "second" }; first[field] = [{ name: "partial" }]; return first
                            }
                            return response
                        }
                        ow.test.assert(call(), response, "Unsuccessful page became a successful empty/partial list")
                        ow.test.assert(calls, priorPages + 1, "Client kept dispatching after unsuccessful response")
                    })
                })
            })
        })
    }

    exports.testMCPListPageLimit = function() {
        withListClient(function(client, fns) {
            ["tools", "prompts"].forEach(function(field) {
                var calls = 0
                fns[field + "/list"] = function(params) {
                    ow.test.assert(params.cursor, calls == 0 ? __ : String(calls), "Wrong cursor at page limit")
                    var page = { nextCursor: String(++calls) }; page[field] = [{ name: String(calls) }]; return page
                }
                var result = field == "tools" ? client.listTools() : client.listPrompts()
                ow.test.assert(calls, 1000, "Client exceeded its existing page limit")
                ow.test.assert(result[field].length, 1000, "Page limit lost collected items")
                ow.test.assert(result.nextCursor, "1000", "Page limit silently discarded continuation")
            })
        })
    }


    exports.testMCPAuthenticatedModernPagination = function() {
        withDualEraMCPServer(function(ctx) {
            var seen = []
            ctx.fns["tools/list"] = function(params) {
                seen.push(params)
                return isDef(params.cursor) ? { tools: [{ name: "second" }] } : { tools: [{ name: "first" }], nextCursor: "second" }
            }
            var client = $mcp({ type: "remote", strict: false, url: ctx.url, protocolVersion: "auto", auth: { type: "bearer", token: "fixture-token" } })
            try {
                client.initialize()
                ctx.requests.length = 0
                var result = client.listTools()
                ow.test.assert(result.tools.map(v => v.name), ["first", "second"], "Authenticated pagination lost items")
                ow.test.assert(result.resultType, "complete", "Authenticated pagination lost modern metadata")
                ow.test.assert(ctx.requests.length, 2, "Unexpected number of list HTTP requests")
                ctx.requests.forEach(req => ow.test.assert(req.header.authorization, "Bearer fixture-token", "Page bypassed authenticated transport"))
                seen.forEach(params => {
                    ow.test.assert(params._meta["io.modelcontextprotocol/protocolVersion"], "2026-07-28", "Page lost negotiated protocol")
                    ow.test.assert(isMap(params._meta["io.modelcontextprotocol/clientCapabilities"]), true, "Page lost client capabilities")
                })
            } finally {
                client.destroy()
            }
        })
    }


    exports.testJSONRPCStdioConcurrentExec = function() {
        var py = $sh("python3 -c \"print(1)\"").get(0)
        if (py.exitcode != 0) return

        var script = io.createTempFile("jsonrpc-echo", ".py")
        io.writeFileString(script, [
            "import sys, json, time",
            "for line in sys.stdin:",
            "    line = line.strip()",
            "    if not line: continue",
            "    m = json.loads(line)",
            "    if 'id' not in m: continue",
            "    time.sleep(0.05)",
            "    sys.stdout.write(json.dumps({'jsonrpc': '2.0', 'id': m['id'], 'result': {'v': m['params'].get('v')}}) + '\\n')",
            "    sys.stdout.flush()"
        ].join("\n"))

        var c = $jsonrpc({ cmd: "python3 -u " + script, timeout: 15000 })
        try {
            var n = 8, res = []
            $doWait($doAll(range(n, 0).map(i => $do(() => { res[i] = c.exec("echo", { v: i }) }))))
            for (var i = 0; i < n; i++) {
                ow.test.assert(isMap(res[i]) ? res[i].v : res[i], i, "Concurrent stdio exec " + i + " got the wrong response")
            }
            // a notification followed by a request must not reuse the same id
            c.exec("notify", { v: -1 }, true)
            ow.test.assert(c.exec("echo", { v: 42 }).v, 42, "Request after a notification got the wrong response")
        } finally {
            c.destroy()
        }
    }

    exports.testOAuthRejectsInsecureEndpointsAndIssuerMismatch = function() {
        ow.loadServer()
        var mk = function(extra) {
            return ow.server.httpd.oauth2(merge({ authURL: "http://auth.example.com/authorize", tokenURL: "http://auth.example.com/token",
                clientId: "c", redirectURI: "http://127.0.0.1:12345/cb", tokenStore: false, interactive: false }, extra || {}))
        }
        var err
        try { mk().getAuthStatus(); } catch(e) { err = String(e); }
        ow.test.assert(isDef(err) && err.indexOf("HTTPS") >= 0, true, "Remote plain-HTTP OAuth endpoints should be rejected: " + err)
        err = __
        try { mk({ allowHTTP: true }).getAuthStatus(); } catch(e) { err = String(e); }
        ow.test.assert(isUnDef(err) || err.indexOf("HTTPS") < 0, true, "allowHTTP should allow plain-HTTP OAuth endpoints: " + err)

        withOAuthMCPServer(function(ctx) {
            var client = $mcp({
                type: "remote",
                url: ctx.resource,
                auth: {
                    type: "oauth2",
                    grantType: "client_credentials",
                    clientId: "client-a",
                    clientSecret: "secret-a",
                    authorizationServer: "http://127.0.0.1:" + ctx.port + "/other",
                    authorizationServerMetadataURL: "http://127.0.0.1:" + ctx.port + "/.well-known/oauth-authorization-server/as"
                }
            })
            var ierr
            try { client.initialize(); } catch(e) { ierr = String(e); } finally { client.destroy(); }
            ow.test.assert(isDef(ierr) && ierr.indexOf("issuer") >= 0, true, "Mismatched OAuth metadata issuer should be rejected: " + ierr)
            ow.test.assert(ctx.state.tokenRequests.length, 0, "No token request should be sent to an unverified issuer")
        })
    }

    exports.testMCPAutoClientLegacyOnlyDiscoverError = function() {
        ow.loadServer()
        var port = findRandomOpenPort(), methods = []
        var hs = ow.server.httpd.start(port, "127.0.0.1")
        ow.server.httpd.route(hs, {
            "/mcp": function(req) {
                var body = (isDef(req.files) && isDef(req.files.postData)) ? req.files.postData : req.data
                var rpc = jsonParse(body)
                methods.push(rpc.method)
                if (isUnDef(rpc.id) || isNull(rpc.id)) return ow.server.httpd.reply("", 204, "text/plain", {})
                if (rpc.method == "server/discover") return ow.server.httpd.reply({ jsonrpc: "2.0", id: rpc.id,
                    error: { code: -32022, message: "Unsupported protocol version", data: { supported: ["2024-11-05", "2025-06-18"] } } }, 200, "application/json", {})
                var result = {}
                if (rpc.method == "initialize") result = { protocolVersion: "2025-06-18", capabilities: {}, serverInfo: { name: "Legacy", version: "1" } }
                if (rpc.method == "tools/list") result = { tools: [ { name: "ping", description: "p", inputSchema: { type: "object", properties: {} } } ] }
                return ow.server.httpd.reply({ jsonrpc: "2.0", id: rpc.id, result: result }, 200, "application/json", {})
            }
        })
        try {
            var client = $mcp({ type: "remote", strict: false, url: "http://127.0.0.1:" + port + "/mcp", protocolVersion: "auto" })
            try {
                client.initialize({ name: "TestClient", version: "9.9.9" })
                ow.test.assert(client.getClientInfo().era, "legacy", "A server listing only legacy versions must use the legacy era")
                ow.test.assert(methods.indexOf("initialize") >= 0, true, "Legacy fallback must perform the initialize handshake")
                ow.test.assert(client.listTools().tools[0].name, "ping", "Legacy fallback should list tools")
            } finally {
                client.destroy()
            }
        } finally {
            ow.server.httpd.stop(hs)
        }
    }
})();

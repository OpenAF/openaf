// Copyright 2023 Nuno Aguiar

(function() {
    // Custom clients retain ownership even when a download fails.
    exports.testRESTFileClient = function() {
      ow.loadObj()
      var file = io.createTempFile("download-", ".test"), url = "http://localhost/test"
      var attempts = 0, logins = 0, closes = 0, stream
      var client = {
        exec: function(uri, verb, body, headers) {
          if (++attempts == 1) throw new Error("transient failure")
          if (headers.Test != "ok") throw new Error("Missing preAction header")
          stream = new java.io.FileInputStream(file)
          return stream
        },
        close: () => { closes++ }
      }
      try {
        io.writeFileString(file, "original")
        var opts = {
          httpClient: client, throwExceptions: true, retry: 2, retryWait: 1,
          login: h => { if (h === client) logins++ },
          preAction: p => { p.reqHeaders.Test = "ok"; return p }
        }
        $rest(opts).get2File(file, url)
        ow.test.assert(attempts, 2, "Custom retry")
        ow.test.assert(logins, 2, "Custom login")
        ow.test.assert(stream.getChannel().isOpen(), false, "Successful stream was left open")
        ow.test.assert(io.readFileString(file), "original", "Source truncated before read")

        // Fail before opening the destination on errors and wrong Java types.
        var failure = { responseCode: 429, responseHeaders: { "Retry-After": "9" }, response: "limited" }
        client.exec = () => ({ error: failure })
        var result = $rest({ httpClient: client, default: { fallback: true } }).get2File(file, url)
        ow.test.assert(result.error, failure, "Custom error lost")
        ow.test.assert(result.fallback, true, "Missing default")
        var thrown
        try { $rest(opts).get2File(file, url) } catch(e) { thrown = e }
        ow.test.assert(thrown, failure, "Custom exception lost")
        var direct = { responseCode: 403, error: "forbidden", responseHeaders: { hint: "denied" } }
        client.exec = () => direct
        ow.test.assert($rest({ httpClient: client }).get2File(file, url).error, direct, "Lost custom status or headers")
        client.exec = () => new java.io.ByteArrayOutputStream()
        ow.test.assert(isDef($rest({ httpClient: client }).get2File(file + ".missing", url).error), true, "Invalid type")
        ow.test.assert(io.fileExists(file + ".missing"), false, "Invalid stream created file")

        // Reject unverified partial data and close its stream.
        client.exec = () => { stream = new java.io.FileInputStream(file); return stream }
        client.responseCode = () => 206
        var failed = $rest({ httpClient: client, downloadResume: true }).get2File(file, url)
        ow.test.assert(isDef(failed.error), true, "Missing Content-Range")
        ow.test.assert(stream.getChannel().isOpen(), false, "Rejected stream was left open")
        ow.test.assert(io.readFileString(file), "original", "Existing file changed")
        ow.test.assert(closes, 0, "Closed caller's client")
      } finally { io.rm(file) }
    }

    exports.testFlatten = function() {
        ow.loadObj();

        var ar = [];
        ar.push({ a: 1, b: true, c: "a"});
        ar.push({ a: 2, b: true, c: "a"});
        ar.push({ a: 3, b: true, c: "a", d: [ 5,6,7 ]});
        ar.push({ a: 4, b: true, c: "a", d: { a: 12, b: true, c: "b" }});
        ar.push({ a: 5, b: true, c: "a", d: { a: 34, b: true, c: "c" }});
        ar.push({ a: 6, b: true, c: "a", d: { a: 89, b: true, c: "d", d: [ { x: 1, y: 2 } ] }});
        ar.push({ a: 7, b: true, c: "a", d: { a: 99, b: true, c: "e", d: [ { x: 1, y: 2 }, { x: 3, y: 4} ] }});

        var res = ow.obj.flatten(ar);
        ow.test.assert(res.length, 10, "Total result from ow.obj.flatten is different from expected");
        ow.test.assert($from(res).equals("d_d_x", 3).at(0).d_d_y, 4, "Problem with value on map inside an array");
        ow.test.assert($from(res).equals("b", true).count(), 10, "Problem with replication of booleans");
        ow.test.assert($from(res).equals("c", "a").count(), 10, "Problem with replication of strings");
        ow.test.assert($from(res).equals("d_d_x", 3).notEquals("d_a", 99).none(), true, "Problem with replication of numbers");
        ow.test.assert($from(res).equals("d_b", true).count(), 5, "Problem with replication of map through sub-arrays");
        ow.test.assert($from(res).equals("d_d_x", "").count(), 7, "Problem with initalizing no existing values");

        var res2 = ow.obj.flatten(ar, ":");
        ow.test.assert(res2.length, 10, "Total result from ow.obj.flatten is different from expected for different separator");
        ow.test.assert($from(res2).equals("d:d:x", 3).at(0)["d:d:y"], 4, "Problem with value on map inside an array for different separator");
        ow.test.assert($from(res2).equals("b", true).count(), 10, "Problem with replication of booleans for different separator");
        ow.test.assert($from(res2).equals("c", "a").count(), 10, "Problem with replication of strings for different separator");
        ow.test.assert($from(res2).equals("d:d:x", 3).notEquals("d:a", 99).none(), true, "Problem with replication of numbers for different separator");
        ow.test.assert($from(res2).equals("d:b", true).count(), 5, "Problem with replication of map through sub-arrays for different separator");
        ow.test.assert($from(res2).equals("d:d:x", "").count(), 7, "Problem with initalizing no existing values for different separator");

        var res3 = ow.obj.flatten(ar, ":", "n/a");
        ow.test.assert(res3.length, 10, "Total result from ow.obj.flatten is different from expected for different separator and default n/a");
        ow.test.assert($from(res3).equals("d:d:x", 3).at(0)["d:d:y"], 4, "Problem with value on map inside an array for different separator and default n/a");
        ow.test.assert($from(res3).equals("b", true).count(), 10, "Problem with replication of booleans for different separator and default n/a");
        ow.test.assert($from(res3).equals("c", "a").count(), 10, "Problem with replication of strings for different separator and default n/a");
        ow.test.assert($from(res3).equals("d:d:x", 3).notEquals("d:a", 99).none(), true, "Problem with replication of numbers for different separator and default n/a");
        ow.test.assert($from(res3).equals("d:b", true).count(), 5, "Problem with replication of map through sub-arrays for different separator and default n/a");
        ow.test.assert($from(res3).equals("d:d:x", "n/a").count(), 7, "Problem with initalizing no existing values for different separator and default n/a");
    };

    exports.testRESTErrors = function() {
        ow.loadObj();

        var res200 = ow.obj.rest.get("https://httpstat.us/200");
        ow.test.assert(res200.responseCode, 200, "Problem with obtaining a HTTP 200 code");

        var res400;
        try {
            res400 = ow.obj.rest.get("https://httpstat.us/400");
        } catch(e) {
            res400 = ow.obj.rest.exceptionParse(e);
        }
        ow.test.assert(res400.responseCode, 400, "Problem with obtaining and parsing the HTTP 400 code");

        var res401;
        try {
            res401 = ow.obj.rest.get("https://httpstat.us/401");
        } catch(e) {
            res401 = ow.obj.rest.exceptionParse(e);
        }
        ow.test.assert(res401.responseCode, 401, "Problem with obtaining and parsing the HTTP 401 code");

        var res500;
        try {
            res500 = ow.obj.rest.get("https://httpstat.us/500");
        } catch(e) {
            res500 = ow.obj.rest.exceptionParse(e);
        }
        ow.test.assert(res500.responseCode, 500, "Problem with obtaining and parsing the HTTP 500 code")
    }

    exports.testObjectEdgeCases = function() {
        ow.loadObj();
        [null, undefined, 0, false, "value"].forEach(value => {
            var input = { a: value }
            ow.test.assert(ow.obj.getPath(input, "a.b"), undefined, "Cannot traverse a scalar or absent parent")
            ow.test.assert(ow.obj.getPath(input, "a"), value, "Terminal values are preserved")
        })
        ow.test.assert(ow.obj.getPath({ a: [] }, "a[2].b"), undefined, "Missing array elements do not throw")
        var mapped = mapArray([{ a: null }, { a: { b: 2 } }], "a.b")
        ow.test.assert(mapped.length, 2, "mapArray keeps missing entries")
        ow.test.assert(isUnDef(mapped[0]), true, "mapArray tolerates missing parents")
        ow.test.assert(mapped[1], 2, "mapArray keeps available values")

        var rows = [-2, -1.5, -1, 0, 1.2, 1.5, 1.8, 2, 10].map(n => ({ details: { n: n } }))
        var cases = [
            [">=1.5", [1.5, 1.8, 2, 10]], [">1.5", [1.8, 2, 10]],
            ["<=-1.5", [-2, -1.5]], ["<-1.5", [-2]],
            [">=+1.5e0", [1.5, 1.8, 2, 10]], ["<.5", [-2, -1.5, -1, 0]],
            [">=2", [2, 10]]
        ];
        [1, 2].forEach(threads => cases.forEach(test => {
            var result = ow.obj.searchArray(rows, { "details.n": test[0] }, true, false, threads)
            ow.test.assert(result.map(r => r.details.n).sort((a, b) => a - b), test[1], "Numeric comparison " + test[0])
        }))
        var mixed = [{ n: "10" }, { n: "2" }, { n: null }, {}, { n: false }, { n: "" }, { n: " " }, { n: "bad" }]
        ow.test.assert(ow.obj.searchArray(mixed, { n: ">2" }, true, false, 1), [{ n: "10" }], "Numeric strings compare numerically")
        ow.test.assert(ow.obj.searchArray(mixed.slice(2), { n: "<=0" }, true, false, 1), [], "Missing and nonnumeric values are not zero")
        ow.test.assert(ow.obj.searchArray([{ n: ">=1.5" }], { n: ">=1.5" }, false, false, 1), [{ n: ">=1.5" }], "Literal mode is unchanged")
        ow.test.assert(ow.obj.searchArray([{ n: ">1x" }, { n: 2 }], { n: ">1x" }, true, false, 1), [{ n: ">1x" }], "Partial numeric patterns remain regexes")
        ow.test.assert(ow.obj.searchArray([{ n: "HELLO" }], { n: "^hello$" }, true, true, 1), [{ n: "HELLO" }], "Case-insensitive regexes are unchanged")
        ow.test.assert(searchArray([{ n: "HELLO" }, { n: "other" }], { n: "^hello$" }, true, true, 1), [{ n: "HELLO" }], "Global searchArray forwards every option")

        var data = [{ id: 1, detail: { tags: ["a", "b"] } }, { id: 2 }];
        ["_", ".", "|", "[", "$&", "::", ""].forEach(separator => {
            var column = "detail" + separator + "tags"
            var expected = [{ id: 1 }, { id: 1 }, { id: 2 }]
            expected[0][column] = "a"; expected[1][column] = "b"; expected[2][column] = "n/a"
            ow.test.assert(ow.obj.flatten(data, separator, "n/a"), expected, "Nested scalar arrays and literal separator " + separator)
        })
        ow.test.assert(data, [{ id: 1, detail: { tags: ["a", "b"] } }, { id: 2 }], "Flatten preserves its input")
        var previous = global._trav, hadTraversal = Object.prototype.hasOwnProperty.call(global, "_trav")
        try {
            global._trav = "caller-owned"
            ow.obj.flatten([{ id: 1 }])
            ow.test.assert(global._trav, "caller-owned", "Flatten does not overwrite global helpers")
        } finally {
            if (hadTraversal) global._trav = previous; else delete global._trav
        }
    }

    exports.testRESTClosesOwnedClientAfterFailure = function() {
        var originalFactory = ow.obj.rest.connectionFactory
        var closeCount = 0
        ow.obj.rest.connectionFactory = function() {
            return {
                exec: function() { throw new Error("request failed"); },
                getErrorResponse: function() { return {}; },
                close: function() { closeCount++; }
            }
        }

        try {
            try {
                ow.obj.rest.get("http://example.com")
            } catch(e) {}
            ow.test.assert(closeCount, 1, "REST should close its owned HTTP client after a request failure")
        } finally {
            ow.obj.rest.connectionFactory = originalFactory
        }
    }

    exports.testGetPath = function() {
        ow.loadObj();

        var a = { a : 1, b : { c: 2, d: [0, 1] } };

        ow.test.assert(ow.obj.getPath(a, "b.c"), 2, "Problem with retrieving a number with ow.obj.getPath");
        ow.test.assert(ow.obj.getPath(a, "b.d"), [0, 1], "Problem with retrieving an array with ow.obj.getPath");
        ow.test.assert(ow.obj.getPath(a, "b.d[0]"), 0, "Problem with retrieving an element of an array with ow.obj.getPath");
    };

     exports.testSetPath = function() {
        ow.loadObj();

        var a = { a : 1, b : { c: 2, d: [0, 1] } };

        ow.test.assert(ow.obj.getPath(ow.obj.setPath(a, "b.c", 1234), "b.c"), 1234, "Problem with retrieving a number after ow.obj.setPath");
        ow.test.assert(ow.obj.getPath(ow.obj.setPath(a, "b.d", [ 0, 1, 2 ]), "b.d"), [0, 1, 2], "Problem with retrieving an array after ow.obj.setPath");
        ow.test.assert(ow.obj.getPath(ow.obj.setPath(a, "b.d[0]", 4321), "b.d[0]"), 4321, "Problem with retrieving an element of an array after ow.obj.setPath");
    };   

    exports.testFuzzySearch = function() {
        ow.loadObj();

        var data = [{n: "World War I"}, {n: "World War II"}, {n: "Name a war"}, {n: "Name some war"}];

        var res1 = ow.obj.fuzzySearch(["n"], data, "world");
        var res2 = ow.obj.fuzzySearch(["n"], data, "name");

        ow.test.assert(res1.length, 2, "Problem fuzzy searching by world.");
        ow.test.assert(res2.length, 2, "Problem fuzzy searching by name.");
    };

    exports.testArray2Obj = function() {
        ow.loadObj();

        var ar = [{a:1, b:true}, {a:2, b:false}, {a:3, b:true}];

        var res1 = ow.obj.fromArray2Obj(ar);
        var res2 = ow.obj.fromArray2Obj(ar, "a");

        ow.test.assert(Object.keys(res1), ["row0", "row1", "row2"], "Problem with array to obj simple");
        ow.test.assert(res1.row1.b, false, "Problem with array to obj simple 2");
        ow.test.assert(Object.keys(res2), [ "1", "2", "3" ], "Problem with array to obj indexed by a field");
        ow.test.assert(res2["2"].b, false, "Problem with array to obj indexed by a filed 2");
    };

    exports.testObj2Array = function() {
        ow.loadObj();

        var ar = { "a1": { a:1, b: true}, "a2": { a:2, b: false}, "a3": { a:3, b: true} };
        var res1 = ow.obj.fromObj2Array(ar); 
        var res2 = ow.obj.fromObj2Array(ar, "key");
        
        ow.test.assert(res1[1].b, false, "Problem with obj to array simple.");
        ow.test.assert(res2[1].key, "a2", "Problem with obj to array simple 2");
    };

    exports.testArray2OrdObj = function() {
        ow.loadObj();

        var ar = [ {a:1}, {a:2}, {a:3}];
        var res = ow.obj.fromArray2OrderedObj(ar);

        ow.test.assert(res["0"], { a: 1 }, "Problem with first map element on array to ordered object")
        ow.test.assert(res["2"], { a: 3 }, "Problem with last map element on array to ordered object")
        ow.test.assert(res["1"], { a: 2 }, "Problem with middle map element on array to ordered object")
    };

    exports.testOrdObj2Array = function() {
        ow.loadObj();

        var ar = { "1": { a:1}, "2": {a:2}, "3": {a:3}}
        var res = ow.obj.fromOrderedObj2Array(ar);

        ow.test.assert(res[0], { a: 1 }, "Problem with first map element on array to ordered object")
        ow.test.assert(res[2], { a: 3 }, "Problem with last map element on array to ordered object")
        ow.test.assert(res[1], { a: 2 }, "Problem with middle map element on array to ordered object")

        ar = { "row_2": { a:3}, "row_1": {a:2}, "row_0": {a:1}};
        res = ow.obj.fromOrderedObj2Array(ar, (a,b) => { return Number(a.replace(/row_/,"")) - Number(b.replace(/row_/,"")) });

        ow.test.assert(res[0], { a: 1 }, "Problem with first map element on array to ordered object with function")
        ow.test.assert(res[2], { a: 3 }, "Problem with last map element on array to ordered object with function")
        ow.test.assert(res[1], { a: 2 }, "Problem with middle map element on array to ordered object with function")
    };    

    exports.testSyncArray = function() {
        ow.loadObj();

        var ar = new ow.obj.syncArray([3,2,1]);
        ow.test.assert(Number(ar.get(1)), Number(2), "Problem with syncArray.get.");
        ow.test.assert(ar.length(), 3, "Problem with syncArray length.");

        ar.add(4);
        ow.test.assert(ar.indexOf(2), 1, "Problem with syncArray indexOf.");
        ar.remove(1);
        ow.test.assert(ar.indexOf(2), -1, "Problem with syncArray indexOf or remove.");
        ar.set(1, 2);
        ow.test.assert(ar.indexOf(2), 1, "Problem with syncArray set.");
        ow.test.assert(Number(ar.toArray()[2]), Number(4), "Problem with syncArray toArray.");

        ar.clear()
        ar = __
    };

    exports.testSyncMap = function() {
        ow.loadObj()

        var mr = new ow.obj.syncMap({ a: 1, b: 2, c: 3 })
        ow.test.assert(Number(mr.get("b")), 2, "Problem with syncMap.get.")
        ow.test.assert(mr.size(), 3, "Problem with syncMap size.")

        mr.put("d", 4)
        ow.test.assert(Number(mr.get("d")), 4, "Problem with syncMap.put.")
        mr.remove("b")
        ow.test.assert(mr.get("b"), undefined, "Problem with syncMap.remove.")
        mr.put("b", 2)
        ow.test.assert(Number(mr.get("b")), 2, "Problem with syncMap.put.")
        ow.test.assert(mr.getKeys().length, 4, "Problem with syncMap.keys.")
        ow.test.assert(mr.getValues().length, 4, "Problem with syncMap.values.")
        ow.test.assert(mr.containsKey("b"), true, "Problem with syncMap.has.")
        mr.clear()

        mr = __
    }

    exports.testSchema = function() {
        var schema = {
            "required": [
              "id"
            ],
            "properties": {
                "id": {
                    "type": "integer"
                },
                "name": {
                    "type": "string",
                    "maxLength": 40
                },
                "description": {
                    "type": "string"
                }
            }
        };

        ow.loadObj();
        ow.test.assert(ow.obj.schemaCheck(schema), true, "Problem with schema check.");
        var wrongSchema = clone(schema); wrongSchema.properties.id.type = "long";
        ow.test.assert(ow.obj.schemaCheck(wrongSchema), false, "Problem with wrong schema check.");

        ow.test.assert(ow.obj.schemaValidate(schema, { id: 1234 }), true, "Problem with simple schema validation.");
        ow.test.assert(ow.obj.schemaCompile(schema)({ id: 1234, name: "Teste" + repeat(40, '-') }), false, "Problem with schema length validation.");

        ow.obj.schemaAdd("test", schema);
        ow.test.assert(ow.obj.schemaValidate("test", { id: 1234 }), true, "Problem with simple added schema validation.");
        ow.obj.schemaRemove("test");
    };

    exports.testObjPoolHealthRetries = function() {
        [0, 2].forEach(function(retries) {
            var created = 0, closed = 0, checked = 0
            var pool = ow.obj.pool.create().setMin(1).setMax(1).setRetry(retries)
            pool.setFactory(function() {
                if (++created > 10) throw 'Unbounded health retries'
                return {id:created}
            }, function() { closed++ }, function() { checked++; throw 'unhealthy' })
            pool.start()
            try {
                var error
                try { pool.checkOut(true) } catch(e) { error = String(e) }
                ow.test.assert(error, 'No available objects in pool.', 'Health failures must exhaust configured retries')
                ow.test.assert(checked, retries + 1, 'Health checks must be bounded')
                ow.test.assert(closed, retries + 1, 'Each unhealthy object must close once')
                ow.test.assert(pool.__currentSize, 1, 'Minimum capacity must remain available for later recovery')
                ow.test.assert(pool.__currentFree, 1, 'Failed idle cleanup must not inflate free capacity')
            } finally { pool.stop() }
            ow.test.assert(closed, created, 'Stop must close the remaining replacement')
        })
        var checked = 0, pool = ow.obj.pool.create().setMin(1).setMax(1).setRetry(1)
        pool.setFactory(function() { return {} }, function() {}, function() { if (++checked == 1) throw 'transient failure' })
        pool.start()
        try {
            var object = pool.checkOut(true)
            ow.test.assert(checked, 2, 'A healthy replacement must be checked and returned')
            ow.test.assert(pool.__currentFree, 0, 'Checked-out replacement must consume its free slot')
            pool.checkIn(object)
            ow.test.assert(pool.__currentFree, 1, 'Check-in must restore exactly one free slot')
        } finally { pool.stop() }
    }

    exports.testObjPoolCapacity = function() {
        ow.loadObj()
        var created = 0, closed = 0
        var p = ow.obj.pool.create().setMax(1).setRetry(0)
        p.setFactory(function() { return { id: ++created }; }, function() { closed++; })
        try {
            var obj = p.checkOut()
            ow.test.assert(obj.id, 1, "A pool with max=1 must allow its first checkout")
            var full = false
            try { p.checkOut(); } catch (e) { full = true; }
            ow.test.assert(full, true, "A full pool must reject another checkout")
            p.checkIn(obj)
            ow.test.assert(p.checkOut() === obj, true, "The last available slot must be reusable")
            ow.test.assert(created, 1, "Checkout must not exceed maximum capacity")
        } finally { p.stop(); }
        ow.test.assert(closed, 1, "Every created resource must be closed")
    }

    exports.testObjPoolBatchGrowth = function() {
        ow.loadObj()
        var created = 0, closed = []
        var p = ow.obj.pool.create().setMax(2).setIncrementsOf(5).setRetry(0)
        p.setFactory(function() { return { id: ++created }; }, function(obj) { closed.push(obj.id); })
        try {
            var first = p.checkOut(), second = p.checkOut()
            ow.test.assert(first.id, 1, "The first factory result must be checked out, not discarded")
            ow.test.assert(first !== second, true, "Each checkout must own a distinct resource")
            ow.test.assert(created, 2, "Batch growth must not create resources beyond max")
        } finally { p.stop(); }
        ow.test.assert(closed.sort(), [1, 2], "All created batch resources must be closed exactly once")

        created = 0
        p = ow.obj.pool.create().setMin(3).setMax(4).setIncrementsOf(2)
        p.setFactory(function() { return { id: ++created }; })
        try {
            p.start()
            ow.test.assert(created, 4, "Startup must stop growing once the minimum is satisfied")
            p.start()
            ow.test.assert(created, 4, "Starting an initialized pool must not create more resources")
        } finally { p.stop(); }
    }

    exports.testObjPoolAddedAndFailedBatch = function() {
        ow.loadObj()
        var p = ow.obj.pool.create().setMax(1).setRetry(0)
        var supplied = { id: 1 }
        try {
            p.add(supplied)
            ow.test.assert(p.checkOut() === supplied, true, "Objects added without inUse must be available")
        } finally { p.stop(); }

        var created = 0, closed = 0
        p = ow.obj.pool.create().setMax(3).setIncrementsOf(3).setRetry(0)
        p.setFactory(function() {
            if (++created == 2) throw "batch factory failure"
            return { id: created }
        }, function() { closed++; })
        try {
            var error
            try { p.checkOut(); } catch (e) { error = String(e); }
            ow.test.assert(error, "batch factory failure", "Factory errors must reach the caller")
            ow.test.assert(p.checkOut().id, 1, "Failed batch growth must not strand the requested resource")
            ow.test.assert(created, 2, "A surviving resource must be reused without another factory call")
        } finally { p.stop(); }
        ow.test.assert(closed, 1, "The surviving resource must be closed exactly once")
    }

    exports.testObjPoolStopWithoutClose = function() {
        ow.loadObj()
        var p = ow.obj.pool.create()
        p.setFactory(function() { return {}; })
        var obj = p.checkOut()
        p.checkIn(obj)
        p.stop()
        ow.test.assert(p.__pool.length, 0, "Stop must clear a pool without a close callback")
        ow.test.assert(p.__currentSize, 0, "Stop must reset the pool size")
        ow.test.assert(p.__currentFree, 0, "Stop must reset the free count")
        p.stop()
        try {
            ow.test.assert(p.checkOut() !== obj, true, "Restarted pool must create a fresh resource")
        } finally { p.stop(); }
    }

    exports.testObjPool = function() {
        ow.loadObj();

        var createOps = [], closeOps = [], keepOps = [];
        var createFunc = () => {
            var u = genUUID();
            createOps.push("CREATED " + u);
            return u;
        };
        var closeFunc = (u) => {
            closeOps.push("CLOSE " + u);
        };
        var keepFunc = (u) => {
            keepOps.push("KEEP " + u);
        };

        var p = ow.obj.pool.create();
        p.setMax(2); 
        p.setFactory(createFunc, closeFunc, keepFunc);

        var res;
        p.use((u) => { res = u; });
        ow.test.assert(createOps.length, 1, "Provided pool object was not the first created.");
        p.use((u) => { res = u; });
        ow.test.assert(createOps.length, 1, "Provided pool object was not reused.");

        res = "";
        var promise = $do( () => { 
            p.use( (u) => {
                sleep(50);
                res = u; 
            }); 
        }); 
        p.use((u) => { sleep(5); });
        $doWait(promise);

        ow.test.assert(createOps.length, 2, "Provided pool object was not the second created.");

        res = "";
        promise = $do( () => { 
            p.use( (u) => {
                sleep(50);
            }); 
        }); 
        p.use((u) => { res = u; sleep(5); return false; });
        p.use((u) => { sleep(5); });
        $doWait(promise);

        ow.test.assert(createOps.length, 3, "Althought an object was considered dirty a new one was not created.");
        ow.test.assert(closeOps.length, 1, "Althought an object was considered dirty it wasn't closed.");
        ow.test.assert($from(p.__pool).equals("obj", res).count(), 0, "Althought an object was considered dirty it wasn't removed from the pool.");

        p.setKeepalive(1);
        sleep(2000);
        ow.test.assert(keepOps.length > 0, true, "Keepalive didn't trigger as expected.");
        p.stop();

        createOps = []; closeOps = []; keepOps = [];
        p = ow.obj.pool.create();
        p.setMin(2); 
        p.setFactory(createFunc, closeFunc, keepFunc);
        p.start();

        ow.test.assert(createOps.length, 2, "Minimum number of objects in pool is not correct.");

        p.stop();
        ow.test.assert(closeOps.length, 2, "Objects in pool were not closed properly.");
    };

    exports.testObjGen = function() {
        var data = [
            { n: "one", w: 1 },
            { n: "two", w: 99 }
        ];

        var r1 = ow.obj.oneOf(data, "w");
        var r2 = ow.obj.oneOf(data, "w");
        var r3 = ow.obj.oneOf(data, "w");

        var oneSum = 0, twoSum = 0;
        if (r1.n == "one") oneSum++;
        if (r2.n == "one") oneSum++;
        if (r3.n == "one") oneSum++;
        if (r1.n == "two") twoSum++;
        if (r2.n == "two") twoSum++;
        if (r3.n == "two") twoSum++;

        ow.test.assert(twoSum > oneSum, true, "Problem with ow.obj.oneOf");
    };

    exports.testObjFnGen = function() {
        var data = [
            { fn: () => "one", w: 1 },
            { fn: () => "two", w: 99 }
        ];

        var r1 = ow.obj.oneOfFn(data, "w");
        var r2 = ow.obj.oneOfFn(data, "w");
        var r3 = ow.obj.oneOfFn(data, "w");

        var oneSum = 0, twoSum = 0;

        if (r1 == "one") oneSum++;
        if (r2 == "one") oneSum++;
        if (r3 == "one") oneSum++;
        if (r1 == "two") twoSum++;
        if (r2 == "two") twoSum++;
        if (r3 == "two") twoSum++;

        ow.test.assert(twoSum > oneSum, true, "Problem with ow.obj.oneOfFn");
    };

    exports.testRandomRange = function() {
        var r = ow.obj.randomRange(-5, 10);
        ow.test.assert(r >= -5 && r <= 10, true, "Problem with ow.obj.randomRange");
    };

    exports.testRandomDateRange = function() {
        var r = ow.obj.randomDateRange("yyyyMMdd", "20200101", "20201231");
        ow.test.assert(r.getTime() >= ow.format.toDate("20200101", "yyyyMMdd").getTime(), true, "Problem with ow.obj.randomDateRange (1)");
        ow.test.assert(r.getTime() <= ow.format.toDate("20201231", "yyyyMMdd").getTime(), true, "Problem with ow.obj.randomDateRange (2)");
    };

    exports.testSignObj = function() {
        // Generate a RSA key pair
        ow.loadJava();
        var cipher = new ow.java.cipher();
        var keypair = cipher.genKeyPair();

        // Example map
        var data = {
            x: 1,
            y: -1
        }

        // Signing map
        data = ow.obj.sign(keypair.privateKey, data);

        // Verify
        ow.test.assert(ow.obj.signVerify(keypair.publicKey, data), true, "Problem on verify of signed object (1)");

        // Changing map
        var ndata = clone(data);
        ndata.y = 1;

        // Verify changed
        ow.test.assert(ow.obj.signVerify(keypair.publicKey, ndata), false, "Problem on verify of signed object (2)");
    };

    exports.testDBRS2ObjPG = function() {
        var db = new DB("jdbc:postgresql://hh-pgsql-public.ebi.ac.uk:5432/pfmegrnargs", "reader", "NWDMCE5xdipIjRrp")

        var rs = db.qsRS("select 2+2 a, CURRENT_TIMESTAMP t")
        var ro = rs.next() // get first result
        ow.test.assert(ro, true, "Problem with DBRS2Obj when trying to use DB.qsRS")

        var r = ow.obj.fromDBRS2Obj(rs, true)
        ow.test.assert(r.a, 4, "Problem with DBRS2Obj simple conversion")
        ow.test.assert(isDate(r.t), true, "Problem with DBRS2Obj date conversion")

        rs.close()
        db.close()
    }

    exports.testFilter = function() {
        var data = [
            { n: "one", w: 1 },
            { n: "two", w: 99 }
        ]

        var r = ow.obj.filter(data, {
            //selector: { func: "count" },
            where   : [ { cond: "less", args: [ "w", 2 ] } ]
        })
        
        ow.test.assert(r.length, 1, "Problem with ow.obj.filter with map selector")

        r = ow.obj.filter(data, {
            path: "[?w < '99'].{ num: n }"
        })
        ow.test.assert(r[0].num, "one", "Problem with ow.obj.filter with JSONPath selector")
    }

    exports.testFlatMap = function() {
        var data = __flags

        ow.test.assert(isDef(ow.obj.flatMap(data)["IO.bufferSize"]), true, "Problem with ow.obj.flatMap")
        ow.test.assert(isDef(ow.obj.flatMap(data, "|")["IO|bufferSize"]), true, "Problem with ow.obj.flatMap with separator")
    }
})()

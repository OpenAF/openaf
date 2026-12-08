// Copyright 2023 Nuno Aguiar

(function() {
    var __cloneForTest = function(v) {
        return jsonParse(stringify(v, __, ""), __, __, true);
    };

    var __makeOpenAISse = function(events) {
        return af.fromString2InputStream(events.map(r => "data: " + stringify(r, __, "") + "\n\n").join("") + "data: [DONE]\n\n");
    };

    var __makeOllamaStream = function(events) {
        return af.fromString2InputStream(events.map(r => stringify(r, __, "")).join("\n") + "\n");
    };

    // Small networks start from random weights and occasionally don't converge: retrain a few times
    // (a real regression fails every attempt) before asserting
    var __trained = function(aBuild, aCases, aTries) {
        var nn
        for (var t = 0; t < (aTries || 5); t++) {
            nn = aBuild()
            if (aCases.every(c => Math.round(nn.get(c[0])) == c[1])) return nn
        }
        return nn
    }
    var __xor = [[[1,0],1],[[1,1],0],[[0,1],1],[[0,0],0]]
    var __and = [[[1,0],0],[[1,1],1],[[0,1],0],[[0,0],0]]

    exports.testAIPerceptronXOR = function() {
        ow.loadAI();
        var nn = __trained(() => {
            var nn = new ow.ai.network({ type: "perceptron", args: [2, 3, 1]})
            nn.train([{input: [0,0], output: [0]}, {input: [0,1], output: [1]}, {input: [1,0], output: [1]}, {input: [1,1], output :[0]}])
            return nn
        }, __xor)
        ow.test.assert(Math.round(nn.get([1,0])), 1, "Problem with ow.ai perceptron 1 XOR 0");
        ow.test.assert(Math.round(nn.get([1,1])), 0, "Problem with ow.ai perceptron 1 XOR 1");
        ow.test.assert(Math.round(nn.get([0,1])), 1, "Problem with ow.ai perceptron 0 XOR 1");
        ow.test.assert(Math.round(nn.get([0,0])), 0, "Problem with ow.ai perceptron 1 XOR 0");
    };

    exports.testAIPerceptronXORPut = function() {
        ow.loadAI();
        var nn = __trained(() => {
            var nn = new ow.ai.network({ type: "perceptron", args: [2, 3, 1]})
            for(var ii = 0; ii < 20000; ii++) {
                nn.put([0, 0], [0])
                nn.put([0, 1], [1])
                nn.put([1, 0], [1])
                nn.put([1, 1], [0])
            }
            return nn
        }, __xor)

        ow.test.assert(Math.round(nn.get([1,0])), 1, "Problem with ow.ai perceptron put 1 XOR 0");
        ow.test.assert(Math.round(nn.get([1,1])), 0, "Problem with ow.ai perceptron put 1 XOR 1");
        ow.test.assert(Math.round(nn.get([0,1])), 1, "Problem with ow.ai perceptron put 0 XOR 1");
        ow.test.assert(Math.round(nn.get([0,0])), 0, "Problem with ow.ai perceptron put 1 XOR 0");
    };

    exports.testAILiquidXOR = function() {
        ow.loadAI();
        var nn = __trained(() => {
            var nn = new ow.ai.network({ type: "liquid", args: [2, 40, 1, 2, 1]})
            nn.train([{input: [0,0], output: [0]}, {input: [0,1], output: [1]}, {input: [1,0], output: [1]}, {input: [1,1], output :[0]}])
            return nn
        }, __xor)
        ow.test.assert(Math.round(nn.get([1,0])), 1, "Problem with ow.ai liquid 1 XOR 0");
        ow.test.assert(Math.round(nn.get([1,1])), 0, "Problem with ow.ai liquid 1 XOR 1");
        ow.test.assert(Math.round(nn.get([0,1])), 1, "Problem with ow.ai liquid 0 XOR 1");
        ow.test.assert(Math.round(nn.get([0,0])), 0, "Problem with ow.ai liquid 1 XOR 0");   
    };

    exports.testAILSTMAND = function() {
        ow.loadAI();
        var nn = __trained(() => {
            var nn = new ow.ai.network({ type: "lstm", args: [2, 4, 1]})
            nn.train([{input: [0,0], output: [0]}, {input: [0,1], output: [0]}, {input: [1,0], output: [0]}, {input: [1,1], output :[1]}])
            return nn
        }, __and)
        ow.test.assert(Math.round(nn.get([1,0])), 0, "Problem with ow.ai lstm 1 AND 0");
        ow.test.assert(Math.round(nn.get([1,1])), 1, "Problem with ow.ai lstm 1 AND 1");
        ow.test.assert(Math.round(nn.get([0,1])), 0, "Problem with ow.ai lstm 0 AND 1");
        ow.test.assert(Math.round(nn.get([0,0])), 0, "Problem with ow.ai lstm 1 AND 0");   
    };

    exports.testAINetworkSave = function() {
        ow.loadAI();
        var nn = new ow.ai.network({ type: "perceptron", args: [2, 3, 1]});
        nn.train([{input: [0,0], output: [0]}, {input: [1,0], output: [0]}, {input: [0,1], output: [0]}, {input: [1,1], output :[1]}]);
        nn.writeFile("autoTestAll.xorNet.gz");

        var na = new ow.ai.network();
        na.readFile("autoTestAll.xorNet.gz");

        ow.test.assert(Math.round(na.get([1,0])), Math.round(nn.get([1,0])), "Problem with saved ow.ai perceptron 1 AND 0");
        ow.test.assert(Math.round(na.get([1,1])), Math.round(nn.get([1,1])), "Problem with saved ow.ai perceptron 1 AND 1");
        ow.test.assert(Math.round(na.get([0,1])), Math.round(nn.get([0,1])), "Problem with saved ow.ai perceptron 0 AND 1");
        ow.test.assert(Math.round(na.get([0,0])), Math.round(nn.get([0,0])), "Problem with saved ow.ai perceptron 1 AND 0");

        io.rm("autoTestAll.xorNet.gz"); 
    };    

    exports.testAILSTMANDSave = function() {
        ow.loadAI();
        var nn = new ow.ai.network({ type: "lstm", args: [2, 4, 1]});
        nn.train([{input: [0,0], output: [0]}, {input: [0,1], output: [0]}, {input: [1,0], output: [0]}, {input: [1,1], output :[1]}]);
        nn.writeFile("autoTestAll.ai.andNet.lstm.gz");

        var na = new ow.ai.network();
        na.readFile("autoTestAll.ai.andNet.lstm.gz");

        __and.forEach(c => ow.test.assert(Math.round(na.get(c[0])), Math.round(nn.get(c[0])), "Problem with saved ow.ai lstm " + c[0].join(" AND ")))

        io.rm("autoTestAll.ai.andNet.lstm.gz");
    };

    exports.testAILiquidXORSave = function() {
        ow.loadAI();
        var nn = new ow.ai.network({ type: "liquid", args: [2, 40, 1, 2, 1]});
        nn.train([{input: [0,0], output: [0]}, {input: [0,1], output: [1]}, {input: [1,0], output: [1]}, {input: [1,1], output :[0]}]);
        nn.writeFile("autoTestAll.ai.xorNet.liquid.gz");

        var na = new ow.ai.network();
        na.readFile("autoTestAll.ai.xorNet.liquid.gz");

        __xor.forEach(c => ow.test.assert(Math.round(na.get(c[0])), Math.round(nn.get(c[0])), "Problem with saved ow.ai liquid " + c[0].join(" XOR ")))

        io.rm("autoTestAll.ai.xorNet.liquid.gz");
    };   
    
    exports.testNormalizeWithSchema = function() {
        ow.loadAI();

        var ar = [
            {name:'workout', duration:'120', enjoy: true, time:1455063275, tags:['gym', 'weights'], crucial: true },
            {name:'lunch', duration:'45', enjoy: false, time:1455063275, tags:['salad', 'wine'], crucial: false },
            {name:'sleep', duration:'420', enjoy: true, time:1455063275, tags:['bed', 'romance'], crucial: true}
        ];

        var sar = {
            name: {
                col: 0,
                oneOf: [ 'workout', 'lunch', 'sleep' ]
            },
            duration: {
                col: 1,
                min: 0,
                max: 1000
            },
            enjoy: {
                col: 2
            },
            tags: {
                col: 3,
                anyOf: [ 'gym', 'weights', 'salad', 'wine', 'bed', 'romance' ]
            },
            crucial: {
                col: 4,
                scaleOf: [
                    { val: true,  weight: 0.85 },
                    { val: false, weight: 0.15 }
                ]
            },    
        };

        var res = $from(ar).sort("time").select((r) => { return ow.ai.normalize.withSchema(r, sar); });

        ow.test.assert(res[0], [1, 0, 0, 0.12, true, 1, 1, 0, 0, 0, 0, 0.85], "Problem with ow.ai.normalize.withSchema (1)");
        ow.test.assert(res[1], [0, 1, 0, 0.045, false, 0, 0, 1, 1, 0, 0, 0.15], "Problem with ow.ai.normalize.withSchema (2)");
        ow.test.assert(res[2], [0, 0, 1, 0.42, true, 0, 0, 0, 0, 1, 1, 0.85], "Problem with ow.ai.normalize.withSchema (3)");
    };

    exports.testID3 = function() {
        ow.loadAI();

        var data = [
            {person: 'Homer', hairLength: 0, weight: 250, age: 36, sex: 'male'},
            {person: 'Marge', hairLength: 10, weight: 150, age: 34, sex: 'female'},
            {person: 'Bart', hairLength: 2, weight: 90, age: 10, sex: 'male'},
            {person: 'Lisa', hairLength: 6, weight: 78, age: 8, sex: 'female'},
            {person: 'Maggie', hairLength: 4, weight: 20, age: 1, sex: 'female'},
            {person: 'Abe', hairLength: 1, weight: 170, age: 70, sex: 'male'},
            {person: 'Selma', hairLength: 8, weight: 160, age: 41, sex: 'female'},
            {person: 'Otto', hairLength: 10, weight: 180, age: 38, sex: 'male'},
            {person: 'Krusty', hairLength: 6, weight: 200, age: 45, sex: 'male'}
        ];

        var comic = {person: 'Comic guy', hairLength: 8, weight: 290, age: 38};
        
        var dt = new ow.ai.decisionTree.ID3();
        dt.DecisionTree({
            trainingSet      : data,
            categoryAttr     : 'sex',
            ignoredAttributes: [ 'person' ]
        });

        ow.test.assert(dt.DecisionTree_predict(comic), 'male', "The ID3 Decision Tree didn't predict as expected.");
        
        var jsonData = clone(ow.ai.decisionTree.__toJsonID3(dt));
        var _dt = ow.ai.decisionTree.__fromJsonID3DT(jsonData);
        ow.test.assert(_dt.DecisionTree_predict(comic), 'male', "The ID3 Decision Tree copy from JSON didn't predict as expected.");
    
        dt = new ow.ai.decisionTree.ID3();
        dt.RandomForest({
            trainingSet      : data,
            categoryAttr     : 'sex',
            ignoredAttributes: [ 'person' ]
        }, 3);
        ow.test.assert(dt.RandomForest_predict(comic), { male: 3 }, "The ID3 Random Forest didn't predict as expected.");
        jsonData = clone(ow.ai.decisionTree.__toJsonID3(dt));
        var _rf = ow.ai.decisionTree.__fromJsonID3RF(jsonData);
        ow.test.assert(_rf.RandomForest_predict(comic), { male: 3 }, "The ID3 Random Forest from JSON didn't predict as expected.");

        dt = ow.ai.decisionTree({
            type             : "id3",
            trainingSet      : data,
            categoryAttr     : 'sex',
            ignoredAttributes: [ 'person' ]
        });
        ow.test.assert(dt.predict(comic), 'male', "The wrapper to access id3 decision tree didn't predict as expected.");
        dt.writeFile("dt.json.gz");
        dt = void 0;
        dt = ow.ai.decisionTree({ type: 'id3' });
        dt.readFile("dt.json.gz");
        ow.test.assert(dt.predict(comic), 'male', "The wrapper, after persisting, to access id3 decision tree didn't predict as expected.");
        io.rm("dt.json.gz");
        
        var rt = ow.ai.decisionTree({
            type             : 'randomforest',
            trainingSet      : data,
            categoryAttr     : 'sex',
            ignoredAttributes: [ 'person' ],
            treesNumber      : 3
        });
        ow.test.assert(rt.predict(comic), { male: 3 }, "The wrapper to access id3 random forest didn't predict as expected.");

        rt.writeFile("rt.json.gz");
        rt = void 0;
        rt = ow.ai.decisionTree({ type: 'randomforest' });
        rt.readFile("rt.json.gz");
        ow.test.assert(rt.predict(comic), { male: 3 }, "The wrapper, after persisting, to access id3 random forest didn't predict as expected.");
        io.rm("rt.json.gz");
    };

    exports.testC45 = function() {
        ow.loadAI();

        var data = [
            [ "A", 70, 'True', 'CLASS1' ],
            [ "A", 90, 'True', 'CLASS2' ],
            [ "A", 85, 'False', 'CLASS2' ],
            [ "A", 95, 'False', 'CLASS2' ],
            [ "A", 70, 'False', 'CLASS1' ],
            [ "B", 90, 'True', 'CLASS1' ],
            [ "B", 78, 'False', 'CLASS1' ],
            [ "B", 65, 'True', 'CLASS1' ],
            [ "B", 75, 'False', 'CLASS1' ],
            [ "C", 80, 'True', 'CLASS2' ],
            [ "C", 70, 'True', 'CLASS2' ],
            [ "C", 80, 'False', 'CLASS1' ],
            [ "C", 80, 'False', 'CLASS1' ],
            [ "C", 96, 'False', 'CLASS1' ]
        ];

        var features = [ "attr1", "attr2", "attr3" ];
        var featureTypes = [ "category", "number", "category" ];
        var target = "class";

        var C45 = new ow.ai.decisionTree.C45();
        C45.train({
            data: data,
            target: target,
            features: features,
            featureTypes: featureTypes
        }, (error, model) => {
            if (error) {
                logErr(error);
                return false;
            }

            var testData = [
                ["B", 71, 'False'],
                ["C", 70, 'True']
            ];

            ow.test.assert(model.classify(testData[0]), 'CLASS1', "Problem 1 with Decision Tree C45.");
            ow.test.assert(model.classify(testData[1]), 'CLASS2', "Problem 2 with Decision Tree C45.");
        });

        var testData = [
            ["B", 71, 'False'],
            ["C", 70, 'True']
        ];

        C45 = ow.ai.decisionTree({ type: 'c45', data: data, target: target, features: features, featureTypes: featureTypes });
        ow.test.assert(C45.predict(testData[0]), 'CLASS1', "Problem 1, using wrapper, with Decision Tree C45.");
        ow.test.assert(C45.predict(testData[1]), 'CLASS2', "Problem 2, using wrapper,  with Decision Tree C45.");

        C45.writeFile("C45.json.gz");
        C45 = void 0;
        C45 = ow.ai.decisionTree({ type: 'c45' });
        C45.readFile("C45.json.gz");
        ow.test.assert(C45.predict(testData[0]), 'CLASS1', "Problem 1, using wrapper after persisting, with Decision Tree C45.");
        ow.test.assert(C45.predict(testData[1]), 'CLASS2', "Problem 2, using wrapper after persisting, with Decision Tree C45.");
        io.rm("C45.json.gz");
    };

    exports.testFeaturesArray = function() {
        ow.loadAI();

        var data = [
            {person: 'Homer', hairLength: 0, weight: 250, age: 36, sex: 'male'},
            {person: 'Marge', hairLength: 10, weight: 150, age: 34, sex: 'female'},
            {person: 'Bart', hairLength: 2, weight: 90, age: 10, sex: 'male'},
            {person: 'Lisa', hairLength: 6, weight: 78, age: 8, sex: 'female'},
            {person: 'Maggie', hairLength: 4, weight: 20, age: 1, sex: 'female'},
            {person: 'Abe', hairLength: 1, weight: 170, age: 70, sex: 'male'},
            {person: 'Selma', hairLength: 8, weight: 160, age: 41, sex: 'female'},
            {person: 'Otto', hairLength: 10, weight: 180, age: 38, sex: 'male'},
            {person: 'Krusty', hairLength: 6, weight: 200, age: 45, sex: 'male'}
        ];

        var res = ow.ai.normalize.toFeaturesArray(data, [ "person" ]);
        ow.test.assert(res.data.length, data.length, "Resulting array lost lines from original.");
        ow.test.assert(res.keys.length, 4, "Feature keys not properly identified.");
        ow.test.assert(res.ignoredAttrs.length, 1, "Incorrect ignored attributes.");
        ow.test.assert(res.data[1], [ 34, 10, "female", 150 ], "Incorrect converted features array.");
    };

    exports.testKMeans = function() {
        ow.loadAI();

        var data = [ 
            {'company': 'Microsoft' , 'size': 91259, 'revenue': 60420},
            {'company': 'IBM' , 'size': 400000, 'revenue': 98787},
            {'company': 'Skype' , 'size': 700, 'revenue': 716},
            {'company': 'SAP' , 'size': 48000, 'revenue': 11567},
            {'company': 'Yahoo!' , 'size': 14000 , 'revenue': 6426 },
            {'company': 'eBay' , 'size': 15000, 'revenue': 8700}
        ];
         
        var labels = [], vectors = [];
        for(var ii = 0; ii < data.length; ii++) {
            labels[ii] = data[ii]['company'];
            vectors[ii] = [ data[ii]['size'], data[ii]['revenue'] ];
        }
 
        var clusters = ow.ai.cluster.kmeans().__kmeans(4, vectors);
        loadLodash();
        ow.test.assert(_.uniq(clusters.assignments).length, 4, "Problem with KMeans.");

        // ---
        data = [
            { night: "good", weekend: true, slept: 8 },
            { night: "good", weekend: true, slept: 7 },
            { night: "average", weekend: false, slept: 5 },
            { night: "bad", weekend: false, slept: 4 },
            { night: "average", weekend: false, slept: 6 },
            { night: "good", weekend: true, slept: 9 },
            { night: "good", weekend: false, slept: 7 }
        ];

        vectors = $from(data).select((d) => { 
            return ow.ai.normalize.withSchema(d, {
                night  : {col: 0, oneOf: [ 'good', 'average', 'bad' ] },
                weekend: {col: 1 },
                slept  : {col: 2, min: 0, max: 24 }
            });
        });

        var res = ow.ai.cluster({ numberOfClusters: 3, type: 'kmeans' }).classify(vectors);
        ow.test.assert(_.uniq(res.assignments).length, 3, "KMeans didn't classify correctly after data was normalized.");
    };

    exports.testAIGPTPromptArgumentRouting = function() {
        ow.loadAI();

        var g = new ow.ai.gpt("openai", { key: "test-key" });
        var promptCalls = [];
        var rawCalls = [];
        var streamCalls = [];
        var rawStreamCalls = [];

        g.model.prompt = function() {
            promptCalls.push(Array.prototype.slice.call(arguments));
            return "ok";
        };
        g.model.rawPrompt = function() {
            rawCalls.push(Array.prototype.slice.call(arguments));
            return { ok: true };
        };
        g.model.promptStream = function() {
            streamCalls.push(Array.prototype.slice.call(arguments));
            return "stream-ok";
        };
        g.model.rawPromptStream = function() {
            rawStreamCalls.push(Array.prototype.slice.call(arguments));
            return { content: "stream-raw-ok", events: [] };
        };

        var tools = [ { type: "function", function: { name: "echo" } } ];
        var onPromptDelta = function() {};
        var onRawDelta = function() {};

        ow.test.assert(g.prompt("hello", "user", "gpt-test", 0.15, tools), "ok", "Problem calling GPT prompt wrapper.");
        ow.test.assert(promptCalls[0], [ "hello", "gpt-test", 0.15, false, tools ], "Problem routing GPT prompt wrapper arguments.");

        g.rawPrompt("hello", "gpt-test", 0.2, true, tools);
        ow.test.assert(rawCalls[0], [ "hello", "gpt-test", 0.2, true, tools ], "Problem routing GPT rawPrompt wrapper arguments.");

        ow.test.assert(g.promptStream("hello", "user", "gpt-test", 0.3, false, tools, onPromptDelta), "stream-ok", "Problem calling GPT promptStream wrapper.");
        ow.test.assert(streamCalls[0], [ "hello", "gpt-test", 0.3, false, tools, onPromptDelta ], "Problem routing GPT promptStream wrapper arguments.");

        g.rawPromptStream("hello", "gpt-test", 0.4, false, tools, onRawDelta);
        ow.test.assert(rawStreamCalls[0], [ "hello", "gpt-test", 0.4, false, tools, onRawDelta ], "Problem routing GPT rawPromptStream wrapper arguments.");
    };

    exports.testAIOpenAITransportModes = function() {
        ow.loadAI();

        var openai = new ow.ai.gpt("openai", { key: "test-key", url: "https://api.openai.com" });
        var openaiTransport = openai.model.__debugTransport("chat/completions", "gpt-test");
        ow.test.assert(openaiTransport.url, "https://api.openai.com/v1/chat/completions", "Problem building default OpenAI chat URL.");
        ow.test.assert(openai.model.__debugTransport("responses", "gpt-test").url, "https://api.openai.com/v1/responses", "Problem building default OpenAI responses URL.")
        ow.test.assert(isDef(openaiTransport.headers.Authorization), true, "Problem setting default OpenAI bearer authorization.");
        ow.test.assert(isUnDef(openaiTransport.headers["api-key"]), true, "Problem avoiding api-key on default OpenAI transport.");

        var openaiBaseUrl = new ow.ai.gpt("openai", { key: "test-key", url: "https://api.openai.com/v1" });
        ow.test.assert(openaiBaseUrl.model.__debugTransport("chat/completions", "gpt-test").url, "https://api.openai.com/v1/chat/completions", "Problem preserving an OpenAI v1 base URL.");
        ow.test.assert(openaiBaseUrl.model.__debugTransport("responses", "gpt-test").url, "https://api.openai.com/v1/responses", "Problem preserving an OpenAI v1 responses URL.")

        var azureV1 = new ow.ai.gpt("openai", {
            key : "test-key",
            url : "https://example.openai.azure.com",
            mode: "azure-openai-v1"
        });
        var azureV1Transport = azureV1.model.__debugTransport("chat/completions", "deployment-a");
        ow.test.assert(azureV1Transport.url, "https://example.openai.azure.com/openai/v1/chat/completions", "Problem building Azure OpenAI v1 chat URL.");
        ow.test.assert(azureV1.model.__debugTransport("responses", "deployment-a").url, "https://example.openai.azure.com/openai/v1/responses", "Problem building Azure OpenAI v1 responses URL.")
        ow.test.assert("" + azureV1Transport.headers["api-key"], "test-key", "Problem setting Azure OpenAI v1 api-key header.");
        ow.test.assert(isUnDef(azureV1Transport.headers.Authorization), true, "Problem suppressing Azure OpenAI v1 bearer authorization.");

        var azureV1BaseUrl = new ow.ai.gpt("openai", {
            key : "test-key",
            url : "https://example.openai.azure.com/openai/v1",
            mode: "azure-openai-v1"
        });
        ow.test.assert(azureV1BaseUrl.model.__debugTransport("chat/completions", "deployment-a").url, "https://example.openai.azure.com/openai/v1/chat/completions", "Problem preserving an Azure OpenAI v1 base URL.");
        ow.test.assert(azureV1BaseUrl.model.__debugTransport("responses", "deployment-a").url, "https://example.openai.azure.com/openai/v1/responses", "Problem preserving an Azure OpenAI v1 responses URL.")

        var azureLegacy = new ow.ai.gpt("openai", {
            key       : "test-key",
            url       : "https://example.openai.azure.com",
            mode      : "azure-openai-legacy",
            deployment: "deployment-a",
            apiVersion: "2024-10-21"
        });
        var azureLegacyTransport = azureLegacy.model.__debugTransport("chat/completions", "ignored");
        ow.test.assert(azureLegacyTransport.url, "https://example.openai.azure.com/openai/deployments/deployment-a/chat/completions?api-version=2024-10-21", "Problem building Azure OpenAI legacy deployment chat URL.");
        ow.test.assert(azureLegacy.model.__debugTransport("responses", "ignored").url, "https://example.openai.azure.com/openai/deployments/deployment-a/responses?api-version=2024-10-21", "Problem building Azure OpenAI legacy deployment responses URL.")
        ow.test.assert("" + azureLegacyTransport.headers["api-key"], "test-key", "Problem setting Azure OpenAI legacy api-key header.");

        var foundryV1 = new ow.ai.gpt("openai", {
            key       : "test-key",
            url       : "https://example.services.ai.azure.com",
            mode      : "foundry"
        });
        var foundryV1Transport = foundryV1.model.__debugTransport("chat/completions", "deployment-a");
        ow.test.assert(foundryV1Transport.url, "https://example.services.ai.azure.com/openai/v1/chat/completions", "Problem building Foundry v1 chat URL.");
        ow.test.assert(foundryV1.model.__debugTransport("responses", "deployment-a").url, "https://example.services.ai.azure.com/openai/v1/responses", "Problem building Foundry v1 responses URL.")
        ow.test.assert("" + foundryV1Transport.headers["api-key"], "test-key", "Problem setting Foundry v1 api-key header.");

        var foundryPreview = new ow.ai.gpt("openai", {
            key       : "test-key",
            url       : "https://example.services.ai.azure.com/models",
            mode      : "foundry",
            apiVersion: "2024-05-01-preview"
        });
        var foundryPreviewTransport = foundryPreview.model.__debugTransport("chat/completions", "deployment-a");
        ow.test.assert(foundryPreviewTransport.url, "https://example.services.ai.azure.com/models/chat/completions?api-version=2024-05-01-preview", "Problem building Foundry model inference preview chat URL.");
        var unsupported
        try { foundryPreview.model.__debugTransport("responses", "deployment-a") } catch(e) { unsupported = e.code }
        ow.test.assert(unsupported, "LLM_DECISION_UNSUPPORTED", "Dated Foundry Responses fails before HTTP")
        ow.test.assert("" + foundryPreviewTransport.headers["api-key"], "test-key", "Problem setting Foundry preview api-key header.");
    };

    exports.testAIOpenAIStatsCaptureIncludesCachedAndReasoning = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o" })
        g.model._request = function(url, body) {
            return {
                model: body.model,
                choices: [
                    {
                        finish_reason: "stop",
                        message: { content: "ok" }
                    }
                ],
                usage: {
                    prompt_tokens: 120,
                    completion_tokens: 30,
                    total_tokens: 150,
                    prompt_tokens_details: {
                        cached_tokens: 90,
                        audio_tokens: 5
                    },
                    completion_tokens_details: {
                        reasoning_tokens: 11
                    }
                }
            }
        }

        g.rawPrompt("hello", "gpt-4o", 0.1, false, [])
        var stats = g.getLastStats()
        ow.test.assert(stats.tokens.cached, 90, "Problem capturing OpenAI cached prompt tokens.")
        ow.test.assert(stats.tokens.audio, 5, "Problem capturing OpenAI audio prompt tokens.")
        ow.test.assert(stats.tokens.reasoning, 11, "Problem capturing OpenAI reasoning completion tokens.")
    }

    exports.testAIAnthropicPromptCachingHeaders = function() {
        ow.loadAI()
        ow.loadServer()

        var port = findRandomOpenPort()
        var captured = []
        var hs = ow.server.httpd.start(port, "127.0.0.1")
        ow.server.httpd.route(hs, {
            "/v1/messages": function(req) {
                captured.push(req.header)
                return ow.server.httpd.reply({}, 200, "application/json", {})
            }
        })

        try {
            [
                { promptCaching: true },
                { promptCaching: false },
                { promptCaching: true, headers: { "anthropic-beta": "explicit-test-beta", "x-test-header": "kept" } }
            ].forEach(function(options) {
                var g = new ow.ai.gpt("anthropic", merge({ key: "test-key", url: "http://127.0.0.1:" + port }, options));
                ["_request", "_requestStream"].forEach(function(method) {
                    captured = []
                    var response
                    try {
                        response = g.model[method]("v1/messages", {})
                        ow.test.assert(captured.length, 1, "Anthropic request did not reach fixture")
                        ow.test.assert(captured[0]["x-api-key"], "test-key", "Anthropic authentication header changed")
                        ow.test.assert(captured[0]["anthropic-version"], "2023-06-01", "Anthropic API version changed")
                        ow.test.assert(captured[0].accept, method == "_requestStream" ? "text/event-stream" : "*/*", "Anthropic Accept header changed")
                        if (isDef(options.headers)) {
                            ow.test.assert(captured[0]["anthropic-beta"], "explicit-test-beta", "Explicit beta header was discarded")
                            ow.test.assert(captured[0]["x-test-header"], "kept", "Custom header was discarded")
                        } else {
                            ow.test.assert(isUnDef(captured[0]["anthropic-beta"]), true, "Prompt caching must not inject an obsolete beta header")
                        }
                    } finally {
                        if (isDef(response) && isDef(response.close)) response.close()
                    }
                })
            })
        } finally {
            ow.server.httpd.stop(hs)
        }
    }

    exports.testAIAnthropicToolLoopKeepsTemperatureUnset = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("anthropic", { key: "test-key", model: "claude-test" })
        g.setTool("echo", "Echo", { type: "object", properties: { v: { type: "string" } } }, a => a.v)
        var requests = []
        g.model._request = function(url, body) {
            requests.push(__cloneForTest(body))
            if (requests.length == 1) return {
                id: "msg-1", model: "claude-test", type: "message", stop_reason: "tool_use",
                content: [ { type: "tool_use", id: "tu-1", name: "echo", input: { v: "x" } } ],
                usage: { input_tokens: 1, output_tokens: 1 }
            }
            return {
                id: "msg-2", model: "claude-test", type: "message", stop_reason: "end_turn",
                content: [ { type: "text", text: "done" } ],
                usage: { input_tokens: 1, output_tokens: 1 }
            }
        }
        g.model.rawPrompt("hi")
        ow.test.assert(requests.length, 2, "Anthropic tool loop did not recurse")
        ow.test.assert(isUnDef(requests[0].temperature), true, "Anthropic first request sent an implicit temperature")
        ow.test.assert(isUnDef(requests[1].temperature), true, "Anthropic tool follow-up sent an implicit temperature")

        requests = []
        g.model.rawPrompt("hi", __, 0.2)
        ow.test.assert(requests[1].temperature, 0.2, "Anthropic tool follow-up lost an explicit temperature");

        // Mini-A constructs multiple clients from the same configuration object.
        [__, 0, 0.2].forEach(function(temperature) {
            var config = { key: "test-key", model: "claude-test" }
            if (isDef(temperature)) config.temperature = temperature
            for (var i = 0; i < 2; i++) {
                var client = new ow.ai.gpt("anthropic", config)
                ow.test.assert(config.temperature, temperature, "Anthropic construction mutated configured temperature")
                var captured
                client.model._request = function(url, body) {
                    captured = body
                    return { content: [ { type: "text", text: "ok" } ] }
                }
                client.model._requestStream = function(url, body) {
                    captured = body
                    return af.fromString2InputStream("data: [DONE]\n\n")
                }
                client.model.rawPrompt("hi")
                ow.test.assert(captured.temperature, temperature, "Reused Anthropic config changed request temperature")
                client.model.rawPromptStream("hi")
                ow.test.assert(captured.temperature, temperature, "Reused Anthropic config changed streaming temperature")
            }
        })
    }

    exports.testAIAnthropicPromptImageAndAttachments = function() {
        ow.loadAI()

        var png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
        var g = new ow.ai.gpt("anthropic", { key: "test-key", model: "claude-test" })
        var bodies = []
        g.model._request = function(url, body) {
            bodies.push(__cloneForTest(body))
            return { id: "m", model: "claude-test", type: "message", stop_reason: "end_turn",
                content: [ { type: "text", text: "ok" } ], usage: { input_tokens: 1, output_tokens: 1 } }
        }

        ow.test.assert(g.promptImage("what?", png), "ok", "Anthropic promptImage did not return text")
        var c = bodies[0].messages[0].content
        ow.test.assert(c[0].type, "image", "Image block should come first")
        ow.test.assert(c[0].source.type, "base64", "Image source type")
        ow.test.assert(c[0].source.media_type, "image/png", "Image media type")
        ow.test.assert(c[1].text, "what?", "Prompt text should follow the image")
        ow.test.assert(g.getLastStats().images.length, 1, "Image stats missing")

        var tmp = io.createTempFile("oafpdf", ".pdf")
        io.writeFileString(tmp, "%PDF-1.4 test")
        var txt = io.createTempFile("oaftxt", ".md")
        io.writeFileString(txt, "# hello")
        g.promptImage("sum", [ png, { file: tmp }, { file: txt } ])
        io.rm(tmp); io.rm(txt)
        c = bodies[1].messages[bodies[1].messages.length - 1].content
        ow.test.assert(c.length, 4, "Expected 3 attachments + text")
        ow.test.assert(c[1].type + c[1].source.media_type, "documentapplication/pdf", "PDF document block")
        ow.test.assert(c[2].source.type + c[2].source.data, "text# hello", "Text document block")

        g.promptImage("u", [ { url: "https://example.com/a.png" } ])
        ow.test.assert(bodies[2].messages[bodies[2].messages.length - 1].content[0].source.type, "url", "URL source")

        var failed = false
        try { g.promptImage("x", [ { base64: "AAAA", mediaType: "application/zip" } ]); } catch(e) { failed = true; }
        ow.test.assert(failed, true, "Unsupported attachment type should fail")
    }

    exports.testAIAnthropicPromptCachingBodyAndStats = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("anthropic", { key: "test-key", model: "claude-test", promptCaching: true })
        var requests = []
        g.model._request = function(url, body) {
            requests.push(__cloneForTest(body))
            return {
                id: "msg-1",
                model: "claude-test",
                type: "message",
                stop_reason: "end_turn",
                content: [{ type: "text", text: "ok" }],
                usage: {
                    input_tokens: 20,
                    output_tokens: 10,
                    cache_creation_input_tokens: 300,
                    cache_read_input_tokens: 220
                }
            }
        }

        g.addSystemPrompt("You are concise.")
        g.rawPrompt("Hello world", "claude-test", 0.2, false, [])

        var body = requests[0]
        ow.test.assert(isArray(body.system), true, "Problem converting Anthropic system prompt into content blocks when prompt caching is enabled.")
        ow.test.assert(body.system[0].cache_control.type, "ephemeral", "Problem setting Anthropic system prompt cache_control marker.")

        var lastMessage = body.messages[body.messages.length - 1]
        var lastContentBlock = lastMessage.content[lastMessage.content.length - 1]
        ow.test.assert(lastMessage.role, "user", "Problem preserving Anthropic last user message role when applying cache_control.")
        ow.test.assert(lastContentBlock.cache_control.type, "ephemeral", "Problem setting Anthropic cache_control marker on last user message.")

        var stats = g.getLastStats()
        ow.test.assert(stats.tokens.cacheCreation, 300, "Problem capturing Anthropic cache creation tokens.")
        ow.test.assert(stats.tokens.cacheRead, 220, "Problem capturing Anthropic cache read tokens.")
    }

    exports.testAIOpenAIToolRecursionNoDuplication = function() {
        ow.loadAI();

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-6-luna" });
        var requests = [];
        g.setTool("echo", "Echo", { type: "object", properties: { value: { type: "number" } } }, function(args) {
            return { echoed: args.value };
        });

        g.model._request = function(url, body) {
            requests.push(__cloneForTest(body));
            if (requests.length == 1) {
                return {
                    choices: [
                        {
                            message: {
                                tool_calls: [
                                    {
                                        id: "call-1",
                                        type: "function",
                                        function: {
                                            name: "echo",
                                            arguments: "{\"value\":7}"
                                        }
                                    }
                                ]
                            }
                        }
                    ]
                };
            }

            return {
                choices: [
                    {
                        finish_reason: "stop",
                        message: { content: "done" }
                    }
                ]
            };
        };

        var res = g.rawPrompt("use tool", "gpt-6-luna", 0, false, [ "echo" ]);
        requests.forEach(function(body) {
            ow.test.assert(body.reasoning_effort, "none", "Luna native tools use the Chat Completions compatibility effort")
            ow.test.assert(body.temperature, 0, "An explicit temperature of zero is preserved")
        })
        ow.test.assert(res.choices[0].message.content, "done", "Problem finishing OpenAI tool recursion.");
        ow.test.assert(requests.length, 2, "Problem with number of OpenAI tool recursion requests.");
        ow.test.assert(requests[1].messages.length, 3, "Problem duplicating OpenAI tool recursion messages.");
        ow.test.assert(requests[1].messages[1].tool_calls[0].id, "call-1", "Problem preserving OpenAI tool call id.");
        ow.test.assert(requests[1].messages[2].tool_call_id, "call-1", "Problem preserving OpenAI tool result id.");
    };

    exports.testAIOpenAIStreamingToolRecursionNoDuplication = function() {
        ow.loadAI();

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-6-luna" });
        var requests = [];
        g.setTool("echo", "Echo", { type: "object", properties: { value: { type: "number" } } }, function(args) {
            return { echoed: args.value };
        });

        g.model._requestStream = function(url, body) {
            requests.push(__cloneForTest(body));
            if (requests.length == 1) {
                return __makeOpenAISse([
                    {
                        choices: [
                            {
                                delta: {
                                    tool_calls: [
                                        {
                                            index: 0,
                                            id: "call-2",
                                            type: "function",
                                            function: {
                                                name: "echo",
                                                arguments: "{\"value\":8}"
                                            }
                                        }
                                    ]
                                }
                            }
                        ]
                    },
                    {
                        choices: [
                            {
                                finish_reason: "tool_calls",
                                delta: {}
                            }
                        ]
                    },
                    { choices: [], usage: { prompt_tokens: 80, completion_tokens: 5, total_tokens: 85 } }
                ]);
            }

            return __makeOpenAISse([
                {
                    choices: [
                        {
                            delta: { content: "done" }
                        }
                    ]
                },
                {
                    choices: [
                        {
                            finish_reason: "stop",
                            delta: {}
                        }
                    ]
                },
                { choices: [], usage: { prompt_tokens: 90, completion_tokens: 2, total_tokens: 92 } }
            ]);
        };

        var res = g.rawPromptStream("use tool", "gpt-6-luna", __, false, [ "echo" ]);
        requests.forEach(function(body) {
            ow.test.assert(body.stream_options.include_usage, true, "Official Chat requests their terminal usage frame")
            ow.test.assert(body.reasoning_effort, "none", "Luna native tools use the Chat Completions compatibility effort")
            ow.test.assert(Object.prototype.hasOwnProperty.call(body, "temperature"), false, "Streaming leaves temperature to the provider")
        })
        var stats = g.getLastStats()
        ow.test.assert(stats.tokens.total, 92, "Legacy usage still describes the last model call")
        ow.test.assert(stats.rounds.map(round => round.tokens.total), [85, 92], "Terminal usage from each native tool round")
        ow.test.assert(stats.operationTokens.total, 177, "Operation usage counts each round once")
        ow.test.assert(res.content, "done", "Problem finishing OpenAI streaming tool recursion.");
        ow.test.assert(requests.length, 2, "Problem with number of OpenAI streaming tool recursion requests.");
        ow.test.assert(requests[1].messages.length, 3, "Problem duplicating OpenAI streaming tool recursion messages.");
        ow.test.assert(requests[1].messages[1].tool_calls[0].id, "call-2", "Problem preserving OpenAI streaming tool call id.");
        ow.test.assert(requests[1].messages[2].tool_call_id, "call-2", "Problem preserving OpenAI streaming tool result id.");
    };

    exports.testAIOpenAIExportConversationFallsBackToToolName = function() {
        ow.loadAI();

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-test" });
        g.setConversation([
            {
                role: "tool",
                content: "{\"echoed\":1}",
                tool_call_id: "call-5",
                tool_name: "echo"
            }
        ]);

        var exported = g.exportConversation();
        ow.test.assert(exported[0].toolResults[0].id, "call-5", "Problem exporting OpenAI tool result ids without a matching tool call.");
        ow.test.assert(exported[0].toolResults[0].name, "echo", "Problem falling back to the original OpenAI tool name during export.");
    };

    exports.testAIOllamaStreamingToolExecutionAndConversationIds = function() {
        ow.loadAI();

        var g = new ow.ai.gpt("ollama", { url: "http://127.0.0.1:11434", model: "llama-test" });
        var requests = [];
        g.setTool("echo", "Echo", { type: "object", properties: { value: { type: "number" } } }, function(args) {
            return { echoed: args.value };
        });

        g.model._requestStream = function(url, body) {
            requests.push(__cloneForTest(body));
            if (requests.length == 1) {
                return __makeOllamaStream([
                    {
                        message: {
                            content: "",
                            tool_calls: [
                                {
                                    id: "call-3",
                                    function: {
                                        name: "echo",
                                        arguments: "{\"value\":9}"
                                    }
                                }
                            ]
                        },
                        done: true
                    }
                ]);
            }

            return __makeOllamaStream([
                {
                    message: {
                        content: "done"
                    },
                    done: true
                }
            ]);
        };

        var res = g.rawPromptStream("use tool", "llama-test", 0.1, false, g.model.tools);
        ow.test.assert(res.content, "done", "Problem finishing Ollama streaming tool recursion.");
        ow.test.assert(requests.length, 2, "Problem with number of Ollama streaming tool recursion requests.");
        ow.test.assert(requests[1].messages.length, 3, "Problem duplicating Ollama streaming tool recursion messages.");
        ow.test.assert(requests[1].messages[1].tool_calls[0].id, "call-3", "Problem preserving Ollama streaming tool call id.");
        ow.test.assert(requests[1].messages[2].tool_call_id, "call-3", "Problem preserving Ollama streaming tool result id.");

        var g2 = new ow.ai.gpt("ollama", { url: "http://127.0.0.1:11434", model: "llama-test" });
        g2.setConversation([
            {
                role: "assistant",
                content: "",
                tool_calls: [
                    {
                        id: "call-4",
                        function: {
                            name: "echo",
                            arguments: "{\"value\":1}"
                        }
                    }
                ]
            },
            {
                role: "tool",
                content: "{\"echoed\":1}",
                tool_call_id: "call-4"
            }
        ]);

        var exported = g2.exportConversation();
        ow.test.assert(exported[0].toolCalls[0].id, "call-4", "Problem exporting Ollama tool call ids.");
        ow.test.assert(exported[1].toolResults[0].id, "call-4", "Problem exporting Ollama tool result ids.");

        var g3 = new ow.ai.gpt("ollama", { url: "http://127.0.0.1:11434", model: "llama-test" });
        g3.importConversation(exported);
        var imported = g3.getConversation();
        ow.test.assert(imported[0].tool_calls[0].id, "call-4", "Problem importing Ollama tool call ids.");
        ow.test.assert(imported[1].tool_call_id, "call-4", "Problem importing Ollama tool result ids.");
    };

    exports.testAIOllamaStreamingWarmsModelOnFreshConversation = function() {
        ow.loadAI();

        var g = new ow.ai.gpt("ollama", { url: "http://127.0.0.1:11434", model: "llama-test" });
        var warmRequests = [];
        var streamRequests = [];
        var deltas = [];

        g.model._request = function(url, body) {
            warmRequests.push({ url: url, body: __cloneForTest(body) });
            return { done: true };
        };

        g.model._requestStream = function(url, body) {
            streamRequests.push({ url: url, body: __cloneForTest(body) });
            return __makeOllamaStream([
                { message: { content: "part-1" }, done: false },
                { message: { content: "part-2" }, done: true }
            ]);
        };

        var res = g.rawPromptStream("stream me", "llama-test", 0.1, false, [], function(delta) {
            deltas.push(delta);
        });

        ow.test.assert(warmRequests.length, 1, "Problem warming Ollama before the first streaming request.");
        ow.test.assert(warmRequests[0].url, "/api/chat", "Problem using the Ollama chat endpoint for warmup.");
        ow.test.assert(warmRequests[0].body.messages, [], "Problem keeping the Ollama warmup request side-effect free.");
        ow.test.assert(streamRequests.length, 1, "Problem executing the streamed Ollama request after warmup.");
        ow.test.assert(streamRequests[0].body.messages, [ { role: "user", content: "stream me" } ], "Problem preserving the first streamed Ollama prompt after warmup.");
        ow.test.assert(deltas, [ "part-1", "part-2" ], "Problem preserving Ollama streaming deltas after warmup.");
        ow.test.assert(res.content, "part-1part-2", "Problem aggregating Ollama streaming content after warmup.");
    };

    exports.testAIOpenAIRawResponse = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o", reasoningEffort: "low" })
        var requests = []
        var schema = {
            name: "PersonInfo",
            description: "Extract person details",
            schema: {
                type: "object",
                properties: {
                    name: { type: "string" },
                    age: { type: "number" }
                },
                required: ["name", "age"],
                additionalProperties: false
            },
            strict: true
        }

        g.model._request = function(url, body) {
            requests.push({ url: url, body: __cloneForTest(body) })
            return {
                model: "gpt-4o",
                output_text: '{"name":"Alice","age":30}',
                output: [
                    {
                        content: [
                            { type: "output_text", text: '{"name":"Alice","age":30}' }
                        ]
                    }
                ],
                usage: { input_tokens: 20, output_tokens: 10, total_tokens: 30 }
            }
        }

        var rawRes = g.model.rawResponse("Extract: Alice, 30", "gpt-4o", 0.5, false, [], schema)
        ow.test.assert(requests[0].body.reasoning.effort, "low", "Responses receives nested reasoning effort")
        ow.test.assert(isUnDef(requests[0].body.reasoning_effort), true, "Responses uses its own reasoning field")
        ow.test.assert(requests.length, 1, "Problem: rawResponse should make exactly one request.")
        ow.test.assert(requests[0].url.indexOf("responses") >= 0, true, "Problem: rawResponse should prefer the responses endpoint.")
        ow.test.assert(requests[0].body.text.format.type, "json_schema", "Problem: rawResponse should set text.format.type to json_schema.")
        ow.test.assert(requests[0].body.text.format.name, "PersonInfo", "Problem: rawResponse should pass schema name.")
        ow.test.assert(requests[0].body.text.format.strict, true, "Problem: rawResponse should pass strict flag.")
        ow.test.assert(requests[0].body.input[0].content[0].text, "Extract: Alice, 30", "Problem: rawResponse should convert prompt messages to responses input.")
        ow.test.assert(rawRes.output_text, '{"name":"Alice","age":30}', "Problem: rawResponse should return the responses payload.")
    }

    exports.testAIOpenAIJsonSchemaPrompt = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o" })
        var schema = {
            name: "PersonInfo",
            description: "Extract person details",
            schema: {
                type: "object",
                properties: {
                    name: { type: "string" },
                    age: { type: "number" }
                },
                required: ["name", "age"],
                additionalProperties: false
            },
            strict: true
        }

        g.model._decisionRequest = function(url, body) {
            return {
                status: "completed",
                model: "gpt-4o",
                output: [
                    {
                        type: "message", status: "completed",
                        content: [
                            { type: "output_text", text: '{"name":"Alice","age":30}' }
                        ]
                    }
                ],
                usage: { input_tokens: 20, output_tokens: 10, total_tokens: 30 }
            }
        }

        var result = g.jsonSchemaPrompt("Extract: Alice, 30", schema, "gpt-4o", 0.5)
        ow.test.assert(isMap(result), true, "Problem: jsonSchemaPrompt should return a parsed map.")
        ow.test.assert(result.name, "Alice", "Problem: jsonSchemaPrompt should parse name from JSON.")
        ow.test.assert(result.age, 30, "Problem: jsonSchemaPrompt should parse age from JSON.")
    }

    exports.testAIOpenAISchemaHook = function() {
        ow.loadAI()
        var descriptor = { name: "Value", schema: { type: "object", properties: { value: { anyOf: [{ type: "string", pattern: "^ok$" }, { type: "null" }] } }, required: ["value"], additionalProperties: false } };
        ["chat", "responses"].forEach(function(transport) {
            var g = new ow.ai.gpt("openai", { key: "test", url: "https://example.invalid", schemaTransport: transport })
            var before = JSON.stringify(descriptor), calls = 0
            g.model._decisionRequest = function(url, body) {
                calls++
                var wire = transport == "chat" ? body.response_format.json_schema : body.text.format
                ow.test.assert(wire.name, "Value", "Schema name")
                ow.test.assert(wire.strict, true, "Strict default")
                return transport == "chat" ? { choices: [{ finish_reason: "stop", message: { content: '{"value":"ok"}' } }] } : { status: "completed", output: [{ type: "message", status: "completed", content: [{ type: "output_text", text: '{"value":"ok"}' }] }] }
            }
            ow.test.assert(g.jsonSchemaPrompt("Extract", descriptor).value, "ok", "Parsed schema response")
            ow.test.assert(calls, 1, "Single request")
            ow.test.assert(JSON.stringify(descriptor), before, "Descriptor preserved")
            var history = JSON.stringify(g.model.conversation), failed = false
            g.model._decisionRequest = function() { return { choices: [{ finish_reason: "stop", message: { content: '{"value":"bad"}' } }] }; }
            try { g.jsonSchemaPrompt("Extract", descriptor); } catch(e) { failed = true; }
            ow.test.assert(failed, true, "Pattern validation rejects invalid output")
            ow.test.assert(JSON.stringify(g.model.conversation), history, "Failed response preserves history")
        })
    }

    exports.testAIOpenAIJsonSchemaPromptWithStats = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o" })
        var schema = {
            name: "PersonInfo",
            schema: {
                type: "object",
                properties: {
                    name: { type: "string" }
                },
                required: ["name"],
                additionalProperties: false
            },
            strict: true
        }

        g.model._decisionRequest = function(url, body) {
            return {
                status: "completed",
                model: "gpt-4o",
                output_text: '{"name":"Bob"}',
                output: [
                    {
                        type: "message", status: "completed",
                        content: [
                            { type: "output_text", text: '{"name":"Bob"}' }
                        ]
                    }
                ],
                usage: { input_tokens: 15, output_tokens: 8, total_tokens: 23 }
            }
        }

        var result = g.jsonSchemaPromptWithStats("Get name: Bob", schema)
        ow.test.assert(isMap(result), true, "Problem: jsonSchemaPromptWithStats should return a map.")
        ow.test.assert(isDef(result.response), true, "Problem: jsonSchemaPromptWithStats should have response field.")
        ow.test.assert(isDef(result.stats), true, "Problem: jsonSchemaPromptWithStats should have stats field.")
        ow.test.assert(result.response.name, "Bob", "Problem: jsonSchemaPromptWithStats response should contain parsed name.")
        ow.test.assert(result.stats.tokens.total, 23, "Problem: jsonSchemaPromptWithStats stats should contain token usage.")
    }

    exports.testAIOpenAIJsonSchemaPromptSchemaDefault = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o" })
        var requests = []

        g.model._request = function(url, body) {
            requests.push(__cloneForTest(body))
            return {
                model: "gpt-4o",
                output_text: '{"val":1}',
                output: [
                    {
                        content: [
                            { type: "output_text", text: '{"val":1}' }
                        ]
                    }
                ],
                usage: { input_tokens: 5, output_tokens: 5, total_tokens: 10 }
            }
        }

        // Schema without description or strict – should use defaults
        g.model.rawResponse("test", "gpt-4o", 0.5, false, [], {
            name: "MySchema",
            schema: { type: "object", additionalProperties: false }
        })
        ow.test.assert(requests[0].text.format.description, "API Response", "Problem: rawResponse should default description to 'API Response'.")
        ow.test.assert(requests[0].text.format.strict, true, "Problem: rawResponse should default strict to true.")
    }

    exports.testAIOpenAIRawResponseFallsBackToChatCompletions = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o" })
        var requests = []
        var schema = {
            name: "PersonInfo",
            schema: {
                type: "object",
                properties: {
                    name: { type: "string" }
                },
                required: ["name"],
                additionalProperties: false
            }
        }

        g.model._request = function(url, body) {
            requests.push({ url: url, body: __cloneForTest(body) })
            if (url.indexOf("responses") >= 0) {
                return {
                    error: {
                        message: "The /responses endpoint is not available for this deployment.",
                        code: "not_found"
                    },
                    status: 404
                }
            }
            return {
                model: "gpt-4o",
                choices: [
                    {
                        finish_reason: "stop",
                        message: { role: "assistant", content: '{"name":"Alice"}' }
                    }
                ],
                usage: { prompt_tokens: 8, completion_tokens: 4, total_tokens: 12 }
            }
        }

        var rawRes = g.model.rawResponse("Extract: Alice", "gpt-4o", 0.5, false, [], schema)
        ow.test.assert(requests.length, 2, "Problem: rawResponse should retry with chat/completions when responses is unavailable.")
        ow.test.assert(requests[0].url.indexOf("responses") >= 0, true, "Problem: rawResponse should try responses first.")
        ow.test.assert(requests[1].url.indexOf("chat/completions") >= 0, true, "Problem: rawResponse should fall back to chat/completions.")
        ow.test.assert(requests[1].body.response_format.type, "json_schema", "Problem: chat fallback should keep json_schema response_format.")
        ow.test.assert(isArray(rawRes.choices) && rawRes.choices.length > 0, true, "Problem: chat fallback should return the chat response payload.")
    }

    exports.testAIOpenAIRawResponseCachesChatFallback = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o" })
        var requests = []
        var schema = {
            name: "PersonInfo",
            schema: {
                type: "object",
                properties: {
                    name: { type: "string" }
                },
                required: ["name"],
                additionalProperties: false
            }
        }

        g.model._request = function(url, body) {
            requests.push(url)
            if (url.indexOf("responses") >= 0) {
                return {
                    error: {
                        message: "The /responses endpoint is not available for this deployment.",
                        code: "not_found"
                    },
                    status: 404
                }
            }
            return {
                model: "gpt-4o",
                choices: [
                    {
                        finish_reason: "stop",
                        message: { role: "assistant", content: '{"name":"Alice"}' }
                    }
                ],
                usage: { prompt_tokens: 8, completion_tokens: 4, total_tokens: 12 }
            }
        }

        g.model.rawResponse("Extract: Alice", "gpt-4o", 0.5, false, [], schema)
        g.model.rawResponse("Extract: Alice again", "gpt-4o", 0.5, false, [], schema)
        ow.test.assert(requests.filter(r => r.indexOf("responses") >= 0).length, 1, "Problem: rawResponse should stop retrying responses after endpoint unavailability.")
        ow.test.assert(requests.filter(r => r.indexOf("chat/completions") >= 0).length, 2, "Problem: rawResponse should reuse chat/completions fallback after responses becomes unavailable.")
    }

    exports.testAIOpenAIRawResponseDoesNotFallbackOnOtherErrors = function() {
        ow.loadAI()

        var g = new ow.ai.gpt("openai", { key: "test-key", model: "gpt-4o" })
        var requests = []

        g.model._request = function(url, body) {
            requests.push(url)
            if (body.model == "missing") return { error: { message: "Model not found", code: "model_not_found" }, status: 404 }
            return { error: null, status: "completed", output: [] }
            ow.test.assert(g.model.rawResponse("Try again", "gpt-4o").status, "completed", "Model error does not disable Responses")
        ow.test.assert(requests.length, 2, "Successful call makes one additional request")
        ow.test.assert(requests[1].indexOf("responses") >= 0, true, "Second model still uses Responses")
    }

        var res = g.model.rawResponse("Extract: Alice", "missing", 0.5, false, [], {
            name: "PersonInfo",
            schema: { type: "object" }
        })
        ow.test.assert(requests.length, 1, "Problem: rawResponse should not fall back for non-availability errors.")
        ow.test.assert(requests[0].indexOf("responses") >= 0, true, "Problem: rawResponse should return the original responses error.")
        ow.test.assert(isMap(res.error), true, "Problem: rawResponse should return the original error response.")
    }

    exports.testAIOpenAIPromptResponsesTransport = function() {
        ow.loadAI()
        ow.loadServer()
        var server = ow.server.httpd.start(findRandomOpenPort(), "127.0.0.1")
        var url = "http://127.0.0.1:" + server.getPort()
        var requests = [], calls = [], deltas = []
        var text = { type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: "done" }] }
        var reasoning = { type: "reasoning", id: "rs_1", summary: [], encrypted_content: "fixture" }
        var toolCall = (id, args) => ({ type: "function_call", call_id: id, name: "echo", arguments: args, status: "completed" })
        var reply = (output, status) => ({ status: status || "completed", error: null, output: output, usage: { total_tokens: 5 } })
        var event = item => "data: " + JSON.stringify(item) + "\n\n"
        var register = g => g.setTool("echo", "Echo", { type: "object", properties: {} }, args => { calls.push(args); return args })
        var request = req => {
            var body = JSON.parse(req.files.postData)
            requests.push(body)
            return body
        }
        var responses = req => {
            var body = request(req)
            if (body.model == "missing") return ow.server.httpd.reply({ error: { code: "model_not_found", message: "Model not found" } }, 404, "application/json", {})
            var hasResults = body.input.some(item => item.type == "function_call_output")
            var output = body.tools && !hasResults ? [reasoning, toolCall("a", '{"n":1}'), toolCall("b", '{"n":2}')] : [text]
            var response = reply(output)
            if (!body.stream) return ow.server.httpd.reply(response, 200, "application/json", {})
            var data = event({ type: "response.function_call_arguments.delta", delta: '{"n":' })
            if (body.metadata && body.metadata.disconnect == "true") return ow.server.httpd.reply(af.fromString2Bytes(data), 200, "text/event-stream", {})
            if (output[0] === text) data = event({ type: "response.output_text.delta", delta: "done" })
            return ow.server.httpd.reply(af.fromString2Bytes(data + event({ type: "response.completed", response: response })), 200, "text/event-stream", {})
        }
        ow.server.httpd.route(server, {
            "/v1/chat/completions": req => {
                request(req)
                return ow.server.httpd.reply({ choices: [{ finish_reason: "stop", message: { role: "assistant", content: "chat" } }] }, 200, "application/json", {})
            },
            "/openai/v1/responses": responses,
            "/v1/responses": responses
        })
        try {
            var chat = new ow.ai.gpt("openai", { key: "test", url: url })
            ow.test.assert(chat.prompt("hi"), "chat", "Default continues to support a Chat-only route")
            var azure = new ow.ai.gpt("openai", { key: "test", url: url, mode: "azure-v1", promptTransport: "responses", params: { max_completion_tokens: 20 } })
            ow.test.assert(azure.prompt([{ role: "user", content: [{ type: "text", text: "Output JSON" }, { type: "image_url", image_url: { url: "https://example.invalid/image.png" } }] }], __, __, true, []), "done", "Azure Responses routing and image prompt")
            ow.test.assert(requests[1].input[1].content[1].type, "input_image", "Responses image part")
            ow.test.assert(requests[1].text.format.type, "json_object", "Responses JSON mode")
            ow.test.assert(requests[1].max_output_tokens, 20, "Responses token limit")

            var g = new ow.ai.gpt("openai", { key: "test", url: url + "/v1", promptTransport: "responses", reasoningEffort: "low" })
            register(g)
            var result = g.rawPromptStream("use tools", __, __, false, ["echo"], delta => deltas.push(delta))
            ow.test.assert(result.content, "done", "Responses stream content")
            ow.test.assert(deltas, ["done"], "Only text deltas reach callback")
            ow.test.assert(calls, [{ n: 1 }, { n: 2 }], "Execute each terminal tool call exactly once")
            ow.test.assert(requests[2].tools[0].name, "echo", "Flat Responses function declaration")
            ow.test.assert(requests[2].reasoning.effort, "low", "Responses reasoning effort")
            ow.test.assert(requests[2].store, false, "Stateless Responses")
            ow.test.assert(requests[3].input.map(item => item.type || item.role),
                ["user", "reasoning", "function_call", "function_call", "function_call_output", "function_call_output"], "Replay reasoning and correlated results")
            ow.test.assert(requests[3].input[5].call_id, "b", "Second tool output uses call_id")
            ow.test.assert(g.getLastStats().tokens.total, 10, "Sum usage for both Responses turns")
            ow.test.assert(g.exportConversation().filter(item => item.toolCalls).length, 1, "Parallel calls share one assistant turn")

            var disconnected = new ow.ai.gpt("openai", { key: "test", url: url, promptTransport: "responses", params: { metadata: { disconnect: "true" } } })
            register(disconnected)
            ow.test.assert(isMap(disconnected.rawPromptStream("use tools").error), true, "A disconnected stream returns an error")
            ow.test.assert(calls.length, 2, "A disconnected stream cannot execute tool calls")
            ow.test.assert(requests.length, 5, "No hidden fallback or continuation")

            var missing = chat.model.rawResponse("model unavailable", "missing")
            ow.test.assert(missing.error.code, "model_not_found", "HTTP model error does not trigger Chat fallback")
            ow.test.assert(chat.model.rawResponse("try another model", "fixture").status, "completed", "Model-specific 404 does not disable real HTTP route")
            ow.test.assert(requests.length, 7, "Model-specific 404 makes one request")
        } finally {
            ow.server.httpd.stop(server)
        }
    }

    exports.testAIOpenAIChatToolBatchValidation = function() {
        ow.loadAI()
        var g = new ow.ai.gpt("openai", { key: "test" })
        var calls = 0, requests = []
        g.setTool("echo", "Echo", { type: "object", properties: {} }, args => { calls++; return args })
        var toolCalls = ["a", "b"].map(id => ({ id: id, type: "function", function: { name: "echo", arguments: "{}" } }))
        var malformed = true
        g.model._request = (uri, body) => {
            requests.push(__cloneForTest(body))
            if (requests.length == 3) return { choices: [{ finish_reason: "stop", message: { content: "done" } }] }
            toolCalls[1].function.arguments = malformed ? "{" : "{}"
            return { choices: [{ finish_reason: "tool_calls", message: { role: "assistant", content: null, tool_calls: toolCalls } }] }
        }
        var failed = false
        try { g.rawPrompt("use tools") } catch(e) { failed = true }
        ow.test.assert(failed, true, "Invalid arguments fail the batch")
        ow.test.assert(calls, 0, "Invalid second call prevents the first callback")
        malformed = false
        g.cleanPrompt()
        ow.test.assert(g.prompt("use tools"), "done", "Valid batch continues")
        ow.test.assert(calls, 2, "Both tools execute once")
        ow.test.assert(requests[2].messages.map(msg => msg.role), ["user", "assistant", "tool", "tool"], "Chat continuation sends one assistant turn")

        // A terminal Chat chunk is required, and malformed fragments cannot run a callback.
        var terminal = false
        g.model._requestStream = () => {
            var fragments = [
                { choices: [{ delta: { tool_calls: [{ index: 0, id: "call", type: "function", function: { name: "echo", arguments: '{"n":' } }] } }] },
                { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: "broken}" } }] } }] }
            ]
            if (terminal) fragments.push({ choices: [{ delta: {}, finish_reason: "tool_calls" }] })
            return __makeOpenAISse(fragments)
        }
        g.cleanPrompt()
        g.rawPromptStream("truncated tool turn")
        ow.test.assert(calls, 2, "Stream ending before tool finish cannot execute a callback")
        terminal = true
        failed = false
        g.cleanPrompt()
        try { g.rawPromptStream("malformed tool turn") } catch(e) { failed = true }
        ow.test.assert(failed, true, "Malformed streamed arguments fail")
        ow.test.assert(calls, 2, "Malformed streamed arguments cannot execute a callback")

    }

    exports.testAIOpenAIJsonSchemaPromptUnsupportedProvider = function() {
        ow.loadAI();

        [ "ollama", "anthropic" ].forEach(provider => {
            var g = provider == "ollama" ? new ow.ai.gpt(provider, { url: "http://127.0.0.1:11434", model: "llama-test" }) : new ow.ai.gpt(provider, { key: "test-key" })
            // Test the unsupported-capability boundary, not a provider-name assumption:
            // these providers can now implement structuredSchemaPrompt themselves.
            g.model.structuredSchemaPrompt = __
            g.model.rawResponse = __
            var threw = false
            try {
                g.jsonSchemaPrompt("test", { name: "T", schema: {} })
            } catch(e) {
                threw = true
                ow.test.assert(String(e), "JSON Schema responses not supported by this provider", "Problem: unsupported providers should throw a consistent error.")
            }
            ow.test.assert(threw, true, "Problem: jsonSchemaPrompt should throw for providers that don't support rawResponse.")
        })
    }

    exports.testAIOpenAITerminalResponsesDoNotRetry = function() {
        ow.loadAI()
        var responses = [
            { choices: [{ finish_reason: "length", message: { role: "assistant", content: "partial" } }] },
            { choices: [{ finish_reason: "content_filter", message: { role: "assistant", content: "" } }] },
            { choices: [] },
            { choices: [{ finish_reason: "tool_calls", message: { role: "assistant", tool_calls: [{ id: "missing", function: { name: "missing", arguments: "{}" } }] } }] }
        ]
        responses.forEach(response => {
            var g = new ow.ai.gpt("openai", { key: "test-key" }), calls = 0
            g.model._request = () => {
                if (++calls > 1) throw new Error("Terminal response was retried")
                return response
            }
            ow.test.assert(g.rawPrompt("hello"), response, "Raw terminal response is preserved")
            ow.test.assert(calls, 1, "Terminal response uses one request")
            if (response.choices.length && response.choices[0].finish_reason === "length") {
                ow.test.assert(g.getConversation().slice(-1)[0].content, "partial", "Partial response remains in conversation")
                ow.test.assert(g.getLastStats().finishReasons, ["length"], "Terminal finish reason is captured")
            }
        })
    }

    exports.testAIProviderCompleteToolStreams = function() {
        ow.loadAI()
        var schema = { type: "object", properties: {} }
        var start = { type: "message_start", message: { id: "msg", usage: { input_tokens: 8 } } }
        var block = (index, value) => ({ type: "content_block_start", index: index, content_block: value })
        var delta = (index, value) => ({ type: "content_block_delta", index: index, delta: value })
        var stop = index => ({ type: "content_block_stop", index: index })
        var finish = reason => [{ type: "message_delta", delta: { stop_reason: reason }, usage: { output_tokens: 3 } }, { type: "message_stop" }]
        var candidate = (parts, reason) => ({ candidates: [{ index: 0, content: { role: "model", parts: parts }, finishReason: reason }] })
        var fixtures = [
            {
                type: "anthropic", options: { key: "test-key" }, encode: __makeOpenAISse,
                calls: args => [start, block(0, { type: "thinking", thinking: "", signature: "" }),
                    delta(0, { type: "thinking_delta", thinking: "private" }), delta(0, { type: "signature_delta", signature: "sig" }), stop(0),
                    block(1, { type: "tool_use", name: "echo", id: "a", input: {} }), stop(1),
                    block(2, { type: "tool_use", name: "echo", id: "b", input: {} }),
                    delta(2, { type: "input_json_delta", partial_json: args }), stop(2)],
                terminal: finish("tool_use"),
                answer: [start, block(0, { type: "text", text: "" }), delta(0, { type: "text_delta", text: "done" }), stop(0)].concat(finish("end_turn")),
                verify: (body, stats) => {
                    ow.test.assert(body.messages[1].content[0].signature, "sig", "Anthropic replays the signature")
                    ow.test.assert(body.messages[2].content.map(x => x.tool_use_id), ["a", "b"], "Anthropic groups results")
                    ow.test.assert([stats.tokens.prompt, stats.tokens.completion], [8, 3], "Anthropic combines usage")
                }
            },
            {
                type: "gemini", options: { key: "test-key" }, encode: __makeOpenAISse,
                calls: args => [candidate([{ text: "private", thought: true },
                    { thoughtSignature: "sig", functionCall: { name: "echo", id: "a", args: {} } },
                    { functionCall: { name: "echo", id: "b", args: args } }])],
                terminal: [candidate([], "STOP")],
                answer: [{ candidates: [{ index: 1, content: { parts: [{ text: "other" }] } },
                    { index: 0, content: { parts: [{ text: "secret", thought: true }, { text: "done" }] }, finishReason: "STOP" }] }],
                verify: body => {
                    ow.test.assert(body.contents[1].parts[1].thoughtSignature, "sig", "Gemini preserves the signed part")
                    ow.test.assert(body.contents[2].parts.map(x => x.functionResponse.id), ["a", "b"], "Gemini keeps identical calls distinct")
                }
            },
            {
                type: "ollama", options: { url: "http://127.0.0.1:1" }, encode: __makeOllamaStream,
                calls: args => [{ message: { thinking: "private", tool_calls: [
                    { id: "a", function: { name: "echo", arguments: {} } },
                    { id: "b", function: { name: "echo", arguments: args } }
                ] } }],
                terminal: [{ done: true }],
                answer: [{ done: true, message: { content: "done" } }],
                verify: body => {
                    ow.test.assert(body.messages[1].thinking, "private", "Ollama replays thinking")
                    ow.test.assert(body.messages.slice(2).map(x => x.tool_call_id), ["a", "b"], "Ollama correlates results")
                }
            }
        ]
        fixtures.forEach(fixture => {
            var g = new ow.ai.gpt(fixture.type, fixture.options), count = 0, requests = [], output = []
            g.setTool("echo", "Echo", schema, args => { count++; return args })
            g.model._request = () => ({ done: true })
            var valid = fixture.calls("{}")
            var records = valid, continueTurn = false
            g.model._requestStream = (uri, body) => {
                requests.push(__cloneForTest(body))
                return fixture.encode(continueTurn && requests.length == 2 ? fixture.answer : records)
            }
            ow.test.assert(isDef(g.rawPromptStream("use tools").error), true, fixture.type + " reports interrupted stream")
            g.cleanPrompt()
            records = valid.concat([{ error: { message: "fixture error" } }])
            ow.test.assert(g.rawPromptStream("use tools").error.message, "fixture error", fixture.type + " surfaces provider error")
            g.cleanPrompt()
            records = fixture.calls("{").concat(fixture.terminal)
            var failed = false
            try { g.rawPromptStream("use tools") } catch(e) { failed = true }
            ow.test.assert(failed, true, fixture.type + " rejects malformed tool batch")
            ow.test.assert(count, 0, fixture.type + " executes no partial batch")
            ow.test.assert(requests.length, 3, fixture.type + " never continues failed streams")

            g.cleanPrompt()
            requests = []
            records = valid.concat(fixture.terminal)
            continueTurn = true
            var result = g.rawPromptStream("use tools", __, __, false, __, chunk => output.push(chunk))
            ow.test.assert([result.content, count, requests.length], ["done", 2, 2], fixture.type + " completes both calls")
            ow.test.assert(output, ["done"], fixture.type + " emits visible text only")
            fixture.verify(requests[1], g.getLastStats())
        })
    }

    exports.testAIProviderEmbeddingUpgrades = function() {
        ow.loadAI()
        var ollama = new ow.ai.gpt("ollama", { url: "http://127.0.0.1:1" })
        ollama.model._request = (uri, body) => {
            ow.test.assert(uri, "/api/embed", "Ollama embedding route")
            ow.test.assert(body.input, ["a", "b"], "Ollama sends separate ordered inputs")
            return { embeddings: [[1], [2]] }
        }
        ow.test.assert(ollama.getEmbeddings(["a", "b"]).embeddings, [[1], [2]], "Ollama returns separate ordered vectors")
        var gemini = new ow.ai.gpt("gemini", { key: "test-key" }), models = []
        ow.test.assert(gemini.getModelName(), "gemini-3.5-flash-lite", "Gemini chat default")
        gemini.model._request = (uri, body) => {
            models.push([uri, body.model])
            return { embedding: { values: [1] } }
        }
        gemini.getEmbeddings("a")
        gemini.getEmbeddings("a", __, "explicit-model")
        gemini.getEmbeddings("a", __, "models/explicit-model")
        ow.test.assert(models, [
            ["models/gemini-embedding-2:embedContent", "models/gemini-embedding-2"],
            ["models/explicit-model:embedContent", "models/explicit-model"],
            ["models/explicit-model:embedContent", "models/explicit-model"]
        ], "Gemini embedding default and explicit model forms")
    }

    exports.testAIFoundryProviderRoutes = function() {
        ow.loadAI()
        ow.loadServer()
        var server = ow.server.httpd.start(findRandomOpenPort(), "127.0.0.1")
        var root = "http://127.0.0.1:" + server.getPort(), records = []
        var record = req => {
            var body = JSON.parse(req.files.postData)
            records.push({ body: body, headers: req.header })
            return body
        }
        var json = body => ow.server.httpd.reply(body, 200, "application/json", {})
        ow.server.httpd.route(server, {
            "/anthropic/v1/messages": req => {
                if (!record(req).stream) return json({ stop_reason: "end_turn", content: [{ type: "text", text: "ok" }] })
                var events = [
                    { type: "message_start", message: {} },
                    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
                    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "ok" } },
                    { type: "content_block_stop", index: 0 }, { type: "message_stop" }
                ]
                var data = events.map(event => "data: " + JSON.stringify(event) + "\n\n").join("")
                return ow.server.httpd.reply(af.fromString2Bytes(data), 200, "text/event-stream", {})
            },
            "/models/chat/completions": req => {
                record(req)
                return json({ choices: [{ finish_reason: "stop", message: { role: "assistant", content: "ok" } }] })
            },
            "/openai/v1/embeddings": req => {
                record(req)
                return json({ data: [{ embedding: [1] }] })
            }
        })
        try {
            var claude = new ow.ai.gpt("anthropic", { key: "fixture-key", mode: "foundry", url: root, model: "claude-deployment" })
            var entra = new ow.ai.gpt("anthropic", { key: "fixture-token", mode: "azure-foundry", authType: "bearer", url: root + "/anthropic/", model: "claude-deployment" })
            ow.test.assert(claude.prompt("hello"), "ok", "Foundry Messages buffered API")
            ow.test.assert(entra.rawPromptStream("hello").content, "ok", "Foundry Messages streaming API")
            ow.test.assert(records[0].headers["x-api-key"], "fixture-key", "Foundry Anthropic uses x-api-key")
            ow.test.assert(records[1].headers["x-api-key"], __, "Foundry Anthropic omits x-api-key for Entra")
            ow.test.assert(records[1].headers.authorization, "Bearer fixture-token", "Foundry Anthropic uses Entra token")
            ow.test.assert(records[1].body.model, "claude-deployment", "Foundry Messages deployment name")
            var dated = new ow.ai.gpt("openai", { key: "fixture-key", mode: "foundry", url: root + "/models", model: "chat-deployment", apiVersion: "2024-05-01-preview" })
            ow.test.assert(dated.model.rawResponse("hello").choices[0].message.content, "ok", "Dated Foundry rawResponse uses Chat")
            var v1 = new ow.ai.gpt("openai", { key: "fixture-key", mode: "foundry", url: root + "/openai/v1" })
            v1.getEmbeddings("a", __, "embed-deployment")
            ow.test.assert(records[2].body.model, "chat-deployment", "Dated Foundry chat deployment")
            ow.test.assert(records[3].body.model, "embed-deployment", "Foundry embedding deployment")
            ow.test.assert(records.length, 4, "Exactly one HTTP request per public call")
        } finally {
            ow.server.httpd.stop(server)
        }
    }

    exports.testAIHTTPResponseOwnership = function() {
        ow.loadAI()
        ow.loadServer()
        ow.loadObj()
        var hs = ow.server.httpd.start(findRandomOpenPort(), "127.0.0.1")
        var url = "http://127.0.0.1:" + hs.getPort(), routes = {}
        ;["", "/v1"].forEach(prefix => {
            routes[prefix + "/ok"] = () => ow.server.httpd.reply({ ok: true }, 200, "application/json", {})
            routes[prefix + "/bad"] = () => ow.server.httpd.reply("{invalid-json", 200, "application/json", {})
            routes[prefix + "/error"] = () => ow.server.httpd.reply({ error: "fixture" }, 500, "application/json", {})
            routes[prefix + "/stream"] = () => ow.server.httpd.reply("fixture-stream", 200, "text/plain", {})
        })
        ow.server.httpd.route(hs, routes)
        var originalRequest = ow.ai.__httpRequest, clients = []
        ow.ai.__httpRequest = function(client, options, verb, requestURL) {
            if (requestURL.indexOf(url + "/") === 0) clients.push(client)
            return originalRequest.apply(this, arguments)
        }
        function lastCount() { return Number(clients[clients.length - 1].client.connectionPool().connectionCount()) }
        try {
            ;["openai", "gemini", "ollama", "anthropic"].forEach(type => {
                var model = new ow.ai.gpt(type, { key: "test-key", model: "fixture", url: url }).model
                for (var i = 0; i < 3; i++) {
                    ow.test.assert(model._request("ok", {}).ok, true, type + " parses response")
                    ow.test.assert(lastCount(), 0, type + " releases completed request pool")
                }
                ;["bad", "error"].forEach(path => {
                    try { model._request(path, {}) } catch (expected) {}
                    ow.test.assert(lastCount(), 0, type + " releases failed request pool")
                })
                var stream = model._requestStream("stream", {})
                try {
                    ow.test.assert(lastCount(), 1, type + " live stream retains its connection")
                    ow.test.assert(stream.read(), 102, type + " stream remains readable")
                    ow.test.assert(lastCount(), 1, type + " partial stream retains its connection")
                } finally { stream.close() }
                ow.test.assert(lastCount(), 0, type + " partial close releases pool")
                stream = model._requestStream("stream", {})
                ow.test.assert(af.fromBytes2String(stream.readAllBytes()), "fixture-stream", type + " complete stream bytes")
                ow.test.assert(lastCount(), 0, type + " EOF releases pool without explicit close")
                stream.close()
                model._requestStream("error", {})
                ow.test.assert(lastCount(), 0, type + " HTTP stream error releases pool")
            })
            var borrowed = new ow.obj.http()
            try {
                var stream = ow.ai.__httpRequest(borrowed, { httpClient: borrowed }, "GET", url + "/stream", {}, true, false)
                stream.readAllBytes()
                stream.close()
                ow.test.assert(Number(borrowed.client.connectionPool().connectionCount()), 1, "Caller-owned pool is retained")
                ow.test.assert(borrowed.get(url + "/ok").response.indexOf("true") >= 0, true, "Caller-owned client remains reusable")
            } finally { borrowed.close() }
        } finally {
            ow.ai.__httpRequest = originalRequest
            clients.forEach(client => client.close())
            ow.server.httpd.stop(hs)
        }
    }

    exports.testAIStreamingCallbackFailureClosesResponse = function() {
        ow.loadAI()
        var events = {
            openai: 'data: {"choices":[{"delta":{"content":"x"}}]}\n\n',
            gemini: 'data: {"candidates":[{"content":{"parts":[{"text":"x"}]}}]}\n\n',
            ollama: '{"message":{"content":"x"},"done":false}\n',
            anthropic: 'data: {"type":"content_block_delta","delta":{"text":"x"}}\n\n'
        }
        Object.keys(events).forEach(type => {
            var model = new ow.ai.gpt(type, { key: "test-key", model: "fixture", url: "http://127.0.0.1:1" }).model
            var input = af.fromString2InputStream(events[type]), closed = false, failure
            var stream = new JavaAdapter(java.io.InputStream, {
                read: function(bytes, offset, length) {
                    return arguments.length === 0 ? input.read() : input.read(bytes, offset, length)
                },
                close: () => { closed = true; input.close() }
            })
            model._request = () => ({})
            model._requestStream = () => stream
            try { model.rawPromptStream("hello", __, __, false, [], () => { throw new Error("fixture callback failure") }) }
            catch (e) { failure = String(e) }
            ow.test.assert(isString(failure) && failure.indexOf("fixture callback failure") >= 0, true, type + " preserves callback failure")
            ow.test.assert(closed, true, type + " closes stream when callback throws")
        })
    }

    exports.testAIOpenAIToolReasoningRecovery = function() {
        ow.loadAI()
        ow.loadServer()
        var server = ow.server.httpd.start(findRandomOpenPort(), "127.0.0.1")
        var url = "http://127.0.0.1:" + server.getPort()
        var requests = []
        var rejection = { error: { type: "invalid_request_error", param: "reasoning_effort",
            message: "Function tools with reasoning_effort are not supported for gpt-6.1-terra in /v1/chat/completions." } }
        var event = item => "data: " + JSON.stringify(item) + "\n\n"
        var reply = (body, payload, data) => body.stream ?
            ow.server.httpd.reply(af.fromString2Bytes(data), 200, "text/event-stream", {}) :
            ow.server.httpd.reply(payload, 200, "application/json", {})
        ow.server.httpd.route(server, {
            "/v1/chat/completions": req => {
                var body = JSON.parse(req.files.postData)
                requests.push({ route: "chat", body: body })
                if (body.tools && body.reasoning_effort != "none") return ow.server.httpd.reply(rejection, 400, "application/json", {})
                var tool = { id: "call1", type: "function", function: { name: "echo", arguments: "{}" } }
                var call = body.tools && !body.messages.some(message => message.role == "tool")
                var message = call ? { role: "assistant", tool_calls: [tool] } : { role: "assistant", content: "done" }
                var reason = call ? "tool_calls" : "stop"
                return reply(body, { choices: [{ message: message, finish_reason: reason }] },
                    event({ choices: [{ delta: message, finish_reason: reason }] }) + "data: [DONE]\n\n")
            },
            "/v1/responses": req => {
                var body = JSON.parse(req.files.postData)
                requests.push({ route: "responses", body: body })
                var call = body.tools && !body.input.some(item => item.type == "function_call_output")
                var output = call ? { type: "function_call", name: "echo", call_id: "call1", arguments: "{}" } :
                    { type: "message", role: "assistant", content: [{ type: "output_text", text: "done" }] }
                var result = { status: "completed", output: [output] }
                var delta = call ? "" : event({ type: "response.output_text.delta", delta: "done" })
                return reply(body, result, delta + event({ type: "response.completed", response: result }))
            }
        })
        try {
            ;[false, true].forEach(streaming => {
                ;[{}, { reasoningEffort: "low" }].forEach(options => {
                    requests = []
                    var calls = 0
                    var g = new ow.ai.gpt("openai", merge({ key: "test", model: "deployment-alias", url: url }, options))
                    g.setTool("echo", "Echo", { type: "object", properties: {} }, () => {
                        calls++
                        return "tool result"
                    })
                    var prompt = tools => streaming ? g.promptStream("hello", __, __, false, tools) :
                        g.prompt("hello", __, __, false, tools)
                    var route = options.reasoningEffort ? "responses" : "chat"
                    ow.test.assert(prompt(["echo"]), "done", "Recovery completes the tool turn")
                    ow.test.assert(calls, 1, "Tool executes once")
                    ow.test.assert(requests.map(r => r.route), ["chat", route, route], "One retry and one continuation")
                    ow.test.assert(route == "chat" ? requests[1].body.reasoning_effort : requests[1].body.reasoning.effort,
                        options.reasoningEffort || "none", "Recovered effort")
                    g.setConversation([])
                    ow.test.assert(prompt(["echo"]), "done", "Subsequent prompt succeeds")
                    ow.test.assert(requests[3].route, route, "Cache reuses working route")
                    ow.test.assert(calls, 2, "Subsequent tool also executes once")
                    g.setConversation([])
                    ow.test.assert(prompt([]), "done", "Tool-free prompt succeeds")
                    ow.test.assert(requests[5].route, "chat", "Tool-free prompt uses configured default")
                    ow.test.assert(requests[5].body.reasoning_effort, options.reasoningEffort, "Tool-free effort follows profile")
                })
            })
            // A pinned or incompatible transport and an unrelated rejection must never be retried.
            ;[
                { settings: { promptTransport: "chat", reasoningEffort: "low" }, error: rejection },
                { settings: { reasoningEffort: "none" }, error: rejection },
                { settings: { mode: "foundry", apiVersion: "2025-01-01", reasoningEffort: "low" }, error: rejection },
                { settings: {}, error: { error: { type: "invalid_request_error", param: "temperature", message: "Unsupported temperature" } } }
            ].forEach(fixture => {
                var g = new ow.ai.gpt("openai", merge({ key: "test", url: url }, fixture.settings))
                var attempts = 0
                g.model._request = () => { attempts++; return fixture.error }
                var tools = [{ type: "function", function: { name: "echo", parameters: { type: "object", properties: {} } } }]
                ow.test.assert(g.rawPrompt("hello", __, __, false, tools).error, fixture.error.error, "Keep the original provider rejection")
                ow.test.assert(attempts, 1, "Skip ineligible retry")
            })

            var partial = new ow.ai.gpt("openai", { key: "test", url: url })
            var streamAttempts = 0, deltas = []
            partial.model._requestStream = () => {
                streamAttempts++
                return __makeOpenAISse([{ choices: [{ delta: { content: "partial" } }] }, rejection])
            }
            var tools = [{ type: "function", function: { name: "echo", parameters: { type: "object", properties: {} } } }]
            var result = partial.rawPromptStream("hello", __, __, false, tools, delta => deltas.push(delta))
            ow.test.assert(result.error, rejection.error, "Keep the rejection after output starts")
            ow.test.assert(deltas, ["partial"], "Preserve the already emitted output")
            ow.test.assert(streamAttempts, 1, "Never replay a partially delivered stream")
        } finally {
            ow.server.httpd.stop(server)
        }
    }
})();

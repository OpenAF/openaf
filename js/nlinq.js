// nlinq.js
//

// Version: 0.1.6
// Copyright 2025 Nuno Aguiar

var nLinq_USE_CASE = false;
var nLinq = function(anObject, aK) {
    // Verify input
    if ($$(anObject).isMap()) {
        aK = _$(aK, "aKey").isString().default("_key")
        anObject = Object.keys(anObject).map(k => {
            if ($$(anObject[k]).isMap()) anObject[k][aK] = k;
            return anObject[k];
        });
    }

    //_$(anObject).isArray().$_(); 
    var res = anObject, where = "", useCase = nLinq_USE_CASE, useOr = false, useNot = false, alimit = 0, askip = 0, negative = false, whereFn = [], block = 0;

    // Auxiliary functions

    var aCompare = function(x, y) {
        'use strict';
    
        if (x === null || x === undefined || y === null || y === undefined) { return x === y; }
        if (x.constructor !== y.constructor) { return false; }
        if (x instanceof Function) { return x === y; }
        if (x instanceof RegExp) { return x === y; }
        if (x === y || x.valueOf() === y.valueOf()) { return true; }
        if (Array.isArray(x) && x.length !== y.length) { return false; }
        if (x instanceof Date) { return false; }
        if (!(x instanceof Object)) { return false; }
        if (!(y instanceof Object)) { return false; }
    
        var p = Object.keys(x), q = Object.keys(y);
        if (p.length != q.length) return false;
        for(var k in x) { 
            var v = x[k];
            if ($$(y[k]).isUnDef() || (!aCompare(v, y[k]))) return false;
        }
        
        return true;
    }

    var aArrayContains = function(anArray, aObj, aPreFilter) {
        _$(anArray).isArray().$_();
    
        var ii, found = false;
        for(ii = 0; ii < anArray.length && !found; ii++) {
            var o = ($$(aPreFilter).isFunction()) ? aPreFilter(anArray[ii]) : anArray[ii];
            if (aCompare(aObj, o)) found = true;
        }
    
        return (found ? ii-1 : -1);
    }

    var aSortMap = function(aMap) {
        if (!$$(aMap).isMap()) return aMap;

        var rrr = {}, ks = Object.keys(aMap).sort();
        ks.forEach(k => {
            rrr[k] = ($$(aMap[k]).isMap() ? aSortMap(aMap[k]) : aMap[k]);
        });
        return rrr;
    }
    
    var aException = function(aArrayA, aArrayB) {
        var cb = new Set()
        aArrayB.forEach(r => cb.add(JSON.stringify(aSortMap(r), void 0, "")))
        return aArrayA.filter(r => !cb.has(JSON.stringify(aSortMap(r), void 0, "")))
    }
    
    var aIntersection = function(aArrayA, aArrayB) {
        var cb = new Set()
        aArrayB.forEach(r => cb.add(JSON.stringify(aSortMap(r), void 0, "")))
        return aArrayA.filter(r => cb.has(JSON.stringify(aSortMap(r), void 0, "")))
    }
    
    var aUnion = function(aArrayA, aArrayB) {
        var ca = new Set()
        aArrayA.forEach(r => ca.add(JSON.stringify(aSortMap(r), void 0, "")))
        return aArrayA.concat(aArrayB.filter(r => !ca.has(JSON.stringify(aSortMap(r), void 0, ""))))
    }

    var aCartesian = function(aArrayA, aArrayB) {
        return aArrayA.map(n => aArrayB.map(m => isMap(m) ? merge(n, m) : [n, m])).reduce((a, v) => a.concat(v));
    }

    // Auxiliary functions - apply query conditions
    var applyConditions = (aOrig, aFunc, isEnd) => {
        if ($$(aOrig).isFunction()) aOrig = aOrig();
        if (!$$(aOrig).isArray()) aOrig = [ aOrig ];
        if ($$(aOrig).isUnDef()) return void 0;

        if (block > 0) {
            if (isEnd) {
                for(var i = 0; i < block; i++) {
                    where += ")"
                }
            } else {
                return aOrig
            }
        }

        if (where.length == 0) {
            if (negative) return [];

            if (askip != 0) {
                aOrig = aOrig.slice(askip);
            }
            if (alimit != 0) {
                return aOrig.slice(alimit < 0 ? alimit : 0, alimit > 0 ? alimit : void 0);
            } else {
                return aOrig;
            }
        }

        where = where.replace(/\;/g, " ");
        var f;
        if ($$(aFunc).isFunction()) {
            f = aFunc;
        } else {
            f = new Function("r", "whereFn", "return $$(r).isDef() ? (" + where + ") : void 0");
        }
        res = aOrig.filter(r => negative ? !f(r, whereFn) : f(r, whereFn))
        if (askip != 0) {
            res = res.slice(askip);
        }
        if (alimit != 0) {
            res = res.slice(alimit < 0 ? alimit : 0, alimit > 0 ? alimit : void 0)
        }
        return res;
    };

    // Auxiliary functions - verify the provided key
    var vKey = (aKey) => {
        if ($$(aKey).isString() && aKey.replace(/^[^a-zA-Z_$]|[^\w\[\]\.$]/g, "") == aKey) {
            return aKey;
        } else {
            if ($$(aKey).isDef()) throw "'" + aKey + "' is not a valid key."; else return void 0;
        }
    };

    // Auxiliary functions - verify the provided value
    var vValue = aValue => {
        if (!($$(aValue).isNumber() || $$(aValue).isBoolean())) { 
            if ($$(aValue).isString()) aValue = (!useCase ? aValue.toLowerCase() : aValue); 
            aValue = JSON.stringify(aValue, void 0, "");
        }
        return aValue;
    };

    var flatObj = aObj => {
        var _t = (aMap, aFunc, aParent) => {
            var keys = Object.keys(aMap)
            _$(aFunc, "aFunc").isFunction().$_()
            var aParent = _$(aParent).isString().default("")
        
            for(var i in keys) {
                if ($$(aMap[keys[i]]).isMap() || $$(aMap[keys[i]]).isArray()) {
                    var newParent = ((aParent == "") ? "" : aParent + ".") + keys[i]
                    _t(aMap[keys[i]], aFunc, newParent)
                } else {
                    aFunc(keys[i], aMap[keys[i]], aParent, aMap)
                }
            }
        }
    
        var _m = {}
        _t(aObj, (aK, aV, aP, aO) => {
            _m[aP + (aP == "" ? "" : ".") + aK] = aV
        })
        return _m
    }

    // Auxiliary functions - given a key, a value, a query template app change the current query
    var applyWhere = (aKey, aValue, aTmpl, isOr, isTwoValues, aValue2) => {
        // If aKey is a map perform multiple applies
        if ($$(aValue2).isUnDef() && $$(aKey).isMap()) {
            var _m = flatObj(aKey)
            Object.keys(_m).forEach(k => {
                applyWhere(k, _m[k], aTmpl, isOr)
            })
            return
        }

        var isM, useDot = true;
        if (isTwoValues) {
            isM = $$(aValue2).isDef();
            var origValue = aValue;
            aValue  = vValue(isM ? aValue : aKey);
            aValue2 = vValue(isM ? aValue2 : origValue);
        } else {
            isM = $$(aValue).isDef();
            aValue = vValue(isM ? aValue : aKey);
            try {
                aKey = isM ? vKey(aKey) : void 0;
            } catch(e) {
                if (String(e).indexOf("is not a valid key") > 0) {
                    useDot = false;
                } else {
                    throw e;
                }
            }
        }

        if (aTmpl.indexOf("{ki}") >= 0) aTmpl = aTmpl.replace(/{ki}/g, ($$(aValue).isString() && !useCase ? ".toLowerCase()" : ""));
        if (aTmpl.indexOf("{ski}") >= 0) aTmpl = aTmpl.replace(/{ski}/g, ($$(aValue).isString() && !useCase ? "String(" : ""));
        if (aTmpl.indexOf("{eki}") >= 0) aTmpl = aTmpl.replace(/{eki}/g, ($$(aValue).isString() && !useCase ? ").toLowerCase()" : ""));
        if (isM) aTmpl = aTmpl.replace(/{k}/g, (!useDot ? "$$$$(r).get(" + JSON.stringify(aKey) + ")" : "r." + aKey)); else aTmpl = aTmpl.replace(/{k}/g, "r");
        
        if ($$(aValue).isString()) aValue = aValue.replace(/\$/g, "$$$");
        if ($$(aValue2).isDef()) {
            if ($$(aValue2).isString()) aValue2 = aValue2.replace(/\$/g, "$$$");
            aValue2 = vValue(aValue2);
            aTmpl = aTmpl.replace(/{v}/g, aValue).replace(/{v2}/g, aValue2);
        } else {
            aTmpl = aTmpl.replace(/{v}/g, aValue);
        }
        applyWhereTmpl(aTmpl, isOr);
    };

    // Auxiliary functions - append a sub-query to the current query 
    var applyWhereTmpl = (aTmpl, isOr) => {
        isOr = _$(isOr).default(useOr);

        if (where.trim().length > 0 && !where.trim().endsWith("(")) {
            if (!isOr) {
                where += " && ";
            } else {
                where = "(" + where + ") || ";
            }
        }
        where += "(" + aTmpl + ")";
    };

    var countRows = rows => rows.length;
    var plainPath = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/;
    var fieldReader = aKey => {
        if (aKey === void 0) return null;
        if (!plainPath.test(aKey)) return row => $$(row).get(aKey);
        if (aKey.indexOf(".") < 0) {
            return row => {
                if (row === null || typeof row !== "object") return $$(row).get(aKey);
                return aKey in row ? row[aKey] : void 0;
            };
        }
        var parts = aKey.split(".");
        return row => {
            if (row === null || typeof row !== "object") return $$(row).get(aKey);
            for (var i = 0; i < parts.length; i++) {
                if (!(parts[i] in row)) return void 0;
                row = row[parts[i]];
            }
            return row;
        };
    };

    // Main code
    var code = {
        _setState    : aMap => {
            _$(aMap, "map").isMap().$_();
            where   = aMap.where;
            useCase = aMap.useCase;
            useOr   = aMap.useOr;
            useNot  = aMap.useNot;
            alimit  = aMap.alimit;
            askip   = aMap.askip;
            negative = aMap.negative;
            whereFn  = aMap.whereFn;

            return code;
        },
        _getState    : () => {
            return {
                where: where,
                useCase: useCase,
                useOr: useOr,
                useNot: useNot,
                alimit: alimit,
                askip: askip,
                negative: negative,
                whereFn: whereFn
            };
        },
        // Change default behaviour
        useCase      : aTmpl => { useCase = ($$(aTmpl).isUnDef() || aTmpl ? true : false); return code; },
        ignoreCase   : aTmpl => { useCase = ($$(aTmpl).isUnDef() || aTmpl ? false : true); return code; },
        limit        : aNum  => { if ($$(aNum).isNumber()) { alimit = aNum; } return code; },
        head         : aNum  => { code.limit(aNum); return code; },
        tail         : aNum  => { if ($$(aNum).isNumber()) { alimit = -aNum; } return code; },
        // TODO: Support remembering the previous key if none provided
        or           : () => { useOr = true; return code; },
        and          : () => { useOr = false; return code; },
        not          : () => { useNot = true; return code; },
        andNot       : () => { useOr = false; useNot = true; return code; },
        orNot        : () => { useOr = true; useNot = true; return code; },

        // WHEREs
        setWhere     : aTmpl => { applyWhereTmpl(aTmpl, false); return code; },
        where        : aFn   => { if (useOr) { if (useNot) code.orNotWhere(aFn); else code.orWhere(aFn); } else { if (useNot) code.andNotWhere(aFn); else code.andWhere(aFn); } return code; },
        orWhere      : aFn   => {
            _$(aFn, "fn").isFunction().$_();

            whereFn.push(aFn);
            applyWhereTmpl("whereFn[" + (whereFn.length-1) + "](r)", true);
            return code;
        },
        andWhere     : aFn   => {
            _$(aFn, "fn").isFunction().$_();

            whereFn.push(aFn);
            applyWhereTmpl("whereFn[" + (whereFn.length-1) + "](r)", false);
            return code;
        },
        notWhere     : aFn   => { if (useOr) code.orNotWhere(aFn); else code.andNotWhere(aFn); return code; },
        andNotWhere  : aFn   => {
            _$(aFn, "fn").isFunction().$_();

            whereFn.push(aFn);
            applyWhereTmpl("!whereFn[" + (whereFn.length-1) + "](r)", false);
            return code;
        },
        orNotWhere   : aFn   => {
            _$(aFn, "fn").isFunction().$_();

            whereFn.push(aFn);
            applyWhereTmpl("!whereFn[" + (whereFn.length-1) + "](r)", true);
            return code;
        },

        begin: () => {
            where += (where.trim().length > 0 && !where.trim().endsWith("(") ? " && " : "") + "("
            block++
            return code
        },

        orBegin: () => {
            where += (where.trim().length > 0 && !where.trim().endsWith("(") ? " || " : "") + "("
            block++
            return code
        },

        andBegin: () => {
            return code.begin()
        },

        end  : () => {
            if (block > 0) {
                where += ")"
                block--
            }
            return code
        },

        // Main queries
        starts       : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotStarts(aKey, aValue); else code.orStarts(aKey, aValue); } else { if (useNot) code.andNotStarts(aKey, aValue); else code.andStarts(aKey, aValue); } return code; },
        ends         : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotEnds(aKey, aValue); else code.orEnds(aKey, aValue); } else { if (useNot) code.andNotEnds(aKey, aValue); else code.andEnds(aKey, aValue); } return code; },
        equals       : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotEquals(aKey, aValue); else code.orEquals(aKey, aValue); } else { if (useNot) code.andNotEquals(aKey, aValue); else code.andEquals(aKey, aValue); } return code; },
        greater      : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotGreater(aKey, aValue); else code.orGreater(aKey, aValue); } else { if (useNot) code.andNotGreater(aKey, aValue); else code.andGreater(aKey, aValue); } return code; },
        less         : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotLess(aKey, aValue); else code.orLess(aKey, aValue); } else { if (useNot) code.andNotLess(aKey, aValue); else code.andLess(aKey, aValue); } return code; },
        greaterEquals: (aKey, aValue) => { if (useOr) { if (useNot) code.orNotGreaterEquals(aKey, aValue); else code.orGreaterEquals(aKey, aValue); } else { if (useNot) code.andNotGreaterEquals(aKey, aValue); else code.andGreaterEquals(aKey, aValue); } return code; },
        lessEquals   : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotLessEquals(aKey, aValue); else code.orLessEquals(aKey, aValue); } else { if (useNot) code.andNotLessEquals(aKey, aValue); else code.andLessEquals(aKey, aValue); } return code; },
        contains     : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotContains(aKey, aValue); else code.orContains(aKey, aValue); } else { if (useNot) code.andNotContains(aKey, aValue); else code.andContains(aKey, aValue); } return code; },
        empty        : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotEmpty(aKey, aValue); else code.orEmpty(aKey, aValue); } else { if (useNot) code.andNotEmpty(aKey, aValue); else code.andEmpty(aKey, aValue); } return code; },
        match        : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotMatch(aKey, aValue); else code.orMatch(aKey, aValue); } else { if (useNot) code.andNotMatch(aKey, aValue); else code.andMatch(aKey, aValue); } return code; },
        type         : (aKey, aValue) => { if (useOr) { if (useNot) code.orNotType(aKey, aValue); else code.orType(aKey, aValue); } else { if (useNot) code.andNotType(aKey, aValue); else code.andType(aKey, aValue); } return code; },
        between      : (aKey, aV1, aV2) => { if (useOr) { if (useNot) code.orNotBetween(aKey, aV1, aV2); else code.orBetween(aKey, aV1, aV2); } else { if (useNot) code.andNotBetween(aKey, aV1, aV2); else code.andBetween(aKey, aV1, aV2); } return code; },
        betweenEquals: (aKey, aV1, aV2) => { if (useOr) { if (useNot) code.orNotBetweenEquals(aKey, aV1, aV2); else code.orBetweenEquals(aKey, aV1, aV2); } else { if (useNot) code.andNotBetweenEquals(aKey, aV1, aV2); else code.andBetweenEquals(aKey, aV1, aV2); } return code; },
        is           : (aKey) => { if (useOr) { if (useNot) code.orNotIs(aKey); else code.orIs(aKey); } else { if (useNot) code.andNotIs(aKey); else code.andIs(aKey); } return code; },

        // Queries with and
        andStarts       : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.startsWith({v})", false); return code; },
        andEnds         : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.endsWith({v})", false); return code; },
        andEquals       : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} == {v}", false); return code; },
        andGreater      : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} > {v}", false); return code; },
        andLess         : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} < {v}", false); return code; },
        andGreaterEquals: (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} >= {v}", false); return code; },
        andLessEquals   : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} <= {v}", false); return code; },
        andContains     : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.indexOf({v}) >= 0", false); return code; },
        andEmpty        : (aKey, aValue) => { applyWhere(aKey, "", "($$({k}).isUnDef() || String({k}){ki}.length == 0)", false); return code; },
        andMatch        : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.match({v})", false); return code; },
        andType         : (aKey, aValue) => { applyWhere(aKey, aValue, "typeof {k} == {v}", false); return code; },
        andBetween      : (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} > {v} && {ski}{k}{eki} < {v2})", false, true, aV2); return code; },
        andBetweenEquals: (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} >= {v} && {ski}{k}{eki} <= {v2})", false, true, aV2); return code; },
        andIs           : (aKey) => { applyWhere(aKey, "", "{k} != null && {k}", false); return code; },

        // Queries with not
        notStarts       : (aKey, aValue) => { if (useOr) code.orNotStarts(aKey, aValue); else code.andNotStarts(aKey, aValue); return code; },
        notEnds         : (aKey, aValue) => { if (useOr) code.orNotEnds(aKey, aValue); else code.andNotEnds(aKey, aValue); return code; },
        notEquals       : (aKey, aValue) => { if (useOr) code.orNotEquals(aKey, aValue); else code.andNotEquals(aKey, aValue); return code; },
        notGreater      : (aKey, aValue) => { if (useOr) code.orNotGreater(aKey, aValue); else code.andNotGreater(aKey, aValue); return code; },
        notLess         : (aKey, aValue) => { if (useOr) code.orNotLess(aKey, aValue); else code.andNotLess(aKey, aValue); return code; },
        notGreaterEquals: (aKey, aValue) => { if (useOr) code.orNotGreaterEquals(aKey, aValue); else code.andNotGreaterEquals(aKey, aValue); return code; },
        notLessEquals   : (aKey, aValue) => { if (useOr) code.orNotLessEquals(aKey, aValue); else code.andNotLessEquals(aKey, aValue); return code; },
        notContains     : (aKey, aValue) => { if (useOr) code.orNotContains(aKey, aValue); else code.andNotContains(aKey, aValue); return code; },
        notEmpty        : (aKey, aValue) => { if (useOr) code.orNotEmpty(aKey, aValue); else code.andNotEmpty(aKey, aValue); return code; },
        notMatch        : (aKey, aValue) => { if (useOr) code.orNotMatch(aKey, aValue); else code.andNotMatch(aKey, aValue); return code; },
        notType         : (aKey, aValue) => { if (useOr) code.orNotType(aKey, aValue); else code.andNotType(aKey, aValue); return code; },
        notBetween      : (aKey, aV1, aV2) => { if (useOr) code.orNotBetween(aKey, aV1, aV2); else code.andNotBetween(aKey, aV1, aV2); return code; },
        notBetweenEquals: (aKey, aV1, aV2) => { if (useOr) code.orNotBetweenEquals(aKey, aV1, aV2); else code.andNotBetweenEquals(aKey, aV1, aV2); return code; },
        notIs           : (aKey) => { if (useOr) code.orNotIs(aKey); else code.andNotIs(aKey); return code; },

        // Queries with and & not
        andNotStarts       : (aKey, aValue) => { applyWhere(aKey, aValue, "!(String({k}){ki}.startsWith({v}))", false); return code; },
        andNotEnds         : (aKey, aValue) => { applyWhere(aKey, aValue, "!(String({k}){ki}.endsWith({v}))", false); return code; },
        andNotEquals       : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} != {v}", false); return code; },
        andNotGreater      : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} <= {v}", false); return code; },
        andNotLess         : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} >= {v}", false); return code; },
        andNotGreaterEquals: (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} < {v}", false); return code; },
        andNotLessEquals   : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} > {v}", false); return code; },
        andNotContains     : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.indexOf({v}) < 0", false); return code; },
        andNotEmpty        : (aKey, aValue) => { applyWhere(aKey, "", "($$({k}).isDef() && String({k}){ki}.length != 0)", false); return code; },
        andNotMatch        : (aKey, aValue) => { applyWhere(aKey, aValue, "!(String({k}){ki}.match({v}))", false); return code; },
        andNotType         : (aKey, aValue) => { applyWhere(aKey, aValue, "typeof {k} != {v}", false); return code; },
        andNotBetween      : (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} < {v} || {ski}{k}{eki} > {v2})", false, true, aV2); return code; },
        andNotBetweenEquals: (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} <= {v} || {ski}{k}{eki} >= {v2})", false, true, aV2); return code; },
        andNotIs           : (aKey) => { applyWhere(aKey, "", "{k} == null || !({k})", false); return code; },

        // Queries with or
        orStarts       : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.startsWith({v})", true); return code; },
        orEnds         : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.endsWith({v})", true); return code; },
        orEquals       : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} == {v}", true); return code; },
        orGreater      : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} > {v}", true); return code; },
        orLess         : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} < {v}", true); return code; },
        orGreaterEquals: (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} >= {v}", true); return code; },
        orLessEquals   : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} <= {v}", true); return code; },
        orContains     : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.indexOf({v}) >= 0", true); return code; },
        orEmpty        : (aKey, aValue) => { applyWhere(aKey, "", "($$({k}).isUnDef() || String({k}){ki}.length == 0)", true); return code; },
        orMatch        : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.match({v})", true); return code; },
        orType         : (aKey, aValue) => { applyWhere(aKey, aValue, "typeof {k} == {v}", true); return code; },
        orBetween      : (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} > {v} && {ski}{k}{eki} < {v2})", true, aV2); return code; },
        orBetweenEquals: (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} >= {v} && {ski}{k}{eki} <= {v2})", true, aV2); return code; },
        orIs           : (aKey) => { applyWhere(aKey, "", "{k} != null && {k}", true); return code; },

        // Queries with or and not
        orNotStarts       : (aKey, aValue) => { applyWhere(aKey, aValue, "!(String({k}){ki}.startsWith({v}))", true); return code; },
        orNotEnds         : (aKey, aValue) => { applyWhere(aKey, aValue, "!(String({k}){ki}.endsWith({v}))", true); return code; },
        orNotEquals       : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} != {v}", true); return code; },
        orNotGreater      : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} <= {v}", true); return code; },
        orNotLess         : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} >= {v}", true); return code; },
        orNotGreaterEquals: (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} < {v}", true); return code; },
        orNotLessEquals   : (aKey, aValue) => { applyWhere(aKey, aValue, "{ski}{k}{eki} > {v}", true); return code; },
        orNotContains     : (aKey, aValue) => { applyWhere(aKey, aValue, "String({k}){ki}.indexOf({v}) < 0", true); return code; },
        orNotEmpty        : (aKey, aValue) => { applyWhere(aKey, "", "($$({k}).isDef() && String({k}){ki}.length != 0)", true); return code; },
        orNotMatch        : (aKey, aValue) => { applyWhere(aKey, aValue, "!(String({k}){ki}.match({v}))", true); return code; },
        orNotType         : (aKey, aValue) => { applyWhere(aKey, aValue, "typeof {k} != {v}", true); return code; },
        orNotBetween      : (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} < {v} || {ski}{k}{eki} > {v2})", false, true, aV2); return code; },
        orNotBetweenEquals: (aKey, aV1, aV2) => { applyWhere(aKey, aV1, "({ski}{k}{eki} <= {v} || {ski}{k}{eki} >= {v2})", false, true, aV2); return code; },
        orNotIs           : (aKey) => { applyWhere(aKey, "", "{k} == null || !({k})", true); return code; },

        // SELECTS

        // Providing immediate result
        min    : aKey => {
            var readKey = fieldReader(_$(aKey).isString().default(void 0));
            var min;

            code.select().forEach(r => {
                var v = Number(readKey === null ? r : readKey(r));
                if (Number.isFinite(v) && (min === void 0 || (readKey === null ? min : readKey(min)) > v)) {
                    min = r;
                }
            });

            return min;
        },
        max    : aKey => {
            var readKey = fieldReader(_$(aKey).isString().default(void 0));
            var max;

            code.select().forEach(r => {
                var v = Number(readKey === null ? r : readKey(r));
                if (Number.isFinite(v) && (max === void 0 || (readKey === null ? max : readKey(max)) < v)) {
                    max = r;
                }
            });

            return max;
        },
        average: aKey => {
            var readKey = fieldReader(_$(aKey).isString().default(void 0));
            var sum = 0, c = 0;

            code.select().forEach(r => {
                var v = Number(readKey === null ? r : readKey(r));
                if (Number.isFinite(v)) {
                    c++;
                    sum += v;
                }
            });

            return (c > 0 ? sum / c : void 0);
        },
        sum: aKey => {
            var readKey = fieldReader(_$(aKey).isString().default(void 0));
            var sum = 0;

            code.select().forEach(r => {
                var v = Number(readKey === null ? r : readKey(r));
                if (Number.isFinite(v)) {
                    sum += v;
                }
            });

            return sum;
        },
        distinct: aKey => {
            var readKey = fieldReader(_$(aKey).isString().default(void 0));
            var vals = [], seen = new Set();

            code.select().forEach(r => {
                var v = readKey === null ? r : readKey(r);
                // indexOf treats each NaN as distinct; retain the original value (including -0).
                if (v !== v || !seen.has(v)) {
                    vals.push(v);
                    seen.add(v);
                }
            });

            return vals;
        },
        group  : aKey => {
            aKey = _$(aKey).isString().default(void 0);
            var vals = {}, readKey = fieldReader(aKey);

            code.select().forEach(r => {
                var v = readKey === null ? r : readKey(r);
                if (!Object.prototype.hasOwnProperty.call(vals, v)) {
                    Object.defineProperty(vals, v, { value: [r], enumerable: true, writable: true, configurable: true })
                } else {
                    vals[v].push(r);
                }
            });

            return vals
        },
        groupBy: (aKey) => {
            var keys = _$(aKey).isString().default("key").split(",")
            var nest = (groups, depth) => {
                // groupBy historically exposes only the string keys returned by Object.keys.
                Object.getOwnPropertySymbols(groups).forEach(key => { delete groups[key] })
                if (depth < keys.length) {
                    Object.keys(groups).forEach(key => {
                        groups[key] = nest(nLinq(groups[key]).group(keys[depth]), depth + 1)
                    })
                }
                return groups
            }
            return nest(code.group(keys[0]), 1)
        },
        minBy: (aKey, aField, aFnKey, aAltKey) => {
            return code.fnBy(aKey, v=>$$(nLinq(v).min(aField)).get(aField), _$(aFnKey).default("_min"), aAltKey)
        },
        maxBy: (aKey, aField, aFnKey, aAltKey) => {
            return code.fnBy(aKey, v=>$$(nLinq(v).max(aField)).get(aField), _$(aFnKey).default("_max"), aAltKey)
        },
        averageBy: (aKey, aField, aFnKey, aAltKey) => {
            return code.fnBy(aKey, v=>nLinq(v).average(aField), _$(aFnKey).default("_avg"), aAltKey)
        },
        sumBy: (aKey, aField, aFnKey, aAltKey) => {
            return code.fnBy(aKey, v=>nLinq(v).sum(aField), _$(aFnKey).default("_sum"), aAltKey)
        },
        countBy: (aKey, aFnKey, aAltKey) => {
            return code.fnBy(aKey, countRows, _$(aFnKey).default("_count"), aAltKey)
        },
        fnBy: (aKey, aFn, aFnKey, aAltKey) => {
            aKey      = _$(aKey).isString().default("key")
            aFn       = _$(aFn).isFunction().default(countRows)
            aFnKey    = _$(aFnKey).isString().default("_result")
            aAltKey   = _$(aAltKey).isString().default(aKey)

            var ks = aKey.split(",")
            var aks = aAltKey.split(",")
            var _fr = []
            // Keep the runtime clone when available; browser results need independent containers too.
            var copyResult = typeof clone === "function" ? clone : function copy(value) {
                if (!Array.isArray(value) && !$$(value).isMap()) return value
                var result = Array.isArray(value) ? new Array(value.length) : {}
                Object.keys(value).forEach(key => {
                    Object.defineProperty(result, key, {
                        value: copy(value[key]), enumerable: true, writable: true, configurable: true
                    })
                })
                return result
            }

            var fn = (_r, _i, m) => {
                var _vs = Object.keys(_r)
                _vs.forEach((v, _j) => {
                    m[aks[_i]] = v
                    if (_i + 1 < ks.length) {
                        fn(nLinq(_r[v]).group(ks[_i + 1]), _i + 1, m)
                    }
                    if (ks.length == _i + 1) {
                        m[aFnKey] = aFn(_r[v])
                        _fr.push(copyResult(m))
                    }
                })
            }

            if (ks.length > 0) {
                var groups
                if (ks.length === 1 && aFn === countRows) {
                    var readKey = fieldReader(ks[0])
                    groups = Object.create(null)
                    code.select().forEach(row => {
                        var key = readKey(row)
                        if (Object.prototype.hasOwnProperty.call(groups, key)) groups[key].length++
                        else groups[key] = { length: 1 }
                    })
                } else {
                    groups = code.group(ks[0])
                }
                fn(groups, 0, {})
                return _fr
            } else {
                return []
            }
        },
        /*countBy: (aKey, aCountKey, aAltKey) => {
            aKey      = _$(aKey).isString().default("key")
            aCountKey = _$(aCountKey).isString().default("_count")
            aAltKey   = _$(aAltKey).isString().default(aKey)

            var ks = aKey.split(",")
            var aks = aAltKey.split(",")
            var _fr = []

            var fn = (_r, _i, m) => {
                var _vs = Object.keys(_r)
                _vs.forEach((v, _j) => {
                    m[aks[_i]] = v
                    if (_i + 1 < ks.length) {
                        fn(nLinq(_r[v]).group(ks[_i + 1]), _i + 1, m)
                    }
                    if (ks.length == _i + 1) {
                        m[aCountKey] = _r[v].length
                        _fr.push(clone(m))
                    }
                })
            }

            if (ks.length > 0) {
                fn(code.group(ks[0]), 0, {})
                return _fr
            } else {
                return []
            }
        },*/
        at     : aParam => {
            _$(aParam, "index").isNumber().$_();

            res = applyConditions(res, void 0, true);
            return res[Number(aParam)];
        },
        all    : (aFallback) => { res = applyConditions(res, void 0, true); return $$(res).isArray() ? res.length == anObject.length : aFallback; },
        count  : () => { res = applyConditions(res, void 0, true); return res.length; },
        first  : (aFallback) => { res = applyConditions(res, void 0, true); return (res.length > 0 ? res[0] : aFallback); },
        last   : (aFallback) => { res = applyConditions(res, void 0, true); return (res.length > 0 ? res[res.length-1] : aFallback); },
        any    : () => { res = applyConditions(res, void 0, true); return (res.length > 0); },
        none   : () => { res = applyConditions(res, void 0, true); return (res.length == 0); },
        reverse: () => { res = applyConditions(res, void 0, true); return res.reverse(); },

        // Applying to current result set
        each   : aFn => {
            _$(aFn, "each function").isFunction().$_();

            code.select().forEach(aFn);

            return code;
        },
        intersect: (aA2) => {
            _$(aA2, "intersect param").isArray().$_();

            res = applyConditions(res);
            res = aIntersection(res, aA2);

            return code;
        },
        except: (aA2) => {
            _$(aA2, "except param").isArray().$_();

            res = applyConditions(res);
            res = aException(res, aA2);
            
            return code;
        },
        union: (aA2) => {
            _$(aA2, "union param").isArray().$_();

            res = applyConditions(res);
            res = aUnion(res, aA2);
            
            return code;
        },
        cartesian: (aA2) => {
            _$(aA2, "cartesian param").isArray().$_();

            res = applyConditions(res);
            res = aCartesian(res, aA2);

            return code;
        },
        attach : (aKey, aValue) => {
            _$(aKey, "key").$_();
            _$(aValue, "value").$_(); 

            res = applyConditions(res);

            //aKey = vKey(aKey);
            if ($$(aValue).isFunction()) {
                res = res.map(r => { $$(r).set(aKey, aValue(r)); return r; });
            } else {
                res = res.map(r => { $$(r).set(aKey, aValue); return r; });
            }

            return code;
        },
        // Attach a new key to the result set based on an equal condition
        //   aNewKey: the new key to be attached
        //   aKey: the key to be compared
        //   aValue: the value to be compared
        //   aClass: the class value to be attached to aNewKey
        attachBy: (aNewKey, aKey, aValue, aClass) => {
            _$(aNewKey, "newkey").isString().$_()
            _$(aKey, "key").isString().$_()
            _$(aValue, "value").$_()
            _$(aClass, "class").$_()

            res = applyConditions(res)
            res = res.map(r => {
                if (aValue == $$(r).get(aKey)) {
                    $$(r).set(aNewKey, aClass)
                }   
                return r
            })

            return code
        },
        // Attach a new key to the result set based on a negative equal condition
        //   aNewKey: the new key to be attached
        //   aKey: the key to be compared
        //   aValue: the value to be compared
        //   aClass: the class value to be attached to aNewKey
        attachNotBy: (aNewKey, aKey, aValue, aClass) => {
            _$(aNewKey, "newkey").isString().$_()
            _$(aKey, "key").isString().$_()
            _$(aValue, "value").$_()
            _$(aClass, "class").$_()

            res = applyConditions(res)
            res = res.map(r => {
                if (aValue != $$(r).get(aKey)) {
                    $$(r).set(aNewKey, aClass)
                }   
                return r
            })

            return code
        },
        // Attach to an existing key the result set based on an empty condition
        //   aNewKey: the key to check if empty
        //   aClass: the class value to be attached to aNewKey
        attachByEmpty: (aNewKey, aClass) => {
            _$(aNewKey, "newkey").isString().$_()
            _$(aClass, "class").$_()

            res = applyConditions(res)
            res = res.map(r => {
                if ($$(r).get(aNewKey) == null || $$($$(r).get(aNewKey)).isUnDef()) {
                    $$(r).set(aNewKey, aClass)
                }
                return r
            })

            return code
        },
        detach: aKey => {
            _$(aKey, "key").$_()

            res = applyConditions(res)
            res = res.map(r => { $$(r).unset(aKey); return r; })

            return code
        },
        toDate: aKey => {
            _$(aKey, "key").$_()

            res = applyConditions(res)
            res.forEach(r => {
                try {
                    var v = $$(r).get(aKey)
                    if ($$(v).isString() || $$(v).isNumber())
                        $$(r).set(aKey, new Date(v))
                } catch(e) {
                }
            })         
            
            return code
        },
        filter : aValue => {
            _$(aValue, "value").$_();

            res = applyConditions(res);
            res = res.filter(r => {
                var d = true;
                
                if ($$(aValue).isMap() && $$(r).isMap()) {
                    Object.keys(aValue).forEach(rr => {
                        if (!aCompare(aValue[rr], r[rr])) d = false;
                    })
                }
                if ($$(r).isArray()) {
                    if (aArrayContains(r, aValue) < 0) d = false;
                }

                if ($$(aValue).isFunction() && !aValue(r)) d = false;

                if ($$(aValue).isNumber() || $$(aValue).isString()) {
                    if ($$(r).isNumber() || $$(r).isString()) {
                        if (r != aValue) d = false;
                    }
                }

                return d;
            });

            return code;
        },
        sort   : function() {
            res = applyConditions(res);

            var readers = [], comparisons = [];
            for (var i = 0; i < arguments.length; i++) {
                var key = arguments[i];
                var descending = key.startsWith("-");
                if (descending) key = key.substr(1, key.length - 1);

                var left, right;
                if (typeof key === "string" && plainPath.test(key)) {
                    var index = readers.length;
                    readers.push(fieldReader(key));
                    left = "readers[" + index + "](a)";
                    right = "readers[" + index + "](b)";
                } else {
                    // Preserve the existing path syntax for complex keys.
                    left = '$$(a).get("' + key + '")';
                    right = '$$(b).get("' + key + '")';
                }
                var direction = descending ? -1 : 1;
                comparisons.push("(" + left + " > " + right + " ? " + direction +
                    " : (" + left + " < " + right + " ? " + -direction + " : 0))");
            }

            var compare = new Function("readers", "a", "b", "return " + comparisons.join(" || "));
            res = res.sort(compare.bind(null, readers));
            return code;
        },
        assign: (aSource, aAlias, aPK, aFK, aFallback) => {
            res = applyConditions(res);
            res.forEach(r => {
                r[aAlias] = nLinq(aSource).equals(aFK, $$(r).get(aPK)).first(aFallback);
            });
            return code;
        },
        join: (aSource, aAlias, aPK, aFK) => {
            res = applyConditions(res);
            res.forEach(r => {
                r[aAlias] = nLinq(aSource).equals(aFK, $$(r).get(aPK)).select();
            });
            return code;
        },
        skip: aSkip => {
            _$(aSkip).isNumber().$_();

            askip = aSkip;
            return code;
        },
        skipWhile: aSkipFn => {
            _$(aSkipFn, "skip function").isFunction().$_();

            code.notWhere(aSkipFn);
            return code;
        },
        takeWhile: aTakeFn => {
            _$(aTakeFn, "take function").isFunction().$_();

            code.where(aTakeFn);
            return code;
        },
        take: aNum => {
            _$(aNum).isNumber().$_();

            return code.limit(aNum);
        },
        skipTake: (aSkip, aTake) => {
            _$(aSkip).isNumber().$_();
            
            return code.skip(aSkip).take(aTake);
        },
        // Apply map
        apply: aMap => {
            aMap   = _$(aMap, "aMap").isMap().default({})
        
            aMap.where = _$(aMap.where, "where").isArray().default([])
            aMap.select = _$(aMap.select, "select").default(void 0)
            aMap.transform = _$(aMap.transform, "transform").isArray().default([])
            aMap.selector = _$(aMap.selector, "selector").isMap().default(void 0)
        
            aMap.where.forEach(w => {
                if ($$(w.cond).isString()) code = code[w.cond].apply(code, w.args)
            })
            aMap.transform.forEach(t => {
                if ($$(t.func).isString()) {
                    code = code[t.func].apply(code, t.args)
                }
            })
        
            var res
            if ($$(aMap.select).isString()) res = code.select(new Function("elem", "index", "array", aMap.select))
            if ($$(aMap.select).isMap()) res = code.select(aMap.select)
        
            if ($$(res).isUnDef() && $$(aMap.selector).isMap()) res = ($$(aMap.selector.func).isString() ? $$({}).set(aMap.selector.func, code[aMap.selector.func].apply(code, aMap.selector.args)) : res)
            if ($$(res).isUnDef() && $$(aMap.select).isUnDef()) res = code.select()
        
            return res
        },
        // Main selector
        select : aParam => {
            res = applyConditions(res, void 0, true);
            // no parameters
            if ($$(aParam).isUnDef()) {
                return res;
            } else {
                // function parameter
                if ($$(aParam).isFunction()) {
                    return res.map(aParam);
                } else {
                    // array parameter
                    if ($$(aParam).isArray()) {
                        var _c = {}
                        aParam.forEach(r => {
                            if ($$(r).isString()) {
                                if (r.indexOf(":") > 0) {
                                    var key = r.substring(0, r.indexOf(":"))
                                    var mkey = r.substring(r.indexOf(":") + 1)
                                    _c[key] = mkey
                                } else {
                                    _c[r] = r
                                }
                            }
                        })
                        return res.map(_r => {
                            var _res = {}
                            Object.keys(_c).forEach(r => $$(_res).set(r, $$(_r).get(_c[r])))
                            return _res
                        })
                    }
                    // map parameter
                    if ($$(aParam).isMap()) {
                        var keys = Object.keys(aParam);
                        return res.map(r => {
                            var nr = {};
                            keys.forEach(k => {
                                if ($$($$(r).get(k)).isDef()) {
                                    $$(nr).set(k, $$(r).get(k));
                                } else {
                                    $$(nr).set(k, $$(aParam).get(k));
                                }
                            });
                            return nr;
                        });
                    }
                }
            }
        },
        mselect: (aParam, aKey, dontRemove) => {
            var anArray = code.select(aParam)
            aKey        = _$(aKey, "aKey").isString().default("_key")
            dontRemove  = _$(dontRemove, "dontRemove").isBoolean().default(true)

            var res = {};
            for(var i in anArray) {
                var item = anArray[i]
                if ($$(aKey).isDef() && $$(item[aKey]).isDef()) {
                    var k = item[aKey]
                    res[k] = item
                    if (!dontRemove) delete res[k][aKey]
                } else {
                    res["row" + i] = item
                }
            }
            return res
        },
        define : aParam => {
            res = code.select(aParam);
            return code;
        },
        removed: aParam => {
            negative = true;
            res = code.select(aParam);
            return code;
        },
        stream : aParam => {
            var c = (alimit > 0 ? alimit : 1);
            var fn = code.streamFn(aParam);
            do {
                fn();
                if (alimit > 0) c--;
            } while ($$(res).isDef() && c > 0);
        },
        streamFn : aParam => {
            return () => {
                var r = code.select(aParam);
                res = ($$(anObject).isFunction() ? anObject() : anObject);
                return r;
            };
        },

        // Map query
        query: aMap => {
            aMap = _$(aMap, "aMap").isMap().default({})
        
            aMap.where     = _$(aMap.where, "where").isArray().default([])
            aMap.select    = _$(aMap.select, "select").default(void 0)
            aMap.transform = _$(aMap.transform, "transform").isArray().default([])
            aMap.selector  = _$(aMap.selector, "selector").isMap().default(void 0)
        
            var f = code
        
            aMap.where.forEach(w => {
                if ($$(w.cond).isString()) code = code[w.cond].apply(code, w.args)
            })
            aMap.transform.forEach(t => {
                if ($$(t.func).isString()) code = code[t.func].apply(code, t.args)
            })
        
            var _res
            if ($$(aMap.select).isString()) {
                var compile = typeof newFn === "function" ? newFn : Function
                _res = code.select(compile("elem", "index", "array", aMap.select))
            }
            if ($$(aMap.select).isMap()) _res = code.select(aMap.select)
        
            if ($$(_res).isUnDef() && $$(aMap.selector).isMap()) _res = ($$(aMap.selector.func).isString() ? code[aMap.selector.func].apply(code, aMap.selector.args) : _res)
            if ($$(_res).isUnDef() && $$(aMap.select).isUnDef()) _res = code.select()
        
            return _res
        },

        /* --extend here-- */
    };

    return code;
};

var $from = nLinq;


// openafsigil.js
//

// Version: 0.1.5
// Copyright 2023 Nuno Aguiar
if (!(typeof isJavaObject == 'defined')) isJavaObject = () => false
const $$ = function(aObj) {
	const _r = {
		/**
		 * <odoc>
		 * <key>$$.get(aPath) : Object</key>
		 * Given aObject it will try to parse the aPath and retrive the corresponding object under that path. Example:\
		 * \
		 * var a = { a : 1, b : { c: 2, d: [0, 1] } };\
		 * \
		 * print($$(a).get("b.c")); // 2\
		 * sprint($$(a).get("b.d")); // [0, 1]\
		 * print($$(a).get("b.d[0]")); // 0\
		 * \
		 * </odoc>
		 */
		get: (aPath) => {
            if (!$$(aObj).isObject()) return void 0;

			aPath = aPath.replace(/\[(\w+)\]/g, '.$1');
			aPath = aPath.replace(/^\./, '');       

			var a = aPath.split('.');
			for (var i = 0, n = a.length; i < n; ++i) {
				var k = a[i];
				if (k in aObj) {
					aObj = aObj[k];
				} else {
					return;
				}
			}
            return aObj;
		},
		/**
		 * <odoc>
		 * <key>$$.getI(aPath) : Object</key>
		 * Given aObject it will try to parse the aPath (in a case-insensitive way) and retrive the corresponding object under that path. Example:\
		 * \
		 * var a = { a : 1, b : { c: 2, d: [0, 1] } };\
		 * \
		 * print($$(a).getI("b.C")); // 2\
		 * sprint($$(a).getI("B.d")); // [0, 1]\
		 * print($$(a).getI("B.D[0]")); // 0\
		 * \
		 * </odoc>
		 */
        getI: aPath => {
            if (!$$(aObj).isObject()) return void 0

			aPath = aPath.replace(/\[(\w+)\]/g, '.$1')
			aPath = aPath.replace(/^\./, '')

			var a = aPath.split('.')
			for (var i = 0, n = a.length; i < n; ++i) {
				var k = a[i]

                if ($$(aObj).isMap()) {
                    var ks = {}, k2 = String(k).toUpperCase()
                    Object.keys(aObj).forEach(r => ks[r.toUpperCase()] = r)
                    
                    if (k2 in ks) {
                        aObj = aObj[ks[k2]]
                    } else {
                        return
                    }
                } else {
                    if (k in aObj) {
                        aObj = aObj[k];
                    } else {
                        return;
                    }
                }
			}
            return aObj
        },
		/**
		 * <odoc>
		 * <key>$$.set(aPath, aNewValue) : Object</key>
		 * Given aObject it will try to parse the aPath and set the corresponding object under that path to aNewValue. Example:\
		 * \
		 * var a = { a : 1, b : { c: 2, d: [0, 1] } };\
		 * \
		 * sprint($$(a).set("b.c", 123)); // { a : 1, b : { c: 123, d: [0, 1] } }\
		 * \
		 * </odoc>
		 */		
		set: (aPath, aValue) => {
			if (!$$(aObj).isObject()) return void 0;
			var orig = aObj;
		
			aPath = aPath.replace(/\[(\w+)\]/g, '.$1');
			aPath = aPath.replace(/^\./, '');       
			
			var a = aPath.split('.');
			var prev, prevK;
			for (var i = 0, n = a.length; i < n; ++i) {
				var k = a[i];
				prev = aObj;
				prevK = k;
				if (k in aObj) {
					aObj = aObj[k];
				} else {
					aObj[k] = {};
					aObj = aObj[k];
				}
			}
			prev[prevK] = aValue;
			return orig;
        },
		/**
		 * <odoc>
		 * <key>$$.unset(aPath) : Object</key>
		 * Given aObject it will try to parse the aPath and unset the corresponding object under that path. Example:\
		 * \
		 * var a = { a : 1, b : { c: 2, d: [0, 1] } };\
		 * \
		 * sprint($$(a).set("b.c")); // { a : 1, b : { d: [0, 1] } }\
		 * \
		 * </odoc>
		 */		
        unset: aPath => {
            if (!$$(aObj).isObject()) return void 0
            var orig = aObj

            aPath = aPath.replace(/\[(\w+)\]/g, '.$1')
			aPath = aPath.replace(/^\./, '')

            var a = aPath.split('.')
            var prev, prevK
            for (var i = 0, n = a.length; i < n; ++i) {
				var k = a[i]
				prev = aObj
				prevK = k
				if (k in aObj) {
					aObj = aObj[k]
				} else {
					aObj[k] = {}
					aObj = aObj[k]
				}
			}
			delete prev[prevK]
			return orig
        },
        isDef: () => { return (isJavaObject(aObj) || !(typeof aObj == 'undefined')) ? true : false },
        isUnDef: () => { return (isJavaObject(aObj) || !(typeof aObj == 'undefined')) ? false : true },
        isJavaObject: () => { return isJavaObjecta(aObj) },
        isArray: () => { return Array.isArray(aObj); },
        isMap: () => { return (Object.prototype.toString.call(aObj) == "[object Object]"); },
        isObject: () => { var type = typeof aObj; return type === 'function' || type === 'object' && !!aObj; },
        isFunction: () => { return typeof aObj == 'function' || false; },
        isString: () => { return typeof aObj == 'string' || false; },
        isNumber: () => { return !isNaN(parseFloat(aObj)) && isFinite(aObj); },
        isTNumber: () => { return typeof aObj == 'number' || false; },
        isBoolean: () => { return typeof aObj == 'boolean' || false; },
        isNull: () => { return null == aObj || false; },
        isDate: () => { return (null != aObj) && !isNaN(aObj) && ("undefined" !== typeof aObj.getDate); },
        isRegExp: () => { return (aObj instanceof RegExp); },
        isUUID: () => { return (aObj.match(/^\b[0-9a-f]{8}\b-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-\b[0-9a-f]{12}\b$/) ? true : false); },
        isSchema: (aSchema, aOptions) => {
            if (typeof Ajv == 'undefined') {
                if (typeof loadAjv != 'undefined')
                    loadAjv();
                else
                    throw "Ajv library not loaded.";
            }

            ow.loadObj();
            return ow.obj.schemaValidate(aSchema, aObj, aOptions);
        }
	};
	return _r;
};


const _$ = function(aValue, aPrefixMessage) {
    var defined;
    if ($$(aPrefixMessage).isDef()) aPrefixMessage += " "; else aPrefixMessage = "";
    if ($$(aValue).isDef()) defined = true; else defined = false;

    const __r = {
        // Defaults
        /**
         * <odoc>
         * <key>_$(aObject, anErrorMessagePrefix)</key>
         * Shortcut to facilitate argument pre-validation and promote defensive programming.\
         * \
         * .default(aNewObject) : aObject\
         * Checks if aObject is defined and returns aObject. If it's not defined it will return aNewObject (the default value).\
         * \
         * $_(aMessage) : aObject\
         * Throws an exception with aMessage if aObject is not defined otherwise returns aObject.
         * </odoc>
         */
        default : (aVal) => {
            if (!defined) return aVal; else return aValue;
        },
        $_ : (aMessage) => {
			if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "not defined or assigned";
			if (!defined) throw aMessage;
			return aValue;
		},
		
		// Type check and conversion
        isNumber: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a number";
            if (defined && !$$(aValue).isNumber()) throw aMessage;
            return __r;
        },
        toNumber: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "can't be converted to number"
            if (defined) try { aValue = Number(aValue) } catch(e) { throw aMessage }
            return __r
        },
        isTNumber: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a number type";
            if (defined && !$$(aValue).isTNumber()) throw aMessage;
            return __r;
        },
        isString: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a string";
            if (defined && !$$(aValue).isString()) throw aMessage;
            return __r;
        },
        toString: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "can't be converted to string"
            if (defined) try { aValue = String(aValue) } catch(e) { throw aMessage }
            return __r
        },
        isBoolean: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not boolean";
            if (defined && (typeof aValue !== "boolean")) throw aMessage;
            return __r;
        },
        toBoolean: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "can't be converted to a boolean"
            if (defined) try { 
                if ($$(aValue).isNumber()) aValue = Boolean(aValue);
                if ($$(aValue).isString()) aValue = (aValue.trim().toLowerCase() == 'true');
            } catch(e) { throw aMessage }
            return __r
        },
        isArray: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not an array";
            if (defined && !$$(aValue).isArray()) throw aMessage;
            return __r;
        },
        toArray: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "can't be converted to an array"
            if (defined) try { aValue = String(aValue).split(",").map(r => r.trim()) } catch(e) { throw aMessage }
            return __r
        },  
        isMap: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a map";
            if (defined && !$$(aValue).isMap()) throw aMessage;
            return __r;
        }, 
        toMap: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "can't be converted to a map"
            if (defined) 
              try { 
                var __f = j => { return ($$(global.jsonParse).isFunction() ? global.jsonParse(j, true) : JSON.parse(j)) }
                aValue = __f(aValue) 
              } catch(e) { throw aMessage }
            return __r
        },
        isObject: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not an object";
            if (defined && !$$(aValue).isObject()) throw aMessage;
            return __r;
        },
        isDate: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a date";
            if (defined && !$$(aValue).isDate()) throw aMessage;
            return __r;
        },    
        toDate: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "can't be converted to date"
            if (defined) try { aValue = new Date(aValue) } catch(e) { throw aMessage }
            return __r
        },
        isRegExp: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a RegExp";
            if (defined && !$$(aValue).isRegExp()) throw aMessage;
            return __r;
        },                    
        isFunction: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a function";
            if (defined && !$$(aValue).isFunction()) throw aMessage;
            return __r;
        },        
		isJavaObject: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not a java object";
            if (defined && !isJavaObject(aValue)) throw aMessage;
            return __r;
		},
		isInstanceOf: (aClass, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not an instance of " + aClass;
            if (defined && !(aValue instanceof aClass)) throw aMessage;
            return __r;
        },
        isNotNull: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is null";
            if (defined && (aValue == null)) throw aMessage;
            return __r;
        },
        isUUID: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not an UUID";
            if (defined && (!$$(aValue).isString() || aValue.match(/^\b[0-9a-f]{8}\b-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-\b[0-9a-f]{12}\b$/))) throw aMessage;
            return __r;
        },
        isSchema: (aSchema, aMessage, aOptions) => {
            if (typeof Ajv == 'undefined') {
                if (typeof loadAjv != 'undefined')
                    loadAjv();
                else
                    throw "Ajv library not loaded.";
            }

            ow.loadObj(); 
            try { 
                ow.obj.schemaValidate(aSchema, aValue, aOptions);
            } catch(e) { 
                if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + " " + String(e);
                throw aMessage;
            }
            return __r;
        },
		// Generic validations
        check: (aFunction, aMessage) => {
			if (!$$(aFunction).isFunction() && !$$(aFunction).isString()) throw "please provide a function to check";
            var res = ($$(aFunction).isFunction() ? aFunction(aValue) : (newFn('v', 'return ' + aFunction))(aValue));
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not ok";
            if (defined && !res) throw aMessage;
            return __r;
        },
        expr: (aEval, aMessage) => {
			if (!$$(aEval).isString()) throw "please provide an expression";
            var res = af.eval(templify(aEval, { v: aValue }));
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not ok";
            if (defined && !res) throw aMessage;
            return __r;
		},
		equals: (aVal, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is equals to " + aVal;
            if (defined && aValue == aVal) throw aMessage;
            return __r;
        }        ,
        notEquals: (aVal, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not equals to " + aVal;
            if (defined && aValue != aVal) throw aMessage;
            return __r;
		},
		anyOf: (aVals, aMessage) => {
			if (!$$(aVals).isArray()) throw "please provide an array of values";
			if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "has a value not in " + JSON.stringify(aVals);
			if (defined && $$(aValue).isArray()) {
				aValue.forEach((v) => { 
					if (aVals.indexOf(v) < 0) throw aMessage;
				});
            }
            return __r;
		},
		oneOf: (aVals, aMessage) => {
			if (!$$(aVals).isArray()) throw "please provide an array of values";
			if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not one of " + JSON.stringify(aVals);
            if (defined && !$$(aValue).isArray() && aVals.indexOf(aValue) < 0) throw aMessage;
            return __r;
		},
		
		// Numeric validations
        between: (aValA, aValB, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not between " + aValA + " and " + aValB;
            if (defined && (aValue >= aValB || aValue <= aValA)) throw aMessage;
        },
        betweenEquals: (aValA, aValB, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not between " + aValA + " and " + aValB;
            if (defined && (aValue > aValB || aValue < aValA)) throw aMessage;
        },        
        less: (aVal, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is less than " + aVal;
            if (defined && aValue >= aVal) throw aMessage;
            return __r;
        },
        lessEquals: (aVal, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is less or equals than " + aVal;
            if (defined && aValue > aVal) throw aMessage;
            return __r;
        },
        greater: (aVal, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is greater than " + aVal;
            if (defined && aValue <= aVal) throw aMessage;
            return __r;
        },
        greaterEquals: (aVal, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is greater or equals than " + aVal;
            if (defined && aValue < aVal) throw aMessage;
            return __r;
        },
		
		// String validations
        notEmpty: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is empty";
            if (defined && String(aValue) == "") throw aMessage;
            return __r;
        },
        empty: (aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "is not empty";
            if (defined && String(aValue) != "") throw aMessage;
            return __r;
        },
        contains: (aVal, aMessage) => {
			if (!$$(aVal).isString()) throw "please provide a string to check if contains";
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "doesn't contain " + aVal;
            if (defined && String(aValue).indexOf(aVal) < 0) throw aMessage;
            return __r;
        },
        notContains: (aVal, aMessage) => {
			if (!$$(aVal).isString()) throw "please provide a string to check if not contains";
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "contains " + aVal;
            if (defined && String(aValue).indexOf(aVal) >= 0) throw aMessage;
            return __r;
        },
        starts: (aVal, aMessage) => {
			if (!$$(aVal).isString()) throw "please provide a string to check if it starts with";
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "doesn't start with '" + aVal + "'";
            if (defined && !(aValue.startsWith(aValu))) throw aMessage;
            return __r;
        },
        ends: (aVal, aMessage) => {
			if (!$$(aVal).isString()) throw "please provide a string to check if it ends with";			
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "doesn't end with '" + aVal + "'";
            if (defined && !(aValue.endsWith(aVal))) throw aMessage;
            return __r;
        },
        notStarts: (aVal, aMessage) => {
			if (!$$(aVal).isString()) throw "please provide a string to check if it not starts with";			
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "starts with '" + aVal + "'";
            if (defined && (aValue.startsWith(aValu))) throw aMessage;
            return __r;
        },
        notEnds: (aVal, aMessage) => {
			if (!$$(aVal).isString()) throw "please provide a string to check if it not ends with";			
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "ends with '" + aVal + "'";
            if (defined && (aValue.endsWith(aVal))) throw aMessage;
            return __r;
        },
        regexp: (aRegExp, aMessage) => {
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "doesn't match '" + aRegExp + "'";
            if (!(aRegExp instanceof RegExp)) throw "is not a regular expression (" + aRegExp + ")";
            if (defined && !aRegExp.test(aValue)) throw aMessage;
            return __r;
        },
        javaRegexp: (aRegExp, aMods, aMessage) => {
			if ($$(aRegExp).isUnDef() || !$$(aRegExp).isString()) throw "please provide a regular expression string";
            if ($$(aMessage).isUnDef()) aMessage = aPrefixMessage + "doesn't match '" + aRegExp + "'";
            if (defined && !javaRegExp(aValue).test(aRegExp, aMods)) throw aMessage;
            return __r;
        }
    };
    return __r;
};

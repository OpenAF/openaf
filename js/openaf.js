// OPENAF common functions
// Copyright 2023 Nuno Aguiar

af.eval("const self = this; const __ = void 0; const __oafInit = Number(java.lang.System.currentTimeMillis());")

/**
 * <odoc>
 * <key>getOpenAFJar() : String</key>
 * Returns the complete filepath and name for the OpenAF jar file. (Shortcut for af.getOpenAFJar()).
 * If __forcedOpenAFJar is defined the corresponding value will be used (useful when detection of the OpenAF jar
 * doesn't work as expected or when OpenAF is embedded. 
 * </odoc>
 */
var __forcedOpenAFJar;
function getOpenAFJar() {
	var res = "";
	if (isDef(__forcedOpenAFJar)) 
		res = __forcedOpenAFJar;
	else
		res = String(af.getOpenAFJar()).replace(/\\/g, "/");
	
	return res;
}

var noHomeComms = false;
var __genScriptsUpdate = [];
var __noSLF4JErrorOnly;
//Set openaf variables

var __jsonrpcSharedConnections = __jsonrpcSharedConnections || {};

/**
 * <odoc>
 * <key>isJavaClass(aObj) : boolean</key>
 * Return true if aObj is a Java class, false otherwise
 * </odoc>
 */
const isJavaClass = function(obj) {
	if (Object.prototype.toString.call(obj).indexOf(" JavaClass") >= 0) return true; else return false
}

/**
 * <odoc>
 * <key>isJavaObject(aObj) : boolean</key>
 * Returns true if aObj is a Java object, false otherwise
 * </odoc>
 */
const isJavaObject = obj => {
	//var s = Object.prototype.toString.call(obj);
	//return (s === '[object JavaObject]' || s === '[object JavaArray]');
	/*try {
		if (obj.getClass() instanceof java.lang.Object)
			return true
		else
			return false
	} catch(e) {
		if (String(e).indexOf("getClass") >= 0) {
			try {
				var s = Object.prototype.toString.call(obj)
				return s.indexOf("object Java") >= 0
			} catch(e1) {
				return false
			}
		}
		return false
	}*/
	try {
		if (obj != null && typeof obj.getClass === 'function' && Object.prototype.toString.call(obj) === '[object JavaObject]') {
			return true
		} else {
			return false
		}
	} catch(e) {
		return obj.getClass() instanceof java.lang.Object
	}
}

/**
 * <odoc>
 * <key>isJavaArray(aObj) : boolean</key>
 * Returns true if aObj is a Java array, false otherwise
 * </odoc>
 */
const isJavaArray = obj => {
	try {
		if (obj != null && typeof obj.getClass === 'function' && Object.prototype.toString.call(obj) === '[object JavaArray]') {
			return true
		} else {
			return false
		}
	} catch(e) {
		return obj.getClass() instanceof java.lang.Object
	}
}

/**
 * <odoc>
 * <key>isDef(aObject) : boolean</key>
 * Returns true if the provided aObject is defined as a javascript variable. It will return false otherwise.
 * (see also isUnDef). Shortcut for the isDefined function.
 * </odoc>
 */
const isDef = aObject => isJavaObject(aObject) || typeof aObject !== 'undefined'

/**
 * <odoc>
 * <key>isUnDef(aObject) : boolean</key>
 * Returns true if the provided aObject is undefined as a javascript variable. It will return false otherwise.
 * (see also isDef). Shortcut for the isUndefined function.
 * </odoc>
 */
const isUnDef = aObject => !isJavaObject(aObject) && typeof aObject == 'undefined'

/**
 * <odoc>
 * <key>getEnvs() : Map</key>
 * Returns a map of key and values with the operating system environment variables.
 * </odoc>
 */
const getEnvs = function() {
	return af.fromJavaMap(java.lang.System.getenv());
}

const __envs = getEnvs()

/**
 * <odoc>
 * <key>getEnvsDef(aEnv, aVar, aDefault, isJson) : Object</key>
 * Given an environment variable aEnv name will check if a value is provided and return it if so. Otherwise it will check
 * the value of aVar and return it if defined. If aVar is also not defined it will return aDefault. Optionally if isJson=true
 * the value of the provided aEnv will be parsed from JSON or SLON.
 * </odoc>
 */
const getEnvsDef = (aEnv, aVar, aDefault, isJson) => {
	if (isDef(aVar)) return aVar
	if (isDef(__envs[aEnv])) {
		if (isJson && isDef(af.fromJSSLON)) {
			return af.fromJSSLON(__envs[aEnv], true)
		} else {
			return __envs[aEnv]
		}
	} else {
		return aDefault
	}
}

// List of authorized domains from which to run ojobs
var OJOB_AUTHORIZEDDOMAINS = getEnvsDef("OJOB_AUTHORIZEDDOMAINS", OJOB_AUTHORIZEDDOMAINS, [ "ojob.io" ], true)

var __openaf;
if (isUnDef(__openaf)) __openaf =
// BEGIN_SET__OPENAF
{
   "noHomeComms"   : false,
   "opackCentral"  : [ "https://openaf.io/opack.db" ],
   "openafBuild"   : [ "https://openaf.io/build" ],
   "openafRelease" : [ "https://openaf.io/release" ],
   "openafDownload": [ "https://openaf.io" ],
   "odoc"          : [ "https://openaf.io/odoc" ]
}
// END_SET__OPENAF
/*try {
	__openaf = io.readFile(getOpenAFJar() + "::openaf.json");
} catch(e) {
	__openaf = {};
}*/
noHomeComms = (isDef(__openaf.noHomeComms)) ? __openaf.noHomeComms : false;
var __opackCentral = (isDef(__openaf.opackCentral)) ? __openaf.opackCentral : [
	"http://openaf.io/opack.db" 
]
var __openafBuild = (isDef(__openaf.openafBuild)) ? __openaf.openafBuild : [
	"http://openaf.io/build"
]
var __openafRelease = (isDef(__openaf.openafRelease)) ? __openaf.openafRelease : [
	"http://openaf.io/release"
]
var __openafDownload = (isDef(__openaf.openafDownload)) ? __openaf.openafDownload : [
	"https//openaf.io"
]
var __odoc = (isDef(__openaf.odoc)) ? __openaf.odoc : [
	"http://openaf.io/odoc"
]

//const __addToOpenAFjs = (isDef(__openaf.addToOpenAFjs)) ? __openaf.addToOpenAFjs : undefined;
//const __addToOpenAFConsolejs = (isDef(__openaf.addToOpenAFConsolejs)) ? __openaf.addToOpenAFConsolejs : undefined;

const __separator = String(java.lang.System.lineSeparator());

// Hash list of oaf scripts (each key value is a filepath; value is [hash-alg]-[hash])
var OAF_INTEGRITY = getEnvsDef("OAF_INTEGRITY", OAF_INTEGRITY, {}, true)
// If OAF_INTEGRITY_WARN is false OAF execution is halted if any integrity hash is found to be different
var OAF_INTEGRITY_WARN = getEnvsDef("OAF_INTEGRITY_WARN", OAF_INTEGRITY_WARN, true)
// If OAF_INTEGRITY_STRICT is true no OAF will execute if it's integrity is not verified.
var OAF_INTEGRITY_STRICT = getEnvsDef("OAF_INTEGRITY_STRICT", OAF_INTEGRITY_STRICT, false)
// If OAF_SIGNATURE_STRICT is true no OAF will execute if it's signature is not valid.
var OAF_SIGNATURE_STRICT = getEnvsDef("OAF_SIGNATURE_STRICT", OAF_SIGNATURE_STRICT, false)
// Use OAF_SIGNATURE_KEY key java object to validate OAF signatures;
var OAF_SIGNATURE_KEY = getEnvsDef("OAF_SIGNATURE_KEY", OAF_SIGNATURE_KEY, __)
// If OAF_VALIDATION_STRICT = true no OAF will execute if the signature doesn't exist or is not valid or if it's integrity wasn't checked & passed.
var OAF_VALIDATION_STRICT = getEnvsDef("OAF_VALIDATION_STRICT", OAF_VALIDATION_STRICT, false)

var __flags = ( typeof __flags != "undefined" && "[object Object]" == Object.prototype.toString.call(__flags) ? __flags : {
	DB_ALLOW_JDBC_URL_INIT     : false,  // Permit protected JDBC URL initialization SQL for trusted connections
	DB_ALLOW_JDBC_URL_CUSTOM_CLASSES: false, // Permit protected JDBC URL custom classes for trusted connections
	OJOB_SEQUENTIAL            : true,
	OJOB_FNCACHE               : true,   // If true, oJob caches compiled exec/dep/each functions instead of recompiling per run
	OJOB_FNCACHE_SIZE          : 512,    // Max entries in the oJob compiled-function cache before it's cleared
	OJOB_INCLUDE_CACHE         : true,   // If true, oJob include files and ojob.saved.json are parsed/read once and cached
	OPACK_LOCALDB_CACHE        : true,   // If true, getOPackLocalDB results are cached and validated by DB file mtime+size
	ARCHIVE                    : {},     // Archive quota overrides for trusted runtime configuration
	OJOB_ADAPTIVE_POLL         : false,  // If true, the oJob scan loop backs off its poll interval on idle cycles
	OJOB_SHAREARGS             : true,
	OJOB_HELPSIMPLEUI          : false,
	OJOB_INTERACTIVETTY        : false,
	OJOB_JOBSIGNORELOG         : ["oJob Log", "ojob run"],
	OJOB_CONSOLE_STDERR        : getEnvsDef("OJOB_CONSOLE_STDERR", __, true),
	OJOB_INIT_ARRAY_ARGS_LIST  : true,
	OJOB_CHECK_JOB_REMOVAL     : false,
	OJOB_CHECK_JOB_CHANGES     : false,
	OJOB_ARGS_FROM_ENVS        : false,
	OPACK_REMOTE_DB_CACHE_TTL  : 60000,
	OAF_CLOSED                 : false,
	OAF_PRECOMPILE_LEVEL       : 2,
	OAF_ERRSTACK               : true,   // If true $err will print the stack trace
	NET_IGNORE_SSL_DOMAINS     : __,
	TEMPLATE_SET               : true,
	VISIBLELENGTH              : true,
	VISIBLELENGTH_WIDE_EMOJI   : true,   // If true (default), bare "Emoji_Presentation=Yes" symbols (e.g. ✅ ⏳ ⚽ without a trailing U+FE0F) count as double-width, matching how modern GUI terminals (macOS Terminal, iTerm2, VS Code) render them by default. Set to false to match plain wcwidth-style terminals that only widen with an explicit U+FE0F.
	MD_NOMAXWIDTH              : true,
	MD_SHOWDOWN_OPTIONS        : {},
	MD_RENDER_SVG              : false,  // If true, ```svg fenced blocks are turned into inline SVG before markdown to HTML conversion
        MD_CODECLIP                : true,   // If true, code blocks will have a button to copy the code to the clipboard
        MD_DARKMODE                : "false", // Possible values: "auto", "true", "false"
        MD_CHART                   : false,  // If true, code blocks with "chart" language will be rendered as Chart.js charts
        MD_MAP                     : false,  // If true, code blocks with "leaflet" language will be rendered as Leaflet maps
        USE_JAVA_GENUUID           : true,
	ANSICOLOR_CACHE            : true,
	ANSICOLOR_ASK              : true,
	COLOR_THEME                : __,     // Built-in color theme name (see getColorFormatThemes) applied to __colorFormat at startup, before .openaf_profile is read (set it through OAF_FLAGS or a pre-defined __flags)
	COLOR_THEME_MDBG           : false,  // If true, applying a built-in color theme also applies its md.bg markdown background; if a string, it is used as the forced md.bg color (friendly name or ansiColor attributes)
	OPENMETRICS_LABEL_MAX      : true,   // If false openmetrics label name & value length won't be restricted,
	TREE: {
		fullKeySize: true,
		fullValSize: false,
		withValues : true,
		wordWrap   : true,
		compact    : true,
		tableArrays: true,
		mono       : false,
		color      : true
	},
	TABLE: {
		wordWrap           : true,
		wordWrapUseSep     : false,
		wordWrapLimitFactor: 2,
		bandRows           : true
	},
	CONSOLE: {
		view: "tree"
	},
	JSONRPC: {
		cmd: {
			defaultDir: "."
		}
	},
	IO: {
		bufferSize: 1024
	},
	ALTERNATIVES: {
		traverse : true,
		extend   : true,
		merge    : true,
		jsonParse: true,
		listFilesRecursive: true,
		colorify : true,
		restart  : true,
		toTOON   : true,
		fromTOON : true,
		path     : true
	},
	WITHMD: {
		htmlFilter: true,
		bullets: ["\u2022", "\u25e6", "\u25aa"],
		tasks: { open: "\u2610", done: "\u2611" }
	},
	OAFP: {
		libs: []
	},
	SH: {
		prefixLog: false
	},
	NET: {
		getDNSExtended: false
	},
	ALTERNATIVE_HOME            : String(java.lang.System.getProperty("java.io.tmpdir")),
	ALTERNATIVE_PROCESSEXPR     : true,
	HTTP_TIMEOUT                : __,
	HTTP_CON_TIMEOUT            : __,
	HTTP_DEFAULT_HEADERS		: true,
	HTTP_USE_MEDIA_TYPE         : false,
	HTTPD_THREADS               : "auto",
	HTTPD_BUFSIZE               : 8192,
	HTTPD_CUSTOMURIS 			: {},
	// Optional URI prefix by HTTP server port. If a specific port is unset, HTTPD_PREFIX[0] is used as the default.
	HTTPD_PREFIX                : {},
	HTTPD_DEFAULT_IMPL          : "nwu2",
	SQL_QUERY_METHOD            : "auto",
	SQL_QUERY_H2_INMEM          : false,
	SQL_QUERY_COLS_DETECT_SAMPLE: 25,
	DOH_PROVIDER                : "cloudflare",
	PRINT_BUFFER_STREAM         : 8192,
	JAVA_CERT_BC_PROVIDER       : false,
	PATH_CFN                    : __,             // $path custom functions (execute loadCompiledLib("jmespath_js") before using)
	PATH_SAFE                   : false,
	JQ_CACHE_SIZE               : 256, // Java $jq compiled query cache; 0 disables and clears it.
	PATH_CACHE_SIZE             : 256, // Java $path syntax cache; 0 disables and clears it.
	PFOREACH                    : {
        useGPU: true, // OAF_PFOREACH_GPU=false or per-call useGPU:false bypasses delegation.
		seq_thrs_ms        : 6,
		threads_thrs       : 2,
		waitms             : 50,
		forceSeq           : false,
		seq_ratio          : 1,
		// Optional overall deadline, in ms, for a pForEach call to wait for its parallel partitions to complete
		// before timing out, cancelling whatever is still pending and returning partial results.
		// Undefined (default) or <= 0 means wait for all partitions to complete.
		wait_timeout_ms    : __,
		// Minimum array-size-per-core multiplier below which pForEach always goes sequential, regardless
		// of the adaptive timing heuristic (which only has data after the first partition completes).
		// Defaults to 0 (disabled, arS < _nc * 0 is never true) so existing sequential/parallel switching
		// behavior is unchanged unless a caller opts in.
		min_par_size       : 0
	},
	MCPSERVER                   : {
		answerInTOON       : false
	},
	YAML: {
		indent     : 2,
		arrayIndent: false,
		lineWidth  : -1,
		unsafe     : true,
		// If true, kyaml output (toKYAML) will place each mapping pair / sequence element on its own line (pretty flow)
		perEntryNewLine: true
	}
})

// -------

/**
 * Get serialize version detecting circular references (internal use)
 *
 */
var getSerialize = function(fn, decycle) {
	function getPath (value, seen, keys) {
		var index = seen.indexOf(value);
		var path = [ keys[index] ];
		for (index--; index >= 0; index--) {
			if (seen[index][ path[0] ] === value) {
				value = seen[index];
				path.unshift(keys[index]);
			}
		}
		return '~' + path.join('.');
	}
	var seen = [], keys = [];
	decycle = decycle || function(key, value) {
		return '[Circular ' + getPath(value, seen, keys) + ']'
	};

	return function(key, value) {
		var ret = value;
		if (typeof value === 'object' && value) {
			if (seen.indexOf(value) !== -1)
				ret = decycle(key, value);
			else {
				seen.push(value);
				keys.push(key);
			}
		}
		if (fn) ret = fn(key, ret);
		return ret;
	}
}

//UTILS
//-----

var __bfprintFlag = true;
/**
 * <odoc format="markdown">
 * <key>print(aStr)</key>
 * <![CDATA[
 * Prints the `aStr` to the stdout (with a new line on the end) (example: `print("hello world!")`)
 * ]]>
 * </odoc>
 */
const print = function(str) {
	str = _$(str, "str").default("");
	if (__bfprintFlag) {
		bfprint(str);
	} else {
		af.p(str);
	}
}

var __bfprint = {}
var __bfprintErr = {}
var __bfprintLock = new java.util.concurrent.locks.ReentrantLock()
var __bfprintErrLock = new java.util.concurrent.locks.ReentrantLock()
var __bfprintCodePage = io.getDefaultEncoding()
const bfprintnl = function(str, codePage) {
	if (isUnDef(codePage)) codePage = __bfprintCodePage
	// Keep lazy writer creation, writing and flushing together across worker threads.
	__bfprintLock.lock()
	try {
		if (isUnDef(__bfprint[codePage])) __bfprint[codePage] = new java.io.BufferedWriter(new java.io.OutputStreamWriter(new java.io.FileOutputStream(java.io.FileDescriptor.out), codePage), __flags.PRINT_BUFFER_STREAM)
		__bfprint[codePage].write(str)
		__bfprint[codePage].flush()
	} finally { __bfprintLock.unlock() }
}

const bfprintErrnl = function(str, codePage) {
	if (isUnDef(codePage)) codePage = __bfprintCodePage
	__bfprintErrLock.lock()
	try {
		if (isUnDef(__bfprintErr[codePage])) __bfprintErr[codePage] = new java.io.BufferedWriter(new java.io.OutputStreamWriter(new java.io.FileOutputStream(java.io.FileDescriptor.err), codePage), __flags.PRINT_BUFFER_STREAM)
		__bfprintErr[codePage].write(str)
		__bfprintErr[codePage].flush()
	} finally { __bfprintErrLock.unlock() }
}

const bfprintSetStreamSize = function(aStreamSize) {
	__bfprintLock.lock()
	__bfprintErrLock.lock()
	try {
		__flags.PRINT_BUFFER_STREAM = aStreamSize
		__bfprint = {}
		__bfprintErr = {}
	} finally {
		__bfprintErrLock.unlock()
		__bfprintLock.unlock()
	}
}

const bfprint = function(str, codePage) {
	bfprintnl(str + __separator, codePage);
}

const bfprintErr = function(str, codePage) {
	bfprintErrnl(str + __separator, codePage);
}

/**
 * <odoc format="markdown">
 * <key>sprint(aStr)</key>
 * <![CDATA[
 * "Stringifies" and prints the `aStr` to the stdout (with a new line on the end) (example: `sprint("hello world!")`)
 * ]]>
 * </odoc>
 */
const sprint = function(str, delim) { delim = (isUnDef(delim) ? "  " : delim); return print(stringify(str, undefined, delim)); }

/**
 * <odoc>
 * <key>lprint(aStr, withColor)</key>
 * "SLONs" and prints the aStr to the stdout (with a new line on the end)
 * </odoc>
 */
const lprint = function(str, c) { return print(c ? af.toCSLON(str) : af.toSLON(str)) }

/**
 * <odoc format="markdown">
 * <key>bprint(aStr)</key>
 * <![CDATA[
 * "Beautifies" and prints the `aStr` to the stdout (with a new line on the end) (example: `bprint("hello world!")`)
 * ]]>
 * </odoc>
 */
const bprint = function(str) { return print(beautifier(str)); }
/**
 * <odoc format="markdown">
 * <key>cprint(aStr)</key>
 * <![CDATA[
 * "Stringifies" in ANSI color and prints the `aStr` to the stdout (with a new line on the end) (example: `cprint("hello world!")`)
 * ]]>
 * </odoc>
 */
const cprint = function(str, delim) { ansiStart(); print(colorify(str)); ansiStop(); }

/**
 * <odoc>
 * <key>yprint(aObj, multidoc, sanitize, shouldColor)</key>
 * Prints aObj in YAML. If multiDoc = true and aJson is an array the output will be multi-document. If sanitize = true all Java objects will be converted to avoid parsing errors.
 * </odoc>
 */
const yprint = function(str, multidoc, sanitize, shouldColor) { return print(af.toYAML(str, multidoc, sanitize, shouldColor)); }

/**
 * <odoc format="markdown">
 * <key>printnl(aStr)</key>
 * <![CDATA[
 * Prints the `aStr` to the stdout (without adding a new line on the end) (example: `printnl("hello world!")`)
 * ]]>
 * </odoc>
 */
const printnl = function(str) {
	str = _$(str, "str").default("");
	if (__bfprintFlag) {
		bfprintnl(str);
	} else {
		af.pnl(str);
	}
}

/**
 * <odoc format="markdown">
 * <key>sprintnl(aStr)</key>
 * <![CDATA[
 * "Stringifies" and prints the `aStr` to the stdout (without adding a new line on the end) (example: `sprintnl("hello world!")`)
 * ]]>
 * </odoc>
 */
const sprintnl = function(str, delim) { delim = (isUnDef(delim) ? "  " : delim); return printnl(stringify(str, undefined, delim)); }
/**
 * <odoc>
 * <key>lprintnl(aStr, withColor)</key>
 * "SLONs" and prints the aStr to the stdout (without adding a new line on the end)
 * </odoc>
 */
const lprintnl = function(str, c) { return printnl(c ? af.toCSLON(str) : af.toSLON(str)) }
/**
 * <odoc format="markdown">
 * <key>bprintnl(aStr)</key>
 * <![CDATA[
 * "Beautifies" and prints the `aStr` to the stdout (without adding a new line on the end) (example: `bprintnl("hello world!")`)
 * ]]>
 * </odoc>
 */
const bprintnl = function(str) { return printnl(beautifier(str)); }
/**
 * <odoc format="markdown">
 * <key>cprintnl(aStr)</key>
 * <![CDATA[
 * "Stringifies" in ANSI color and prints the `aStr` to the stdout (with a new line on the end) (example: `cprintnl("hello world!")`)
 * ]]>
 * </odoc>
 */
const cprintnl = function(str, delim) { ansiStart(); printnl(colorify(str)); ansiStop(); }

/**
 * <odoc format="markdown">
 * <key>tprintln(aTemplateString, someData)</key>
 * <![CDATA[
 * Using Handlebars and the functionality provided in `ow.template`, will use the `aTemplateString` as a Handlebars template
 * and print, without a new line, the parsed output. Optionally you can provide `someData` as data for the Handlebars template
 * otherwise the current scope will be used.
 *
 * Example:
 *
 * ```javascript
 * var someText = "Hello World!";
 * tprintln("Hi, {{someText}}"); // Hi, Hello World!
 * ```
 * ]]>
 * </odoc>
 */
const tprintnl = function(aTemplateString, someData) {
	someData = (isUnDef(someData)) ? this : someData;
	printnl(templify(aTemplateString, someData));
}

/**
 * <odoc format="markdown">
 * <key>tprint(aTemplateString, someData)</key>
 * <![CDATA[
 * Using Handlebars and the functionality provided in `ow.template`, will use the `aTemplateString` as a Handlebars template
 * and print the parsed output. Optionally you can provide `someData` as data for the Handlebars template
 * otherwise the current scope will be used.
 *
 * Example:
 *
 * ```javascript
 * var someText = "Hello World!";
 * tprint("Hi, {{someText}}"); // Hi, Hello World!
 * ```
 * ]]>
 * </odoc>
 */
const tprint = function(aTemplateString, someData) {
	tprintnl(aTemplateString + __separator, someData);
}

/**
 * <odoc format="markdown">
 * <key>printErr(aStr)</key>
 * <![CDATA[
 * Prints the `aStr` to the stderr (with a new line on the end) (example: `printErr("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const printErr = function(str) {
	str = _$(str, "str").default("");
	if (__bfprintFlag) {
		bfprintErr(str);
	} else {
		af.e(str);
	}
}

/**
 * <odoc format="markdown">
 * <key>sprintErr(aStr)</key>
 * <![CDATA[
 * "Stringifies" and prints the `aStr` to the stderr (with a new line on the end) (example: `sprintErr("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const sprintErr = function(str, delim) { delim = (isUnDef(delim) ? "  " : delim); return printErr(stringify(str, undefined, delim)); }
/**
 * <odoc>
 * <key>lprintErr(aStr, withColor)</key>
 * "SLONs" and prints the aStr to the stderr (with a new line on the end)
 * </odoc>
 */
const lprintErr = function(str, c) { return printErr(c ? af.toCSLON(str) : af.toSLON(str)) }

/**
 * <odoc format="markdown">
 * <key>bprintErr(aStr)</key>
 * <![CDATA[
 * "Beautifies" and prints the `aStr` to the stderr (with a new line on the end) (example: `bprintErr("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const bprintErr = function(str) { return printErr(beautifier(str)); }
/**
 * <odoc format="markdown">
 * <key>cprintErr(aStr)</key>
 * <![CDATA[
 * "Stringifies" in ANSI color and prints the `aStr` to the stderr (with a new line on the end) (example: `cprintErr("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const cprintErr = function(str) { ansiStart(); printErr(colorify(str)); ansiStop(); }

/**
 * <odoc>
 * <key>yprintErr(aObj, multidoc)</key>
 * Prints aObj in YAML to stderr. If multiDoc = true and aJson is an array the output will be multi-document.
 * </odoc>
 */
const yprintErr = function(str, multidoc) { return printErr(af.toYAML(str, multidoc)); }

/**
 * <odoc format="markdown">
 * <key>printErrnl(aStr)</key>
 * <![CDATA[
 * Prints the `aStr` to the stderr (without adding a new line on the end) (example: `printErrnl("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const printErrnl = function(str) {
	str = _$(str, "str").default("");
	if (__bfprintFlag) {
		bfprintErrnl(str);
	} else {
		af.enl(str);
	}
}

/**
 * <odoc format="markdown">
 * <key>sprintErrnl(aStr)</key>
 * <![CDATA[
 * "Stringifies" and prints the `aStr` to the stderr (without adding a new line on the end) (example: `sprintErrnl("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const sprintErrnl = function(str, delim) { delim = (isUnDef(delim) ? "  " : delim); return printErrnl(stringify(str, undefined, delim)); }
/**
 * <odoc>
 * <key>lprintErrnl(aStr, withColor)</key>
 * "SLONs" and prints the aStr to the stderr (without adding a new line on the end)
 * </odoc>
 */
const lprintErrnl = function(str, c) { return printErrnl(c ? af.toCSLON(str) : af.toSLON(str)) }

/**
 * <odoc format="markdown">
 * <key>bprintErrnl(aStr)</key>
 * <![CDATA[
 * "Beautifies" and prints the `aStr` to the stderr (without adding a new line on the end) (example: `bprintErrnl("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const bprintErrnl = function(str) { return printErrnl(beautifier(str)); }

/**
 * <odoc format="markdown">
 * <key>cprintErrnl(aStr)</key>
 * <![CDATA[
 * "Stringifies" in ANSI color and prints the `aStr` to the stderr (with a new line on the end) (example: `cprintErrnl("Hupps!! A problem!")`)
 * ]]>
 * </odoc>
 */
const cprintErrnl = function(str, delim) { ansiStart(); printErrnl(colorify(str)); ansiStop(); }

/**
 * <odoc format="markdown">
 * <key>tprintErrnl(aTemplateString, someData)</key>
 * <![CDATA[
 * Using Handlebars and the functionality provided in `ow.template`, will use the `aTemplateString` as a Handlebars template
 * and print, to the stderr without new line, the parsed output. Optionally you can provide `someData` as data for the Handlebars template
 * otherwise the current scope will be used.
 *
 * Example:
 *
 * ```javascript
 * var someText = "Hello World!";
 * tprintErrnl("Hi, {{someText}}"); // Hi, Hello World!
 * ```
 * ]]>
 * </odoc>
 */
const tprintErrnl = function(aTemplateString, someData) {
	someData = (isUnDef(someData)) ? this : someData;
	printErrnl(templify(aTemplateString, someData));
}

/**
 * <odoc format="markdown">
 * <key>tprintErr(aTemplateString, someData)</key>
 * <![CDATA[
 * Using Handlebars and the functionality provided in `ow.template`, will use the `aTemplateString` as a Handlebars template
 * and print, to the stderr, the parsed output. Optionally you can provide `someData` as data for the Handlebars template
 * otherwise the current scope will be used.
 *
 * Example:
 *
 * ```javascript
 * var someText = "Hello World!";
 * tprintErr("Hi, {{someText}}"); // Hi, Hello World!
 * ```
 * ]]>
 * </odoc>
 */
const tprintErr = function(aTemplateString, someData) {
	tprintErrnl(aTemplateString + __separator, someData);
}

/**
 * <odoc format="markdown">
 * <key>printChart(aFormatString, hSize, vSize, aMax, aMin, dColor) : String</key>
 * <![CDATA[
 * Produces a line chart given `aFormatString`, a `hSize` (horizontal max size), a `vSize` (vertical max size), `aMax` (the axis max value) and `aMin`
 * (the axis min value). The `aFormatString` should be composed of `<dataset> <units> [<function[:color][:legend]> ...]`:
 *
 * - The dataset should be an unique name (data can be cleaned with `ow.format.string.dataClean`);
 * - The units can be: int, dec1, dec2, dec3, dec4, dec, bytes and si;
 * - Each function should return the corresponding current value (optionally it can be a number directly);
 * - Optionally each color should use any combinations similar to ansiColor (check 'help ansiColor');
 * - Optionally each legend, if used, will be included in a bottom legend;
 *
 * - If function "-min" it will overwrite the `aMin`
 * - If function "-max" it will overwrite the `aMax`
 * - If function "-hsize" it will overwrite the `hSize`
 * - If function "-vsize" it will overwrite the `vSize`
 * ]]>
 * </odoc>
 */
const printChart = function(as, hSize, vSize, aMax, aMin, options) {
	_$(as, "aFormatString").isString().$_()
	
	var _d = as.trim().split(/ +/)
	var name = _$(_d.shift(), "name").isString().$_()
	var type = _$(_d.shift(), "type").oneOf(["int", "dec1", "dec2", "dec3", "dec4", "dec", "bytes", "si", "clean"]).$_()

	aMax    = _$(aMax, "aMax").isNumber().default(__)
	aMin    = _$(aMin, "aMin").isNumber().default(__)
	// __con may be "" when a console couldn't be created; only query it when no explicit size was given
	var _hasCon = isObject(__con) || isJavaObject(__con)
	hSize   = _$(hSize, "hSize").isNumber().default(isUnDef(hSize) && _hasCon ? __con.getTerminal().getWidth() : __)
	vSize   = _$(vSize, "vSize").isNumber().default(isUnDef(vSize) && _hasCon ? __con.getTerminal().getHeight() - 5 : __)
	options = _$(options, "options").isMap().default({})

	if (type == "clean" && name != "__") {
		ow.format.string.dataClean(name)
		return
	}
	var useColor = false
	var colors = [], titles = []

	if (_d.filter(r => !r.startsWith("-")).filter(r => r.indexOf(":") > 0).length > 0) {
		if (_d.filter(r => r.indexOf(":") > 0).length != _d.length) throw "Please provide a color for all series functions."
		useColor = true
	}

	var data = []
	_d.filter(r => !r.startsWith("-")).forEach(r => {
		var _ar = useColor ? r.split(":") : [ r ]
		var _v
		try {
			if (isNumber(_ar[0])) {
				_v = _ar[0]
			} else {
				if (!isFunction(global[_ar[0]])) throw "'" + _ar[0] + "' is not a function"
				_v = global[_ar[0]]()
			}
		} catch(dme) {
			throw "Error on '" + r + "': " + dme
		}
		// Skip undefined values (keeping colors/titles aligned with data)
		if (isUnDef(_v)) return
		if (!isNumber(_v)) throw "Error on '" + r + "': '" + _ar[0] + "' returned a non-numeric value (" + (isNull(_v) ? "null" : (isArray(_v) ? "array" : typeof _v)) + "): " + stringify(_v, __, "")
		data.push(_v)
		if (useColor) {
			colors.push(_ar[1])
			titles.push((_ar.length > 2) ? _ar[2] : "")
		}
	})

	_d.filter(r => r.startsWith("-")).forEach(r => {
		var _ar = r.split(":")
		switch(_ar[0]) {
		case "-max": aMax = Number(_ar[1]); break
		case "-min": aMin = Number(_ar[1]); break
		case "-hsize": hSize = Number(_ar[1]); break
		case "-vsize": vSize = Number(_ar[1]); break
		}
	})

	//var options = { symbols: [ '+', '|', '-', '-', '-', '\\', '/', '\\', '/', '|' ] }
	var options = merge(options, { max: aMax, min: aMin })
	if (useColor) options.colors = colors

	switch(type) {
	case "int":
		options.format = x => $f("%2.0f", Number(x))
		break
	case "dec":
		options.format = x => String(x)
		break
	case "dec1":
		options.format = x => Number(x).toFixed(1)
		break
	case "dec2":
		options.format = x => Number(x).toFixed(2)
		break
	case "dec3":
		options.format = x => Number(x).toFixed(3)
		break
	case "dec4":
		options.format = x => Number(x).toFixed(4)
		break
	case "bytes":
		options.format = x => ow.format.toBytesAbbreviation(x)
		break
	case "si":
		options.format = x => ow.format.toAbbreviation(x)
		break
	}

	var _out
	var useLegend = useColor & titles.reduce((pV, cV, cI, aR) => { if (cV == "") return 0; return pV + cV.length }, 0 ) > 0
	try {
		//io.writeFileString("/tmp/test", name + "; " + stringify(data, __, true) + "; " + hSize + "; " + vSize + "; " + stringify(options, __, true) + "\n", __, true)
		if (name != "__") {
			_out = ow.format.string.dataLineChart(name, data, hSize, useLegend ? vSize -2 : vSize, options)
		} else {
			_out = ow.format.string.lineChart(data, merge({ width: hSize, height: useLegend ? vSize -2 : vSize }, options))
		}
	} catch(e) {
		//io.writeFileString("/tmp/test", "ERROR: " + name + " " + stringify(data,__,"") + " " + stringify(options,__,"") + " | " + e + "\n", __, true)
		throw e
	} 
	if (useLegend) {
		_out += "\n\n  " + ow.format.string.lineChartLegend(titles, options).map(r => r.symbol + " " + r.title).join("  ")
	}
	
	return _out
}

/**
 * <odoc format="markdown">
 * <key>printChartArray(anArray, aType, hSize, vSize, aMax, aMin, options) : String</key>
 * <![CDATA[
 * Produces and returns a one-shot terminal line chart directly from `anArray`, without calling functions or keeping a named
 * dataset between calls. Use an array of numbers for one series or an array of arrays of numbers for multiple series. Series
 * can have different lengths. `aType` controls the y-axis label format and can be: int, dec1, dec2, dec3, dec4, dec, bytes or si.
 * `hSize` and `vSize` set the chart width and height; when omitted in a console they default to the terminal width and terminal
 * height minus 5 respectively. `aMax` and `aMin` optionally fix the y-axis bounds; omitted bounds are calculated from the values.
 *
 * `options` is passed to `ow.format.string.lineChart` and can include:
 *
 * - `colors` (array) ANSI color specification for each series. Colors are assigned by series order and repeat if fewer colors are provided;
 * - `label` (boolean) Include y-axis labels (default true);
 * - `dColor` (string) ANSI color specification for the labels, axes and other default chart elements;
 * - `offset` (number) Horizontal offset reserved for the y-axis (default 2);
 * - `padding` (string) String prepended to each chart line (default "");
 * - `symbols` (array) Ten characters replacing the default line drawing symbols;
 *
 * Each color accepts the same values and comma-separated combinations as ansiColor (check 'help ansiColor'), including
 * named foreground/background colors (for example GREEN, FG_CYAN or BG_BLUE), attributes (for example BOLD,GREEN),
 * 256-color forms such as FG(208) or BG(236), and true-color forms such as RGB(80,160,255), FG_RGB(80,160,255) or
 * BG_RGB(20,20,20). ANSI colors are shown when terminal color support is enabled.
 *
 * Examples:
 *
 * ```javascript
 * print(printChartArray([1, 4, 2, 5, 3], "int", 40, 10, 5, 0, { colors: ["GREEN"] }));
 * print(printChartArray([[1, 2, 3], [3, 2, 1]], "dec1", 40, 10, __, __, { colors: ["BOLD,CYAN", "FG(208)"] }));
 * ```
 * ]]>
 * </odoc>
 */
const printChartArray = function(anArray, aType, hSize, vSize, aMax, aMin, options) {
	_$(anArray, "anArray").isArray().$_()
	aType = _$(aType, "aType").oneOf(["int", "dec1", "dec2", "dec3", "dec4", "dec", "bytes", "si"]).$_()

	aMax    = _$(aMax, "aMax").isNumber().default(__)
	aMin    = _$(aMin, "aMin").isNumber().default(__)
	// __con may be "" when a console couldn't be created; only query it when no explicit size was given
	var _hasCon = isObject(__con) || isJavaObject(__con)
	hSize   = _$(hSize, "hSize").isNumber().default(isUnDef(hSize) && _hasCon ? __con.getTerminal().getWidth() : __)
	vSize   = _$(vSize, "vSize").isNumber().default(isUnDef(vSize) && _hasCon ? __con.getTerminal().getHeight() - 5 : __)
	options = _$(options, "options").isMap().default({})
	options = merge(options, { width: hSize, height: vSize, max: aMax, min: aMin })

	switch(aType) {
	case "int":
		options.format = x => $f("%2.0f", Number(x))
		break
	case "dec":
		options.format = x => String(x)
		break
	case "dec1":
		options.format = x => Number(x).toFixed(1)
		break
	case "dec2":
		options.format = x => Number(x).toFixed(2)
		break
	case "dec3":
		options.format = x => Number(x).toFixed(3)
		break
	case "dec4":
		options.format = x => Number(x).toFixed(4)
		break
	case "bytes":
		options.format = x => ow.format.toBytesAbbreviation(x)
		break
	case "si":
		options.format = x => ow.format.toAbbreviation(x)
		break
	}

	return ow.format.string.lineChart(anArray, options)
}

/**
 * <odoc format="markdown">
 * <key>printBars(aFormatString, hSize, aMax, aMin, aIndicatorChar, aSpaceChar) : String</key>
 * <![CDATA[
 * Produces horizontal bars given `aFormatString`, a `hSize` (horizontal max size), `aMax` (the axis max value) and `aMin`
 * (the axis min value). The `aFormatString` should be composed of `<units> [<function[:color][:legend]> ...]`:
 *
 * - The units can be: int, dec1, dec2, dec3, dec, bytes and si;
 * - Each function should return the corresponding current value (optionally it can be a number directly);
 * - Optionally each color should use any combinations similar to ansiColor (check 'help ansiColor');
 * - Optionally each legend, if used, will be included in a bottom legend;
 * ]]>
 * </odoc>
 */
const printBars = function(as, hSize, aMax, aMin, aIndicatorChar, aSpaceChar) {
	_$(as, "aFormatString").isString().$_()
	
	var _d = as.trim().split(/ +/)
	var type = _$(_d.shift(), "type").oneOf(["int", "dec1", "dec2", "dec3", "dec", "bytes", "si"]).$_()

	aMax  = _$(aMax, "aMax").isNumber().default(__)
	aMin  = _$(aMin, "aMin").isNumber().default(__)
	hSize = _$(hSize, "hSize").isNumber().default(isUnDef(__con) ? __ : __con.getTerminal().getWidth())

	aIndicatorChar = _$(aIndicatorChar, "aIndicatorChar").isString().default("━")
	aSpaceChar     = _$(aSpaceChar, "aSpaceChar").isString().default(" ")

	var useColor = false
	var colors = [], titles = []

	if (_d.filter(r => r.indexOf(":") > 0).length > 0) {
		if (_d.filter(r => r.indexOf(":") > 0).length != _d.length) throw "Please provide a color for all series functions."
		useColor = true
	}

	var data = []
	_d.filter(r => !r.startsWith("-")).forEach(r => {
		var _ar = useColor ? r.split(":") : [ r ]
		var _v
		try {
			if (isNumber(_ar[0])) {
				_v = _ar[0]
			} else {
				if (!isFunction(global[_ar[0]])) throw "'" + _ar[0] + "' is not a function"
				_v = global[_ar[0]]()
			}
		} catch(dme) {
			throw "Error on '" + r + "': " + dme
		}
		// Skip undefined values (keeping colors/titles aligned with data)
		if (isUnDef(_v)) return
		if (!isNumber(_v)) throw "Error on '" + r + "': '" + _ar[0] + "' returned a non-numeric value (" + (isNull(_v) ? "null" : (isArray(_v) ? "array" : typeof _v)) + "): " + stringify(_v, __, "")
		data.push(_v)
		if (useColor) {
			colors.push(_ar[1])
			titles.push((_ar.length > 2) ? _ar[2] : "")
		}
	})

	_d.filter(r => r.startsWith("-")).forEach(r => {
		var _ar = r.split(":")
		switch(_ar[0]) {
		case "-max": aMax = Number(_ar[1]); break
		case "-min": aMin = Number(_ar[1]); break
		case "-hsize": hSize = Number(_ar[1]); break
		}
	})

	if (isUnDef(aMax)) aMax = $from(data).max()
	if (isUnDef(aMin)) aMin = $from(data).min()
	if (aMin > 0) aMin = 0

	var fn

	switch(type) {
	case "int":
		fn = x => $f("%2.0f", Number(x))
		break
	case "dec":
		fn = x => String(x)
		break
	case "dec1":
		fn = x => Number(x).toFixed(1)
		break
	case "dec2":
		fn = x => Number(x).toFixed(2)
		break
	case "dec3":
		fn = x => Number(x).toFixed(3)
		break
	case "bytes":
		fn = x => ow.format.toBytesAbbreviation(x)
		break
	case "si":
		fn = x => ow.format.toAbbreviation(x)
		break
	}

	var _out = {}, values = []
	try {
		var maxTitle = titles.reduce((pV,cV,cI,aR) => {
			return Math.max(Number(pV), (isString(cV) ? ansiLength(cV) : ("f" + ansiLength(String(cI)))))
		}, 0)
		var maxValue = data.reduce((pV,cV,cI,aR) => {
			var _v = fn(cV)
			values.push(_v)
			return Math.max(pV, ansiLength(String(_v)))
		}, 0)
		data.forEach((d, i) => {
			var _vv = $f("%" + maxValue + "s", String(values[i]))
			var _s = hSize -1 -2 -2 -2 -maxTitle -maxValue
			var _v = ansiColor(colors[i], ow.format.string.progress(Number(d), Number(aMax), Number(aMin), Number(aMax > _s ? _s : aMax), aIndicatorChar, aSpaceChar)) + " :" + _vv
			if (isDef(titles[i])) {
				_out[titles[i]] = $f("%" + maxTitle + "s", _v)
			} else {
				_out["f" + String(i)] = $f("%" + maxTitle + "s", _v)
			}
		})
		return printTree(_out)
	} catch(e) {
		throw e
	} 
}

/**
 * <odoc>
 * <key>printTable(anArrayOfEntries, aWidthLimit, displayCount, useAnsi, aTheme, aBgColor, wordWrap, useRowSep, bandRows) : String</key>
 * Returns a ASCII table representation of anArrayOfEntries where each entry is a Map with the same keys.
 * Optionally you can specify aWidthLimit, useAnsi, bandRows and/or aBgColor.
 * If you want to include a count of rows just use displayCount = true. If useAnsi = true you can provide a theme (e.g. "utf", "plain" or "borderless"). The "borderless" theme uses two-space column gaps,
 * heavy Unicode header rules and optional light rules between records (useRowSep), including wrapped records
 * </odoc>
 */
const printTable = function(anArrayOfEntries, aWidthLimit, displayCount, useAnsi, aTheme, aBgColor, wordWrap, useRowSep, bandRows) {
	var inCount = anArrayOfEntries.length

	if (inCount == 0) return ""

	ow.loadObj()
	var maxsize = {};
	var anArrayOfIdxs = []
	aBgColor  = _$(aBgColor, "aBgColor").isString().default(__)
	wordWrap  = _$(wordWrap, "wordWrap").isBoolean().default(__flags.TABLE.wordWrap)
	useRowSep = _$(useRowSep, "useRowSep").isBoolean().default(__flags.TABLE.wordWrapUseSep)
	bandRows  = _$(bandRows, "bandRows").isBoolean().default(__flags.TABLE.bandRows)

	var colorMap = __colorFormat.table || {}

	if (isDef(aBgColor)) {
		colorMap.lines = aBgColor + "," + colorMap.lines
		colorMap.value = aBgColor + "," + colorMap.value
		colorMap.title = aBgColor + "," + colorMap.title
	}
	var _colorMap = {
		lines: ansiColor(colorMap.lines, "").replace(/\u001b\[m$/, ""),
		value: ansiColor(colorMap.value, "").replace(/\u001b\[m$/, ""),
		title: ansiColor(colorMap.title, "").replace(/\u001b\[m$/, "")
	}

	ow.loadFormat()
	if (isUnDef(aTheme)) {
		if (!ow.format.isWindows()) {
			if (isUnDef(useAnsi) && __initializeCon()) {
				useAnsi = __conAnsi;
			}
			aTheme = (__conAnsi ? "utf" : "plain")
		} else {
			if (__initializeCon()) {
				if (!ansiWinTermCap()) ansiStart();
				if (isDef(__con) && isDef(__con.getTerminal().getOutputEncoding())) aTheme = (__conAnsi ? "utf" : "plain");
				if (isUnDef(useAnsi)) {
					useAnsi = __conAnsi;
				}
			}
		}
	}

	var borderless = aTheme == "borderless"
	var hLine = "-", vLine = "|", hvJoin = "+";
	if (aTheme == "utf") {
		hLine = "─";
		vLine = "│";
		hvJoin = "┼";
	}

	if (borderless) {
		hLine = "━"
		vLine = hvJoin = "  "
	}
	var sepSize = visibleLength(vLine)

	//var pShouldBand = false
	var _getColor = (aValue, ii, prev) => {
		var shouldBand
		if (bandRows) {
			// Given anArrayOfIdxs with a list of intervals, if ii is in one of them, then band
			shouldBand = false
			var _found = false
			var acc = 0
			for(var _ii = 0; !_found && _ii < anArrayOfIdxs.length; _ii++) {
				var pos = anArrayOfIdxs[_ii]
				if (acc <= ii && ii < pos) {
					shouldBand = _ii % 2 != 0
					_found = true
				}
				acc = pos
			}
		} else {
			shouldBand = false
		}
		var _bg = isDef(aBgColor) ? aBgColor + "," + (shouldBand ? __colorFormat.table.bandRow+"," : "") : (shouldBand ? __colorFormat.table.bandRow+"," : "") + ""
		var _aValue = String(aValue).trim()
		if (isNumber(_aValue) && ((isUnDef(prev) || String(prev).trim() == "") || (isDef(prev) && isNumber(prev)))) return _bg + __colorFormat.number
		if (_aValue == "true" || _aValue == "false") return _bg + __colorFormat.boolean
		if (isString(aValue)) return _bg + __colorFormat.string
		if (isDate(aValue)) return _bg + __colorFormat.date
		return _bg + __colorFormat.default
	}

	if (!Array.isArray(anArrayOfEntries)) return "";
	if (isUnDef(aWidthLimit)) aWidthLimit = -1;

	if (anArrayOfEntries.length == 0) return ""
	anArrayOfEntries = anArrayOfEntries.map(r => "[object Object]" != Object.prototype.toString.call(r) ? { " ": r } : r)

	if (borderless && Object.keys(anArrayOfEntries[0]).length == 0) return ""

	// If wordwrap generate new array
	if (aWidthLimit > 0 || borderless) {
		// A natural width still expands explicit newlines when there is no width limit.
		var wrapWidth = aWidthLimit
		if (borderless && !(wrapWidth > 0)) {
			var wrapCols = Object.keys(anArrayOfEntries[0])
			wrapWidth = wrapCols.reduce((size, col) => size + anArrayOfEntries.reduce((max, row) =>
				Math.max(max, visibleLength(String(row[col]))), visibleLength(col)), 1 + sepSize * (wrapCols.length - 1))
		}
		var _t = ow.format.string.wordWrapArray(anArrayOfEntries, wrapWidth, sepSize,
			!borderless && useRowSep ? s => useAnsi ? ansiColor("FAINT", "-".repeat(s)) : "-".repeat(s) : __, true, borderless)
		anArrayOfEntries = _t.lines
		anArrayOfIdxs = _t.idx
	}
	
	// Find sizes
	var cols = Object.keys(anArrayOfEntries[0])
	anArrayOfEntries.forEach(row => {
		cols.forEach(col => {
			let _v = row[col]
			if (isString(_v) && _v.length >= 20 && isDate(new Date(_v))) {
				_v = new Date(_v).toISOString().replace("Z","").replace("T"," ")
				row[col] = new Date(row[col])
			} else 
				//_v = isJavaObject(_v) ? String(_v) : _v
				_v = String(_v)
			let ansiLength_v = visibleLength(_v)
			if (isUnDef(maxsize[col])) 
				maxsize[col] = visibleLength(col)
			if (maxsize[col] < ansiLength_v) maxsize[col] = ansiLength_v
		})
	})

	// Produce table
	//$from(anArrayOfEntries.map((row, ii) => ({ row: row, ii: ii }))).pselect(_row => {
	var _ruleLine = glyph => {
		var rule = [], lineSize = borderless ? 0 : 1, outOfWidth = false, colNum = 0
		cols.forEach(col => {
			if (outOfWidth) return
			lineSize += maxsize[col] + (borderless ? (colNum > 0 ? sepSize : 0) : 1)
			if (aWidthLimit > 0 && lineSize > (aWidthLimit + (borderless ? 0 : 3))) {
				rule.push(useAnsi ? [ _colorMap.lines, "...", "\u001b[m" ].join("") : "...")
				outOfWidth = true
			} else {
				rule.push((useAnsi ? [ _colorMap.lines, glyph.repeat(maxsize[col]), "\u001b[m" ].join("") : glyph.repeat(maxsize[col])))
				if (colNum < (cols.length-1)) rule.push(useAnsi ? [_colorMap.lines, hvJoin, "\u001b[m" ].join("") : hvJoin)
			}
			colNum++
		})
		rule.push(__separator)
		return rule.join("")
	}
	var _output = new ow.obj.syncArray(range(anArrayOfEntries.length))
	pForEach(anArrayOfEntries, (row, ii) => {
		var output = []
		var lineSize = 0
		var outOfWidth = false
		var colsLengthMinusOne = cols.length - 1
		var colNum
	
		if (ii == 0) {
			output.push(useAnsi ? _colorMap.title : "")
			lineSize = borderless ? 0 : 1; outOfWidth = false; colNum = 0
			cols.forEach(col => {
				if (outOfWidth) return
				lineSize += maxsize[col] + (borderless ? (colNum > 0 ? sepSize : 0) : 1)
				if (aWidthLimit > 0 && lineSize > (aWidthLimit + (borderless ? 0 : 3))) {
					output.push((useAnsi ? [ _colorMap.title, "...", "\u001b[m" ].join("") : "...")); outOfWidth = true
				} else {
					var ansiLengthCol = visibleLength(col);
					var _pe = ' '.repeat(maxsize[col] - ansiLengthCol)
					output.push(useAnsi ? [ _colorMap.title, col, _pe, "\u001b[m" ].join("") : col + _pe)
					if (colNum < colsLengthMinusOne) output.push(useAnsi ? [ _colorMap.lines, vLine, "\u001b[m" ].join("") : vLine)
				}
				colNum++
			})
			output.push(__separator)
			output.push(_ruleLine(hLine))
		}

		if (borderless && useRowSep && ii > 0 && anArrayOfIdxs.indexOf(ii) >= 0) {
			output.push(_ruleLine("─"))
		}

		lineSize = borderless ? 0 : 1; outOfWidth = false; colNum = 0
		cols.forEach((col, jj) => {
			if (outOfWidth) return;
			lineSize += maxsize[col] + (borderless ? (colNum > 0 ? sepSize : 0) : 1)
			if (aWidthLimit > 0 && lineSize > (aWidthLimit + (borderless ? 0 : 3))) {
				output.push("..."); outOfWidth = true
			} else {	
				//var value = isDate(row[col]) ? row[col].toISOString().replace("Z","").replace("T"," ") : String(row[col]).replace(/\n/g, " ")
				var value = isDate(row[col]) ? row[col].toISOString().replace("Z","").replace("T"," ") : String(row[col]).replace(/\n/g, " ")
				var _pe = ' '.repeat(maxsize[col] - visibleLength(value))
				if (useAnsi) {
					var _cellColor = _getColor(row[col], ii, ii > (!borderless && useRowSep ? 1 : 0) ? anArrayOfEntries[ii-(!borderless && useRowSep ? 2 : 1)][col] : __)

					// Restore the cell color (e.g. band background) after any reset embedded in the value
					if (value.indexOf("\u001b[") >= 0) {
						var _cellOn = ansiColor(_cellColor, "", __, __, true)
						if (_cellOn.length > 0) value = value.replace(/\u001b\[0?m/g, m => m + _cellOn)
					}
					output.push(ansiColor(_cellColor, value + _pe, __, __, jj != cols.length -1))
				} else {
					output.push(value + _pe)
				}
				if (colNum < (cols.length-1)) output.push(useAnsi ? [ _colorMap.lines, vLine, "\u001b[m" ].join("") : vLine)
			}
			colNum++
		})
		output.push(__separator)
		_output.set(ii, output.join(""))
	})

	if (displayCount) {
		var summary = "[#" + inCount + " " + ((inCount <= 1) ? "row" : "rows") + "]"
		_output.add(useAnsi ? [ _colorMap.lines, summary, "\u001b[m" ].join("") : summary)
	}
	
	return _output.toArray().join("") + (useAnsi ? "\u001b[m" : "")
}

/**
 * <odoc>
 * <key>printTree(aObj, aWidth, aOptions) : String</key>
 * Given aObj(ect) will return a tree with the object elements. Optionaly you can specificy aWidth and/or aOptions:
 * noansi (boolean) no ansi character sequences, curved (boolean) for UTF curved characters, wordWrap (boolean) to wrap long string values, compact (boolean) to compact tree lines, fullKeySize (boolean) to
 * pad the each entry key, fullValSize (boolean) to pad the entire key and value and withValues (boolean) to include or not each key values, tableArrays (boolean) to render arrays composed only of
 * non-map/array values (or maps whose fields are all non-map/array values) as a printTable instead of nested tree branches
 * </odoc>
 */
const printTree = function(_aM, _aWidth, _aOptions, _aPrefix, _isSub) {
	let slines, line, endc, strc, ssrc, midc, skey
	_aOptions = _$(_aOptions, "aOptions").isMap().default({})

	// Merge with default options
	_aOptions = merge(merge(merge({
		noansi: false,
		curved: true,
		fullKeySize: true,
		fullValSize: false,
		withValues: true,
		wordWrap: true,
		tableArrays: true,
		compact: true,
		minSize: 5
	}, __flags.TREE), __colorFormat.tree), _aOptions)

	// Decide on decorations to use 
	if (_aOptions.compact) {
		if (_aOptions.mono) {
			slines = 2
			line = "│"
			endc = (_aOptions.curved ? "╰ " : "└ ")
			//strc = (_aOptions.noansi ? "/ " : "┬ ")
			strc = (_aOptions.curved ? "╭ " : "┌ ")
			ssrc = "─ "
			midc = "├ "
			skey = ": "
			_aOptions.color = false
		} else {
			slines = 2
			line = (_aOptions.noansi ? "|" : "│") 
			endc = (_aOptions.noansi ? "\\ " : (_aOptions.curved ? "╰ " : "└ "))
			//strc = (_aOptions.noansi ? "/ " : "┬ ")
			strc = (_aOptions.noansi ? "/ " :  (_aOptions.curved ? "╭ " : "┌ "))
			ssrc = (_aOptions.noansi ? "- " : "─ ")
			midc = (_aOptions.noansi ? "| " : "├ ")
			skey = ": "
		}
	} else {
		slines = 3
		line = (_aOptions.noansi ? "|" : "│") 
		endc = (_aOptions.noansi ? "\\- " : (_aOptions.curved ? "╰─ " : "└─ "))
		strc = (_aOptions.noansi ? "/- " :  (_aOptions.curved ? "╭─ " : "┌─ "))
		ssrc = (_aOptions.noansi ? "-- " : "── ")
		midc = (_aOptions.noansi ? "|- " : "├─ ")
		skey = ": "
	}

	// Don't repeat options if already done as a sub-call
	ow.loadFormat()
	ow.loadObj()
	if (!ow.format.isWindows()) {
		if (isUnDef(_aOptions.noansi) && __initializeCon()) {
			_aOptions.noansi = !__conAnsi
		}
	} else {
		if (__initializeCon()) {
			if (!ansiWinTermCap()) ansiStart()
			if (isUnDef(_aOptions.noansi)) _aOptions.noansi = !__conAnsi
		}
	}

	_aPrefix  = _$(_aPrefix, "aPrefix").isString().default("")
	_aWidth   = _$(_aWidth, "aWidth").isNumber().default(__)
	if (isUnDef(_aWidth) && isDef(__con)) _aWidth = Number(__con.getTerminal().getWidth())
	if (!isNumber(_aWidth) || !isFinite(_aWidth) || _aWidth <= 0) _aWidth = 80

	// Prepare aux functions
	var _clr = __, _ac = __, _al = __
	if (!_aOptions.noansi) {
		let _dt = aO => {
			if (null == aO) return "null"
			try {
				if ("function" === typeof aO.getClass && "[object JavaObject]" === Object.prototype.toString.call(aO)) return "java"
			} catch(e) {
				if (aO.getClass() instanceof java.lang.Object) return "java"
			}
			if ("undefined" == typeof aO) return "undefined"
			if ("boolean" == typeof aO) return "boolean"
			if ("number" === typeof aO) return "number"
			if ("string" == typeof aO) return "string"
			if ("undefined" !== typeof aO.getDate) return "date"
		}
		//_acr = () => _ac("RESET","")
		_clr = aO => {
			//if (_clrCache[String(aO)]) return _clrCache[String(aO)]
			if (_clrCache.containsKey(String(aO))) return _clrCache.get(String(aO))

			let result
			let dt = _dt(aO)
			switch(dt) {
			case "null"   : result = [_acCFdefault, "null", "\u001b[m"].join(""); break
			case "number" : result = [_acCFnumber, String(aO), "\u001b[m"].join(""); break
			case "string" : result = [_acCFstring, String(aO), "\u001b[m"].join(""); break
			case "boolean": result = [_acCFboolean, String(aO), "\u001b[m"].join(""); break
			case "date"   : result = [_acCFdate, aO.toISOString().replace("Z","").replace("T"," "), "\u001b[m"].join(""); break
			case "java"   : result = [_acCFstring, String(aO.toString()), "\u001b[m"].join(""); break
			default       : result = [_acCFdefault, String(aO), "\u001b[m"].join(""); break
			}
			//_clrCache[String(aO)] = result
			_clrCache.put(String(aO), result)
			return result
		}
		_ac  = (aAnsi, aString) => {
			if (!__conConsole || ((isDef(_aOptions.color) && !_aOptions.color))) return aString

			aAnsi = aAnsi.trim().toUpperCase()
			if (_aOptions.bgcolor && aAnsi.length > 0) {
				aAnsi += "," + _aOptions.bgcolor
			}
		
			if (aAnsi.length == 0) return aString

			if (__ansiColorCache[aAnsi]) return [__ansiColorCache[aAnsi], aString, __ansiColorCache["RESET"]].join("")
		
			return ansiColor(aAnsi, aString, true, true)
		}
		var _clrCache = new ow.obj.syncMap()
		var _acCFdefault = _ac(__colorFormat.default, "").replace("\u001b[m", "")
		var _acCFnumber = _ac(__colorFormat.number, "").replace("\u001b[m", "")
		var _acCFstring = _ac(__colorFormat.string, "").replace("\u001b[m", "")
		var _acCFboolean = _ac(__colorFormat.boolean, "").replace("\u001b[m", "")
		var _acCFdate = _ac(__colorFormat.date, "").replace("\u001b[m", "")
		_al  = m => (__flags.VISIBLELENGTH ? visibleLength(m) : m.replace(/\033\[[0-9;]*m/g, "").length)
	} else {
		_clr = s => s
		_ac  = (o, s) => s
		_al  = s => s.length
	}
	//_ac("RESET", "")

	var _tw = (ps, s, mx) => {
		if ((ps.length + _aOptions.minSize) >= mx || mx <= 0) throw "Insufficient width (length = " + (ps.length + _aOptions.minSize) + "; max = " + mx + ")"
		var ar = new Set()
		var i = 0, mxp = Math.floor(mx * 0.25)
		var sub, ni
		do {
			sub = s.substr(i, mx)
			if ((ni = sub.indexOf("\n")) >= 0) {
				ar.add(s.substr(i, ni))
				i += ni + 1
			} else {
				if (s.length > i+mx+1 && s.substr(i, mx+1).match(/ [^ ]+$/)) {
					var mxp = sub.lastIndexOf(" ")
					ar.add(s.substr(i, mxp))
					i += mxp + 1
				} else {
					ar.add(sub)
					i += mx
				}
			}
		} while(i < s.length)
		return Array.from(ar)
	}

	// printTable takes its columns from the first row so only homogeneous arrays can be rendered as a table:
	// either all scalars or all maps with the same set of (non-map/array) fields
	var _isFlatArray = ar => {
		if (ar.length == 0) return false
		var _isM = el => "[object Object]" == Object.prototype.toString.call(el)
		if (!_isM(ar[0])) return ar.every(el => !_isM(el) && !Array.isArray(el))
		var _k = Object.keys(ar[0]).sort().join("\u0000")
		return ar.every(el => {
			if (!_isM(el)) return false
			var _ks = Object.keys(el)
			if (_ks.sort().join("\u0000") != _k) return false
			return _ks.every(kk => {
				var vv = el[kk]
				return !(vv !== null && (_isM(vv) || Array.isArray(vv)))
			})
		})
	}

	let _pt = (aM, aWidth, aOptions, aPrefix, isSub) => {
		//isSub = _$(isSub, "isSub").isBoolean().default(false)
		var isAr = Array.isArray(aM)
		if ("[object Object]" != Object.prototype.toString.call(aM) && !isAr) throw "Not a map or array"
	
		var out, aMKeys = Object.keys(aM), size = aMKeys.length, ksize = __, vsize = __
		
		// Render key and value
		var _get = (k, v) => {
		  var _k = (isAr ? ["[", k, "]"].join("") : k), _r
		  if (aOptions.withValues) {
			_r = [_ac(__colorFormat.key, _k),
						   _ac("", ("undefined" !== typeof ksize ? " ".repeat(ksize - _k.length) : "")),
						   _ac("", (!("[object Object]" == Object.prototype.toString.call(v) || Array.isArray(v)) ? [_ac(__colorFormat.tree.lines, skey), _clr(v)].join("") : ""))].join("")
		  } else {
			_r = _k
		  }
		  return _r
		}
	  
		// Determine max sizes of keys and values
		var _getCache = {}
		if (aOptions.fullKeySize || aOptions.fullValSize) {
			if (aOptions.fullKeySize) ksize = 0
			if (aOptions.fullValSize) vsize = 0
			aMKeys.forEach(k => {
				if (aOptions.fullKeySize) {
					//var _k = (isAr ? ["[", k, "]"].join("") : k) 
					var _kl = isAr ? k.length + 2 : k.length 
					if (_kl > ksize) ksize = _kl
				}
				if (aOptions.fullValSize) {
					var _gR = _get(k, aM[k])
					var lv = _al(_gR)
					_getCache[k] = _gR
					if (lv > vsize) vsize = lv
				}
			}) 
		}
		
		// Text wrap function
		var _wf = (m, p) => {
			if (!aOptions.wordWrap) return m
		
			if (!isString(m)) return m
		
			if (isString(p)) p = ["undefined" !== typeof p ? p : "", " "].join("")
		
			let mIO = m.indexOf(": ")
			let mSub = m.substring(mIO + 2)
		
			var ss = aWidth
			var ps = _al(p)
			var ms = _al(mSub)
		
			if (m.indexOf("\n") < 0) {
				if (mIO < 0 || ps + ms - 2 < ss) return m
			}
		
			const mIO0 = m.substring(0, mIO + 2)
			const _res = [mIO0,
					_tw(mIO0, mSub, ss-ps-1).map((_l, ii) => {
						if (ii == 0) return _l
						return [_ac("RESET", p), _ac(__colorFormat.string, _l)].join("")
					}).join("\n")].join("")
		
			return _res
		}
	  
		//var _out = new ow.obj.syncMap()
		//parallel4Array(aMKeys.map((k, i) => ({ k: k, i: i })), _v => {
		var out = pForEach(aMKeys, (k, i) => {
			//try {
			let v = aOptions.fullValSize ? _getCache[k] : _get(k, aM[k]), lv = _al(v)
			
			let ksizeOrAlKPlusSline = ("undefined" !== typeof ksize ? ksize : _al(k)) + slines
			let vsizeOrLvPlusSline = ("undefined" !== typeof vsize ? vsize : lv) + slines
			let aPrefix2 = _ac(__colorFormat.tree.lines, (i < (size-1) ? line : " ") + " ".repeat(ksizeOrAlKPlusSline))

			let wfResult = _wf(v, aPrefix + aPrefix2)
			let repeatResult = _ac("", ("undefined" !== typeof vsize ? " ".repeat(vsize - lv+1) : " "))

			let prefix = (i > 0 && size <= (i+1)) ? [aPrefix, _ac(__colorFormat.tree.lines, endc)].join("") : (i == 0) ? _ac(__colorFormat.tree.lines, (size == 1 ? ssrc : strc)) : [aPrefix, _ac(__colorFormat.tree.lines, midc)].join("")
			let reset = aOptions.noansi ? "" : __ansiColorCache["RESET"]
			let suffix

			if ("undefined" !== typeof aM[k] && aM[k] != null && ("[object Object]" == Object.prototype.toString.call(aM[k]) || Array.isArray(aM[k]))) {
				let contPrefix = [aPrefix, _ac(__colorFormat.tree.lines, [(i < (size-1) ? line : " "), " ".repeat(vsizeOrLvPlusSline)].join(""))].join("")
				if (aOptions.tableArrays && Array.isArray(aM[k]) && _isFlatArray(aM[k])) {
					let tblWidth = isNumber(aWidth) ? (aWidth - _al(contPrefix)) : __
					let tLines = printTable(aM[k], tblWidth, __, !aOptions.noansi, (aOptions.noansi ? __ : "utf")).split("\n")
					while (tLines.length > 0 && tLines[tLines.length - 1].replace(/\033\[[0-9;]*m/g, "").trim() == "") tLines.pop()
					suffix = tLines.map((l, ii) => ii == 0 ? l : contPrefix + l).join("\n")
				} else {
					suffix = _pt(aM[k], aWidth, aOptions, contPrefix, true)
				}
			}

			//_out.put(i, [prefix, wfResult, repeatResult, suffix, reset].join(""))
			return [prefix, wfResult, repeatResult, suffix, reset].join("")
			//} catch(e) {
			//	printErr(e)
			//}
		}, __, isSub)
		//out = _out.getKeys().sort((a, b) => a - b).map(k => _out.get(k))
		//_out.clear()
		//_out = __
	  
		if (out.length > 0) {
			out = ("undefined" !== typeof out[out.length - 1] && out[out.length - 1].endsWith("\n") ? out.slice(0, -1) : out)
		}
		
		var _res = out.join("\n") + (!isSub && !aOptions.noansi && __conConsole ? __ansiColorCache["RESET"] : "")
		return _res
	}
	var res = _pt(_aM, _aWidth, _aOptions, _aPrefix, _isSub)
	return res
}

/**
 * <odoc>
 * <key>printTreeOrS(aObj, aWidth, aOptions) : String</key>
 * Tries to use printTree with the provided arguments. In case printTree throws an exception (like insufficient width)
 * if will fallback to colorify or stringify (if the noansi option is true).
 * </odoc>
 */
const printTreeOrS = function(aM, aWidth, aOptions) {
	try {
		return printTree(aM, aWidth, aOptions)
	} catch(e) {
		aOptions = merge(__flags.TREE, aOptions)
		if (aOptions.fullKeySize) {
			aOptions.fullKeySize = false
			try {
				return printTree(aM, aWidth, aOptions)
			} catch(e1) {
				aOptions = merge({ noansi: false }, aOptions)
				if (aOptions.noansi) {
					return stringify(aM)
				} else {
					return colorify(aM, aOptions)
				}
			}
		} else {
			aOptions = merge({ noansi: false }, aOptions)
			if (aOptions.noansi) {
				return stringify(aM)
			} else {
				return colorify(aM, aOptions)
			}
		}
	}
}

/**
 * <odoc>
 * <key>printMap(aMap, aWidth, aTheme, useAnsi) : String</key>
 * Returns a ASCII map representation of aMap optionally with a give aWidth, aTheme and/or useAnsi boolean. aTheme can be "utf" or "plain" depending on the
 * terminal capabilities.
 * </odoc>
 */
const printMap = function(aValueR, aWidth, aTheme, useAnsi) {
	if (!isMap(aValueR) && !isArray(aValueR)) throw "Not a map or array.";

	if (isUnDef(aTheme)) {
		ow.loadFormat();
		if (!ow.format.isWindows()) {
			aTheme = (__conAnsi ? "utf" : "plain");
			if (isUnDef(useAnsi) && __initializeCon()) {
				useAnsi = __conAnsi;
			}
		} else {
			if (__initializeCon()) {
				if (!ansiWinTermCap()) ansiStart();
				if (isDef(__con) && isDef(__con.getTerminal().getOutputEncoding())) aTheme = (__conAnsi ? "utf" : "plain");
				if (isUnDef(useAnsi)) {
					useAnsi = __conAnsi;
				}
			}
		}
	}
	
	__initializeCon();
	var matrix = [], matrixrule = [], maxX = 0,	maxY = 0, cM = [], al = [];

	var _getColor = (aValue) => {
		if (isNumber(aValue)) return __colorFormat.number;
		if (isString(aValue)) return __colorFormat.string;
		if (isBoolean(aValue)) return __colorFormat.boolean;
		return __colorFormat.default;
	};

	var _r = (aValue, igX, igY) => {
		if (isMap(aValue) || isArray(aValue)) {
			igX = _$(igX).isNumber().default(0);
			igY = _$(igY).isNumber().default(0);

			var x = igX, y = igY;
			if (isMap(aValue)) {
				var origX = x, aValue2 = {};
				for (var key in aValue) {
					if (isFunction(aValue[key])) 
						delete aValue[key];
					else
						aValue2[key] = aValue[key];
				}
				aValue = aValue2;
				for (var key in aValue) {
					var value = aValue[key];

					origX = x;
					if (isUnDef(matrix[x])) matrix[x] = [];

					matrix[x][igY] = key + ":";
					if (isUnDef(al[x])) al[x] = [];

					al[x][igY] = "r";
					if (useAnsi) {
						if (isUnDef(cM[x])) cM[x] = [];
						cM[x][igY] = __colorFormat.key;
					}

					if (!isMap(value) && !isArray(value)) {
						matrix[x][igY + 1] = String(value);
						al[x][igY + 1] = "l";
						if (useAnsi) {
							if (isUnDef(cM[x])) cM[x] = [];
							cM[x][igY + 1] = _getColor(value);
						}
						x++;
					} else {
						if (x != 0 && matrixrule.indexOf(x - 1) < 0) matrixrule.push(x);
						x = x + _r(value, x, igY + 1) - 1;
					}
				}

				if (isObject(aValue) && Object.keys(aValue).length == 0) {
					if (isUnDef(matrix[x])) matrix[x] = [];
					if (isUnDef(al[x])) al[x] = [];

					matrix[x][igY] = "{}";
					al[x][igY] = "c";

					matrix[x][igY + 1] = "-";
					al[x][igY + 1] = "l";

					if (useAnsi) {
						if (isUnDef(cM[x])) cM[x] = [];
						cM[x][igY] = __colorFormat.key;
						cM[x][igY + 1] = _getColor(__);
					}
					x++;
				}
				matrixrule.push(x);
				x++;
			}

			if (isArray(aValue)) {
				var origX = x;
				for (var ii in aValue) {
					var o = aValue[ii];

					origX = x;
					if (isUnDef(matrix[x])) matrix[x] = [];
					if (isUnDef(al[x])) al[x] = [];
					matrix[x][igY] = "[" + ii + "]";
					al[x][igY] = "r";
					if (useAnsi) {
						if (isUnDef(cM[x])) cM[x] = [];
						cM[x][igY] = __colorFormat.key;
					}

					if (!isMap(o) && !isArray(o)) {
						matrix[x][igY + 1] = String(o);
						al[x][igY + 1] = "l";
						if (useAnsi) {
							if (isUnDef(cM[x])) cM[x] = [];
							cM[x][igY + 1] = _getColor(o);
						}
						x++;
					} else {
						if (x != 0 && matrixrule.indexOf(x - 1) < 0) matrixrule.push(x);
						x = x + _r(o, x, igY + 1) - 1;
					}
				}
				if (aValue.length == 0) {
					if (isUnDef(matrix[x])) matrix[x] = [];
					if (isUnDef(al[x])) al[x] = [];
					matrix[x][igY] = "[]";
					al[x][igY] = "c";
					matrix[x][igY + 1] = "-";
					al[x][igY + 1] = "l";
					if (useAnsi) {
						if (isUnDef(cM[x])) cM[x] = [];
						cM[x][igY] = __colorFormat.key;
						cM[x][igY + 1] = _getColor(__);
					}
					x++;
				}
				matrixrule.push(x);
				x++;
			}

			return x - igX;
		}

		return 0;
	};

	_r(aValueR);

	maxX = matrix.length;
	for (var x in matrix) {
		if (maxY < matrix[x].length) maxY = matrix[x].length;
	}

	var cM2EmptyLine = () => {
		cM2[cm2Line] = [];
		for (var y = 0; y < maxY; y++) {
			cM2[cm2Line][y] = "";
		}
		cm2Line++;
	};
	var cM2 = [], cm2Line = 0;
	var out = new Packages.de.vandermeer.asciitable.v2.V2_AsciiTable();
	out.addRule();
	cM2EmptyLine();
	for (var x = 0; x < maxX; x++) {
		if (matrixrule.indexOf(x) >= 0) {
			out.addRule();
			cM2EmptyLine();
		}
		if (isUnDef(matrix[x])) matrix[x] = [];
		if (isUnDef(al[x])) al[x] = [];
		if (useAnsi && isUnDef(cM2[cm2Line])) cM2[cm2Line] = [];
		for (var y = 0; y < maxY; y++) {
			if (isUnDef(matrix[x][y])) {
				matrix[x][y] = "";
				al[x][y] = "l";
				if (useAnsi) cM2[cm2Line][y] = "";
			} else {
				if (useAnsi) cM2[cm2Line][y] = cM[x][y];
			}
		}
		cm2Line++;
		out.addRow.apply(out, matrix[x]).setAlignment(al[x]);
	}

	out.addRule();
	cM2EmptyLine();
	global.__matrix = matrix;
	global.__matrixrule = matrixrule;
	global.__cm = cM2;

	if (isUnDef(aTheme)) {
		if (io.getDefaultEncoding() == "UTF-8") {
			if (!openafOldTheme && ansiWinTermCap()) {
				aTheme = Packages.de.vandermeer.asciitable.v2.themes.OpenAFTableThemes.OPENAF_UTF_LIGHT.get();
			} else {
				aTheme = Packages.de.vandermeer.asciitable.v2.themes.V2_E_TableThemes.UTF_LIGHT.get();
			}
		} else {
			aTheme = Packages.de.vandermeer.asciitable.v2.themes.V2_E_TableThemes.PLAIN_7BIT.get();
		}
	}

	if (isString(aTheme)) {
		switch(aTheme) {
		case "utf"  : 
			if (!openafOldTheme && ansiWinTermCap()) {
				aTheme = Packages.de.vandermeer.asciitable.v2.themes.OpenAFTableThemes.OPENAF_UTF_LIGHT.get();
			} else {
				aTheme = Packages.de.vandermeer.asciitable.v2.themes.V2_E_TableThemes.UTF_LIGHT.get();
			}
			break;
		case "plain": aTheme = Packages.de.vandermeer.asciitable.v2.themes.V2_E_TableThemes.PLAIN_7BIT.get(); break;
		default     : aTheme = Packages.de.vandermeer.asciitable.v2.themes.V2_E_TableThemes.PLAIN_7BIT.get(); break;
		}
	}
	
	aWidth = _$(aWidth).isNumber().default(isUnDef(__con) ? __ : __con.getTerminal().getWidth() - 2);
	Packages.openaf.asciitable.render.WidthAnsiLongestWordTab.setCallback(function(str) { return visibleLength(str) })
	var rt = new Packages.openaf.asciitable.render.AnsiAsciiTableRenderer(true);
	rt.setTheme(aTheme);
	rt.setWidth(new Packages.openaf.asciitable.render.WidthAnsiLongestWordTab(aWidth));
	var o;
	if (useAnsi)
		o = String(rt.render(out, cM2, __colorFormat.table.lines));
	else
		o = String(rt.render(out));

	return o;
}

var __con, __conStatus, __conAnsi, __conConsole;
if (isUnDef(__conAnsi) && isDef(java.lang.System.getenv().get("TERM"))) {
	__conAnsi = true
}
if (isUnDef(__conAnsi) && String(java.lang.System.getProperty("file.encoding")) != "UTF-8") {
	__conAnsi = false;
}
if (java.lang.System.getenv().get("OAF_CONSOLE") != null) {
	if (String(java.lang.System.getenv().get("OAF_CONSOLE")).toLowerCase().trim() == "true") {
		__conConsole = true
	} else {
		__conAnsi = false
		__conConsole = false
	}
}
if (isUnDef(__conConsole)) {
	__conConsole = java.lang.System.console() != null
}

function __initializeCon() {
	if (isDef(__conStatus)) return __conStatus;

	try {
		af.getClass("jline.console.ConsoleReader");
	} catch(e) {
		while(__con == "") sleep(25);
		__conStatus = true;
		__conAnsi = (isDef(__conAnsi) ? __conAnsi : true);
		if (__conAnsi == true) __ansiColorFlag = true;
		return true;
	}
	
	if (isUnDef(__con) && isUnDef(global.__engineScript)) {
		__con = "";
		plugin("Console");
		try {
			var ___c = new Console();
			__con = (___c).getConsoleReader();
			__conStatus = true;
			__conAnsi = (isDef(__conAnsi) ? __conAnsi : (___c).isAnsiSupported());
			if (__conAnsi == true) __ansiColorFlag = true;
			return true;
		} catch(e) {
			__conStatus = false;
			__conAnsi = (isDef(__conAnsi) ? __conAnsi : false);
			return false;
		}
	} else {
		while(__con == "" && __conConsole) sleep(25, true)
		__conStatus = true;
		__conAnsi = (isDef(__conAnsi) ? __conAnsi : true);
		if (__conAnsi == true) __ansiColorFlag = true;
		return true;
	}
}
 
var __ansiColorCache = {
	RESET        : "\x1b[m",   // the most used
	STRIKETHROUGH: "\x1b[9m",  // required,
	BOLD         : "\x1b[1m",  // for caching
	FAINT        : "\x1b[2m",  // for caching
	ITALIC       : "\x1b[3m",  // for caching
	UNDERLINE    : "\x1b[4m"   // for caching
}
const __ansiColorPrep = function(aAnsi) {
	var jansi = JavaImporter(Packages.org.fusesource.jansi)
	var aString = "RRR"

	// Extract color patterns first to handle commas inside parentheses
	var colorPatterns = []
	var tempStr = aAnsi.replace(/(BG_RGB|FG_RGB|RGB|BG|FG)\([^)]*\)/gi, function(match) {
		colorPatterns.push(match)
		return "___COLOR_" + (colorPatterns.length - 1) + "___"
	})

	var nAnsi = []
	tempStr.split(",").forEach(r => {
		var _r = r.trim().toUpperCase()
		
		// Restore color patterns from placeholders
		_r = _r.replace(/___COLOR_(\d+)___/g, function(match, index) {
			return colorPatterns[parseInt(index)]
		})

		var _rLower = _r.toLowerCase()
		if (_rLower.startsWith("bg_rgb(")) {
			var bgRgb = _rLower.match(/bg_rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
			if (!isNull(bgRgb)) aString = "\033[48;2;" + bgRgb[1] + ";" + bgRgb[2] + ";" + bgRgb[3] + "m" + aString
		} else if (_rLower.startsWith("fg_rgb(")) {
			var fgRgb = _rLower.match(/fg_rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
			if (!isNull(fgRgb)) aString = "\033[38;2;" + fgRgb[1] + ";" + fgRgb[2] + ";" + fgRgb[3] + "m" + aString
		} else if (_rLower.startsWith("rgb(")) {
			var rgb = _rLower.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
			if (!isNull(rgb)) aString = "\033[38;2;" + rgb[1] + ";" + rgb[2] + ";" + rgb[3] + "m" + aString
		} else if (_rLower.startsWith("bg(")) {
			var bg = _rLower.match(/bg\((\d+)\)/)
			if (!isNull(bg)) aString = "\033[48;5;" + bg[1] + "m" + aString
		} else if (_rLower.startsWith("fg(")) {
			var fg = _rLower.match(/fg\((\d+)\)/)
			if (!isNull(fg)) aString = "\033[38;5;" + fg[1] + "m" + aString
		} else {
			nAnsi.push(_r)
		}
	})

	var o 
	if (nAnsi.length > 0) {
		o = String(jansi.Ansi.ansi().render("@|" + nAnsi.join(",").toLowerCase() + " " + aString + "|@"))
	} else {
		o = aString
	}

	return o.substring(0, o.indexOf("RRR"))
	//return new Function("s", "return \"" + o.replace("RRR", "\"+s+\"") + "\"")
}
/**
 * <odoc format="markdown">
 * <key>ansiColor(aAnsi, aString, force, noCache, noReset) : String</key>
 * <![CDATA[
 * Returns the ANSI codes together with `aString`, if determined that the current terminal can handle ANSI codes (overridden
 * by `force` = true), with the attributes defined in `aAnsi`. Please use with ansiStart() and ansiStop().
 * The optional `noReset` boolean flag will remove ansi reset as part of the string returned.
 * The attributes separated by commas can be:
 *
 * - `BLACK`, `RED`, `GREEN`, `YELLOW`, `BLUE`, `MAGENTA`, `CYAN`, `WHITE`
 * - `FG_BLACK`, `FG_RED`, `FG_GREEN`, `FG_YELLOW`, `FG_BLUE`, `FG_MAGENTA`, `FG_CYAN`, `FG_WHITE`
 * - `BG_BLACK`, `BG_RED`, `BG_GREEN`, `BG_YELLOW`, `BG_BLUE`, `BG_MAGENTA`, `BG_CYAN`, `BG_WHITE`
 * - `BOLD`, `FAINT`, `INTENSITY_BOLD`, `INTENSITY_FAINT`, `ITALIC`, `UNDERLINE`, `BLINK_SLOW`, `BLINK_FAST`, `BLINK_OFF`, `NEGATIVE_ON`, `NEGATIVE_OFF`, `CONCEAL_ON`, `CONCEAL_OFF`, `UNDERLINE_DOUBLE`, `UNDERLINE_OFF`
 * ]]>
 * </odoc>
 */
const ansiColor = function(aAnsi, aString, force, noCache, noReset) {
	if (!force && !__ansiColorFlag) return aString

	if (isUnDef(aAnsi)) aAnsi = ""
	else if (!isString(aAnsi)) throw "aAnsi is not a string"
	if (isUnDef(aString)) aString = ""
	else if (!isString(aString)) throw "aString is not a string"
	if (isUnDef(force)) force = false
	else if (!isBoolean(force)) throw "force is not boolean"
	if (isUnDef(noCache)) noCache = !__flags.ANSICOLOR_CACHE
	else if (!isBoolean(noCache)) throw "noCache is not boolean"

	var ansis = force || __conConsole
	
	if (ansis && aAnsi.length > 0) {
		if (noCache) return __ansiColorPrep(aAnsi) + aString + (noReset ? "" : __ansiColorCache["RESET"])
		if (isDef(__ansiColorCache[aAnsi])) return __ansiColorCache[aAnsi] + aString + (noReset ? "" : __ansiColorCache["RESET"])

		__ansiColorCache[aAnsi] = __ansiColorPrep(aAnsi)
		return __ansiColorCache[aAnsi] + aString + (noReset ? "" : __ansiColorCache["RESET"])
	} else {
		return aString;
	}
}

var __ansiColorFlag = String(java.lang.System.getProperty("os.name")).match(/Windows/) ? true : false;
var __ansiColorValue;
var openafOldTheme = false;

/**
 * <odoc>
 * <key>ansiWinTermCap() : boolean</key>
 * Determines in Windows if the current terminal has support for newer capabilities or not (e.g. cmd.exe)
 * </odoc>
 */
const ansiWinTermCap = function() {
	if (String(java.lang.System.getProperty("os.name")).match(/Windows/)) {
		if (isDef(__ansiColorValue)) return (__ansiColorValue > 3);

		var k32 = Packages.com.sun.jna.Native.loadLibrary("kernel32", Packages.com.sun.jna.platform.win32.Kernel32, com.sun.jna.win32.W32APIOptions.UNICODE_OPTIONS);
		var hout = k32.GetStdHandle(k32.STD_OUTPUT_HANDLE);
		var herr = k32.GetStdHandle(k32.STD_ERROR_HANDLE);
		var mode = new com.sun.jna.ptr.IntByReference();
		if (k32.GetConsoleMode(hout, mode)) {
			__ansiColorValue = mode.getValue();
			k32.SetConsoleMode(hout, 7); //15
			k32.SetConsoleMode(herr, 7); 
			if (__ansiColorValue <= 3) __bfprintFlag = false;
			return (__ansiColorValue > 3);
		} else {
			__bfprintFlag = false;
			return false;
		}
	} else {
		return true;
	}
}

/**
 * <odoc>
 * <key>ansiStart(force)</key>
 * Prepares to output ansi codes if the current terminal is capable off (unless force = true). Use with ansiColor() and ansiStop().
 * </odoc>
 */
const ansiStart = function(force) {
	if (__ansiColorFlag) {
		ansiWinTermCap();
		/*if (isUnDef(__ansiColorValue) && String(java.lang.System.getProperty("os.name")).match(/Windows/)) {
			var k32 = Packages.com.sun.jna.Native.loadLibrary("kernel32", Packages.com.sun.jna.platform.win32.Kernel32, com.sun.jna.win32.W32APIOptions.UNICODE_OPTIONS);
			var hout = k32.GetStdHandle(k32.STD_OUTPUT_HANDLE);
			var herr = k32.GetStdHandle(k32.STD_ERROR_HANDLE);
			var mode = new com.sun.jna.ptr.IntByReference();
			if (k32.GetConsoleMode(hout, mode)) {
				__ansiColorValue = mode.getValue();
				k32.SetConsoleMode(hout, 7); //15
				k32.SetConsoleMode(herr, 7); //
				__ansiColorFlag = true;
			}
		}*/
	} 
	if (!__initializeCon()) return false;
	var con = __con;
	var ansis = force || (__conAnsi && (java.lang.System.console() != null));
	var jansi = JavaImporter(Packages.org.fusesource.jansi);
	if (ansis) {
		java.lang.System.out.flush(); java.lang.System.err.flush();
		jansi.AnsiConsole.systemInstall();
	}
	//}
}

/**
 * <odoc>
 * <key>ansiStop(force)</key>
 * Disables the output of ansi codes if the current terminal is capable off (unless force = true). Use with ansiColor() and ansiStart().
 * </odoc>
 */
const ansiStop = function(force) {
	if (__ansiColorFlag) {
		if (isDef(__ansiColorValue) && String(java.lang.System.getProperty("os.name")).match(/Windows/)) {
			var k32 = Packages.com.sun.jna.Native.loadLibrary("kernel32", Packages.com.sun.jna.platform.win32.Kernel32, com.sun.jna.win32.W32APIOptions.UNICODE_OPTIONS);
			var hout = k32.GetStdHandle(k32.STD_OUTPUT_HANDLE);
			var herr = k32.GetStdHandle(k32.STD_ERROR_HANDLE);
			k32.SetConsoleMode(hout, __ansiColorValue);
			k32.SetConsoleMode(herr, __ansiColorValue);
		}
	} else {
		if (!__initializeCon()) return false;
		var con = __con;
		var ansis = force || (__conAnsi && (java.lang.System.console() != null));
		var jansi = JavaImporter(Packages.org.fusesource.jansi);
		if (ansis) {
			jansi.AnsiConsole.systemUninstall();
			java.lang.System.out.flush(); java.lang.System.err.flush();
		}
	}
}

/**
 * <odoc>
 * <key>ansiLength(aString) : Number</key>
 * Tries to return the aString length without any ansi control sequences.
 * </odoc>
 */

const ansiLength = function(aString, force, useVisibleLength) {
	_$(aString, "aString").isString().$_()
	useVisibleLength = _$(useVisibleLength, "useVisibleLength").isBoolean().default(__flags.VISIBLELENGTH)

	var ansis = force || (__conAnsi && (java.lang.System.console() != null))
	var s 
	if (ansis) {
		s = aString.replace(/\033\[[0-9;]*m/g, "")
	} else {
		s = aString
	}

	if (useVisibleLength)
		return Number(visibleLength(s))
	else
		return Number(s.length)
}

/**
 * Builds a JSON WeDo date type
 *
 * <blockquote><code>
 * wedoDate(2001, 12, 30, 15, 36, 25, 123);
 *
 * @param  {Number} year   The year
 * @param  {Number} month  The month
 * @param  {Number} day    The day
 * @param  {Number} hour   The hours
 * @param  {Number} minute The minutes
 * @param  {Number} second The seconds
 * @param  {Number} ms     The milliseconds
 * @return {JSON}        The WeDo Date type
 *
 * <odoc>
 * <key>wedoDate(year, month, day, hour, minute, second, ms) : Map</key>
 * Builds and returns a wedoDate JSON object given either a year, a month, a day, a hour, a minute, a
 * second and ms or a Date object.
 * </odoc>
 */
const wedoDate = function(year, month, day, hour, minute, second, ms) {
	if ((typeof year) == "number")
		return {"__wedo__type__": "date",
		"content"       : [year + "-" + month + "-" + day + "T" + hour + ":" + minute + ":" + second + "." + ms + "Z"]};

		if (Object.prototype.toString.call(year) == "[object Date]") {
			return {"__wedo__type__": "date",
				"content"       : [year]};
		}

		return {};
}

/**
 * <odoc>
 * <key>beautifier(anObject) : String</key>
 * Shortcut for the af.js2s function providing a human readable representation of the javascript object provided.
 * </odoc>
 */
const beautifier = function(aobj) {
	if (aobj instanceof java.lang.Object) aobj = String(aobj);
	return af.js2s(aobj);
}

/**
 * <odoc>
 * <key>stringify(anObject, replacer, space) : String</key>
 * Converts anObject into a string representation of the same. This is equivalent to the JSON.stringify function.
 * If space isn't defined a "  " (2 spaces) is assumed as the default value. Reverts to the beautifier function
 * if it isn't possible to apply stringify to the current object. 
 * To see more info on the remaining parameters please check https://developer.mozilla.org/en/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify
 * </odoc>
 */
const stringify = function(aobj, replacer, space) {
	if (aobj instanceof java.lang.Object) aobj = String(aobj);
	if (isUnDef(space)) space = "  ";
	if (isUnDef(replacer)) replacer = (k,v) => (v != null && typeof v.getClass === 'function' && Object.prototype.toString.call(v) === '[object JavaObject]' ? (String(v).startsWith("org.mozilla.javascript.UniqueTag") ? __ : String(v.toString()) ) : v)
	try {
		return JSON.stringify(aobj, replacer, space);
	} catch(e) {
		try {
			return beautifier(aobj);
		} catch(e1) {
			throw e;
		}
	}
}

/**
 * <odoc format="markdown">
 * <key>__colorFormat</key>
 * <![CDATA[
 * Global map with the ANSI color/style settings used when printing colored output (colorify, cprint*, printTable/printTree,
 * ask/askChoose/askChooseMultiple prompts and markdown rendering). Each color value is a comma-separated list of ansiColor
 * attributes (e.g. "BOLD,CYAN", "FG(12)", "RESET"). Entries can be changed at runtime to customize the theme:
 *
 * - key, number, string, boolean, date, default: colors used by colorify and tree/table values per data type.
 * - askPre, askQuestion, askChoose, askChooseFilter, askPos: colors used by ask, askChoose and askChooseMultiple.
 * - `askChooseChars`: characters used in choose prompts (chooseMultipleSelected, chooseMultipleUnselected, chooseUp, chooseDown, chooseLine).
 * - `table`: { lines, value, title, bandRow, format } colors for table output; the optional "format" (table, stable, ctable, btable or bstable)
 *   selects the default table renderer for `$output` when no global or explicit format is set.
 * - `tree`: { lines } color for tree connecting lines (other tree options are merged with `__flags.TREE`).
 * - `md`: colors used by `ow.format.withMD`: codeBlock {line, text, theme}, codeInline {text, surround}, heads {h1..h4}, line, link {text, url},
 *   bullets, list, task {open, done}, strike and note {line, text, theme}. Missing md entries are filled with defaults on first use.
 *   The optional `md.bg` (unset by default) sets a background for the whole markdown output, filling each line up to the line width. It accepts
 *   friendly names (white, lightgrey, grey, darkgrey, black, red, green, yellow, blue, magenta, cyan) or ansiColor attributes (e.g. "BG(236),WHITE").
 *
 * Example:
 *
 * ```javascript
 * __colorFormat.string = "GREEN"; __colorFormat.table.title = "BOLD,UNDERLINE"; __colorFormat.md.heads.h1 = "CYAN,BOLD"
 * __colorFormat.md.bg = "grey"
 * ```
 *
 * Built-in themes can be applied with `setColorFormat` (see `getColorFormatThemes` for the list). Setting `__flags.COLOR_THEME` (e.g. through `OAF_FLAGS`)
 * applies a theme at startup, before `.openaf_profile` is read; `__flags.COLOR_THEME_MDBG` opts in to the theme's `md.bg` background (true) or forces a markdown background color (string).
 * ]]>
 * </odoc>
 */
var __colorFormat = {
	//key: "BOLD,BLACK",
	key: "INTENSITY_BOLD",
	number: "GREEN",
	string: "CYAN",
	boolean: "RED",
	date: "MAGENTA",
	default: "YELLOW",
	askPre: "YELLOW,BOLD",
	askQuestion: "BOLD",
	askChoose: "BOLD,CYAN",
	askChooseFilter: "UNDERLINE",
	askPos: "BLUE",
	askChooseChars: {
		chooseMultipleSelected: "[x]",
		chooseMultipleUnselected: "[ ]",
		chooseUp: "^",
		chooseDown: "v",
		chooseLine: ">"
	},
	// Optional table.format: table, stable, ctable, btable or bstable.
	table: { lines: "RESET", value: "RESET", title: "BOLD", bandRow: "BOLD" },
	tree: { lines: "" },
	sideLineCustomThemes: {},
	md: {
		codeBlock: {
			line: "YELLOW,BOLD",
			text: "NEGATIVE_ON,ITALIC",
			theme: "openCurvedSpace"
		},
		heads: {
			h1: "WHITE,BOLD,UNDERLINE",
			h2: "BOLD,UNDERLINE",
			h3: "BOLD",
			h4: "UNDERLINE"
		},
		line: "FAINT",
		link: {
			text: "UNDERLINE",
			url: "FAINT"
		},
		bullets: "BOLD",
		list: "BOLD",
		note: {
			line: "FAINT",
			text: __,
			theme: "simpleLine"
		}
	}
};
var __colorFormatOrig = JSON.parse(JSON.stringify(__colorFormat));

/**
 * <odoc>
 * <key>getColorFormatThemes() : Array</key>
 * Returns the sorted list of built-in color theme names that can be used with `setColorFormat` or `__flags.COLOR_THEME`.
 * </odoc>
 */
const getColorFormatThemes = function() {
	loadCompiledLib("openaf_colorThemes_js")
	return Object.keys(__colorFormatThemes).sort()
};

/**
 * <odoc>
 * <key>setColorFormat(aTheme, withMdBg)</key>
 * Sets __colorFormat from a built-in color theme name (see `getColorFormatThemes`) or from a format map. The theme is always applied over the
 * original default __colorFormat so nothing is left over from a previously applied theme. The theme `md.bg` markdown background is only kept
 * if withMdBg is true; if withMdBg is a string it is used as the forced `md.bg` color (a friendly name like "grey" or ansiColor attributes like "BG(236),WHITE")
 * instead of the theme's one. It defaults to `__flags.COLOR_THEME_MDBG`. Throws an error if the theme name is not found.
 * </odoc>
 */
const setColorFormat = function(aTheme, withMdBg) {
	// Resolve md.bg option: boolean opt-in or a string forcing the markdown background
	if (isUnDef(withMdBg)) withMdBg = __flags.COLOR_THEME_MDBG
	if (!isBoolean(withMdBg) && !isString(withMdBg)) withMdBg = false

	var _fmt
	if (isMap(aTheme)) {
		_fmt = aTheme
	} else {
		_$(aTheme, "aTheme").isString().$_()
		loadCompiledLib("openaf_colorThemes_js")
		if (!Object.prototype.hasOwnProperty.call(__colorFormatThemes, aTheme)) throw "Color theme not found: " + aTheme
		_fmt = __colorFormatThemes[aTheme]
	}

	// Apply over a pristine copy
	var _new = merge(JSON.parse(JSON.stringify(__colorFormatOrig)), JSON.parse(JSON.stringify(_fmt)))
	if (isString(withMdBg) && withMdBg.trim().length > 0) {
		if (!isMap(_new.md)) _new.md = {}
		_new.md.bg = withMdBg.trim()
	} else if (withMdBg !== true && isMap(_new.md)) {
		delete _new.md.bg
	}
	__colorFormat = _new

	return __colorFormat
};
/**
 * <odoc>
 * <key>colorify(aObject) : String</key>
 * Tries to ANSI colorify a json aObject for use with cprint, cprintErr, cprintErrnl and cprintnl. Colors are defined in __colorFormat.
 * </odoc>
 */
const colorify = function(json, aOptions, spacing) {
	if (isUnDef(aOptions)) aOptions = {}
	else if (!isMap(aOptions)) throw "options is not a map"
	var _ac = c => c + (isDef(aOptions.bgcolor) ? (c.trim().length > 0 ? "," : "") + aOptions.bgcolor : "")

	if (typeof json == 'string' || null == json) {
		return json
	}

	if (__flags.ALTERNATIVES.colorify) {
		if (isUnDef(aOptions.spacing)) aOptions.spacing = 2
		else if (!isNumber(aOptions.spacing)) throw "options.spacing is not a number"
		if (isUnDef(spacing)) spacing = aOptions.spacing
		else if (!isNumber(spacing)) throw "spacing is not a number"
		var _sl
		if (isUnDef(aOptions.simple)) _sl = false
		else if (!isBoolean(aOptions.simple)) throw "options simple is not boolean"
		else _sl = aOptions.simple

		// Per-frame invariants (don't depend on the key/value being processed)
		var _acEmpty = _ac("")
		var _acKey = _ac(__colorFormat.key)
		var _acNumber = _ac(__colorFormat.number)
		var _acBoolean = _ac(__colorFormat.boolean)
		var _acString = _ac(__colorFormat.string)
		var _acDate = _ac(__colorFormat.date)
		var _acDefault = _ac(__colorFormat.default)

		var _cl = (value, _t) => {
			switch(_t) {
			case "number"   : return ansiColor(_acNumber, String(value))
			case "boolean"  : return ansiColor(_acBoolean, String(value))
			case "string"   : return ansiColor(_acString, '"' + value + '"')
			case "date"     : return ansiColor(_acDate, value.toISOString())
			case "undefined": return ansiColor(_acDefault, "undefined")
			case "null"     : return ansiColor(_acDefault, "null")
			default         : return ansiColor(_acDefault, String(value))
			}
		}

		var ks = Object.keys(json)
		var ksl = ks.length
		var pdt = descType(json)
		var psp = ansiColor(_acEmpty, repeat(spacing - aOptions.spacing, " "))
		var sp = ansiColor(_acEmpty, repeat(spacing, " "))

		if (ksl == 0) {
			if (pdt == "array") return ansiColor(_acEmpty, "[]")
			if (pdt == "object" || pdt == "map") return ansiColor(_acEmpty, "{}")
		}
		if (pdt != "object" && pdt != "map" && pdt != "array") return _cl(json, pdt)

		// More per-frame invariants for the key wrapper/separators (pdt/_sl fixed for this frame)
		var _quoteOpenTok = ansiColor(_acEmpty, (_sl ? '' : '"'))
		var _quoteCloseTok = _sl ? '' : ansiColor(_acEmpty, '"')
		var _colonTok = ansiColor(_acEmpty, ': ')
		var _commaNLTok = ansiColor(_acEmpty, ",\n")
		var _emptyTok = ansiColor(_acEmpty, (pdt == "array" ? "[]" : "{}"))

		var parts = new Array(ksl)
		for (var i = 0; i < ksl; i++) {
			var key = ks[i]
			try {
				var value = json[key]
				var _t = descType(value)
				var _keyp = sp + (pdt == "map" ? (_quoteOpenTok + ansiColor(_acKey, key) + _quoteCloseTok + _colonTok) : "")
				var _keys = ((i+1) < ksl ? _commaNLTok : "\n")
				if (_t != "object" && _t != "map" && _t != "array") {
					parts[i] = _keyp + _cl(value, _t) + _keys
				} else {
					if (Object.keys(value).length == 0) parts[i] = _keyp + _emptyTok + _keys
					else parts[i] = _keyp + colorify(value, aOptions, spacing + aOptions.spacing) + _keys
				}
			} catch (e) {
				printErr(e)
				parts[i] = ""
			}
		}

		return ansiColor(_acEmpty, pdt == "map" ? "{\n" : "[\n") + parts.join("") + psp + ansiColor(_acEmpty, (pdt == "map" ? "}" : "]"))
	} else {
		if (typeof json != 'string') {
			json = stringify(json, __, 2)
		}

		var _r = String(json).replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
			var cls = 'number';
			if (/^"/.test(match)) {
				if (/:$/.test(match)) {
					cls = 'key';
				} else {
					cls = 'string';
				}
			} else if (/true|false/.test(match)) {
				cls = 'boolean';
			} else if (/null/.test(match)) {
				cls = 'null';
			}
			var res = ""; 
			switch(cls) {
			case "key"    : 
			   if (isDef(__colorFormat) && isDef(__colorFormat.key)) res = ansiColor(_ac(__colorFormat.key), match); else res = match; break;
			case "number" : 
			   if (isDef(__colorFormat) && isDef(__colorFormat.number)) res = ansiColor(_ac(__colorFormat.number), match); else res = match; break;
			case "string" : 
			   if (isDef(__colorFormat) && isDef(__colorFormat.string)) res = ansiColor(_ac(__colorFormat.string), match); else res = match; break;
			case "boolean": 
			   if (isDef(__colorFormat) && isDef(__colorFormat.boolean)) res = ansiColor(_ac(__colorFormat.boolean), match); else res = match; break;
			default: 
			   if (isDef(__colorFormat) && isDef(__colorFormat.default)) res = ansiColor(_ac(__colorFormat.default), match); else res = match;
			}
			return res;
		})
	
		return (isDef(aOptions.bgcolor) ? _r.replace(/\u001b\[m([ ,\{\}\[\]]+)/g, ansiColor(_ac("RESET"), "$1")) : _r)
	}
}

__JSONformat = {
  unsafe: true
};
/**
 * <odoc>
 * <key>jsonParse(aString, alternative, unsafe, ignoreNonJson) : Map</key>
 * Shorcut for the native JSON.parse that returns an empty map if aString is not defined, empty or unparsable.
 * </odoc>
 */
const jsonParse = function(astring, alternative, unsafe, ignoreNonJson) {
	if (isDef(astring) && String(astring).length > 0) {
		if (ignoreNonJson && isString(astring)) {
			let startIndex, endIndex
			let startIndexA = astring.indexOf("[")
			let endIndexA   = astring.lastIndexOf("]")
			let startIndexM = astring.indexOf("{")
			let endIndexM   = astring.lastIndexOf("}")
			// No map but array exists
			if (startIndexM < 0 && endIndexM < 0 && startIndexA > -1 && endIndexA > -1) {
				startIndex = startIndexA
				endIndex   = endIndexA
			}
			// Map exists and array exists
			if (startIndexM > -1 && endIndexM > -1 && startIndexA > -1 && endIndexA > -1) {
				startIndex = startIndexA < startIndexM ? startIndexA : startIndexM
				endIndex   = startIndexA < startIndexM ? endIndexA : endIndexM
			}
			// Map exists but array doesn't
			if (startIndexM > -1 && endIndexM > -1 && startIndexA < 0 && endIndexA < 0) {
				startIndex = startIndexM
				endIndex   = endIndexM
			}

			if (startIndex >= 0 && endIndex >= 0 && startIndex < endIndex) {
				astring = astring.substring(startIndex)
				astring = astring.substring(0, (endIndex - startIndex) + 1)
			}
		}
		try {
			var a;
			if (_$(alternative).default(__flags.ALTERNATIVES.jsonParse)) {
				a = af.jsonParse(astring, true);
			} else {
				a = JSON.parse(astring);
			}
			if (__JSONformat.unsafe && unsafe) {
				traverse(a, (aK, aV, aP, aO) => { if (isString(aV) && aV.startsWith("!!js/eval ")) aO[aK] = eval(aV.slice(10)); });
			}
			return a;
		} catch(e) {
			return astring;
		}
	} else {
		return {};
	}
}

/**
 * <odoc format="markdown">
 * <key>templify(aTemplateString, someData) : String</key>
 * <![CDATA[
 * Using Handlebars and the functionality provided in `ow.template`, will use the `aTemplateString` as a Handlebars template
 * and return the parsed output. Optionally you can provide `someData` as data for the Handlebars template
 * otherwise the current scope will be used.
 *
 * Example:
 *
 * ```javascript
 * var someText = "Hello World!";
 * var retText = templify("Hi, {{someText}}"); // Hi, Hello World!
 * ```
 * ]]>
 * </odoc>
 */
const templify = function(aTemplateString, someData) {
	someData = (isUnDef(someData)) ? this : someData
	if (isUnDef(ow.template)) { ow.loadTemplate(); ow.template.addOpenAFHelpers() }
	if (isUnDef(aTemplateString) || aTemplateString == "") return ""
	return String(ow.template.parse(String(aTemplateString), someData))
}

const $t = templify

/**
 * <odoc>
 * <key>sleep(millis, shouldCheck)</key>
 * Shortcut for af.sleep function. Will pause execution for a given period of time expressed in milliseconds.
 * If shouldCheck is true it will enforce checking if the time has really passed or not.
 * </odoc>
 */
const sleep = function(millis, shouldCheck, alternative) {
	var ini = now();
	if (alternative) {
		af.sleep(millis);
	} else {
		java.util.concurrent.TimeUnit.MILLISECONDS.sleep(millis);			
	}
	if (shouldCheck) {
		// Something went wrong.
		while((now() - ini) < millis) {
			if ((millis - (now() - ini)) > 0) 
				java.util.concurrent.TimeUnit.MILLISECONDS.sleep(millis - (now() - ini));
		}
	}
}

/**
 * <odoc>
 * <key>genUUID(useSecureRandom) : String</key>
 * Generates and returns an UUID using a javascript algorithm (if needed you can refer to the 
 * AF operation AF.KeyGenerator.GenerateUUID).
 * </odoc>
 */
const genUUID = function(useSecureRandom) {
	if (useSecureRandom || __flags.USE_JAVA_GENUUID) 
		return String(java.util.UUID.randomUUID())
	else {
		// Internal generate UUID
		function s4() {
			return Math.floor((1 + Math.random()) * 0x10000)
			.toString(16)
			.substring(1)
		};
		return s4() + s4() + '-' + s4() + '-' + s4() + '-' +
		s4() + '-' + s4() + s4() + s4()
	}
}

/**
 * <odoc>
 * <key>toCSV(anArray) : CSV</key>
 * Converts a given javascript anArray into a CSV object instance.
 * </odoc>
 */
const toCSV = function(anArray) {
	var csv = new CSV();
	csv.toCsv(anArray);
	return csv;
}

var __logStatus;
if (isUnDef(__logStatus)) __logStatus = false;
var __logFormat = {
	dateFormat: "yyyy-MM-dd HH:mm:ss.SSS",
	separator : " | ",
	indent    : "",
	async     : true,
	asyncLevel: 3,
	profile   : false,
	format    : "default"
};
var __logPromise;

const __initializeLogPromise = function() {
	if (__logFormat.async) {
		if (isUnDef(__logPromise)) {
			__logPromise = $do(() => {}).catch((e) => {});
			addOnOpenAFShutdown(() => {
				$doWait(__logPromise, 5000);
			});
			return true;
		} else {
			if (__logPromise.executors.size() > __logPromise.asyncLevel) {
				$doWait(__logPromise);
			}
			return false;
		}
	}
}

/**
 * <odoc>
 * <key>logFlush(aTimeout)</key>
 * Will wait for the current log promise to finish. Optionally you can provide aTimeout in milliseconds.
 * </odoc>
 */
function logFlush(aTimeout) {
	aTimeout = _$(aTimeout, "timeout").isNumber().default(__)
	$doWait(__logPromise, aTimeout)
}

/**
 * <odoc format="markdown">
 * <key>setLog(aMap)</key>
 * <![CDATA[
 * Sets the current log output settings:
 *
 * - `off` (boolean) Turns off output to stdout/stderr
 * - `offInfo` (boolean) Turns off output of INFO
 * - `offError` (boolean) Turns off output of ERROR
 * - `offWarn` (boolean) Turns off output of WARN
 * - `dateFormat` (string) `ow.format.fromDate` format for date
 * - `dateTZ` (string) Time zone to use with `ow.format.fromDate`
 * - `separator` (string) String to use as separator
 * - `async` (boolean) Run in async mode
 * - `profile` (boolean) Gathers memory and system load stats
 * - `format` (string) Sets the format to output logs (e.g. json, slon, human)
 * ]]>
 * </odoc>
 */
const setLog = function(aMap) {
	__logFormat = merge(__logFormat, aMap);
}

/**
 * <odoc>
 * <key>startLog(externalLogging, hkItems)</key>
 * Starts collecting log messages logged with log* functions. See stopLog() and dumpLog().
 * You can also specify externalLogging, a custom channel subscribe function and a different number
 * of hkItems (housekeeping items) from the default 100 (if -1 it won't delete items).
 * </odoc>
 */
const startLog = function(externalLogging, hkItems) {
	hkItems = _$(hkItems, "hkItems").isNumber().default(100);
	$ch("__log").create(true, "simple");
	if (hkItems > -1 && isUnDef(__logFormat.hk)) __logFormat.hk = $ch("__log").subscribe(ow.ch.utils.getHousekeepSubscriber("__log", hkItems));
	__logStatus = true;
	global.__logQueue = [];
	if (isDef(externalLogging) && isFunction(externalLogging)) {
		addOnOpenAFShutdown(function() {
			stopLog();
		});
		return $ch("__log").subscribe(externalLogging);
	}
}

/**
 * <odoc>
 * <key>getChLog() : Channel</key>
 * Returns the current log dump channel.
 * </odoc>
 */
const getChLog = function() {
	if (__logStatus) 
		return $ch("__log");
	else
		return undefined;
}

/**
 * <odoc>
 * <key>dumpLog() : Array</key>
 * Returns an array with collected log messages. Each entry has: d - timestamp; t - type; m - message.
 * </odoc>
 */
const dumpLog = function() {
	return $ch("__log").getAll();
}

/**
 * <odoc>
 * <key>stopLog()</key>
 * Will stop collecting log messages and will reset everything. User dumpLog() before stopping if you intend
 * to keep the recorded log messages.
 * </odoc>
 */
const stopLog = function() {
	__logStatus = false;
	/*if (isDef(global.__logQueue) && global.__logQueue > 0) {
		var it = now();
		while((now() - it < 3000) && global.__logQueue > 0) {
			$ch("__log").waitForJobs();
		}
		delete global.__logQueue;
	}*/
	//sleep(100);
	$ch("__log").waitForJobs(-1);
	$ch("__log").destroy();
	__logFormat.hk = __
}

/**
 * <odoc>
 * <key>log(msg, formatOptions)</key>
 * Outputs to the current stdout a line composed of the current date, indication of INFO and the provided msg.
 * Optionally you can provide a formatOptions map for overriding the defaults from setLog.
 * Note: you can use startLog, stopLog and dumpLog to keep an internal record of theses messages.
 * </odoc>
 */
const log = function(msg, formatOptions) {
	if (ow.instrumentation && ow.instrumentation.isEnabled("logs")) { try { ow.instrumentation.log("INFO", msg); } catch(__telemetryError) {} }
	var data = (new Date()).toJSON(), nw = nowNano(), k, v;
	__clogInfo.inc();
	if (isDef(__logFormat)) formatOptions = merge(__logFormat, formatOptions);
	if (__logStatus) {
		var f = () => {
			k = { n: nw, t: "INFO" };
			v = { n: nw, d: data, t: "INFO", m: msg };
			if (isDef(formatOptions) && formatOptions.profile) {
				v.freeMem = Number(java.lang.Runtime.getRuntime().freeMemory());
				v.totalMem = Number(java.lang.Runtime.getRuntime().totalMemory());
				v.systemLoad = getCPULoad();
			}
			$ch("__log").set(k, v);
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw + "S");
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=> {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			});
		} else 
			f();
	}
	var go = (isDef(formatOptions) && (formatOptions.off || formatOptions.offInfo)) ? false : true;
	if (go) {
		if (isUnDef(__conStatus)) __initializeCon();
		var f = () => {
			formatOptions = _$(formatOptions).isMap().default({});
			formatOptions.format = _$(formatOptions.format).isString().default("default");
			switch(formatOptions.format) {
			case "json":
				sprint({ "@timestamp": new Date(data), level: "INFO", message: msg }, "");
				break;
			case "slon":
				print(af.toSLON({ "@timestamp": new Date(data), level: "INFO", message: msg }));
				break;
			default:
				var sep = (isDef(formatOptions) && (isDef(formatOptions.separator))) ? formatOptions.separator : " | ";
				var ind = (isDef(formatOptions) && (isDef(formatOptions.indent))) ? formatOptions.indent : "";
				ansiStart();
				data = (isDef(formatOptions) && isDef(formatOptions.dateFormat)) ? ow.loadFormat().fromDate(new Date(data), formatOptions.dateFormat, formatOptions.dateTZ) : data;
				print(ind + ansiColor("BOLD", data) + sep + "INFO" + sep + msg);
				ansiStop();
			}
			return 1;
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw + "S");
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=>{
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			});
		} else 
			f();
	}
}

/**
 * <odoc>
 * <key>tlog(msg, someData, formatOptions)</key>
 * Outputs to the current stdout a line composed of the current date, indication of INFO and the provided msg using the templify function.
 * Optionally you can provide also someData and you can provide a formatOptions map for overriding the defaults from setLog.
 * Note: you can use startLog, stopLog and dumpLog to keep an internal record of theses messages.
 * </odoc>
 */
const tlog = function(msg, someData, formatOptions) {
	log(templify(msg, someData), formatOptions);
}

/**
 * <odoc>
 * <key>lognl(msg, formatOptions)</key>
 * Outputs to the current stdout, without a new line, a sentence composed of the current date, indication of INFO and the provided msg.
 * Optionally you can provide a formatOptions map for overriding the defaults from setLog.
 * Note: you can use startLog, stopLog and dumpLog to keep an internal record of theses messages.
 * </odoc>
 */
const lognl = function(msg, formatOptions) {
	if (ow.instrumentation && ow.instrumentation.isEnabled("logs")) { try { ow.instrumentation.log("INFO", msg); } catch(__telemetryError) {} }
	var data = (new Date()).toJSON(), nw = nowNano(), k, v;
	__clogInfo.inc();
	if (isDef(__logFormat)) formatOptions = merge(__logFormat, formatOptions);
	if (__logStatus) {
		var f = () => {
			k = { n: nw, t: "INFO" };
			v = { n: nw, d: data, t: "INFO", m: msg };
			if (isDef(formatOptions) && formatOptions.profile) {
				v.freeMem = Number(java.lang.Runtime.getRuntime().freeMemory());
				v.totalMem = Number(java.lang.Runtime.getRuntime().totalMemory());
				v.systemLoad = getCPULoad();
			}
			$ch("__log").set(k, v);
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw + "S");
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=>{
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			});
		} else 
			f();
	}
	var go = (isDef(formatOptions) && (formatOptions.off || formatOptions.offInfo)) ? false : true;
	if (go) {
		if (isUnDef(__conStatus)) __initializeCon();
		var f = () => {
			formatOptions = _$(formatOptions).isMap().default({});
			formatOptions.format = _$(formatOptions.format).isString().default("default");
			switch(formatOptions.format) {
			case "json":
				sprintnl({ "@timestamp": new Date(data), level: "INFO", message: msg }, "");
				break;
			case "slon":
				printnl(af.toSLON({ "@timestamp": new Date(data), level: "INFO", message: msg }));
				break;
			default:
				var sep = (isDef(formatOptions) && (isDef(formatOptions.separator))) ? formatOptions.separator : " | ";
				var ind = (isDef(formatOptions) && (isDef(formatOptions.indent))) ? formatOptions.indent : "";
				ansiStart();
				data = (isDef(formatOptions) && isDef(formatOptions.dateFormat)) ? ow.loadFormat().fromDate(new Date(data), formatOptions.dateFormat, formatOptions.dateTZ) : data;
				printnl(ind + ansiColor("BOLD", data) + sep + "INFO" + sep + msg);
				ansiStop();
			}

			return 1;
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw + "S");
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=>{
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			});
		} else 
			f();	
		
	}
}

/**
 * <odoc>
 * <key>tlognl(msg, someData, formatOptions)</key>
 * Outputs to the current stdout, without a new line, a sentence composed of the current date, indication of INFO and the provided msg using the templify function.
 * Optionally you can provide a formatOptions map for overriding the defaults from setLog.
 * Optinionally you can provide also someData.
 * </odoc>
 */
const tlognl = function(msg, someData, formatOptions) {
	lognl(templify(msg, someData), formatOptions);
}

/**
 * <odoc>
 * <key>logErr(msg, formatOptions)</key>
 * Outputs to the current stderr a line composed of the current date, indication of ERROR and the provided msg.
 * Optionally you can provide a formatOptions map for overriding the defaults from setLog.
 * Note: you can use startLog, stopLog and dumpLog to keep an internal record of theses messages.
 * </odoc>
 */
const logErr = function(msg, formatOptions) {
	if (ow.instrumentation && ow.instrumentation.isEnabled("logs")) { try { ow.instrumentation.log("ERROR", msg); } catch(__telemetryError) {} }
	var data = (new Date()).toJSON(), nw = nowNano(), k, v;
	__clogErr.inc();
	if (isDef(__logFormat)) formatOptions = merge(__logFormat, formatOptions);
	if (__logStatus) {
		var f = () => {
			k = { n: nw, t: "ERROR" };
			v = { n: nw, d: data, t: "ERROR", m: msg };
			if (isDef(formatOptions) && formatOptions.profile) {
				v.freeMem = Number(java.lang.Runtime.getRuntime().freeMemory());
				v.totalMem = Number(java.lang.Runtime.getRuntime().totalMemory());
				v.systemLoad = getCPULoad();
			}
			$ch("__log").set(k, v);
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw);
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=>{
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw));
			});
		} else 
			f();
	}
	var go = (isDef(formatOptions) && (formatOptions.off || formatOptions.offError)) ? false : true;
	if (go) {
		if (isUnDef(__conStatus)) __initializeCon();
		var f = () => {
			formatOptions = _$(formatOptions).isMap().default({});
			formatOptions.format = _$(formatOptions.format).isString().default("default");
			switch(formatOptions.format) {
			case "json":
				sprintErr({ "@timestamp": new Date(data), level: "ERROR", message: msg }, "");
				break;
			case "slon":
				printErr(af.toSLON({ "@timestamp": new Date(data), level: "ERROR", message: msg }));
				break;
			default:
				var sep = (isDef(formatOptions) && (isDef(formatOptions.separator))) ? formatOptions.separator : " | ";
				var ind = (isDef(formatOptions) && (isDef(formatOptions.indent))) ? formatOptions.indent : "";
				ansiStart();
				data = (isDef(formatOptions) && isDef(formatOptions.dateFormat)) ? ow.loadFormat().fromDate(new Date(data), formatOptions.dateFormat, formatOptions.dateTZ) : data;
				printErr(ind + ansiColor("BOLD", data) + sep + ansiColor("red", "ERROR") + sep + msg);
				ansiStop();
			}

			return 1;
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw + "S");
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=>{
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			});
		} else 
			f();		

	}	
}

/**
 * <odoc>
 * <key>logWarn(msg, formatOptions)</key>
 * Outputs to the current warning in a line composed of the current date, indication of WARN and the provided msg.
 * Optionally you can provide a formatOptions map for overriding the defaults from setLog.
 * Note: you can use startLog, stopLog and dumpLog to keep an internal record of theses messages.
 * </odoc>
 */
const logWarn = function(msg, formatOptions) {
	if (ow.instrumentation && ow.instrumentation.isEnabled("logs")) { try { ow.instrumentation.log("WARN", msg); } catch(__telemetryError) {} }
	var data = (new Date()).toJSON(), nw = nowNano(), k, v;
	__clogWarn.inc();
	if (isDef(__logFormat)) formatOptions = merge(__logFormat, formatOptions);
	if (__logStatus) {
		var f = () => {
			k = { n: nw, t: "WARN" };
			v = { n: nw, d: data, t: "WARN", m: msg };
			if (isDef(formatOptions) && formatOptions.profile) {
				v.freeMem = Number(java.lang.Runtime.getRuntime().freeMemory());
				v.totalMem = Number(java.lang.Runtime.getRuntime().totalMemory());
				v.systemLoad = getCPULoad();
			}
			$ch("__log").set(k, v);
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw);
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=>{
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw));
			});
		} else 
			f();
	}
	var go = (isDef(formatOptions) && (formatOptions.off || formatOptions.offWarn)) ? false : true;
	if (go) {
		if (isUnDef(__conStatus)) __initializeCon();
		var f = () => {
			formatOptions = _$(formatOptions).isMap().default({});
			formatOptions.format = _$(formatOptions.format).isString().default("default");
			switch(formatOptions.format) {
			case "json":
				sprint({ "@timestamp": new Date(data), level: "WARN", message: msg }, "");
				break;
			case "slon":
				print(af.toSLON({ "@timestamp": new Date(data), level: "WARN", message: msg }));
				break;
			default:
				var sep = (isDef(formatOptions) && (isDef(formatOptions.separator))) ? formatOptions.separator : " | ";
				var ind = (isDef(formatOptions) && (isDef(formatOptions.indent))) ? formatOptions.indent : "";
				ansiStart();
				data = (isDef(formatOptions) && isDef(formatOptions.dateFormat)) ? ow.loadFormat().fromDate(new Date(data), formatOptions.dateFormat, formatOptions.dateTZ) : data;
				print(ind + ansiColor("BOLD", data) + sep + ansiColor("yellow", "WARN") + sep + msg);
				ansiStop();
			}
			return 1;
		};
		if (isDef(formatOptions) && formatOptions.async) {
			if (isDef(global.__logQueue)) global.__logQueue.push(nw + "S");
			__initializeLogPromise();
			__logPromise = __logPromise.then(f, ()=>{
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			}).then(() => {
				if (isDef(global.__logQueue)) deleteFromArray(global.__logQueue, global.__logQueue.indexOf(nw + "S"));
			});
		} else 
			f();		
	}		
}

/**
 * <odoc>
 * <key>tlogErr(msg, someData, formatOptions)</key>
 * Outputs to the current stderr a line composed of the current date, indication of ERROR and the provided msg using the templify function.
 * Optionally you can provide a formatOptions map for overriding the defaults from setLog. 
 * Optinionally you can provide also someData.
 * </odoc>
 */
const tlogErr = function(msg, someData, formatOptions) {
	logErr(templify(msg, someData), formatOptions);
}

/**
 * <odoc>
 * <key>tlogWarn(msg, someData, formatOptions)</key>
 * Outputs to the current warning in a line composed of the current date, indication of WARN and the provided msg using the templify function.
 * Optionally you can provide a formatOptions map for overriding the defaults from setLog. 
 * Optinionally you can provide also someData.
 * </odoc>
 */
const tlogWarn = function(msg, someData, formatOptions) {
	logWarn(templify(msg, someData), formatOptions);
}

/**
 * <odoc>
 * <key>isJavaException(aObject) : boolean</key>
 * Determines if aObject is a java exception object or a javascript exception with an embeeded java exception.
 * </odoc>
 */
const isJavaException = function(aObj) {
	if (isObject(aObj)) {
		if (isJavaObject(aObj)) {
			return aObj instanceof java.lang.Exception;
		}
		if (isDef(aObj.javaException) && isJavaObject(aObj.javaException)) {
			return aObj.javaException instanceof java.lang.Exception;
		}
	}
	return false;
}

/**
 * <odoc>
 * <key>getJavaStackTrace(anException) : Array</key>
 * Given a javascript anException, if it's a wrapped or directly a java exception it will try to obtain the corresponding stack
 * trace information in the form of an array.
 * </odoc>
 */
const getJavaStackTrace = function(anException) {
	if (isJavaException(anException)) {
		var ar = [], res = [];
		if (isDef(anException.javaException))
			ar = af.fromJavaArray(anException.javaException.getStackTrace());
		else
			ar = af.fromJavaArray(anException.getStackTrace());

		ar.forEach(r => {
			res.push({
				moduleName: r.getModuleName(),
				moduleVersion: r.getModuleVersion(),
				qclassLoaderName: r.getClassLoaderName(),
				className: r.getClassName(),
				methodName: r.getMethodName(),
				lineNumber: r.getLineNumber(),
				fileName: r.getFileName(),
				nativeMethod: r.isNativeMethod()
			});
		});

		return res;
	} else {
		return anException;
	}
}

/**
 * <odoc>
 * <key>repeat(nTimes, aStr) : String</key>
 * Will build a string composed of aStr repeated nTimes.
 * </odoc>
 */
const repeat = (nTimes, aStr) => aStr.repeat(nTimes)

/**
 * <odoc>
 * <key>now() : Number</key>
 * Will return the current system time in milliseconds.
 * </odoc>
 */
const now = function() {
	return Number(java.lang.System.currentTimeMillis());
}

/**
 * <odoc>
 * <key>nowE() : Number</key>
 * Returns the current epoch time in seconds.
 * </odoc>
 */
const nowE = function() {
	return Number(java.time.Instant.now().getEpochSecond())
}

/**
 * <odoc>
 * <key>nowNanoE() : Number</key>
 * Returns the current epoch time in nanoseconds.
 * </odoc>
 */
const nowNanoE = function() {
	var t = java.time.Instant.now()
	return $f("%.0f%09.0f", t.getEpochSecond(), t.getNano())
}

/**
 * <odoc>
 * <key>nowUTC() : Number</key>
 * Will return the current system time in milliseconds.
 * </odoc>
 */
const nowUTC = function() {
	return Number(java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC")).getTimeInMillis());
}

/**
 * <odoc>
 * <key>nowTZ() : Number</key>
 * Returns the same as now() but adjusted with the local timezone offset.
 * </odoc>
 */
const nowTZ = function() {
	return now() - Number(new Date().getTimezoneOffset() * 1000)
}

/**
 * <odoc>
 * <key>nowNano() : Number</key>
 * Will return the current system time in nanoseconds.
 * </odoc>
 */
const nowNano = function() {
	return Number(java.lang.System.nanoTime());
}

/**
 * <odoc>
 * <key>md2(anObject) : String</key>
 * Will return of the MD2 in hexadecimal format for a given anObject.\
 * For files you can provide a file stream: var s = io.readFileStream(getOpenAFJar()); md2(s); s.close()
 * </odoc>
 */
const md2 = function(obj) {
	var DigestUtils = org.apache.commons.codec.digest.DigestUtils;
	return DigestUtils.md2Hex(obj) + "";
}


/**
 * <odoc>
 * <key>md5(anObject) : String</key>
 * Will return of the MD5 in hexadecimal format for a given anObject.\
 * For files you can provide a file stream: var s = io.readFileStream(getOpenAFJar()); md5(s); s.close()
 * </odoc>
 */
const md5 = function(obj) {
	var DigestUtils = org.apache.commons.codec.digest.DigestUtils;
	return DigestUtils.md5Hex(obj) + "";
}

/**
 * <odoc>
 * <key>sha1(anObject) : String</key>
 * Will return of the SHA-1 in hexadecimal format for a given anObject.\
 * For files you can provide a file stream: var s = io.readFileStream(getOpenAFJar()); sha1(s); s.close()
 * </odoc>
 */
const sha1 = function(obj) {
	var DigestUtils = org.apache.commons.codec.digest.DigestUtils;
	return DigestUtils.sha1Hex(obj) + "";
}

/**
 * <odoc>
 * <key>sha256(anObject) : String</key>
 * Will return of the SHA-256 in hexadecimal format for a given anObject.\
 * For files you can provide a file stream: var s = io.readFileStream(getOpenAFJar()); sha256(s); s.close()
 * </odoc>
 */
const sha256 = function(obj) {
	var DigestUtils = org.apache.commons.codec.digest.DigestUtils;
	return DigestUtils.sha256Hex(obj) + "";
}

/**
 * <odoc>
 * <key>sha384(anObject) : String</key>
 * Will return of the SHA-384 in hexadecimal format for a given anObject.\
 * For files you can provide a file stream: var s = io.readFileStream(getOpenAFJar()); sha384(s); s.close()
 * </odoc>
 */
const sha384 = function(obj) {
	var DigestUtils = org.apache.commons.codec.digest.DigestUtils;
	return DigestUtils.sha384Hex(obj) + "";
}

/**
 * <odoc>
 * <key>sha512(anObject) : String</key>
 * Will return of the SHA-512 in hexadecimal format for a given anObject.\
 * For files you can provide a file stream: var s = io.readFileStream(getOpenAFJar()); sha512(s); s.close()
 * </odoc>
 */
const sha512 = function(obj) {
	var DigestUtils = org.apache.commons.codec.digest.DigestUtils;
	return DigestUtils.sha512Hex(obj) + "";
}

/**
 * <odoc>
 * <key>hmacSHA256(data, key, toHex) : ArrayOfBytes</key>
 * Given data and a key will calculate the hash-based message authentication code (HMAC) using the SHA256 hash
 * function. Optionally if toHex = true the output will be converted to hexadecimal lower case.
 * </odoc>
 */
const hmacSHA256 = function(data, key, toHex, alg) {
	var alg = _$(alg).default("HmacSHA256");
	if (isString(key)) key = (new java.lang.String(key)).getBytes("UTF-8");
	var mac = javax.crypto.Mac.getInstance(alg);
	mac.init(new javax.crypto.spec.SecretKeySpec(key, alg));
	var res = mac.doFinal(new java.lang.String(data).getBytes("UTF-8"));
	if (toHex) {
		ow.loadFormat();
		res = ow.format.string.toHex(res, "").toLowerCase();
	}
	return res;
}

/**
 * <odoc>
 * <key>hmacSHA512(data, key, toHex) : ArrayOfBytes</key>
 * Given data and a key will calculate the hash-based message authentication code (HMAC) using the SHA512 hash
 * function. Optionally if toHex = true the output will be converted to hexadecimal lower case.
 * </odoc>
 */
const hmacSHA512 = function(data, key, toHex) {
	return hmacSHA256(data, key, toHex, "HmacSHA512");
}

/**
 * <odoc>
 * <key>hmacSHA384(data, key, toHex) : ArrayOfBytes</key>
 * Given data and a key will calculate the hash-based message authentication code (HMAC) using the SHA384 hash
 * function. Optionally if toHex = true the output will be converted to hexadecimal lower case.
 * </odoc>
 */
const hmacSHA384 = function(data, key, toHex) {
	return hmacSHA256(data, key, toHex, "HmacSHA384");
}

/**
 * <odoc>
 * <key>hmacSHA1(data, key, toHex) : ArrayOfBytes</key>
 * Given data and a key will calculate the hash-based message authentication code (HMAC) using the SHA1 hash
 * function. Optionally if toHex = true the output will be converted to hexadecimal lower case.
 * </odoc>
 */
const hmacSHA1 = function(data, key, toHex) {
	return hmacSHA256(data, key, toHex, "HmacSHA1")
}

/**
 * <odoc>
 * <key>bcrypt(aText, aVerifyHash, hashingRounds) : String/boolean</key>
 * If aText is provided it will return the resulting string of applying the bcrypt hash to aText. Optionally the bcrypt hashingRounds (between 4 and 
 * 31, default 10) can be provided (note: the more rounds, the more slower and secure).
 * If aVerifyHash is provided it will return a boolean determining if the provided aVerifyHash (result of a previous bcrypt)
 * matches the aText provided (hashingRounds will be ignored since the hash string already provides the rounds used).
 * </odoc>
 */
const bcrypt = function(aText, aVerifyHash, hashingRounds) {
	_$(aText).isString().$_("Please provide a string text");
	_$(aVerifyHash).isString();
	_$(hashingRounds).isNumber().check((v) => { return (v >= 4 || v <= 31); }, "hashingRounds need to be between 4 and 31");

	var salt;
	if (isDef(hashingRounds)) {
		salt = Packages.org.springframework.security.crypto.bcrypt.BCrypt.gensalt(hashingRounds);
	} else {
		salt = Packages.org.springframework.security.crypto.bcrypt.BCrypt.gensalt();
	}

	if (isDef(aVerifyHash)) {
		return Packages.org.springframework.security.crypto.bcrypt.BCrypt.checkpw(aText, aVerifyHash);
	} else {
		return String(Packages.org.springframework.security.crypto.bcrypt.BCrypt.hashpw(aText, salt));
	}
}

/**
 * <odoc format="markdown">
 * <key>splitBySeparator(aString, aSeparator) : Array</key>
 * <![CDATA[
 * Splits `aString` using `aSeparator`. Escaped separators are ignored. For example, if `aSeparator` is `;` and
 * `aString` is `abc\\;def;123`, only the second `;` is treated as a separator.
 * ]]>
 * </odoc>
 */
const splitBySeparator = function(aString, aSep) {
	if (isUnDef(aString) || aString == null) return []
	if (isUnDef(aSep)) aSep = ";"

	return aString.replace(new RegExp(aSep, "g"), "\\" + aSep)
					.replace(new RegExp("\\\\\\\\(?=" + aSep + ")", "g") , "")
					.split("\\" + aSep + "")
}

/**
 * <odoc>
 * <key>splitBySepWithEnc(text, separator, enclosures, includeEnclosures) : array</key>
 * Given a text, a separator, a list of enclosures and a flag includeEnclosures, this function will split the text by the separator
 * while ignoring the separator inside the enclosures. If includeEnclosures is true, the enclosures will be included in the result.
 * If includeEnclosures is false, the enclosures will be removed from the result.
 * </odoc>
 */
const splitBySepWithEnc = function(text, separator, enclosures, includeEnclosures) {
	_$(text, "text").isString().$_()
	separator  = _$(separator, "separator").isString().default("\\s+")
	enclosures = _$(enclosures, "enclosures").isArray().default([])
	includeEnclosures = _$(includeEnclosures, "includeEnclosures").isBoolean().default(false)

	// If the text is empty, return an empty array
	if (text.length === 0) {
		return []
	}
	// Create a regular expression that matches any of the enclosures
	let enclosureRegex = new RegExp(`(${enclosures.map(([start, end]) => `\\${start}[^\\${end}]*\\${end}`).join('|')})`, 'g')
	// Find all the enclosures in the text
	let matches = text.match(enclosureRegex) || []
	// Replace the separator with a null character if it is inside an enclosure
	let splitText = text
	// Replace the separator with a colon if it is not inside an enclosure
	matches.forEach(match => {
		// Replace the separator with a colon
		splitText = splitText.replace(match, match.replace(new RegExp(separator, 'g'), '\0'));
	})
	// Split the text by the separator
	return splitText.split(new RegExp(separator)).map(part => {
		// Remove the enclosures from the result if includeEnclosures is false
		let trimmedPart = part.replace(/\0/g, separator).trim()
		// Include the enclosures in the result if includeEnclosures is true
		if (includeEnclosures) {
			return trimmedPart
		} else {
			// Remove the enclosures from the result
			for (let [start, end] of enclosures) {
				// If the part starts with the start enclosure and ends with the end enclosure, remove the enclosures
				if (trimmedPart.startsWith(start) && trimmedPart.endsWith(end)) {
					return trimmedPart.slice(1, -1)
				}
			}
		}
		return trimmedPart
	})
}

/**
 * <odoc format="markdown">
 * <key>splitKVBySeparator(aString, aOptions) : Map</key>
 * <![CDATA[
 * Given `aString` with multiple key/value entries will return a map with the same. Optionally you can provide `aOptions`:
 *
 * - `sep`: the key/value entries separator (defaults to " ")
 * - `ksep`: the key separator from a value (defaults to "=")
 * - `esc`: the escape character (defaults to `"\\"`)
 * - `qto`: the quote character (defaults to `"\""`)
 * - `nul`: the null representation (defaults to null)
 * ]]>
 * </odoc>
 */
const splitKVBySeparator = function(aString, aOptions) {
	_$(aString, "aString").isString().$_()
	aOptions = _$(aOptions, "aOptions").isMap().default({})
	aOptions = merge({
		sep : " ",
		ksep: "=",
		esc : "\\",
		qto : "\"",
		nul : null
	}, aOptions)
	
	aSep = aOptions.sep
	var aKSep = aOptions.ksep
	var aEsc  = aOptions.esc
	var aQto  = aOptions.qto
	
	var res = {}, isK = true, isV = false, isQ = false, buf = "", k = __, v = __
	aString = aString.trimStart()

	for(var i = 0; i < aString.length; i++) {
		// ignore more than one separator
		if (!isQ && i > 0 && aString[i-1] == aSep && aString[i] == aSep) continue
		// if it's a key/value separator switch to value
		if (!isQ && isK && aString[i] == aKSep) {
			if (i == 0 || aString[i - 1] != aEsc) {
				isK = false
				isV = true
				k = buf
				v = __
				buf = ""
				continue
			}
		}
		// if it's a separator and it's value switch to key
		if (!isQ && isV && aString[i] == aSep) {
			if (aString[i - 1] != aEsc) {
				isK = true
				isV = false
				v = buf
				buf = ""
				res[k] = v
				continue
			}
		}
		// if it's an alone key
		if (!isQ && isK && aString[i] == aSep) {
			isK = true
			isV = false
			k = buf
			v = __
			buf = ""
			res[k] = aOptions.nul 
			continue
		}
		// if it's a quote
		if (aString[i] == aQto) {
			// if it's a beginning of a quote
			if (i == 0 || (!isQ && aString[i-1] != aEsc)) { isQ = true; continue }
			// if it's the end of a quote
			if (isQ && aString[i-1] != aEsc) { isQ = false; continue }
		}
		// if it reached this far it's text
		if (i > 0 && aString[i-1] == aEsc && aString[i] == aEsc) {
			// If escape is escaped
			buf += aEsc
		} else {
			// Unless it's escape keep it
			if (aString[i] != aEsc || (i < aString.length && aString[i+1] != aSep && aString[i+1] != "\"" && aString[i+1] != "'")) buf += aString[i]
		}
	}
	if (buf.length > 0) {
		if (isK) { k = buf; v = __ }
		if (isV) { v = buf }
		buf = ""
		res[k] = (isUnDef(v) ? aOptions.nul : v)
	}

	return res
}

/**
 * <odoc>
 * <key>processExpr(aSeparator, ignoreCase, aSource) : Map</key>
 * Will access the current contents of the OpenAF -e argument (if a different aSource is not defined) looking for pairs of key values in the form "a=5;b=1;c=xpto\\;"
 * and will produce a Map with { "a": 5, "b": 1, "c": "xpto;" }. If no aSeparator is provided ';' will be assumed.
 * __pmIn values will be also included. If ignoreCase = true all keys will be lower cased.
 * </odoc>
 */
const processExpr = function(aSep, ignoreCase, aSource) {
	aSource = _$(aSource, "aSource").isString().default(__expr);
	aSep    = _$(aSep, "aSep").isString().default(";");
	var pairs = {}

	if (!__flags.ALTERNATIVE_PROCESSEXPR) {
		var args = splitBySeparator(aSource, aSep);
	
		for(var argIdx in args) {
			var arg = args[argIdx];
	
			var pair = splitBySeparator(arg, "=");
			if (!ignoreCase)
				pairs[String(pair[0])] = (isUnDef(pair[1]) ? "" : pair[1]);
			else
				pairs[String(pair[0]).toLowerCase()] = (isUnDef(pair[1]) ? "" : pair[1]);
		}
	} else {
		var args = splitKVBySeparator(aSource, { sep: aSep, nul: "" })
	
		Object.keys(args).forEach(arg => {
			if (!ignoreCase) {
				pairs[arg] = args[arg]
			} else {
				pairs[arg.toLowerCase()] = args[arg]
			}
		})
	}

	//load __pmIn to pairs
	for (var attrname in __pmIn) { 
		if (!ignoreCase)
			pairs[String(attrname)] = __pmIn[attrname];
		else 
			pairs[String(attrname).toLowerCase()] = __pmIn[attrname];
	}

	return pairs
}

/**
 * <odoc>
 * <key>getVersion() : String</key>
 * Shortcut for the af.getVersion (see more af.getVersion) function. Will return the current version of OpenAF
 * being used.
 * </odoc>
 */
const getVersion = function() {
	return af.getVersion();
}

/**
 * <odoc>
 * <key>getDistribution() : String</key>
 * Returns the current distribution channel for this version of OpenAF.
 * </odoc>
 */
const getDistribution = function() {
	return af.getDistribution();
}

/**
 * <odoc>
 * <key>getOpenAFPath() : String</key>
 * Returns the filesystem path to the openaf.jar currently being used for the script execution.
 * </odoc>
 */
var __OpenAFJar;
const getOpenAFPath = function() {
	if (isDef(__forcedOpenAFJar)) {
		__OpenAFJar = String(new java.io.File(__forcedOpenAFJar).getParent());
	} else {
		if (isUnDef(__OpenAFJar)) {
			var ar = String(java.lang.System.getProperty("java.class.path")).split(java.io.File.pathSeparator);
			var res;
			ar.map(f => {
				if (f.match(/openaf\.jar$/)) {
					res = String(java.io.File(f).getAbsolutePath());
					res = res.replace(/openaf\.jar$/, "").replace(/\\/g, "/");
					res = res.replace(/[/\\][^/\\]+$/, "");
				}
			});
			__OpenAFJar = res;
		}	
	}

	return __OpenAFJar;
}

__flags.OJOB_LOCALPATH = getOpenAFPath() + "ojobs"

//------------------------------------------
//OPACK functions
//------------------------------------------

const PACKAGEJSON  = ".package.json";
const PACKAGEYAML  = ".package.yaml";
const PACKAGESJSON = "packages.json";
const PACKAGESJSON_DB = ".opack.db";
const PACKAGESJSON_CENTRALDB = "opack.db"
const PACKAGESJSON_USERDB = ".openaf-opack.db";
const OPACKCENTRALJSON = "packages.json";

var __opackParams;
var __opackOpenAF;
/**
 * <odoc format="markdown">
 * <key>oPack(aParameters)</key>
 * <![CDATA[
 * Executes the same command string as the `opack` CLI, for example `oPack("help")`.
 * For `install`, `update` and `erase`, independent packages continue after a failure.
 * Success returns `undefined`, including already-current packages and an empty `update -all`.
 * After a failed batch, throws one `Error` with a readable `message`, the command `verb`,
 * the per-verb summary counters in `stats`, and `failures` entries with `package` and `reason`.
 * A missing package argument has `package: null`. The equivalent CLI exits with 0 on success or 1 on failure.
 * ]]>
 * </odoc> 
 */
const oPack = af.sync(function(aCmd) {
	// Scope command options and hook variables to this invocation, including nested calls.
	var previous = __opackParams, repositories = __opackCentral
	var keys = ["localDB", "remoteDB", "outputPath", "verb", "arg", "__remoteUser", "__remotePass", "__remoteCredentialScope"]
	var saved = keys.map(key => global[key])
	try {
		keys.forEach(key => global[key] = undefined)
		__opackCentral = repositories.slice()
		__opackParams = isDef(aCmd) ? aCmd : __expr
		load(getOpenAFJar() + "::js/opack.js")
	} finally {
		__opackParams = previous
		__opackCentral = repositories
		keys.forEach((key, index) => global[key] = saved[index])
	}
}, {})

/**
 * <odoc>
 * <key>oJob(aFile, args, aId, aOptionsMap, shouldReturn)</key>
 * Shortcut for oJobRunFile return the result on the variable __pm. Keep in mind that it doesn't support concurrency.
 * If shouldReturn is true it will return the result (from ow.oJob.output if used) of the job instead of the __pm variable.
 * </odoc>
 */
const oJob = function(aFile, args, aId, aOptionsMap, shouldReturn) {
	if (shouldReturn) {
		var _id = genUUID()
		args = merge(args, { __format: "key", __key: _id })
		oJobRunFile(aFile, args, aId, aOptionsMap)
		var _res = $get(_id)
		delete _res.__format
		delete _res.__key
		delete _res.init
		return _res
	} else {
		args = merge({ "__format": "pm" }, args)
		if (isDef(__pm._list)) __pm._list = __
		if (isDef(__pm._map)) __pm._list = __
		if (isDef(__pm.result)) __pm.result = __
		oJobRunFile(aFile, args, aId, aOptionsMap)
		if (isDef(__pm._list)) return __pm._list
		if (isDef(__pm._map)) return __pm._map
		return __pm.result
	}
}

/**
 * <odoc>
 * <key>addOPackRemoteDB(aURL)</key>
 * Adds a path to an opack.db file to the current search path.
 * </odoc>
 */
const addOPackRemoteDB = function(aURL) {
	if (__opackCentral.indexOf(aURL) < 0) __opackCentral.push(aURL)
}

/**
 * <odoc>
 * <key>getOPackRemoteDB() : Array</key>
 * Returns an Array of maps. Each map element is an opack package description registered in the OpenAF central repository.
 * Results are cached using $cache for __flags.OPACK_REMOTE_DB_CACHE_TTL milliseconds (default: 60000).
 * </odoc>
 */
const getOPackRemoteDB = function() {
	var __opacksEnv = getEnv("OAF_OPACKS")
	var _cache = $cache("__openaf_getOPackRemoteDB")
	.fn((k) => {
		var packages = {}
		var _sources = clone(k.sources)
		var _zip

		plugin("ZIP")

		for(var i in _sources) {
			if (!k.noHomeComms && _sources[i].toLowerCase().startsWith("http")) {
				try {
					var _stream = $rest({ connectionTimeout: 1500 }).get2Stream(_sources[i])
					_zip = new ZIP(af.fromInputStream2Bytes(_stream))
					packages = merge(packages, af.fromJson(af.fromBytes2String(_zip.getFile(OPACKCENTRALJSON))))
				} catch(e) {
					// Continue to next
				} finally {
					if (isDef(_zip)) _zip.close()
				}
			} else if (io.fileExists(_sources[i]) && io.fileInfo(_sources[i]).isDirectory) {
				if (io.fileExists(_sources[i] + "/" + PACKAGESJSON_CENTRALDB)) {
					try {
						_zip = new ZIP(io.readFileBytes(_sources[i] + "/" + PACKAGESJSON_CENTRALDB))
						packages = merge(packages, af.fromJson(af.fromBytes2String(_zip.getFile(OPACKCENTRALJSON))))
					} finally {
						if (isDef(_zip)) _zip.close()
					}
				}
			}
		}

		return packages
	})
	.ttl(_$(__flags.OPACK_REMOTE_DB_CACHE_TTL, "__flags.OPACK_REMOTE_DB_CACHE_TTL").isNumber().default(60000))
	.create()

	var _sources = clone(__opackCentral)

	// Check for OAF_OPACKS environment variable
	// If it exists, add the remote opack repositories
	if (isString(__opacksEnv)) {
		_sources = _sources.concat(__opacksEnv.split(","))
	}

	return _cache.get({
		noHomeComms: noHomeComms,
		sources: _sources.sort()
	})
}
 
// Keep manifests and the name index together. Only internal readers may borrow these maps.
var __opackLocalDBCache
const __getOPackSnapshot = function() {
	var fileDB = getOpenAFPath() + "/" + PACKAGESJSON_DB
	var homeDB = __gHDir() + "/" + PACKAGESJSON_USERDB
	var cached = __opackLocalDBCache, fiFile, fiHome, key

	// Include the locations so switching homes cannot reuse an unrelated database.
	if (__flags.OPACK_LOCALDB_CACHE) {
		try {
			fiFile = io.fileExists(fileDB) ? io.fileInfo(fileDB) : __
			fiHome = io.fileExists(homeDB) ? io.fileInfo(homeDB) : __
			key = JSON.stringify([fileDB, fiFile && fiFile.lastModified, fiFile && fiFile.size,
			                      homeDB, fiHome && fiHome.lastModified, fiHome && fiHome.size])
			if (isDef(cached) && cached.key == key) return cached
		} catch(e) {
			// Retry through the normal permission and error handling without caching.
			key = __
		}
	}

	return __refreshOPackSnapshot(cached, key, fileDB, homeDB, fiFile, fiHome)
}

// Serialize refreshes only. Another reader may have replaced the snapshot while we waited.
const __refreshOPackSnapshot = af.sync(function(cached, key, fileDB, homeDB, fiFile, fiHome) {
	if (isDef(key) && cached !== __opackLocalDBCache) return __getOPackSnapshot()
	var packages = {}, paths = {}, exc

	// Load the bundled manifest once.
	if (isUnDef(__opackOpenAF)) {
		__opackOpenAF = io.readFileJSON(getOpenAFJar() + "::.package.json")
		__opackOpenAF.version = getVersion()
	}

	// Reuse the file metadata from the cache check.
	try {
		if (isUnDef(fiFile)) fiFile = io.fileInfo(fileDB)
		if (isUnDef(key) && io.fileExists(homeDB)) fiHome = io.fileInfo(homeDB)
		if (fiFile.permissions && !fiFile.permissions.match(/r/)) {
			exc = fileDB + " is not acessible. Please check permissions (" + fiFile.permissions + ")."
		}
		if (isDef(fiHome) && fiHome.permissions && !fiHome.permissions.match(/r/)) {
			exc = homeDB + " is not acessible. Please check permissions (" + fiHome.permissions + ")."
		}
	} catch(e) {
		exc = e
	}

	// Merge the per-user and system databases in the existing precedence order.
	var readDB = function(file) {
		var zip = new ZIP(io.readFileBytes(file))
		try {
			return af.fromJson(af.fromBytes2String(zip.getFile(PACKAGESJSON)))
		} finally {
			zip.close()
		}
	}
	if (isUnDef(exc)) {
		try {
			plugin("ZIP")
			packages = readDB(fileDB)
			if (isDef(fiHome)) packages = merge(readDB(homeDB), packages)

			// Expand installation-relative targets before indexing names.
			for(var pack in packages) {
				if (pack.startsWith("$DIR/")) {
					var newPack = pack.replace("$DIR/", getOpenAFPath())
					packages[newPack] = packages[pack]
					delete packages[pack]
				}
			}
		} catch(e) {
			exc = e
		}
	}
	if (isDef(exc) && isDef(exc.message) && !exc.message.match(/NoSuchFileException/)) throw exc

	// Always use the running OpenAF version. Later duplicate names win as before.
	for(var pi in packages) {
		if (packages[pi].name == "OpenAF") delete packages[pi]
	}
	packages.OpenAF = __opackOpenAF
	for(var target in packages) paths[packages[target].name] = target

	// Never publish a partial read.
	var snapshot = { key: key, packages: packages, paths: paths }
	if (isDef(key) && isUnDef(exc) && __flags.OPACK_LOCALDB_CACHE) __opackLocalDBCache = snapshot
	return snapshot
}, {})

/**
 * <odoc format="markdown">
 * <key>getOPackLocalDB() : Array</key>
 * Returns an independent copy of the installed oPack manifests keyed by installation path.
 * The local database and path index are cached together while `__flags.OPACK_LOCALDB_CACHE` is enabled.
 * </odoc>
 */
const getOPackLocalDB = function() {
	return clone(__getOPackSnapshot().packages)
}

/**
 * <odoc format="markdown">
 * <key>getOPackPaths() : Array</key>
 * Returns a copy of the map from installed oPack names to their paths.
 * </odoc>
 */
const getOPackPaths = function() {
	return Object.assign({}, __getOPackSnapshot().paths)
}

/**
 * <odoc format="markdown">
 * <key>getOPackPath(aPackage) : String</key>
 * Looks up `aPackage` in the local path index. Returns its installation path or `undefined` if absent.
 * </odoc>
 */
const getOPackPath = function(aPackage) {
	return __getOPackSnapshot().paths[aPackage]
}

/**
 * <odoc>
 * <key>opackExec(aPackageName)</key>
 * Tries to execute the provided opack aPackageName.
 * </odoc>
 */
const opackExec = function(aPackageName) {
	__expr = "exec " + aPackageName + " " + __expr;
	load(getOpenAFJar() + "::js/opack.js");
}

var __loadedJars = [];
/**
 * <odoc>
 * <key>loadExternalJars(aPath, dontCheck)</key>
 * Given a path will try to add to the current classpath (using af.externalAddClasspath) all files with the extension
 * '.jar'. Optionally you can override the dontCheck if it was loaded with this command previously.
 * </odoc>
 */
const loadExternalJars = function(aPath, dontCheck) {
	if (!io.fileExists(aPath) || io.fileInfo(aPath).isFile) throw "Folder not found.";
	$from(io.listFiles(aPath).files).ends("filename", '.jar').sort("-filename").select((v) => {
		var libfile = v.filename
		if (!dontCheck && __loadedJars.indexOf(libfile) < 0) {
			af.externalAddClasspath(new java.io.File(v.canonicalPath).toURI().toURL(), true )
			__loadedJars.push(libfile)
		}
	})
}
 
/**
 * 0 - no force pre-compilation
 * 1 - pre-compilation of opacks
 * 2 - pre-compilation of opacks and loadLibs
 * 3 - pre-compilation of all scripts
 */
var __preCompileLevel = __flags.OAF_PRECOMPILE_LEVEL

const __defaultLoadPreParser = function(s) { return s }
var __loadPreParser = __defaultLoadPreParser
const __strictFlagEnabled = function(aValue) {
	if (aValue === true) return true
	if (aValue === false || isUnDef(aValue)) return false
	return String(aValue).trim().toLowerCase() == "true"
}
const __signaturePolicyGuard = function(aFile) {
	var signatureStrict = __strictFlagEnabled(OAF_SIGNATURE_STRICT)
	var validationStrict = __strictFlagEnabled(OAF_VALIDATION_STRICT)
	if (signatureStrict || validationStrict) {
		var file = (typeof aFile == "undefined" || aFile == null) ? "untitled" : String(aFile)
		throw "OAF SIGNATURE VALIDATION OF '" + file + "' is unavailable because no script signature format is defined."
	}
}
const __codeVerify = function(aCode, aFile) {
	_$(aCode, "aCode").isString().$_()
	aFile     = _$(aFile, "aFile").isString().default("untitled")
	__signaturePolicyGuard(aFile)

	var validation = false

	var verifyFn = function(aFile) {
		_$(aFile, "aFile").isString().$_();
	
		if (isUnDef(OAF_INTEGRITY[aFile]) && isDef(OAF_INTEGRITY[io.fileInfo(aFile).canonicalPath]))
			aFile = io.fileInfo(aFile).canonicalPath

		if (isDef(OAF_INTEGRITY[aFile])) {	
			var valid = false;
	
			if (OAF_INTEGRITY[aFile].indexOf("-") >= 0) {
				[alg, h] = OAF_INTEGRITY[aFile].split("-")
				switch (alg) {
				case "sha256": valid = (sha256(aCode) == h); break;
				case "sha512": valid = (sha512(aCode) == h); break;
				case "sha384": valid = (sha384(aCode) == h); break;
				case "sha1"  : valid = (sha1(aCode) == h);   break;
				case "md5"   : valid = (md5(aCode) == h);    break;
				case "md2"   : valid = (md2(aCode) == h);    break;
				default      : valid = false;
				}

				// If a file is on the OAF_INTEGRITY list close code execution
				__flags.OAF_CLOSED = true
			}
	
			return valid;
		} else {
			return __;
		}
	};

	// Verify integrity 
	if (Object.keys(OAF_INTEGRITY).length > 0) {
		Packages.openaf.SimpleLog.log(Packages.openaf.SimpleLog.logtype.DEBUG, "oaf checking integrity of '" + aFile + "'", null);

		var ig = verifyFn(aFile);
		if (isDef(ig) && ig == false) {
			if (OAF_INTEGRITY_WARN) {
				logWarn("INTEGRITY OF '" + aFile + "' failed. Please check the source and update the corresponding integrity hash list. Execution will continue.");
			} else {
				throw "INTEGRITY OF '" + aFile + "' failed. Please check the source and update the corresponding integrity hash list.";
			}
		} else {
			if (OAF_INTEGRITY_STRICT && ig != true) {
				throw "INTEGRITY OF '" + aFile + "' failed. Please check the source and update the corresponding integrity hash list.";
			} else {
				if (ig == true) validation = true;
			}
		}
	}
	if (__strictFlagEnabled(OAF_VALIDATION_STRICT) && !validation) {
		throw "OAF VALIDATION OF '" + aFile + "' failed.";
	}
}

const loadDebug = aScript => ow.loadDebug().load(aScript)
const requireDebug = (aScript, aForce) => ow.loadDebug().require(aScript, aForce)

/**
 * <odoc>
 * <key>load(aScript)</key>
 * Provides a shortcut for the af.load function (see more af.load). If the provided aScript is not found
 * this function will try to search the script on the openaf.jar::js folder and on the installed opacks.
 * If it doesn't find the provided aScript it will throw an exception "Couldn't find aScript".
 * </odoc>
 */
const load = function(aScript, loadPrecompiled) {
	return __loadScript(aScript, loadPrecompiled)
}

// Resolve candidates once. Only loadLib supplies a guard around candidate execution.
const __loadScript = function(aScript, loadPrecompiled, guard) {
	__signaturePolicyGuard(aScript)
	var error = []
	var execute = function(aS, aLevel) {
		var res = false, err;
		if (aS.indexOf("::") < 0 && (loadPrecompiled || __flags.OAF_PRECOMPILE_LEVEL >= aLevel) && io.fileExists(aS)) {
			try {
				var cl = io.fileInfo(aS).filename.replace(/\.js$/, "_js");
				res = loadCompiled(aS);
				if (isDef(global["__" + cl]) && isFunction(global["__" + cl])) {
					var exp = {}, mod = { id: cl, uri: cl, exports: exp };
					global["__" + cl].call({}, load, exp, mod);
					global[io.fileInfo(aS).filename.replace(/\.js$/, "")] = exp;
					return aS;
				}
			} catch(e1) {
				if (e1.message == "\"exports\" is not defined.") {
					io.rm(io.fileInfo(aS).canonicalPath.substr(0, io.fileInfo(aS).canonicalPath.length - io.fileInfo(aS).filename.length) + ".openaf_precompiled");
					var exp = requireCompiled(aS);
					global[io.fileInfo(aS).filename.replace(/\.js$/, "")] = exp;
					return aS;
				} else {
					err = e1
				}
			}
		}
		if (!res || isDef(err)) {
			__codeVerify(aS, aScript)

			// Only the running JAR's processor has this precompiled entrypoint.
			if (__flags.OAF_PRECOMPILE_LEVEL > 0 && __loadPreParser === __defaultLoadPreParser &&
				aS.endsWith("::js/oafp.js") && aS === getOpenAFJar() + "::js/oafp.js") {
				var bundled
				try {
					bundled = af.newScriptInstance("openaf_bundled_oafp_js")
				} catch (unavailable) {
					// Older or partial packages can still load the embedded source.
				}
				if (isDef(bundled)) {
					global.__loadedfromzip = getOpenAFJar()
					global.__loadedfrom = aS
					// Execution errors must propagate without replaying the input or its side effects.
					af.runFromClass(bundled)
					return aScript
				}
			}

			try {
				if (__flags.OAF_CLOSED) af.load(aS); else af.load(aS, __loadPreParser);
				err = __
			} catch(e2) {
				if (e2.message == "\"exports\" is not defined.") {
					var exp = require(aS);
					err = __
					global[io.fileInfo(aS).filename.replace(/\.js$/, "")] = exp;
					return aS;
				} else {
					err = e2;
				}
			}
		}

		if (isDef(err)) throw err; else return aScript;
	};

	// Keep the candidate's original path and precompilation level for execution.
	var fn = isDef(guard) ? (path, level) => guard(path, () => execute(path, level)) : execute
	if (io.fileExists(aScript) || aScript.indexOf("::") > 0) {
		return fn(aScript, 3);
	} else {
		//paths["__default"] = getOpenAFJar() + "::js/";
		if (/^\@([^\/]+)\/(.+)\.js$/.test(aScript)) {
			var _ar = aScript.match(/^\@([^\/]+)\/(.+)\.js$/)
			var _path = getOPackPath(_ar[1])
			var _file = _path + "/" + _ar[2] + ".js"
			if (io.fileExists(_file)) {
				return fn(_file, 1)
			} else {
				new Error("ERROR: Library '" + aScript + "' not found.")
			}
		} else {
			var paths = __getOPackSnapshot().paths
			for(var i in paths) {
				try {
					var candidate = paths[i].replace(/\\+/g, "/") + "/" + aScript
					if (io.fileExists(candidate)) return fn(candidate, 1)
				} catch(_e) {
					if (_e.message.indexOf("java.io.FileNotFoundException") < 0 &&
						_e.message.indexOf("java.nio.file.NoSuchFileException") < 0 &&
						_e.message.indexOf("java.lang.NullPointerException: entry") < 0) {
							error.push(_e)
					}
				}
			}
		}


		global.__loadedfrom = _$(global.__loadedfrom).default(__)
		if (isDef(__loadedfrom)) {
			return fn(__loadedfrom.replace(/[^\/]+$/, "") + aScript, 3);
		}

		throw new Error("Couldn't find or load '" + aScript + "' (" + String(error.join("; ")) + ")");
	}
}

/**
 * <odoc>
 * <key>loadPy(aPyScript, aInput, aOutputArray, dontStop) : Map</key>
 * Provides a shortcut for the $py function (see more in $py). If the provided aPyScript is not found
 * this function will try to search the python script on the installed opacks.
 * If it doesn't find the provided aScript it will throw an exception "Couldn't find aPyScript".
 * If aInput map is defined each entry will be converted into python variables. If aOutputArray is
 * defined the python variables string names in the array will be returned as a map.
 * </odoc>
 */
const loadPy = function(aPyScript, aInput, aOutputArray, dontStop) {
	var error = "";

	if (io.fileExists(aPyScript)) {
		$pyStart();
		var res = $py(aPyScript, aInput, aOutputArray);
		if (!dontStop) $pyStop();
		return res;
	} else {
		var paths = __getOPackSnapshot().paths

		var error;
		for(var i in paths) {
			try {
				var candidate = paths[i].replace(/\\+/g, "/") + "/" + aPyScript
				if (io.fileExists(candidate)) {
					$pyStart();
					var res = $py(candidate, aInput, aOutputArray)
					if (!dontStop) $pyStop();
					return res;
				}
			} catch(e) {
				error = e;
			}
		}

		if (isDef(error)) {
			throw aPyScript + ": " + String(error);
		} else {
			throw aPyScript + ": " + "Couldn't find aPyScript.";
		}
	}
}

/**
 * Shared by requireCompiled/loadCompiled: computes the .openaf_precompiled/<cl>.jar artifact path
 * for aScript, recompiling into it when missing/stale (unless dontCompile), and returns that path.
 * aWrapCode, when given, transforms the verified/pre-parsed source before compiling (used by
 * requireCompiled to wrap it as a CommonJS module factory) - both callers now go through the same
 * __codeVerify/__loadPreParser step, fixing a prior divergence where requireCompiled computed that
 * processed code and then compiled the raw source instead.
 * The marker file is tagged with a layout version ("-j2", one jar instead of N+2 loose .class files)
 * on top of distribution+version, so any pre-existing directory - including a loose-layout one shipped
 * inside an .opack for a different OpenAF version - is purged exactly once on upgrade.
 */
const __precompiledArtifact = function(aScript, info, path, cl, aWrapCode, dontCompile) {
	__signaturePolicyGuard(aScript)
	var artifact = path + cl + ".jar"
	var marker = path + "." + getDistribution() + "-" + getVersion() + "-j2"
	if (!io.fileExists(marker)) {
		io.rm(path)
	}
	if (!(io.fileExists(path) && io.fileExists(artifact)) ||
		info.lastModified > io.fileInfo(artifact).lastModified) {
		if (!dontCompile) {
			io.mkdir(path)
			io.writeFileString(marker, "")
			io.rm(artifact)
			var code = io.readFileString(info.canonicalPath)
			__codeVerify(code, aScript)
			if (!__flags.OAF_CLOSED) code = __loadPreParser(code)
			if (isDef(aWrapCode)) code = aWrapCode(code)
			af.compileToJar(cl, code, artifact)
		}
	}
	return artifact
}

/**
 * <odoc>
 * <key>requireCompiled(aScript, dontCompile, dontLoad) : Object</key>
 * Loads aScript, through require, previously compile or it will be compiled if (dontCompile is not true).
 * IF dontLoad = true the module exports won't be returned.
 * </odoc>
 */
const requireCompiled = function(aScript, dontCompile, dontLoad) {
	__signaturePolicyGuard(aScript)
	var res = false, cl, artifact
	if (io.fileExists(aScript)) {
		var info = io.fileInfo(aScript);
		if (info.isFile) {
			var path = info.canonicalPath.substr(0, info.canonicalPath.indexOf(info.filename)) + ".openaf_precompiled/";
			if (info.filename.endsWith(".js")) {
				cl = info.filename.replace(/\./g, "_");
				artifact = __precompiledArtifact(aScript, info, path, cl, code =>
					"var __" + cl + " = function(require, exports, module) {" + code + "}", dontCompile)
				aScript = artifact
			}
			if (!dontLoad && aScript.endsWith(".jar")) {
				try {
					af.getClass(cl);
				} catch(e) {
					if (String(e).match(/ClassNotFoundException/) && !dontCompile) {
						af.runFromExternalClass(cl, artifact)
						var exp = {}, mod = { id: cl, uri: cl, exports: exp };

						global["__" + cl].call({}, requireCompiled, exp, mod);
						//exp = mod.exports || exp;

						return mod.exports;
					} else {
						throw e;
					}
				}
			}
		}
	}
}

/**
 * <odoc>
 * <key>loadCompiled(aScript, dontCompile, dontLoad) : boolean</key>
 * Tries to load an OpenAF script as a compiled class. If a compiled class file doesn't exist in the same path
 * it will try to compile and load from the compiled code. If a compiled class file exists in the same path it
 * will recompile it if the modified date of the original aScript is newer than the class.
 * If the class was already loaded or can't be loaded it will return false. Returns true otherwise.
 * Optionally you can force to not compile dontCompile=true or just to compile with dontLoad=true
 * </odoc>
 */
const loadCompiled = function(aScript, dontCompile, dontLoad) {
	__signaturePolicyGuard(aScript)
	var res = false, cl, artifact
	if (io.fileExists(aScript)) {
		var info = io.fileInfo(aScript);
		if (info.isFile) {
			var path = info.canonicalPath.substr(0, info.canonicalPath.indexOf(info.filename)) + ".openaf_precompiled/";
			if (info.filename.endsWith(".js") || info.filename.endsWith("_profile")) {
				cl = info.filename.replace(/\./g, "_");
				artifact = __precompiledArtifact(aScript, info, path, cl, __, dontCompile)
				aScript = artifact
			}
			if (!dontLoad && aScript.endsWith(".jar")) {
				try {
					af.getClass(cl);
				} catch(e) {
					if (String(e).match(/ClassNotFoundException/) && !dontCompile) {
						af.runFromExternalClass(cl, artifact)
						res = true;
					} else {
						throw e;
					}
				}
			}
		}
	}
	return res;
}

/**
 * <odoc>
 * <key>plugin(aPlugin, aClass)</key>
 * Provides a shortcut for the af.plugin function. It also provides a shortcut for plugins with
 * the java package "openaf.plugins" (e.g. af.plugin("openaf.plugins.HTTP") is the same
 * as plugin("HTTP")). In alternative you can provide plugin aClass if it's different from aPlugin. 
 * </odoc>
 */
var __loadedPlugins;
const plugin = function(aPlugin, aClass) {
	if (isUnDef(__loadedPlugins)) __loadedPlugins = {};
	var pluginLoaded, pluginPath
	try {
		if (!aPlugin.match(/\./)) {
			pluginLoaded = "openaf.plugins." + aPlugin;
			
			if (__loadedPlugins[pluginLoaded + (isDef(aClass) ? "::aClass" : "")]) return;
			// Because ZIP is used in getOPackPath
			pluginPath = aPlugin == "ZIP" ? __ : getOPackPath("plugin-" + aPlugin)
			if (isDef(pluginPath)) {
				af.externalPlugin(
					$from(io.listFilenames(pluginPath))
					.ends(".jar")
					.select((f) => {
						return (new java.io.File(f)).toURI().toURL();
					}),
					"openaf.plugins." + (isDef(aClass) ? aClass : aPlugin)
				);
			} else {
				af.plugin("openaf.plugins." + (isDef(aClass) ? aClass : aPlugin));
			}
			__loadedPlugins[pluginLoaded + (isDef(aClass) ? "::aClass" : "")] = true;

			return;
		}
	} catch(e) {
	}

	pluginLoaded = aPlugin;
	if (__loadedPlugins[pluginLoaded]) return;
	try {
		// Because ZIP is used in getOPackPath
		if (aPlugin != "ZIP" && isUnDef(pluginPath)) pluginPath = getOPackPath("plugin-" + aPlugin)
		if (isDef(pluginPath)) {
			af.externalPlugin(
				$from(io.listFilenames(pluginPath))
				.ends(".jar")
				.select((f) => {
					return (new java.io.File(f)).toURI().toURL();
				}),
				aPlugin
			);
		} else {
			af.plugin(aPlugin);
		}
		__loadedPlugins[pluginLoaded] = true;
	} catch(e) {
		if (String(e).indexOf("java.lang.ClassNotFoundException: SMB") >= 0) {
			throw("The SMB plugin is no longer included. Please install the SMB oPack (\"opack install plugin-smb\").");
		}
		if (String(e).indexOf("java.lang.ClassNotFoundException: Ignite") >= 0) {
			throw("The Ignite plugin is no longer included. Please install the Ignite oPack (\"opack install plugin-ignite\").");
		}
		if (String(e).indexOf("java.lang.ClassNotFoundException: SVN") >= 0) {
			throw("The SVN plugin is no longer included. Please install the SVN oPack (\"opack install plugin-svn\").");
		}
		if (String(e).indexOf("java.lang.ClassNotFoundException: XLS") >= 0) {
			throw("The XLS plugin is no longer included. Please install the XLS oPack (\"opack install plugin-xls\").");
		}
		if (String(e).indexOf("java.lang.ClassNotFoundException: DOC") >= 0) {
			throw("The DOC plugin is no longer included. Please install the XLS oPack (\"opack install plugin-xls\").");
		}
		if (String(e).indexOf("java.lang.ClassNotFoundException: GIT") >= 0) {
			throw("The GIT plugin is no longer included. Please install the GIT oPack (\"opack install plugin-git\").");
		}
	}
}

/**
 * <odoc>
 * <key>isUndefined(aObject) : boolean</key>
 * Returns true if the provided aObject is undefined as a javascript variable. It will return false otherwise.
 * (see also isDefined)
 * </odoc>
 */
const isUndefined = function(aObject) {
	return (typeof aObject == 'undefined') ? true : false;
}

/**
 * <odoc>
 * <key>isDefined(aObject) : boolean</key>
 * Returns true if the provided aObject is defined as a javascript variable. It will return false otherwise.
 * (see also isUndefined)
 * </odoc>
 */
const isDefined = function(aObject) {
	return (!isUnDef(aObject));
}

//if (isUnDef(Object.values)) Object.values = (m) => { return Object.keys(m).map(r => m[r]); };

/**
 * <odoc>
 * <key>isBinaryArray(anArrayOfChars, confirmLimit, previousResult) : boolean</key>
 * Tries to determine if the provided anArrayOfChars is binary or text. The detection is performed with the first 1024 chars (
 * that can be changed if confirmLimit is provided). Additionally is possible to link multiple calls providing the last result
 * on previousResult for multiple subsequences of a main array of chars sequence. Should work for utf8, iso-8859-1, iso-8859-7,
 *  windows-1252 and windows-1253. Returns true if file is believed to be binary.
 * </odoc>
 */
const isBinaryArray = function(anArrayOfChars, confirmLimit) {
	var rcstream = 0;
	confirmLimit = _$(confirmLimit).isNumber().default(1024);
	var isit = {
		text: 0,
		bin : 0
	};

	function evaluateIsIt() {
		if (isit.bin == 0)
			return false;
		else
			return true;
	}

	for(var ii = 0; ii < anArrayOfChars.length; ii++) {
		var c = anArrayOfChars[ii];

		// based on https://www.java-forums.org/advanced-java/82143-how-check-if-file-plain-text-binary.html
		if (c == 9 || c == 10 || c == 11 || c == 13 || (c >= 32 && c <= 126)) {
			isit.text++;
		} else if (c == 153 || (c >= 160 && c <= 255)) {
			isit.text++;
		} else if (c == 884 || c == 885 || c == 890 || c == 894 || (c >= 900 && c <= 974)) {
			isit.text++;
		} else {
			isit.bin++;
		}
		rcstream++;
		if (confirmLimit > 0 && rcstream >= confirmLimit) return evaluateIsIt();
	}

	return evaluateIsIt();
}

/**
 * <odoc>
 * <key>listFilesRecursive(aPath, usePosix, aFnErr) : Map</key>
 * Performs the io.listFiles function recursively given aPath. The returned map will be equivalent to
 * the io.listFiles function (see more in io.listFiles). Alternatively you can specify
 * to usePosix=true and it will add to the map the owner, group and full permissions of each file and folder.
 * When __flags.ALTERNATIVES.listFilesRecursive=true the processing will be done in parallel and aFnErr will be called
 * in case of an error.
 * </odoc>
 */
const listFilesRecursive = function(aPath, usePosix, aFnErr) {
	if (isUnDef(aPath)) return []

	if (__flags.ALTERNATIVES.listFilesRecursive && getNumberOfCores() > 2) {
		aFnErr = _$(aFnErr, "aFnErr").isFunction().default(printErr)
		ow.loadObj()
		var ret = new ow.obj.syncArray(), stack = $queue([ aPath ]), _ps = new ow.obj.syncArray()
		var ini = $atomic(), end = $atomic()

		var fn = () => {
			try {
				ini.inc()
				while(!stack.isEmpty()) {
					var currentPath = stack.poll()

					var files = io.listFiles(currentPath, usePosix)
					var _ret  = new Set()
		
					if (isDef(files) && isDef(files.files)) {
						for (var file of files.files) {
							file.path = currentPath
							_ret.add(file)
							if (file.isDirectory) {
								stack.add(file.filepath)
								_ps.add($doV(fn))
							}
						}
					}
		
					ret.addAll(Array.from(_ret))
				}
			} catch(e) {
				aFnErr(e)
			} finally {
				end.inc()
			}

			return true
		}

		_ps.add($doV(fn))
		do {
			try {
				$doWait($doAll(_ps.toArray()))
			} catch(ee) {
				$err(ee)
			}
		} while(ini.get() > end.get())

		return ret.toArray()
	} else {
		var ret = new Set(), stack = [aPath], visited = new Set()

		while (stack.length > 0) {
			var currentPath = stack.pop()
			var files = io.listFiles(currentPath, usePosix)
	
			if (isUnDef(files) || isUnDef(files.files)) continue
	
			for (var file of files.files) {
				file.path = currentPath
				ret.add(file)
				if (file.isDirectory && !visited.has(file.filepath)) {
					stack.push(file.filepath)
					visited.add(file.filepath)
				}
			}
		}
	
		return Array.from(ret)
	}
}

/**
 * <odoc>
 * <key>cls()</key>
 * Tries to clear the screen. The commands to try to clean the screen are given in ANSI.
 * </odoc>
 */
const cls = function() {
	var jansi = JavaImporter(Packages.org.fusesource.jansi);

	if (!__initializeCon()) return false;

	if(__conAnsi) {
		jansi.AnsiConsole.systemInstall();
		printnl(jansi.Ansi.ansi().eraseScreen().cursor(0,0).reset());
		jansi.AnsiConsole.systemUninstall();
	}
}

/**
 * <odoc>
 * <key>conReset() : boolean</key>
 * Tries to reset the console to its original state. Returns true if successful.
 * </odoc>
 */
const conReset = function() {
	if (String(java.lang.System.getProperty("os.name")).match(/Windows/)) return true
	if (!__initializeCon() || isUnDef(__con)) return false
	__con.getTerminal().settings.set("sane")
	return true
}

/**
 * <odoc>
 * <key>beep()</key>
 * Tries to produce a beep sound.
 * </odoc>
 */
const beep = function() {
	Packages.java.awt.Toolkit.getDefaultToolkit().beep();
}

/**
 * <odoc>
 * <key>objOrStr(aObj, aStr) : String</key>
 * Given aObj (a map or an array) will try to assess if aStr is an aObj key (using $$.get).
 * If yes, it will return the corresponding aObj value otherwise it will return aStr.
 * </odoc>
 */
const objOrStr = function(aObj, aStr) {
	if (!isMap(aObj) && !isArray(aObj)) return aStr;
	var r = $$(aObj).get(aStr);
	if (isUnDef(r)) r = aStr;
	return r;
}

/**
 * <odoc>
 * <key>watch(waitFor, aCommand, beautifyFlag, noPrint)</key>
 * Executes javascript aCommand provided every waitFor periods of time (expressed in ms). The screen
 * will be cleared and the execution will repeat indefinitely until the 'q' key is pressed. 
 * Optionally a beautifyFlag can be provided to execute the beautifier function on the aCommand result.
 * </odoc>
 */
const watch = function(waitFor, aCommand, beautifyFlag, noPrint) {
	var c = -2;

	plugin("Threads");
	if (isUnDef(__conStatus)) __initializeCon();
	plugin("Console");
	var con = new Console();
	var t = new Threads();

	t.addScheduleThreadAtFixedRate(function() {
		var out = "";
		try {
			out = af.eval(aCommand);
		} catch (e) {
			out = e.message;
		}

		if (beautifyFlag) out = beautifier(out);

		if (noPrint) {
			cls();
			print(out);
			print("Press 'q' to quit. (refreshed at " + new Date() + ")");
		}
	}, waitFor);

	try {
		t.startNoWait();

		while(c != 3 && c != 113) {
			var tmpC = Number(con.readCharNB());
			if (tmpC > 0) c = tmpC;
		}

		print("");
		t.stop();
	} catch(e) {
		printErr(e.message);
		t.stop();
	}
}

/**
 * <odoc>
 * <key>quickSort(items, aCompareFunction) : Array</key>
 * Performs a quick sort algorithm on the items array provided. Optionally aCompareFunction can be
 * provided. The sorted array will be returned.
 * </odoc>
 */
const quickSort = function(items, aCompareFunction) {
	function swap(items, firstIndex, secondIndex){
		var temp = items[firstIndex];
		items[firstIndex] = items[secondIndex];
		items[secondIndex] = temp;
	}

	function partition(items, left, right, aCompareFunction) {
		var pivot   = items[Math.floor((right + left) / 2)],
		i       = left,
		j       = right;

		while (i <= j) {
			while(aCompareFunction(items[i], pivot) < 0) {
				i++;
			}

			while(aCompareFunction(items[j], pivot) > 0) {
				j--;
			}

			if (i <= j) {
				swap(items, i, j);
				i++;
				j--;
			}
		}

		return i;
	}

	if (isUnDef(aCompareFunction)) {
		aCompareFunction = function(a, b) { return a - b; }
	}

	function qsort(items, aCompareFunction, left, right) {
		var index;
		if (items.length > 1) {
			index = partition(items, left, right, aCompareFunction);

			if (left < index - 1) {
				qsort(items, aCompareFunction, left, index - 1);
			}

			if (index < right) {
				qsort(items, aCompareFunction, index, right);
			}
		}
		return items;
	}

	return qsort(items, aCompareFunction, 0, items.length - 1);
}


/**
 * (extracted and chnaged from)
 * jQuery JavaScript Library v2.0.3
 * http://jquery.com/
 *
 * Copyright 2005, 2013 jQuery Foundation, Inc. and other contributors
 * Released under the MIT license
 * http://jquery.org/license
 *
 * Date: 2013-07-03T13:30Z
 *
 * <odoc>
 * <key>extend([deep], target [, object1][, objectN]) : Object</key>
 * Merges the contents of two or more objects together into the first object (target). If deep is specified
 * the copy will be recursive. This function is equivalent to JQuery's extend function. See more in 
 * https://api.jquery.com/jquery.extend/
 * </odoc>
 */
const extend = function() {
	if (__flags.ALTERNATIVES.extend) {
		let deep = false
		let target = arguments[0] || {}

		let _sources = []
		for (var i = 1; i < arguments.length; i++) { _sources[i - 1] = arguments[i] }

		if (typeof target === "boolean") {
			deep = target
			target = _sources.shift()
		}
		if (typeof target !== "object" && typeof target !== "function") {
			target = {}
		}

		let stack = [{ target, sources: _sources }]
		while (stack.length > 0) {
			let { target, sources } = stack.pop()
			for (let source of sources) {
				if (source != null) {
					for (let key of Object.keys(source)) {
						let src = target[key]
						let copy = source[key]
						if (target === copy) {
							continue
						}
						let copyIsArray = false
						let _clone
						if (deep && copy && ((!(copy instanceof java.lang.Object) && "undefined" === typeof copy.getDate && typeof copy === "object") || typeof copy === "function")) {

							if (Array.isArray(copy)) {
								copyIsArray = true
								_clone = src && Array.isArray(src) ? src : []
							} else {
								_clone = src && typeof src === "object" ? src : {}
							}
							target[key] = _clone
							stack.push({ target: _clone, sources: [copy] })
						} else if (copy !== undefined) {
							target[key] = copy
						}
					}
				}
			}
		}
		return target
	} else {
		var class2type = {
			"[object Boolean]":   "boolean",
			"[object Number]":    "number",
			"[object String]":    "string",
			"[object Function]":  "function",
			"[object Array]":     "array",
			"[object Date]":      "date",
			"[object RegExp]":    "regexp",
			"[object Object]":    "object",
			"[object Error]":     "error"
		};

		var core_toString = class2type.toString,
		core_hasOwn   = class2type.hasOwnProperty;

		var jQuery = {};

		jQuery.isFunction = function( obj ) {
			return jQuery.type(obj) === "function";
		};

		jQuery.isArray = Array.isArray;

		jQuery.type = function( obj ) {
			if ( obj == null ) {
				return String( obj );
			}
			return typeof obj === "object" || typeof obj === "function" ?
					class2type[ core_toString.call(obj) ] || "object" :
						typeof obj;
		};

		jQuery.isPlainObject = function( obj ) {
			if (isJavaObject(obj)) return false;
			
			if ( jQuery.type( obj ) !== "object" || obj.nodeType ) {
				return false;
			}

			try {
				if ( obj.constructor && !core_hasOwn.call( obj.constructor.prototype, "isPrototypeOf" ) ) {
					return false;
				}
			} catch ( e ) {
				return false;
			}

			return true;
		};


		var options,
		name,
		src,
		copy,
		copyIsArray,
		clone,
		target = arguments[0] || {},
		i = 1,
		length = arguments.length,
		deep = false;

		if ( typeof target === "boolean" ) {
			deep = target;
			target = arguments[1] || {};
			i = 2;
		}

		if ( typeof target !== "object" && !jQuery.isFunction(target) ) {
			target = {};
		}

		if ( length === i ) {
			target = this;
			--i;
		}

		for ( ; i < length; i++ ) {
			if ( (options = arguments[ i ]) != null ) {
				for ( name in options ) {
					src = target[ name ];
					copy = options[ name ];

					if ( target === copy ) {
						continue;
					}

					if ( deep && copy && ( jQuery.isPlainObject(copy) || (copyIsArray = jQuery.isArray(copy)) ) ) {
						if ( copyIsArray ) {
							copyIsArray = false;
							clone = src && jQuery.isArray(src) ? src : [];

						} else {
							clone = src && jQuery.isPlainObject(src) ? src : {};
						}

						target[ name ] = extend( deep, clone, copy );

					} else if ( copy !== undefined ) {
						target[ name ] = copy;
					}
				}
			}
		}

		return target;
	}
}

/**
 * <odoc>
 * <key>exit(anExitCode, force)</key>
 * Immediately exits execution with the provided exit code.
 * Optionally force=true can be provided to run any registered OpenAF shutdown hooks
 * (see addOnOpenAFShutdown/Threads.addOpenAFShutdownHook) synchronously and then terminate the
 * process at the operating system level, bypassing the JVM's own shutdown sequence. Regular JVM
 * shutdown hooks not registered through OpenAF, and File.deleteOnExit() entries, will NOT run in
 * this case. Use this when a still-running JIT compilation would otherwise stall a plain exit()
 * for several seconds waiting for the JVM's safepoint teardown to complete. To get the same behavior
 * on shutdown paths that don't call exit() explicitly (a script simply finishing, Ctrl-C, SIGTERM),
 * see armFastExitOnShutdown.
 * </odoc>
 */
const exit = function(exitCode, force) {
	if(isUnDef(exitCode)) exitCode = 0

	if (force) {
		plugin("Threads")
		var t = new Threads()
		t.runOpenAFShutdownHooksNow()
		t.nativeExit(exitCode)
	} else {
		// let an armed fast exit (see armFastExitOnShutdown) keep this exit code
		try { Packages.openaf.plugins.Threads.setRequestedExitCode(exitCode) } catch(e) {}
		java.lang.System.exit(exitCode)
	}
}

/**
 * <odoc>
 * <key>clone(anObject) : aClonedObject</key>
 * Creates a new copy of a JavaScript object.
 * </odoc>
 */
const clone = function(aObject) {
	//if (Array.isArray(aObject)) return aObject.slice(0);
	if (isNull(aObject) || isUnDef(aObject)) return __
	if (!isObject(aObject)) return aObject
	if (Array.isArray(aObject)) return aObject.map(r=>isObject(r) ? clone(r) : r)
	return aObject.__proto__ instanceof Object ? extend(true, aObject) : extend(true, {}, aObject)
}

/**
 * <odoc>
 * <key>merge(anObjectA, anObjectB) : aMergedObject</key>
 * Merges a JavaScript object A with a JavaScript object B a returns the result as a new object.
 * </odoc>
 */
const merge = function(objA, objB, alternative, deDup) {
	if (isUnDef(alternative)) alternative = __flags.ALTERNATIVES.merge

	if ("undefined" === typeof objA) return objB
	if ("undefined" === typeof objB) return objA

	if (alternative) {
		let stack = []
		let result

		if (!isArray(objA) && isArray(objB)) {
			return merge(objB, objA, alternative, deDup)
		}
		if (isArray(objA) && isArray(objB)) {
			return objB.map(b => merge(objA, b, alternative, deDup))
		}

		if (isArray(objA) && !isArray(objB)) {
			objA = clone(objA)
			result = objA 
		} else {
			result = Object.assign({}, objA)
		}
		stack.push({ objA, objB, result })

		while (stack.length > 0) {
			let { objA, objB, result } = stack.pop()

			if (isMap(objA) && isArray(objB)) {
				for (let i in objB) {
					stack.push({ objA: Object.assign({}, objA), objB: objB[i], result: objB[i] })
				}
			} else if (isMap(objB) && isArray(objA)) {
				for (let i in objA) {
					stack.push({ objA: objA[i], objB: Object.assign({}, objB), result: objA[i] })
				}
			} else {
				if (isDef(objB) && isMap(objB) && !isNull(objB)) {
					Object.keys(objB).forEach(k => {
						if (!isMap(objB[k]) && !isArray(objB[k])) {
							result[k] = objB[k]
						} else {
							if (isArray(objB[k])) {
								if (isUnDef(result[k])) result[k] = []

								if (deDup) {
									result[k] = result[k].concat(objB[k].filter(s => arrayContains(result[k], s) < 0))
								} else {
									result[k] = result[k].concat(objB[k])
								}
							} else if (isMap(objB[k])) {
								if (isUnDef(result[k])) result[k] = {}
								stack.push({ objA: result[k], objB: objB[k], result: result[k] })
							}
						}
					})
				}
			}
		}
		return result
	} else {
		if (!isArray(objA) && isArray(objB)) {
			for(var i in objB) { objB[i] = merge(objB[i], clone(objA), alternative, deDup); }
			return objB;
		}
		if (!isArray(objB) && isArray(objA)) {
			for(var i in objA) { objA[i] = merge(objA[i], clone(objB), alternative, deDup); }
			return objA;
		}
		return extend(true, clone(objA), objB)
	}
}

/**
 * <odoc>
 * <key>uniqArray(anArray) : Array</key>
 * Returns anArray with no duplicates entries (including duplicate maps).
 * </odoc>
 */
const uniqArray = function(anArray) {
	if (!isArray(anArray)) return anArray;

	var r = [];
	anArray.forEach(s => {
		if (arrayContains(r, s) < 0) r.push(s);
	});
	return r;
}

/**
 * <odoc>
 * <key>stopOpenAFAndRun(aCommandLineArray, addCommand, redirectOutput, noStop)</key>
 * Terminates the current OpenAF execution while trying to execute the commands on the aCommandLineArray.
 * Optionally you can use addCommand boolean flag (true) to allow for shell like commands on the current operating system.
 * If redirectOutput is false (default), output is inherited from the parent process. Set redirectOutput to true to redirect
 * output to /dev/null (or NUL on Windows).
 * If noStop is true the current OpenAF execution will not be terminated.
 * To restart OpenAF please use the restartOpenAF function.
 * </odoc>
 */
const stopOpenAFAndRun = function(aCommandLineArray, addCommand, redirectOutput, noStop) {
	_$(aCommandLineArray).isArray().$_("Please provide a command line array.");
	addCommand = _$(addCommand).isBoolean().default(false);
	redirectOutput = _$(redirectOutput).isBoolean().default(false);
	noStop = _$(noStop).isBoolean().default(false);

	var unix = ( java.lang.System.getProperty("os.name").indexOf("Windows") < 0);

	if (addCommand) {
		if (unix) {
			aCommandLineArray.unshift("-c");
			aCommandLineArray.unshift("/bin/sh");	
		} else {
			aCommandLineArray.unshift("/c");
			aCommandLineArray.unshift("cmd");	
		}
	}
	var _args = aCommandLineArray.map(s => String(s))
	var builder = new java.lang.ProcessBuilder(_args)
	if (redirectOutput) {
		var nullFile = new java.io.File(unix ? "/dev/null" : "NUL");
		builder.redirectOutput(nullFile);
		builder.redirectError(nullFile);
	} else {
		builder.inheritIO();
	}
	var _p = builder.start();
	sleep(100, true)
	if (!noStop) java.lang.System.exit(0);
}

/**
 * <odoc>
 * <key>restartOpenAF(aCommandLineArray, preCommandLineArray)</key>
 * Terminates the current OpenAF execution and tries to start a new with the same command
 * line, if aCommandLineArray is not provided. If aCommandLineArray is provided each array
 * element will be use sequentially to build the command line to start a new OpenAF instance. 
 * preCommandLineArray can be used to provide java arguments if defined.
 * </odoc>
 * 
 */
const restartOpenAF = function(aCommandLineArray, preLineArray, noStop) {
	var javaBin = java.lang.System.getProperty("java.home") + java.io.File.separator + "bin" + java.io.File.separator + "java";
	var currentJar = getOpenAFJar();
	
	/* is it a jar file? */
	if(!currentJar.endsWith(".jar"))
		return;

	/* Build command: java -jar application.jar */
	var command = new java.util.ArrayList();
	command.add(javaBin);
	if (isDef(preLineArray)) {
		for(var c in preLineArray) {
			command.add(preLineArray[c]);
		}
	} else {
		var ar = java.lang.management.ManagementFactory.getRuntimeMXBean().getInputArguments();
		var _continue = true
		for(var ari = 0; ari < ar.size(); ari++) {
			if (_continue) command.add(String(ar.get(ari)))
			if (ar.get(ari) == "openaf.jar") _continue = false
		}
	}
	command.add("-jar");
	command.add(currentJar);
	if (isUnDef(aCommandLineArray)) {
		for(var c in __args) {
			command.add(__args[c]);
		}
	} else {
		for(var c in aCommandLineArray) {
			command.add(aCommandLineArray[c]);
		}
	}

	stopOpenAFAndRun(af.fromJavaArray(command.toArray()), false, false, noStop)
	//var builder = new java.lang.ProcessBuilder(command);
	//builder.inheritIO();
	//builder.start()
	//if (!noStop) java.lang.System.exit(0);
}

/**
 * <odoc>
 * <key>forkOpenAF(aCommandLineArray, preCommandLineArray) : Promise</key>
 * Starts another OpenAF with the same command line, if aCommandLineArray is not provided. 
 * If aCommandLineArray is provided each array element will be use sequentially to build
 * the command line to start a new OpenAF instance. preCommandLineArray can be used to 
 * provide java arguments if defined.
 * </odoc>
 */
const forkOpenAF = function(aCommandLineArray, preLineArray) {
	return $do(() => {
		restartOpenAF(aCommandLineArray, preLineArray, true);
	});
}

const __quotePosixArg = aArg => "'" + String(aArg).replace(/'/g, "'\"'\"'") + "'"
const __quoteCmdArg = aArg => {
	var s = String(aArg)
	if (s.length == 0) return "\"\""
	if (/[\s"&|<>^()%!]/.test(s)) return "\"" + s.replace(/(["^%!])/g, "^$1") + "\""
	return s
}

/**
 * <odoc>
 * <key>endOpenAFAndStart(aCommandLineArray, noStop, redirectOutput)</key>
 * Terminates the current OpenAF execution while trying to execute the commands on the aCommandLineArray
 * in detached mode. On Unix systems it uses nohup (and setsid if available). On Windows it uses cmd start.
 * If redirectOutput is true (default), output is redirected to /dev/null on Unix (on Windows output is always visible).
 * Set redirectOutput to false to keep the output visible.
 * </odoc>
 */
const endOpenAFAndStart = function(aCommandLineArray, noStop, redirectOutput) {
	_$(aCommandLineArray).isArray().$_("Please provide a command line array.")
	noStop = _$(noStop).isBoolean().default(false)
	redirectOutput = _$(redirectOutput).isBoolean().default(true)
	if (aCommandLineArray.length <= 0) throw "Please provide a non-empty command line array."

	var osName = String(java.lang.System.getProperty("os.name")).toLowerCase()
	var isWindows = osName.indexOf("windows") >= 0
	var commandLine = []

	if (isWindows) {
		var cmd = "start \"\" /B " + aCommandLineArray.map(__quoteCmdArg).join(" ")
		commandLine = [ "cmd", "/c", cmd ]
	} else {
		var cmd = aCommandLineArray.map(__quotePosixArg).join(" ")
		var shellCmd
		if (redirectOutput) {
			shellCmd = "(command -v setsid >/dev/null 2>&1 && nohup setsid " + cmd + " >/dev/null 2>&1 < /dev/null || nohup " + cmd + " >/dev/null 2>&1 < /dev/null) &"
		} else {
			shellCmd = "(command -v setsid >/dev/null 2>&1 && nohup setsid " + cmd + " < /dev/null || nohup " + cmd + " < /dev/null) &"
		}
		commandLine = [ "/bin/sh", "-c", shellCmd ]
	}

	return stopOpenAFAndRun(commandLine, false, redirectOutput, noStop)
}

/**
 * <odoc>
 * <key>endOpenAFAndStartOpenAF(aCommandLineArray, preCommandLineArray, noStop, redirectOutput)</key>
 * Terminates the current OpenAF execution and tries to start a detached OpenAF process with the current
 * OpenAF command line plus an extra aCommandLineArray. preCommandLineArray can be used to provide java arguments.
 * If redirectOutput is true (default), output is redirected to /dev/null on Unix (on Windows output is always visible).
 * Set redirectOutput to false to keep the output visible.
 * </odoc>
 */
const endOpenAFAndStartOpenAF = function(aCommandLineArray, preLineArray, noStop, redirectOutput) {
	if (isDef(aCommandLineArray)) _$(aCommandLineArray).isArray().$_("Please provide a command line array.");
	noStop = _$(noStop).isBoolean().default(false);
	redirectOutput = _$(redirectOutput).isBoolean().default(true);

	var javaBin = java.lang.System.getProperty("java.home") + java.io.File.separator + "bin" + java.io.File.separator + "java";
	var currentJar = getOpenAFJar();
	if (!currentJar.endsWith(".jar")) return;

	var command = [];
	command.push(String(javaBin));

	if (isDef(preLineArray)) {
		for (var c in preLineArray) command.push(String(preLineArray[c]));
	} else {
		var ar = java.lang.management.ManagementFactory.getRuntimeMXBean().getInputArguments();
		for (var ari = 0; ari < ar.size(); ari++) command.push(String(ar.get(ari)));
	}

	command.push("-jar");
	command.push(String(currentJar));

	if (isDef(aCommandLineArray)) {
		for (var ai in aCommandLineArray) command.push(String(aCommandLineArray[ai]));
	}

	return endOpenAFAndStart(command, noStop, redirectOutput);
}

/**
 * <odoc>
 * <key>compare(X, Y) : Boolean</key>
 * Compares a X object to a Y object at the content level. If they are equal the function will return true
 * otherwise it will return false.
 * </odoc>
 */
const compare = function(x, y) {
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
		if (isUnDef(y[k]) || (!compare(v, y[k]))) return false;
	}
	
	return true;
}

/**
 * <odoc>
 * <key>arrayContains(anArray, aObj, aPreFilter) : Number</key>
 * Tries to find aObj in anArray returning the position where it's first found or -1 if not found.
 * Optionally aPreFilter function can prepare each object for comparing.
 * </odoc>
 */
const arrayContains = function(anArray, aObj, aPreFilter) {
	_$(anArray).isArray().$_();

	var ii, found = false;
	for(ii = 0; ii < anArray.length && !found; ii++) {
		var o = (isFunction(aPreFilter)) ? aPreFilter(anArray[ii]) : anArray[ii];
		if (compare(aObj, o)) found = true;
	}

	return (found ? ii-1 : -1);
}

/**
 * <odoc>
 * <key>inherit(Child, Parent)</key>
 * Associates a Child object to a Parent simulating a inheritance relationship. This is done by
 * copying the Parent prototype to the Child prototype. This is similar to "Parent.call(this, arg1, arg2)"
 * </odoc>
 */
const inherit = function(Child, Parent) {
	Child.prototype = Object.create(Parent.prototype);
	Child.prototype.constructor = Child;
}

/**
 * <odoc>
 * <key>visibleLength(aString) : Number</key>
 * More complete af.visibleLength function
 * </odoc>
 */
const __visibleLength = "H4sIAAAAAAAAAO2daXIjNwyF/+c2wP0Pl0rcAB4WshdJHo/rfWWP1d0kVhKklJQo8mF0z6fVk5fR/3/kv1wxX9dgmP48KnN5UYnKg3Xo+MXapPn661Jy2VIxUSXt6hPH580fqnerSHw9W3f7ZfX5K8uikWgpqT119zweNqy8eUiFQeZP7kT4GFBqF7pJnnqX+6uuxeXLW/WJkaRdtvrMqZhXPlEgN+9SIJ4USLbdOYLqczVu9LiFNNEQZrqSghgL4Y1ZYrLC2eggUvX7eAmvvKWPNbGMeRS9KUQyF6QeLXwEOaj6QX4Ndy2DOM0gGiBbPFRiU7PE3zp0rcmm4ra3iGTDvMuJjUbVtHBLsyYI+BTHph+CYc66TRI3Y6zhaLN+2uSLN2yDtcbfwzjUhVYLQSraHS6l+I+p0bKmCspa68dhl4XUpMfiG04PGWl+YHNQ7oPPDKh29/ymhqGoVPccTr8StyAZEBfVcUGJig/QtLcV59UkPyx4LiGqJzxvM3enu07ItXpVX11MfAmRtheHjU/R9yZBvN7bFmBM/NxxYLyJyw/8aVMlXZlRMTG1KUUnUpVNLZevUPyTwA1+vpU5lFc7i0V6Tsnr9m7k3sPn3HGVry/3P+1wTU8TI8thHR3EW70lLqmA2QRVLOyDuxLtjvzEj1hVtAXWbU9zAlaNtLIVf2H1WHtwfahsG5xoefZ0tGltBpbvQdLe/k3Hjbltz6T56dLU+upd87Zth/Ke5KbU6CGDlEnwuC2x/vBPTABvrvHQRcVb3tSoRTrPiRJHya3aoK+29zzgXDyVP6TyaCdlG2KbQJ+qpQvkqyyBFkqzIO9csglRoDzSEawSGt8OeyWqkbb9lG1UMWESu9diefICZca71vVMeI0YF31j8UibYoi8/NuzUb+WQKWoizcIEXmaVS0+aly6SAvySbXOJltGIZd5VODo34btPKJlniXBp50fsg7FHJ/UNfqbLLiGe93P6nFPQ41levDQ4iwtGdwyOZgwygGviqVpLMJsP5N5CZyy5BfyybRyyPxk9tmBjcLiaRTeS7pgx6T2rtsLV5Kr0CDZGW/umjVe+vq12trwY4dj2sAMC9llORc6wu4GdQ67lVL7YWEUT17Vn/LTdszVVtiBHLdg6R1csxWzyK6GxDWOUtjQhb4pQHm9m9f5ejdHC3S1BXTsuR+bJ1ntEn8We+tJ5ZNxm+Ue+uxX+tw67np1LvWjtDVpIGoz4YqUvf0m6LRInozJTXxrNYllBD4mwOFdsvWOOfMbidiUGC2SV9/p+KcUvnbELwqzxpscg14foFXbDX/i1vTmqzY9PlALe9GAvkzlRXRYp+fP1MYFehmNxU5vWuLTq00qawy+HMu2ojuxITwJeokbJnPpYLv6xlUpZcrG8Mq72P9s2sNHdVGOjw8DMdaH/viYU3yPFq9MoED0j95hC3iT/BKT7JbB5kwfhrn4qtVbiSGLm6xu4SAujaT0/PbfK6vQ7FyKUNlR5rZ3pa80LkKwfvQi1/T/zVyL9xv8/1QAvy0xtwbB5wfMLVMmc57Pt1nJrfZ6b9a+O5p/0Xz+JlNPlfwt8SKEEEIIIYQQQgghhBBCCPnl/Pb/fk0IIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCCGEEEIIIYQQ8qPoh3vf4OiD58nB6alwcqUflRe97Def32lWxHGdcHxqUW4q/CfpknIAbjwXwWs8nBYPXpU4BjTpDJnu+63TQOcgZxdkOlQ6xTCM3Gk6sUrL1aK9wmGgK5ljCKaDS/PZuZLzUuWkeMSJrKOsKmnZLBTbQbDbpkXUpFK7aav++U/2H2fHUv+J5HqrRru1nKZGbhSzs5mg/SYa7+LyHNM62Bce2UG4eRj0U6MHzfA4fPPwYoOqUt3Ao/SoSYli5TFKhXT9bbr1CTYVGVrsv5j3MKh1mHs1uyZDwXW19IDA0y8KtsqvU0w2lcXOPIZ0q3eBO4sjz9EZlwApths2DmzCQ7vIr5QD2G3RyeNt7czkX1tjStQiAj2ikJImUvEypmxpG54K9Lq+VO0c89gJTps4Nd0zVyNR60du7qmE/EsMeJBUJYzYupqEp0C+FI0T7VWjpHXM3FlbcMm2azZUY6IWKw4h9cCnpytZ2sO7D0G3XbAJzt9Jbqub9qpVqnlopajuozt7UE9Fz7ZAWpOQMhdeIrKlvi2OrehxJbaCCaTWLszMk6FTfTlU4vi4O/YIIYQQQgghhBBCCCGEEEIIIYQQQgghhBBCCCEnvON/OiaEEEIIIYQQQsj3cPpG/vlb/rMe9z5P4AcYhBBCCCGEEELIc3R49cd54X368AVkD9Tf7iL+1XKXe2fTxu8vJOe8Gq8nqf4s8N2hfutnWvo6KRPpCyLxq19PUlzEZMFJXvpOStdoX5m5Eg5fBYmmi8reuuJq9xga7j3cclYuX5X7VML1MQDZGnqdSbzhSrt31cZv5Vm4r/Mz3FtuOP75F8Cu/6jh/wAA"
var __visibleLength2
const __visibleLengthAnsiRE = /\033(?:\[[0-?]*[ -\/]*[@-~]|\][^\u0007\u001b]*(?:\u0007|\u001b\\))/g
const __visibleLengthChar = java.lang.Character
const __visibleLengthIsControl = cp => (
	(cp >= 0 && cp <= 0x1F) ||
	(cp >= 0x7F && cp <= 0x9F)
)
const __visibleLengthIsCombining = cp => (
	(cp >= 0x0300 && cp <= 0x036F) ||
	(cp >= 0x1AB0 && cp <= 0x1AFF) ||
	(cp >= 0x1DC0 && cp <= 0x1DFF) ||
	(cp >= 0x20D0 && cp <= 0x20FF) ||
	(cp >= 0xFE20 && cp <= 0xFE2F)
)
const __visibleLengthIsEmojiModifier = cp => cp >= 0x1F3FB && cp <= 0x1F3FF
const __visibleLengthIsVariationSelector = cp => (
	(cp >= 0xFE00 && cp <= 0xFE0F) ||
	(cp >= 0xE0100 && cp <= 0xE01EF)
)
const __visibleLengthIsKeycapMark = cp => cp == 0x20E3
const __visibleLengthIsTag = cp => cp >= 0xE0020 && cp <= 0xE007F
const __visibleLengthIsRegionalIndicator = cp => cp >= 0x1F1E6 && cp <= 0x1F1FF
const __visibleLengthIsEmojiLike = cp => (
	(cp >= 0x231A && cp <= 0x231B) ||
	(cp >= 0x23E9 && cp <= 0x23EC) ||
	cp == 0x23F0 || cp == 0x23F3 ||
	(cp >= 0x25FD && cp <= 0x25FE) ||
	(cp >= 0x2600 && cp <= 0x27BF) ||
	cp == 0x2934 || cp == 0x2935 ||
	(cp >= 0x2B1B && cp <= 0x2B1C) || cp == 0x2B50 || cp == 0x2B55 ||
	cp == 0x3030 || cp == 0x303D || cp == 0x3297 || cp == 0x3299 ||
	(cp >= 0x1F000 && cp <= 0x1FAFF)
)
// Unicode Emoji_Presentation=Yes single code points within the ranges above: these render
// double-width in terminals by default, without needing a trailing U+FE0F variation selector
// (e.g. ✅ ⏳ ⌚ ⚡). Other code points in __visibleLengthIsEmojiLike (e.g. ✈ ✂ ☺) default to
// text (narrow) presentation and only become wide when explicitly marked with U+FE0F.
const __visibleLengthIsEmojiDefaultPresentation = cp => (
	(cp >= 0x231A && cp <= 0x231B) ||
	(cp >= 0x23E9 && cp <= 0x23EC) ||
	cp == 0x23F0 || cp == 0x23F3 ||
	(cp >= 0x25FD && cp <= 0x25FE) ||
	cp == 0x2614 || cp == 0x2615 ||
	(cp >= 0x2648 && cp <= 0x2653) ||
	cp == 0x267F || cp == 0x2693 || cp == 0x26A1 ||
	cp == 0x26AA || cp == 0x26AB ||
	cp == 0x26BD || cp == 0x26BE ||
	cp == 0x26C4 || cp == 0x26C5 ||
	cp == 0x26CE || cp == 0x26D4 || cp == 0x26EA ||
	cp == 0x26F2 || cp == 0x26F3 || cp == 0x26F5 || cp == 0x26FA || cp == 0x26FD ||
	cp == 0x2705 ||
	cp == 0x270A || cp == 0x270B ||
	cp == 0x2728 ||
	cp == 0x274C || cp == 0x274E ||
	(cp >= 0x2753 && cp <= 0x2755) || cp == 0x2757 ||
	(cp >= 0x2795 && cp <= 0x2797) ||
	cp == 0x27B0 || cp == 0x27BF ||
	(cp >= 0x2B1B && cp <= 0x2B1C) || cp == 0x2B50 || cp == 0x2B55 ||
	cp == 0x3030 || cp == 0x303D || cp == 0x3297 || cp == 0x3299 ||
	cp == 0x1F004 || cp == 0x1F0CF || cp == 0x1F18E || (cp >= 0x1F191 && cp <= 0x1F19A) ||
	cp == 0x1F201 || cp == 0x1F21A || cp == 0x1F22F || (cp >= 0x1F232 && cp <= 0x1F236) ||
	(cp >= 0x1F238 && cp <= 0x1F23A) || (cp >= 0x1F250 && cp <= 0x1F251)
)
const __visibleLengthIsWide = cp => (
	cp >= 0x1100 && (
		cp <= 0x115F ||
		cp == 0x2329 || cp == 0x232A ||
		(cp >= 0x2E80 && cp <= 0xA4CF && cp != 0x303F) ||
		(cp >= 0xAC00 && cp <= 0xD7A3) ||
		(cp >= 0xF900 && cp <= 0xFAFF) ||
		(cp >= 0xFE10 && cp <= 0xFE19) ||
		(cp >= 0xFE30 && cp <= 0xFE6F) ||
		(cp >= 0xFF00 && cp <= 0xFF60) ||
		(cp >= 0xFFE0 && cp <= 0xFFE6) ||
		(cp >= 0x1F300 && cp <= 0x1FAFF) ||
		(cp >= 0x20000 && cp <= 0x3FFFD)
	)
)
const __visibleLengthCodePointWidth = cp => {
	if (__visibleLengthIsControl(cp) || __visibleLengthIsCombining(cp) || __visibleLengthIsEmojiModifier(cp) || __visibleLengthIsVariationSelector(cp) || __visibleLengthIsKeycapMark(cp) || __visibleLengthIsTag(cp) || cp == 0x200D) return 0
	return __visibleLengthIsWide(cp) ? 2 : 1
}
const visibleLength = (str, wideEmojiPresentation) => {
	str = String(str).replace(__visibleLengthAnsiRE, "")
	wideEmojiPresentation = isDef(wideEmojiPresentation) ? wideEmojiPresentation : __flags.VISIBLELENGTH_WIDE_EMOJI
	var l = 0
	for(var i = 0; i < str.length; ) {
		var cp = str.codePointAt(i)
		if (isUnDef(cp)) break

		i += cp > 0xFFFF ? 2 : 1
		if (__visibleLengthIsControl(cp)) continue

		if (__visibleLengthIsRegionalIndicator(cp)) {
			var nextRegional = str.codePointAt(i)
			if (__visibleLengthIsRegionalIndicator(nextRegional)) i += nextRegional > 0xFFFF ? 2 : 1
			l += 2
			continue
		}

		var width = __visibleLengthCodePointWidth(cp)
		var isDefaultPresentationEmoji = wideEmojiPresentation && __visibleLengthIsEmojiDefaultPresentation(cp)
		var emojiCluster = __visibleLengthIsEmojiLike(cp) || width == 2
		var emojiPresentation = false
		var textPresentation = false
		var joinedEmoji = false
		var keycapEmoji = false
		var taggedEmoji = false

		while(i < str.length) {
			var nextCp = str.codePointAt(i)
			if (__visibleLengthIsKeycapMark(nextCp)) {
				keycapEmoji = true
				i += nextCp > 0xFFFF ? 2 : 1
				continue
			}
			if (__visibleLengthIsCombining(nextCp) || __visibleLengthIsEmojiModifier(nextCp)) {
				emojiCluster = emojiCluster || __visibleLengthIsEmojiLike(nextCp)
				i += nextCp > 0xFFFF ? 2 : 1
				continue
				}
				if (__visibleLengthIsVariationSelector(nextCp)) {
					if (nextCp == 0xFE0F) emojiPresentation = true
					if (nextCp == 0xFE0E) textPresentation = true
					i += nextCp > 0xFFFF ? 2 : 1
					continue
				}
			if (__visibleLengthIsTag(nextCp)) {
				taggedEmoji = true
				i += nextCp > 0xFFFF ? 2 : 1
				continue
			}
			if (nextCp == 0x200D) {
				joinedEmoji = true
				i += 1
				if (i < str.length) {
					var zwjCp = str.codePointAt(i)
					if (isDef(zwjCp)) {
						emojiCluster = emojiCluster || __visibleLengthIsEmojiLike(zwjCp) || __visibleLengthIsWide(zwjCp)
						width = Math.max(width, __visibleLengthCodePointWidth(zwjCp))
						i += zwjCp > 0xFFFF ? 2 : 1
						continue
					}
				}
			}
			break
		}

		if (!textPresentation && (isDefaultPresentationEmoji || (emojiCluster && (joinedEmoji || emojiPresentation || taggedEmoji)) || keycapEmoji)) width = Math.max(width, 2)
		l += width
	}
	return l
}

/**
 * <odoc>
 * <key>$$from : Array</key>
 * Shortcut for the JLinq library for easy query and access to arrays/objects. To see all the available options
 * please refer to http://hugoware.net/Projects/jlinq and the list of available functions by executing,
 * in the openaf-console: "desc $$from([])".
 * </odoc>
 */
const $$from = function(a) {
	loadCompiledLib("jlinq_js");

	if(Object.prototype.toString.call(a) == '[object Array]') {
		return jl.from(a);
	} else {
		return jl.from(Object.keys(a).map(function(key) { 
			var r = {};
			r[key] = a[key];
			return r;
		}));
		//throw "Only queries to arrays of objects.";
	}
};

/**
 * <odoc>
 * <key>$from : Array</key>
 * Shortcut for the nLinq library for easy query and access to arrays/objects. To see all the available options
 * please refer to https://github.com/nmaguiar/nLinq/blob/main/Reference.md and the list of available functions by executing,
 * in the openaf-console: "desc $from([])".
 * </odoc>
 */
var $from = function(a) {
	loadCompiledLib("openafnlinq_js");
	return $from(a);
};

/**
 * <odoc format="markdown">
 * <key>$jq(input, expression, options) : Object</key>
 * <![CDATA[
 * Evaluates jq syntax (jq 1.6 mode, jackson-jq 1.6.5) against one JSON value.
 * `expression` defaults to ".". Zero outputs return undefined, one returns the value,
 * and multiple outputs return an array. `options`.all=true always returns an array of outputs.
 * `options`.vars binds JSON values by variable name without the leading $. Examples:
 *
 * ```javascript
 * $jq({ a: 2 }, ".a"); // 2
 * $jq([1, 2], ".[]", { all: true }); // [1, 2]
 * $jq([1, 3], "map(select(. > $min))", { vars: { min: 2 } }); // [3]
 * ```
 *
 * Accepts plain objects, dense arrays, strings, finite numbers, booleans and null.
 * Rejects unsupported values and cycles with their location. Does not mutate inputs.
 * Results are detached JavaScript values; numbers have JavaScript precision.
 * `__flags.JQ_CACHE_SIZE` controls compiled query caching (256 entries; 0 clears/disables).
 * Filesystem imports, CLI `input` streams and OpenAF callbacks are unavailable.
 * See docs/jq.md for compatibility, value boundaries and error behavior.
 * ]]>
 * </odoc>
 */
const $jq = function(input, expression, options) {
  return af.jqJava(input, expression, options)
}

/**
 * <odoc format="markdown">
 * <key>$path(obj, path, customFunctions) : Object</key>
 * <![CDATA[
 * Shortcut for the JMESPath library for easy query and access to arrays/objects. To see all the available options
 * please refer to http://jmespath.org. Uses the Java engine by default; set `__flags.ALTERNATIVES.path`=false
 * to use the Javascript engine. `__flags.PATH_CACHE_SIZE` controls the Java syntax cache (256 entries by default; 0 disables).
 * Optional you can provide a map of `customFunctions`. Examples:
 *
 * **Slicing:**
 *
 * ```javascript
 * $path(arr, "[0:5]"); $path(arr, "[5:10]"); $path(arr, "[:5]"); $path(arr, "[::2]"); $path(arr, "[::-1]");
 * ```
 *
 * **Projections:**
 *
 * ```javascript
 * $path(arr, "a[*].first"); $path(arr, "a.*.b"); $path(arr, "[]");
 * ```
 *
 * **Filters:**
 *
 * ```javascript
 * $path(arr, "a[?b=='xyz'].c"); $path(arr, "a[?b>`1`].x");
 * ```
 *
 * **MultiSelect:**
 *
 * ```javascript
 * $path(arr, "a[].[x, y]"); $path(arr, "a[].{ x: x, y: y }");
 * ```
 *
 * **Pipe:**
 *
 * ```javascript
 * $path(arr, "a[*].b | [0]");
 * ```
 *
 * **Functions:**
 *
 * ```text
 * abs(x), avg(x), contains(x, y), ceil(x), floor(x), join(x, arr), keys(obj), length(x), map(expr, arr), max(x), max_by(x, y), merge(a, b), min(a), min_by(a, b), not_null(a), reverse(arr), sort(arr), sort_by(a, y), starts_with(a, b), ends_with(a, b), sum(a), to_array(a), to_string(a), to_number(a), type(a), values(a)
 * $path(arr, "a[?contains(@, 'b') == `true`]")
 * ```
 *
 * **OpenAF custom functions:**
 *
 * ```text
 *   a2m(arrFields, arrValues), a4m(arr, 'key', dontRemove), m2a(arrFields, obj), m4a(obj, 'key'), count_by(arr, 'field'), format(x, 'format'), formatn(x, 'format'), group(arr, 'field'), group_by(arr, 'field1,field2'), unique(arr), to_map(arr, 'field'), to_date(x), to_datef(x, format) from_datef(x, format), to_isoDate(x), flat_map(x), search_keys(arr, 'text'), search_values(arr, 'text'), delete(map, 'field'), substring(a, ini, end),
 *  template(a, 'template'), t(a, 'template'), templateF(x, 'template'), tF(x, 'template'), to_bytesAbbr(x), to_numAbbr(x), from_bytesAbbr(x), from_siAbbr(x), from_timeAbbr(x), timeago(x), from_ms(x, 'format'), replace(x, 're', 'flags', 'replaceText'), split(x, 'sep'), trim(x), index_of(x, 'search'), last_index_of(x, 'search'), lower_case(x), upper_case(x), concat(x, y), match(x, 're', 'flags'), amerge(x, y), to_slon(x), from_slon(x), to_json(x), from_json(x, str), to_yaml(x, isMultiDoc), from_yaml(x), trim(x), nvl(x, v), to_toml(x), from_toml(x)
 * add(x, y), sub(x, y), mul(x, y), div(x, y), mod(x, y)
 * split(x, sep), split_re(x, sepRE), split_sep(x, sepRE, encls), date_diff(d, unit, nullValue)
 * insert(obj, 'field', value), now(negativeTimeDiff)
 * get(nameOrPath), set(obj, path), setp(obj, path, name)
 * range(count), ranges(count, start, step)
 * inc(name), dec(name), getc(name), unset(obj, name)
 * k2a(map, keyre, outkey, removeNulls), geta(nameOrPath, arrayIndex)
 * sql_format(sql, options), sort_semver(arrayVersions), sort_by_semver(arrayMaps, jmespathStringToVersionField)
 * semver(version, operation, argument)
 * progress(value, max, min, size, indicator, space),
 * to_csv(array, options), from_csv(str, options)
 * ch(name, op, arg1, arg2), chq(name, op, max, value), path(obj, jmespath), opath(jmespath)
 * sql(obj, query), from(obj, queryStringOrMap), jq(obj, query)
 * to_ms(date), timeagoAbbr(x)
 * env(str), envs(regex)
 * oafp(json/slon), oafpd(obj, json/slon)
 * if(cond, then, else)
 * assign(obj, path, value), assignp(objPathStr, path, value)
 * random(min, max), srandom(min, max)
 * at(arrayIndex)
 * to_numSpace(num, space), from_numSpace(num, space)
 * to_kyaml(obj), from_kyaml(str)
 * to_toon(obj), from_toon(str)
 * to_base64(str), from_base64(str)
 * to_xml(obj), from_xml(str)
 * ```
 *
 * Functions only active if flag PATH_SAFE is false:
 *
 * ```text
 * ojob(name, argsJSSLON)
 * sh(command, stdin), sh_json(command, stdin), sh_jsslon(command, stdin), sh_yaml(command, stdin)
 * ```
 *
 * Custom functions:
 *
 * ```javascript
 * $path(2, "example(@)", { example: { _func: (a) => { return Number(a) + 10; }, _signature: [ { types: [ $path().number ] } ] } });
 * ```
 *
 * Query helpers use `$sql` with its default method, `$from(...).query(...)` (parsing strings
 * with `af.fromNLinq`), and `$jq` with its default output behavior. Examples:
 *
 * ```javascript
 * $path(data, "sql(items, 'select name where price > 10')");
 * $path(data, "from(items, 'greater(price, 10)')");
 * $path(data, "jq(items, 'map(select(.price > 10))')");
 * ```
 * ]]>
 * </odoc>
 */
const $path = function(aObj, aPath, customFunctions) {
	loadCompiledLib("jmespath_js");
	
	let _locals = {}
	aPath = _$(aPath, "aPath").isString().default("@")
	customFunctions = _$(customFunctions, "customFunctions").isMap().default({})
	customFunctions = merge(__flags.PATH_CFN, customFunctions)
	customFunctions = merge({
		sql: {
			_func: ar => $sql(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.array, jmespath.types.object ] }, { types: [ jmespath.types.string ] } ]
		},
		from: {
			_func: ar => $from(ar[0]).query(isString(ar[1]) ? af.fromNLinq(ar[1]) : ar[1]),
			_signature: [ { types: [ jmespath.types.array, jmespath.types.object ] }, { types: [ jmespath.types.string, jmespath.types.object ] } ]
		},
		jq: {
			_func: ar => $jq(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		count_by: {
			_func: ar => $from(ar[0]).countBy(ar[1]),
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.string ] } ]
		},
		group: {
			_func: ar => $from(ar[0]).group(ar[1]),
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.string ] } ]
		},
		group_by: {
			_func: ar => $from(ar[0]).groupBy(ar[1]),
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.string ] } ]
		},
		unique: {
			_func: ar => uniqArray(ar[0]),
			_signature: [ { types: [ jmespath.types.array ] } ]
		},
		to_map: {
			_func: ar => $from(ar[0]).mselect(__, ar[1]),
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.string ] } ]
		},
		substring: {
			_func: ar => String(ar[0]).substring(ar[1], ar[2]),
			_signature: [ { types: [ jmespath.types.string ] }, { types:  [ jmespath.types.number ] }, { types:  [ jmespath.types.number ] } ]
		},
		flat_map: {
			_func: ar => ow.loadObj().flatMap(ar[0]),
			_signature: [ { types: [ jmespath.types.array, jmespath.types.object ] } ]
		},
		search_keys: {
			_func: ar => searchKeys(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		search_values: {
			_func: ar => searchValues(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		delete: {
			_func: ar => { $$(ar[0]).unset(ar[1]); return ar[0] },
			_signature: [ { types: [ jmespath.types.object ] }, { types: [ jmespath.types.string ] } ]
		},
		insert: {
			_func: ar => { $$(ar[0]).set(ar[1],ar[2]); return ar[0] },
			_signature: [ { types: [ jmespath.types.object ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.any ] } ]
		},
		format: {
			_func: ar => $ft(ar[1], ar[0]),
			_signature: [ { types: [ jmespath.types.string, jmespath.types.number ] }, { types: [ jmespath.types.string ] } ] 
		},
		formatn: {
			_func: ar => $f(ar[1], ar[0]),
			_signature: [ { types: [ jmespath.types.string, jmespath.types.number ] }, { types: [ jmespath.types.string ] } ] 
		},
		template: {
			_func: ar => $t(ar[1], ar[0]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		templateF: {
			_func: ar => { ow.loadTemplate(); ow.template.addConditionalHelpers(); ow.template.addFormatHelpers(); return $t(ar[1], ar[0]) },
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		t: {
			_func: ar => $t(ar[1], ar[0]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		tF: {
			_func: ar => { ow.loadTemplate(); ow.template.addConditionalHelpers(); ow.template.addFormatHelpers(); return $t(ar[1], ar[0]) },
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		to_isoDate: {
			_func: ar => {
				ow.loadFormat()
				var _r = isNumber(ar[0]) ? new Date(ar[0]) : ow.format.fromISODate(ar[0])
				if (isDate(_r)) return _r.toISOString(); else return ar[0]
			},
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		to_date: {
			_func: ar => {
				ow.loadFormat()
				return isNumber(ar[0]) ? new Date(ar[0]) : ow.format.fromISODate(ar[0])
			},
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		to_datef: {
			_func: ar => ow.loadFormat().toDate(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		from_datef: {
			_func: ar => ow.loadFormat().fromDate(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		date_diff: {
			_func: ar => {
				ow.loadFormat()
				let a = ar[0], p = ar[1], isN = ar[2]

				if (isDef(a) && a != null) {
					var res = "seconds"
					if (isDef(p) && p != null && isString(p)) res = p
					try {
							switch(res) {
							case "minutes": return ow.format.dateDiff.inMinutes(new Date(a))
							case "hours"  : return ow.format.dateDiff.inHours(new Date(a))
							case "days"   : return ow.format.dateDiff.inDays(new Date(a))
							case "months" : return ow.format.dateDiff.inMonths(new Date(a))
							case "weeks"  : return ow.format.dateDiff.inWeeks(new Date(a))
							case "years"  : return ow.format.dateDiff.inYears(new Date(a))
							case "seconds":
							default:
									return ow.format.dateDiff.inSeconds(new Date(a))
							}
					} catch(e) {
							return (isString(isN) ? isN : null)
					}
				} else {
					return (isString(isN) ? isN : null)
				}
			},
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.any ] } ]
		},
		a2m: {
			_func: ar => $a2m(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.array ] } ]
		},
		a4m: {
			_func: ar => $a4m(ar[0], ar[1], ar[2]),
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.boolean ] } ]
		},
		m2a: {
			_func: ar => $m2a(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.object ] } ]
		},
		m4a: {
			_func: ar => $m4a(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.object ] }, { types: [ jmespath.types.string ] } ]
		},
		to_bytesAbbr: {
			_func: ar => ow.loadFormat().toBytesAbbreviation(ar[0]),
			_signature: [ { types: [ jmespath.types.number ] } ]
		},
		to_numAbbr: {
			_func: ar => ow.loadFormat().toAbbreviation(ar[0]),
			_signature: [ { types: [ jmespath.types.number ] } ]
		},
		to_numSpace: {
			_func: ar => ow.loadFormat().toNumberSpacing(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.string ] } ]
		},
		from_numSpace: {
			_func: ar => ow.loadFormat().fromNumberSpacing(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		from_bytesAbbr: {
			_func: ar => ow.loadFormat().fromBytesAbbreviation(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		from_siAbbr: {
			_func: ar => ow.loadFormat().fromSIAbbreviation(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		from_timeAbbr: {
			_func: ar => ow.loadFormat().fromTimeAbbreviation(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		timeago: {
			_func: ar => ow.loadFormat().timeago(isDate(ar[0]) ? ar[0].getTime() : ar[0]),
			_signature: [ { types: [ jmespath.types.any, jmespath.types.string ] } ]
		},
		timeagoAbbr: {
			_func: ar => ow.loadFormat().timeago(isDate(ar[0]) ? ar[0].getTime() : ar[0], true),
			_signature: [ { types: [ jmespath.types.any, jmespath.types.string ] } ]
		},
		from_ms: {
			_func: ar => ow.loadFormat().elapsedTime4ms(ar[0], (ar[1].trim().startsWith("{") ? jsonParse(ar[1],__,__,true) : (ar[1].trim().startsWith("(") ? af.fromSLON(ar[1]) : __))),
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.string ]} ]
		},
		to_ms: {
			_func: ar => isDate(ar[0]) ? ar[0].getTime() : ar[0],
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		replace: {
			_func: ar => ar[0].replace(new RegExp(ar[1], ar[2]), ar[3]),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		to_toon: {
			_func: ar => af.toTOON(ar[0]),
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		from_toon: {
			_func: ar => af.fromTOON(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		trim: {
			_func: ar => ar[0].trim(),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		split: {
			_func: ar => ar[0].split(ar[1]),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		split_re: {
			_func: ar => ar[0].split(new RegExp(ar[1])),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		index_of: {
			_func: ar => ar[0].indexOf(ar[1]),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		last_index_of: {
			_func: ar => ar[0].lastIndexOf(ar[1]),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		upper_case: {
			_func: ar => ar[0].toUpperCase(),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		lower_case: {
			_func: ar => ar[0].toLowerCase(),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		concat: {
			_func: ar => ar[0].concat(ar[1]),
			_signature: [ { types: [ jmespath.types.string, jmespath.types.array ] }, { types: [ jmespath.types.string, jmespath.types.array ] } ]
		},
		match: {
			_func: ar => (new RegExp(ar[1], ar[2])).test(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		amerge: {
			_func: ar => merge(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.array, jmespath.types.object ] }, { types: [ jmespath.types.array, jmespath.types.object ] } ]
		},
		to_slon: {
			_func: ar => af.toSLON(ar[0]),
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		from_slon: {
			_func: ar => af.fromSLON(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		from_json: {
			_func: ar => jsonParse(ar[0], __, __, true),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		from_csv: {
			_func: ar => $csv(af.fromJSSLON(ar[1])).fromInString(ar[0]).toOutArray(),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		to_csv: {
			_func: ar => {
				var os = af.newOutputStream()
				$csv(af.fromJSSLON(ar[1])).toOutStream(os).fromInArray(ar[0])
				return String(os.toString())
			},
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.string ] } ]
		},
		to_json: {
			_func: ar => stringify(ar[0], __, ar[1]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		to_yaml: {
			_func: ar => af.toYAML(ar[0], ar[1]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.boolean ] } ]
		},
		from_yaml: {
			_func: ar => af.fromYAML(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		to_xml: {
			_func: ar => af.fromObj2XML(ar[0], __, ar[1]),
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		from_xml: {
			_func: ar => af.fromXML2Obj(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		to_kyaml: {
			_func: ar => af.toKYAML(ar[0], ar[1], __, ar[2]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.boolean ] }, { types: [ jmespath.types.boolean ] } ]
		},
		from_kyaml: {
			_func: ar => jsonParse(ar[0], __, __, true),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		to_toml: {
			_func: ar => af.toTOML(ar[0]),
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		from_toml: {
			_func: ar => af.fromTOML(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		nvl: {
			_func: ar => (isNull(ar[0]) || isUnDef(ar[0]) ? ar[1] : ar[0]),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.any ] } ]
		},
		add: {
			_func: ar => ar[0] + ar[1],
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		sub: {
			_func: ar => ar[0] - ar[1],
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		mul: {
			_func: ar => ar[0] * ar[1],
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		div: {
			_func: ar => ar[0] / ar[1],
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		mod: {
			_func: ar => ar[0] % ar[1],
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		split_sep: {
			_func: ar => splitBySepWithEnc(ar[0], ar[1], ar[2], false),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.array ] } ]
		},
		now: {
			_func: ar => now() - ar[0],
			_signature: [ { types: [ jmespath.types.any ] } ]
		},
		get: {
			_func: ar => $$(_locals).get(ar[0]) || $$(aObj).get(ar[0]),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		set: {
			_func: ar => { $$(_locals).set(ar[1], ar[0]); return ar[0] },
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		setp: {
			_func: ar => { $$(_locals).set(ar[2], $$(ar[0]).get(ar[1])); return ar[0] },
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		range: {
			_func: ar => range(ar[0]),
			_signature: [ { types: [ jmespath.types.number ] } ]
		},
		ranges: {
			_func: ar => range(ar[0], ar[1], ar[2]),
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		inc: {
			_func: ar => {
				var _prev = $get(ar[0])
				if (isUnDef(_prev)) { 
					_prev = $atomic()
					$set(ar[0], _prev)
				}
				return _prev.inc()
			},
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		dec: {
			_func: ar => {
				var _prev = $get(ar[0])
				if (isUnDef(_prev)) {
					_prev = $atomic()
					$set(ar[0], _prev)
				}
				return _prev.dec()
			},
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		getc: {
			_func: ar => $get(ar[0]).get(),
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		unset: {
			_func: ar => {
				$unset(ar[1])
				return ar[0]
			},
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		k2a: {
			_func: ar => {
				ow.loadObj()
				return ow.obj.key2array(ar[0], ar[1], ar[2], ar[3])
			},
			_signature: [ { types: [ jmespath.types.object ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.any ] }, { types: [ jmespath.types.boolean ] } ]
		},
		geta: {
			_func: ar => $$(_locals).get(ar[0])[ar[1]] || $$(aObj).get(ar[0])[ar[1]],
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.number ] } ]
		},
		sql_format: {
			_func: ar => ow.loadFormat().sqlFormat(ar[0], af.fromJSSLON(ar[1])),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		sort_semver: {
			_func: ar => ow.loadFormat().sortSemanticVersions(ar[0]),
			_signature: [ { types: [ jmespath.types.array ] } ]
		},
		sort_by_semver: {
			_func: ar => {
				ow.loadFormat()
				return ar[0].sort((a, b) => {
					var aVal = $path(a, ar[1])
					var bVal = $path(b, ar[1])
					return new org.semver4j.Semver(aVal).isEqualTo(bVal) ? 0 : new org.semver4j.Semver(aVal).isGreaterThan(bVal) ? 1 : -1
				})
			},
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.string ] } ]
		},
		semver: {
			_func: ar => ow.format.semver(ar[0])[ar[1]](isNull(ar[2]) ? __ : ar[2]),
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.null, jmespath.types.string ] } ]
		},
		progress: {
			_func: ar => {
				ow.loadFormat()
				for(var i = 1; i < ar.length; i++) { if (isNull(ar[i])) ar[i] = __ }
				return ow.format.string.progress(ar[0], ar[1], ar[2], ar[3], ar[4], ar[5])
			},
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.null,jmespath.types.number ] }, { types: [ jmespath.types.null,jmespath.types.number ] }, { types: [ jmespath.types.null,jmespath.types.number ] }, { types: [ jmespath.types.null,jmespath.types.string ] }, { types: [ jmespath.types.null,jmespath.types.string ] } ]
		},
		env: {
			_func: ar => {
				return getEnv(ar[0])
			},
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		envs: {
			_func: ar => {
				var _e = getEnvs()
				return Object.keys(_e).filter(k => k.match(new RegExp(ar[0]))).map(k => ({ name: k, value: _e[k] }))
			},
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		assign: {
			_func: ar => {
				$$(ar[0]).set(ar[1], ar[2])
				return ar[0]
			},
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.any ] } ]
		},
		assignp: {
			_func: ar => {
				$$($path(aObj, ar[0])).set(ar[1], ar[2])
				return aObj
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.any ] } ]
		},
		at: {
			_func: ar => ar[0][ar[1]],
			_signature: [ { types: [ jmespath.types.array ] }, { types: [ jmespath.types.number ] } ]
		},
		random: {
			_func: ar => {
				return Math.floor(Math.random() * (ar[1] - ar[0] + 1) + ar[0])
			},
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		srandom: {
			_func: ar => {
				return Math.floor(af.secureRandom() * (ar[1] - ar[0] + 1) + ar[0])
			},
			_signature: [ { types: [ jmespath.types.number ] }, { types: [ jmespath.types.number ] } ]
		},
		oafp: {
			_func: ar => {
				var _id = genUUID()
				var _mp = merge({ out: "key", "__key": _id }, af.fromJSSLON(ar[0]))
				loadOAFP()
				oafp(_mp)
				var _r = $get(_id)
				$unset(_id)
				return _r
			}, 
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		oafpd: {
			_func: ar => {
				var _id = genUUID()
				var _mp = merge({ out: "key", "__key": _id, data: ar[0] }, af.fromJSSLON(ar[1]))
				loadOAFP()
				oafp(_mp)
				var _r = $get(_id)
				$unset(_id)
				return _r
			},
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		ojob: {
			_func: ar => {
				if (!__flags.PATH_SAFE) {
					var _res = oJob(ar[0], isString(ar[1]) ? af.fromJSSLON(ar[1]) : ar[1], __, __, true)
					return _res
				} else {
					throw "ojob is disabled due to PATH_SAFE flag"
				}
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.any ] } ]
		},
		sh: {
			_func: ar => {
				if (!__flags.PATH_SAFE) {
					return $sh(ar[0], ar[1]).get(0)
				} else {
					throw "sh is disabled due to PATH_SAFE flag"
				}
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		sh_json: {
			_func: ar => {
				if (!__flags.PATH_SAFE) {
					return $sh(ar[0], ar[1]).getJson(0)
				} else {
					throw "sh_json is disabled due to PATH_SAFE flag"
				}
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		sh_jsslon: {
			_func: ar => {
				if (!__flags.PATH_SAFE) {
					return $sh(ar[0], ar[1]).getJsSlon(0)
				} else {
					throw "sh_jsslon is disabled due to PATH_SAFE flag"
				}
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		sh_yaml: {
			_func: ar => {
				if (!__flags.PATH_SAFE) {
					return $sh(ar[0], ar[1]).getYaml(0)
				} else {
					throw "sh_yaml is disabled due to PATH_SAFE flag"
				}
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] } ]
		},
		from_base64: {
			_func: ar => {
				ow.loadFormat()
				return ow.format.fromBase64(ar[0])
			},
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		to_base64: {
			_func: ar => {
				ow.loadFormat()
				return ow.format.toBase64(ar[0])
			},
			_signature: [ { types: [ jmespath.types.string ] } ]
		},
		if: {
			_func: ar => {
				if (ar[0]) {
					return ar[1]
				} else {
					return ar[2]
				}
			},
			_signature: [ { types: [ jmespath.types.boolean ] }, { types: [ jmespath.types.any ] }, { types: [ jmespath.types.any ] } ]
		},
		ch: {
			_func: ar => {
				var ar2 = af.fromJSSLON(ar[2]), ar3 = af.fromJSSLON(ar[3])
				switch(ar[1]) {
				case "get"     : return $ch(ar[0]).get(ar2)
				case "set"     : 
					$ch(ar[0]).set(ar2, ar3)
					return ar3
				case "unset"   : 
					$ch(ar[0]).unset(ar2)
					return ar2
				case "size"    : return $ch(ar[0]).size()
				case "getAll"  : return $ch(ar[0]).getAll(ar2)
				case "getKeys" : return $ch(ar[0]).getKeys(ar2)
				case "unsetAll": return $ch(ar[0]).unsetAll(ar2, ar3)
				}
				return ar2
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.any ] }, { types: [ jmespath.types.any ] } ]
		},
		chq: {
			_func: ar => {
				ow.loadCh()

				var chName = ar[0], op = ar[1], max = Number(af.fromJSSLON(ar[2])), value = af.fromJSSLON(ar[3])
				if ($ch().list().indexOf(chName) < 0) $ch(chName).create()

				var _r 
				switch(op) {
				case "push":
				case "add":
					$ch(chName).push({
						__pathq: nowNano(),
						__pathqu: genUUID()
					}, value)

					while (isNumber(max) && max >= 0 && $ch(chName).size() > max) {
						$ch(chName).shift()
					}
					_r= $ch(chName).getAll()
					break
				case "pop"  : _r = $ch(chName).pop(); break
				case "shift": _r = $ch(chName).shift(); break
				case "size" : _r = $ch(chName).size(); break
				case "get"  :
				case "all"  : _r = $ch(chName).getAll(); break
				}

				if (isArray(_r)) {
				  return _r.map(r => isDef(r.value) ? r.value : r)
				} else {
				  return isDef(_r) ? _r : value
				}
			},
			_signature: [ { types: [ jmespath.types.string ] }, { types: [ jmespath.types.string ] }, { types: [ jmespath.types.number ] }, { types: [ jmespath.types.any ] } ]
		}
	}, customFunctions)
	customFunctions = merge({
		path: {
			_func: (a) => $path(a[0], a[1], customFunctions),
			_signature: [ { types: [ jmespath.types.any ] }, { types: [ jmespath.types.string ] } ]
		},
		opath: {
			_func: (a) => $path(aObj, a[0], customFunctions),
			_signature: [ { types: [ jmespath.types.string ] } ]
		}
	}, customFunctions)

	if (isDef(aObj))
		return __flags.ALTERNATIVES.path ? af.pathJava(aObj, aPath, customFunctions) : jmespath.search(aObj, aPath, customFunctions)
	else
		return jmespath.types;
};

/**
 * <odoc>
 * <key>$stream</key>
 * Shortcut for the streamjs library for easy query and access to streams of data. To see all the available options
 * please refer to https://github.com/winterbe/streamjs/blob/master/APIDOC.md.
 * </odoc>
 */
const $stream = function(a) {
	loadCompiledLib("stream_js");
	
	if (isUnDef(a)) return Stream;
	return Stream(a);
};

//Parallel processing
var __cpucores;

/**
 * <odoc>
 * <key>getNumberOfCores(realValue) : Number</key>
 * Try to identify the current number of cores on the system where the script is being executed.
 * </odoc>
 */
const getNumberOfCores = function(realValue) {
	if (isDef(__cpucores) && !realValue) return __cpucores
	plugin("Threads")

	var t = new Threads()
	var _cc = Number(t.getNumberOfCores())

	if (isUnDef(__cpucores)) __cpucores = _cc

	return _cc
}

/**
 * <odoc>
 * <key>getCPULoad(useAlternative) : Number</key>
 * Tries to obtain the current system load average (equivalent to top). If not available a negative value
 * will be returned. Optionally you can specify to use the current system load if useAlternative = true.
 * If the current system doesn't provide a load average it will fallback to the current system load.
 * </odoc>
 */
const getCPULoad = function(useAlternative) {
		if (useAlternative) {
			return Number(java.lang.management.ManagementFactory.getOperatingSystemMXBean().getSystemCpuLoad() * getNumberOfCores(true));
		} else {
		var res = Number(java.lang.management.ManagementFactory.getOperatingSystemMXBean().getSystemLoadAverage());
		if (res < 0) res = Number(java.lang.management.ManagementFactory.getOperatingSystemMXBean().getSystemCpuLoad() * getNumberOfCores(true));
		return res;
	}
}

/**
 * <odoc>
 * <key>getPid() : String</key>
 * Tries to retrieve the current script execution operating system PID and returns it.
 * </odoc>
 */
const getPid = function() {
	return (Packages.java.lang.management.ManagementFactory.getRuntimeMXBean().getName() + "").replace(/(\d+).+/, "$1");
}

/**
 * <odoc>
 * <key>addOnOpenAFShutdown(aFunction) : Boolean</key>
 * Adds aFunction to try to execute whenever OpenAF is going to shutdown. The latest hook added will be the first to be
 * executed until the first hook added (actually a shortcut for Threads.addOpenAFShutdownHook).
 * </odoc>
 */
const addOnOpenAFShutdown = function(aFunction) {
	plugin("Threads");
	try {
		(new Threads()).addOpenAFShutdownHook(function() {
			try {
				aFunction();
			} catch(e) {}
		});
		return true;
	} catch(e) {
		return false;
	}
}

/**
 * <odoc>
 * <key>armFastExitOnShutdown(anExitCode)</key>
 * Arms the same fast-exit trick exit(anExitCode, true) uses (see exit) so it also happens
 * automatically once the JVM actually starts shutting down (a script simply finishing, Ctrl-C,
 * SIGTERM, etc.), not just when exit(code, true) is called explicitly. Once every OpenAF-registered
 * shutdown hook has run, the process terminates immediately with anExitCode - skipping the JVM's own
 * trailing teardown that can otherwise delay exit by several seconds when a JIT compilation is still
 * in flight. Only takes effect once shutdown actually begins, so it doesn't affect normal execution
 * or daemon/server processes that intentionally stay alive. Shortcut for
 * Threads.armFastExitOnShutdown.
 * </odoc>
 */
const armFastExitOnShutdown = function(anExitCode) {
	if (isUnDef(anExitCode)) anExitCode = 0
	plugin("Threads")
	try {
		(new Threads()).armFastExitOnShutdown(anExitCode)
		return true
	} catch(e) {
		return false
	}
}

/**
 * <odoc>
 * <key>pidCheck(aPid) : Boolean</key>
 * Verifies if aPid is running (returning true) or not (returning false).
 * </odoc>
 */
const pidCheck = function(aPid) {
	try {
		aPid = Number(aPid);
		if (java.lang.System.getProperty("os.name").match(/Windows/)) {
			if (af.sh("cmd /c tasklist /NH /FI \"PID eq " + aPid + "\"").match(aPid)) {
				return true;
			} 
		} else {
			if ($sh("kill -0 " + aPid).get(0).exitcode == 0) return true
		}
	} catch(e) {
	}
	
	return false;
}

/**
 * <odoc>
 * <key>pidCheckIn(aFilename) : boolean</key>
 * Uses the contents of aFilename to determine if there is an existing process running with the pid 
 * recorded on the file. If it's running it will return false, if not it will return true and record
 * the current pid on the aFilename. The function pidCheckOut will be added as a hook to run on the 
 * end of the current process. 
 * </odoc>
 */
const pidCheckIn = function(aFilename) {
	var checkPid;
	
	try {
		checkPid = io.readFileString(aFilename);
		if (isString(checkPid)) checkPid = checkPid.replace(/^(\d+)[.\n\r]*/mg, "$1");
		if (pidCheck(checkPid)) return false;
	} catch(e) {
	}
	
	io.writeFileString(aFilename, getPid());
	plugin("Threads");
	(new Threads()).addOpenAFShutdownHook(function() {
		pidCheckOut(aFilename);
	})
	return true;
}

/**
 * <odoc>
 * <key>pidKill(aPidNumber, isForce) : boolean</key>
 * Tries to terminate a process with aPidNumber. If successful it will return true otherwise it will
 * return false. If necessary, a boolean true value on isForce, will force the termination of the process.
 * When isForce is true, it will also attempt to kill any child processes of the target process.
 * </odoc>
 */
const pidKill = function(aPidNumber, isForce) {
	try {
		var force = "";
		if (java.lang.System.getProperty("os.name").match(/Windows/)) {
			if (isForce) {
				// Use /T flag to kill process tree (including children) and /F for force
				force = "/T /F";
			}
			if (af.sh("cmd /c taskkill "+ force + " /PID " + aPidNumber)) {
				return true;
			}
		} else {
			if (isForce) {
				// First, try to kill child processes
				try {
					// Use pgrep to find child processes and kill them
					var childrenResult = af.sh("pgrep -P " + aPidNumber);
					if (__exitcode == 0 && isDef(childrenResult) && childrenResult.length > 0) {
						// Kill child processes first with SIGKILL
						af.sh("pkill -KILL -P " + aPidNumber);
					}
				} catch(childE) {
					// If pgrep/pkill fail, try alternative approach using ps
					try {
						var psResult = af.sh("ps -o pid --no-headers --ppid " + aPidNumber);
						if (__exitcode == 0 && isDef(psResult) && psResult.trim().length > 0) {
							var childPids = psResult.trim().split(/\s+/);
							for (var i = 0; i < childPids.length; i++) {
								if (childPids[i] && childPids[i] !== "") {
									af.sh("kill -9 " + childPids[i]);
								}
							}
						}
					} catch(psE) {
						// Ignore errors in child process killing - continue with parent
					}
				}
				
				// Kill the main process with SIGKILL
				force = "-9";
			} else {
				// Use SIGINT for graceful termination
				force = "-2";
			}
			
			af.sh("kill " + force + " " + aPidNumber);
			if (__exitcode == 0) {
				return true;
			}
		}
	} catch(e) {
	}

	return false;
}

/**
 * <odoc>
 * <key>pidCheckOut(aFilename) : boolean</key>
 * Removes the pid information from aFilename and deletes the file if possible. 
 * If successful returns true, if not returns false. 
 * </odoc>
 */
const pidCheckOut = function(aFilename) {
	try {
		io.writeFileString(aFilename, "");
		if (io.rm(aFilename)) {
			return true;
		}
	} catch(e) {
	}
	
	return false;
}

/**
 * <odoc>
 * <key>splitArray(anArray, numberOfParts) : Array</key>
 * Returns the result of the split of anArray into equals numberOfParts (when possible).
 * If numberOfParts is not provided the current result of getNumberOfCores() will be used. 
 * </odoc>
 */
const splitArray = function(anArray, numberOfParts) {
	var res = [];
	if (isUnDef(numberOfParts)) numberOfParts = getNumberOfCores()
	
	if (numberOfParts >= anArray.length) {
		for(var i in anArray) { res.push([anArray[i]]); }
	} else {
		for(var i = 0; i < numberOfParts; i++) {
			var lower = Math.round(anArray.length/numberOfParts * i);
			var upper = Math.round(anArray.length/numberOfParts * (i+1));
			res.push(anArray.slice(lower, upper));
		}
	}
	
	return res;
}

/**
 * <odoc>
 * <key>parallel(aFunction, numThreads, aAggFunction, aControlMap) : Object</key>
 * Executes a function in a specific number of threads (each function will receive a corresponding uuid). 
 * The returned result of each function execution is kept in an array. If no aAggFunction is provided this array will
 * be returned, otherwise the array will be passed to the aAggFunction for processing and the corresponding result of
 * aAggFunction will be returned. If no numThreads is provided, the number of threads will be automatically determined.
 * Optionally you can provide a empty map as aControlMap that it will be filled with aControlMap.__threads with the 
 * threads object, the aControlMap.__numThreads for the number of threads in use and a thread __uuid list.
 * </odoc>
 */
const parallel = function(aFunction, numThreads, aAggFunction, threads) {
	plugin("Threads");

	var __threads = new Threads(), _cpucores
	_cpucores = getNumberOfCores()
	if (isUnDef(numThreads)) {
		numThreads = _cpucores + 1;
		balance = true;
	}

	if (isDef(threads)) {
		threads["__threads"]  = __threads;
		threads["__numThreads"] = numThreads;
		threads.uuids = [];
	}
	
	var __cooldown = $atomic()
	var balance = false;
	function __balance() {
		var l = getCPULoad();
		if (l > numThreads) {
			__cooldown.inc()
			while (l > numThreads && __cooldown.get() < numThreads) {
				sleep((l - numThreads) * 2000);
				l = getCPULoad();
			}
			cooldown.dec()
		}
	}
	
	var results = [];
	for(var i = 0; i < numThreads; i++) {
		var uuid = __threads.addThread(function(uuid) {
			var result = aFunction(uuid, __threads)
			__threads.sync(function() { results.push(result); })
			if (balance) __balance();
		});
		if (isDef(threads)) {
			threads.uuids.push(uuid);
		}
	}

	__threads.start();
	__threads.stop();

	// Aggregate results
	if(isUnDef(aAggFunction))
		return results;
	else
		return aAggFunction(results);
}

/**
 * <odoc>
 * <key>parallelArray(anArray, aReduceFunction, initValue, aAggFunction, numThreads, aControlMap) : Object</key>
 * An installed GPU opack may handle calls without an explicit thread count/control map. Set
 * OAF_PFOREACH_GPU=false, __flags.PFOREACH.useGPU=false or options.useGPU=false to bypass it.
 * Given anArray, divides it in subsets for processing in a specific number of threads. In each thread aReduceFunction(pr, cv, i, arr),
 * where pr = previous result, cv = current value, i = index and arr = array subset, will be executed for each value in sequence.
 * The pr value for the first execution on each thread will have the value initValue if provided. The returned result, in each thread,
 * will be placed into an array. If aAggFunction is defined, the resulting array will be passed to the aAggFunction for processing
 * and the corresponding result of aAggFunction will be returned. If no numThreads is provided, the number of threads will be 
 * automatically determined. Optionally you can provide a empty map as aControlMap that it will be filled with aControlMap.__threads
 * with the threads object, the aControlMap.__numThreads for the number of threads in use and a thread __uuid list.
 * </odoc>
 */
const parallelArray = function(anArray, aReduceFunction, initValues, aAggFunction, numThreads, threads) {
	plugin("Threads");

	if (isUnDef(anArray) || isUnDef(aReduceFunction)) {
		throw "Need an array and a function.";
	}
	
	if (!isArray(anArray)) {
		anArray = Object.keys(anArray);
		if (!isArray(anArray)) {
			throw "The object provided is not an array.";
		}
	}

	var __cooldown = 0;
	var balance = false;
	function __balance() {
		var l = getCPULoad();
		if (l > numThreads) {
			cooldown.inc()
			while (l > numThreads && cooldown.get() < numThreads) {
				sleep((l - numThreads) * 2000);
				l = getCPULoad();
			}
			cooldown.dec()
		}
	}
	
	var results = [];
	var __threads = new Threads();
	_cpucores = getNumberOfCores()
	if (isUnDef(numThreads)) {
		numThreads = _cpucores + 1;
		balance = true;
	}

	// Map it to threads
	var myMap = [];
	if (numThreads >= anArray.length) {
		for(var i in anArray) { myMap.push([anArray[i]]); }
	} else {
		for(var i = 0; i < numThreads; i++) {
			var lower = Math.round(anArray.length/numThreads * i);
			var upper = Math.round(anArray.length/numThreads * (i+1));
			myMap.push(anArray.slice(lower, upper));
		}
	}
	
	if (isDef(threads)) {
		threads["__threads"]  = __threads;
		threads["__numThreads"] = numThreads;
		threads.uuids = [];
		threads.uuidsArrayLength = {};
	}

	// Reduce it
	var xx = {};
	for(var x in myMap) {
		var uuid = __threads.addThread(function(uuid) {
			var subres = xx[uuid].reduce(aReduceFunction, initValues);
			__threads.sync(function() { results.push(subres); } );
			if (balance) __balance();
		});
		xx[uuid] = myMap[x];
		
		if (isDef(threads)) {
			threads.uuids.push(uuid); 
			threads.uuidsArrayLength[uuid] = myMap[x].length;
		}
	}

	__threads.start();
	__threads.stop();

	// Aggregate results
	if(isUnDef(aAggFunction))
		return results;
	else
		return aAggFunction(results, this);
}

/**
 * <odoc format="markdown">
 * <key>parallel4Array(anArray, aFunction, numThreads, aControlMap, options) : Object</key>
 * <![CDATA[
 * Given `anArray`, divides it in subsets for processing in a specific number of threads. In each thread `aFunction(aValue)`
 * will be executed for each value in sequence. An array with all the `aFunction` results will be returned. If no `numThreads` is
 * provided, the number of threads will be automatically determined. Optionally you can provide a empty map as `aControlMap`
 * that it will be filled with `aControlMap.__threads` with the threads object, the `aControlMap.__numThreads` for the number of
 * threads in use and a thread `__uuid` list. Use `{ordered:true, maxWorkers:4, timeoutMs:500, metrics:{}}`
 * for input order and global indexes via CPU `pForEach`. A deadline or sequential execution also selects this
 * mode. It accepts `onError` and excludes control maps. Legacy indexes are partition-local. Example:
 *
 * ```javascript
 * var count = 0;
 * var ctrl = {};
 * var res = parallel4Array(thingsToProcess,
 *    function(aValue) {
 *       ctrl.__threads.sync(function() { count++; }) // Sync access to a shared variable
 *       return processValue(aValue);
 *    },
 *    undefined,
 *    ctrl
 * );
 * ```
 * ]]>
 * </odoc>
 */
var __gpuDelegateLoading = false
const __gpuDelegate = function(method, options) {
  if (options && options.useGPU === false) return undefined
  if (__flags.PFOREACH.useGPU === false || __flags.PFOREACH.forceSeq) return undefined
  if (/^(false|0|no|off)$/i.test(String(java.lang.System.getenv("OAF_PFOREACH_GPU")))) return undefined
  if (__gpuDelegateLoading) return undefined
  __gpuDelegateLoading = true
  try {
    if (isUnDef(ow.gpu) || typeof ow.gpu[method] != "function") {
      var root = getOPackPath("GPU")
      if (isUnDef(root)) return undefined
      loadLib(root + "/gpu.js")
      ow.loadGPU()
    }
    return typeof ow.gpu[method] == "function" ? ow.gpu : undefined
  } catch(e) { return undefined }
  finally { __gpuDelegateLoading = false }
}

const parallel4Array = function(anArray, aFunction, numberOfThreads, threads, options) {
  // Explicit thread counts/control maps retain their original scheduler and synchronization API.
  if (isUnDef(numberOfThreads) && isUnDef(threads) && !(options && (options.ordered || options.timeoutMs > 0 || options.execution == "sequential"))) {
    var gpu = __gpuDelegate("parallel4Array", options)
    if (gpu) return gpu.parallel4Array(anArray, aFunction, options)
  }
  // Ordered calls share pForEach's cancellation and adaptive worker limits.
  if (options && (options.ordered || options.timeoutMs > 0 || options.execution == "sequential")) {
    if (isDef(threads)) throw "Ordered execution does not support a Threads control map"
    var config = merge(options, { useGPU: false })
    if (isDef(numberOfThreads)) config.maxWorkers = Math.min(numberOfThreads, options.maxWorkers || numberOfThreads)
    config.metrics = options.metrics
    return pForEach(anArray, aFunction, options.onError, options.execution == "sequential", options.timeoutMs, config)
  }

  // Each partition owns its accumulator. Keep completion order and reverse local order.
  var limit = options && options.maxWorkers
  if (isNumber(limit) && limit >= 1) numberOfThreads = Math.min(numberOfThreads || getNumberOfCores() + 1, Math.floor(limit))
  return parallelArray(anArray, function(part, value, index) {
    if (!part) part = []
    part.push(aFunction(value, index))
    return part
  }, null, function(parts) {
    var result = []
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i]
      if (part) for (var j = part.length - 1; j >= 0; j--) result.push(part[j])
    }
    return result
  }, numberOfThreads, threads)
}

/**
 * <odoc format="markdown">
 * <key>pForEach(anArray, aFn, aErrFn, aUseSeq, aTimeoutMs, options) : Array</key>
 * <![CDATA[
 * Given `anArray`, divides it in subsets for processing in a specific number of threads. In each thread `aFn(aValue, index)`
 * will be executed for each value in sequence. The results of each `aFn` will be returned in the same order as the original
 * array. If an error occurs during the execution of `aFn`, `aErrFn` will be called with the error. If `aUseSeq` is true the
 * sequential execution will be forced. `aTimeoutMs`, if provided, overrides `__flags.PFOREACH.wait_timeout_ms` as the overall
 * deadline, in milliseconds, from parallel dispatch through queue-pressure and completion waits. If neither is a positive
 * number (the default) pForEach waits for all partitions to complete.
 * Sequential callbacks remain synchronous and are not interrupted by this deadline. On timeout the still-pending partitions
 * (and their pool worker threads) are cancelled, `aErrFn` is called with a "pForEach: N of M partitions timed out"
 * diagnostic and whatever results were collected so far are returned (missing entries come back as arrays of __, so the
 * returned array keeps the same length and order as `anArray`).
 *
 * Example:
 *
 * ```javascript
 * var res = pForEach(thingsToProcess,
 *   function(aValue, index) {
 *     return processValue(aValue)
 *   },
 *   function(e) {
 *     printErr(e)
 *   }
 * )
 * ```
 * ]]>
 * </odoc>
 */
// options: useGPU:false bypasses installed opack delegation; execution:"sequential"/"parallel"
// requests a CPU route when bypassing; maxWorkers caps partitions; metrics receives the actual route.
const pForEach = (anArray, aFn, aErrFn, aUseSeq, aTimeoutMs, options) => {
  options = options || {}
  // Positive deadlines keep the existing cancellable CPU implementation.
  var budget = isDef(aTimeoutMs) ? aTimeoutMs : __flags.PFOREACH.wait_timeout_ms
  if (!aUseSeq && !(isNumber(budget) && budget > 0)) {
    var gpu = __gpuDelegate("pForEach", options)
    if (gpu) return gpu.pForEach(anArray, aFn, aErrFn, aUseSeq, aTimeoutMs, options)
  }
  if (options.execution == "sequential") aUseSeq = true
  var metrics = options.metrics
  if (metrics) { metrics.execution = "sequential"; metrics.timedOut = false }

	_$(anArray, "anArray").isArray().$_()
	_$(aFn, "aFn").isFunction().$_()
	aErrFn = _$(aErrFn, "aErrFn").isFunction().default(printErr)


	var fRes, times, execs, _nc, arS = anArray.length
	// If anArray is empty, just return an empty array
	if (arS == 0) return []
	// If anArray is just one element, just return it
	if (arS == 1) {
		try {
			return [ aFn(anArray[0], 0) ]
		} catch(e) {
			aErrFn(e)
			return []
		}
	} else {
		ow.loadObj()
		fRes = new ow.obj.syncArray(), times = $atomic(), execs = $atomic(0, "long"), _nc = getNumberOfCores()
	}

	const calculatePartitions = (arraySize, numThreads) => {
		const partitions = []
		const chunkSize = Math.floor(arraySize / numThreads)
		const remainder = arraySize % numThreads

		var start = 0
		for (var i = 0; i < numThreads; i++) {
			var end = start + chunkSize + (i < remainder ? 1 : 0)
			partitions.push({ start, end })
			start = end
		}
		return partitions
	}

	if (isNumber(options.maxWorkers) && options.maxWorkers > 0) _nc = Math.min(_nc, Math.max(1, Math.floor(options.maxWorkers)))
	var pres = calculatePartitions(arS, Math.min(arS, _nc))
	var _ts = [], parts = $atomic(0, "long")

	// If not enough cores, too many threads already in the pool, or too few items per core to be worth the
	// pool overhead, go sequential
	var _tpstats = __getThreadPools()
	//lprint(_tpstats)
	var beSeq = aUseSeq || pres.length == 1 || _nc < 3 || __flags.PFOREACH.forceSeq ||
	            _tpstats.active / _nc > __flags.PFOREACH.seq_ratio ||
	            arS < _nc * __flags.PFOREACH.min_par_size

	if (options.execution == "parallel" && !aUseSeq && !__flags.PFOREACH.forceSeq && _nc >= 3 &&
      _tpstats.active / _nc <= __flags.PFOREACH.seq_ratio) beSeq = false
	const waitMs = __flags.PFOREACH.waitms
	const seqThresholdMs = __flags.PFOREACH.seq_thrs_ms
	const threads_thrs = __flags.PFOREACH.threads_thrs
	const seq_ratio = __flags.PFOREACH.seq_ratio
	const timeoutMs = isDef(aTimeoutMs) ? aTimeoutMs : __flags.PFOREACH.wait_timeout_ms
	// One monotonic budget covers dispatch, backpressure and the final wait (unbounded if no positive timeout).
	const bounded = isNumber(timeoutMs) && timeoutMs > 0
	const deadline = bounded ? nowNano() + timeoutMs * 1000000 : __
	const remainingMs = () => bounded ? Math.max(0, (deadline - nowNano()) / 1000000) : Infinity
	const waitBudget = () => bounded ? remainingMs() : __
	var parallelCall = !beSeq
	var stopped = $atomic(false, "boolean")

	// Interrupting a stuck partition on timeout only reclaims its pool slot if the partition's own loop stops
	// instead of moving on to the next item and blocking again on it.
	const __isInterruptEx = e => {
		try {
			var je = (isDef(e) && isDef(e.javaException)) ? e.javaException : e
			return isJavaObject(je) && (je instanceof java.lang.InterruptedException)
		} catch(ee) { return false }
	}

	const fnPar = function(ipart, part) {
		return () => {
			var _ar = []
			try {
				for (var j = part.start; j < part.end; j++) {
					if (stopped.get() || (parallelCall && remainingMs() <= 0)) {
						while (_ar.length < (part.end - part.start)) _ar.push(__)
						break
					}
					try {
						var init = nowNano()
						var _R = aFn(anArray[j], j)
						times.getAdd(nowNano() - init)
						execs.inc()
						_ar.push(_R)
					} catch (ee) {
						aErrFn(ee)
						_ar.push(__)
						if (__isInterruptEx(ee)) {
							while (_ar.length < (part.end - part.start)) _ar.push(__)
							break
						}
					}
				}
				fRes.add( { i: ipart, r: _ar } )
			} catch(e) {
				aErrFn(e)
			}
		}
	}

	for(var _i_ = 0; _i_ < pres.length; _i_++) {
		if (parallelCall && remainingMs() <= 0) break
		try {
			if (beSeq) {
				// Use a regular for loop for better performance
				var ar = []
				for (var j = pres[_i_].start; j < pres[_i_].end; j++) {
					try {
						var init = nowNano()
						var _R = aFn(anArray[j], j)
						times.getAdd(nowNano() - init)
						execs.inc()
						ar.push(_R)
					} catch (ee) {
						aErrFn(ee)
						ar.push(__)
					}
				}
				fRes.add( { i: _i_, r: ar } )
				parts.inc()
			} else {
				if (metrics) metrics.execution = "parallel"
				_ts.push( $do( fnPar(_i_, pres[_i_]) ).then(() => parts.inc() ).catch(derr => { parts.inc(); aErrFn(derr) } ) )

				// Apply backpressure without losing the promise needed for cancellation.
				_tpstats = __getThreadPools()
				if (_tpstats.queued > _tpstats.poolSize / threads_thrs) {
					while (remainingMs() > 0 && parts.get() <= _i_) {
						$doWait(_ts[_ts.length - 1], waitBudget())
					}
				}
			}
		} catch(eee) {
			aErrFn(eee)
		} finally {
			// Once parallel dispatch starts, callbacks must stay off the waiting thread.
			if (!options.execution && !parallelCall && typeof aUseSeq === "undefined" && pres.length > 1 && _nc >= 3) {
				if ( ((times.get() / execs.get() ) / 1000000) < seqThresholdMs || __getThreadPools().active / _nc > seq_ratio) {
					beSeq = true
				} else {
					beSeq = false
					parallelCall = true
				}
			}
		}
	}

	if (parallelCall || _ts.length > 0) {
		var _all = _ts.length > 0 && remainingMs() > 0 ? $doAll(_ts) : __
		while (isDef(_all) && parts.get() < pres.length && remainingMs() > 0) {
			$doWait(_all, waitBudget())
			var budget = remainingMs()
			if (parts.get() < pres.length && budget > 0) sleep(Math.min(__getThreadPools().queued * waitMs, budget), true)
		}

		if (parts.get() < pres.length) {
			// Bounded timeout hit: cancel the aggregator and whatever partitions are still pending so their
			// pool slots get reclaimed instead of staying poisoned for unrelated future callers.
			stopped.set(true)
			if (metrics) metrics.timedOut = true
			try { if (isDef(_all)) _all.cancel("pForEach: wait timed out") } catch(e) {}
			var _pending = pres.length - parts.get()
			_ts.forEach(t => {
				try {
					var st = t.state.get()
					if (st != t.states.FULFILLED && st != t.states.FAILED) {
						var _stuckPool = t.__pool
						t.cancel("pForEach: partition wait timed out")
						__degradeThreadPool(_stuckPool)
					}
				} catch(e) {}
			})
			aErrFn("pForEach: " + _pending + " of " + pres.length + " partitions timed out")
		}
	}

	// Build the result from a single snapshot of fRes, keyed by partition index (first entry wins on a
	// duplicate key). A cancelled-but-still-finishing worker can add its own entry concurrently with this
	// read, so this must not add anything back to fRes itself: any partition missing from the snapshot
	// (cancelled/never started) is filled with a placeholder here, keeping the returned array the same
	// length and order as anArray without risking duplicate contributions for the same partition.
	var _byIdx = {}
	fRes.toArray().forEach(rs => { if (isUnDef(_byIdx[rs.i])) _byIdx[rs.i] = rs.r })
	fRes.clear()

	var res = new Array(arS)
	for (var _i2 = 0; _i2 < pres.length; _i2++) {
		var part = pres[_i2], values = _byIdx[_i2]
		for (var pos = part.start; pos < part.end; pos++) res[pos] = values ? values[pos - part.start] : __
	}

	return res
}

/**
 * <odoc>
 * <key>compress(anObject) : ArrayOfBytes</key>
 * Compresses a JSON object into an array of bytes suitable to be uncompressed using the uncompress function.
 * </odoc>
 */
const compress = function(anObject) {
	return io.gzip(af.fromString2Bytes(stringify(anObject, __, "")));
}

/**
 * <odoc>
 * <key>uncompress(aResultOfTheCompressFunction) : Object</key>
 * Uncompresses a JSON object, compressed by using the compress function, into a JSON object.
 * </odoc>
 */
const uncompress = function(aCompressedObject) {
	return JSON.parse(af.fromBytes2String(io.gunzip(aCompressedObject)));
}

/**
 * <odoc>
 * <key>isArray(aObj) : boolean</key>
 * Returns true if aObj is an array, false otherwise.
 * </odoc>
 */
const isArray = Array.isArray

/**
 * <odoc>
 * <key>isMap(aObj) : boolean</key>
 * Returns true if aObj is a map, false otherwise.
 * </odoc>
 */
const isMap = a => (Object.prototype.toString.call(a) == "[object Object]")

/**
 * <odoc>
 * <key>isObject(aObj) : boolean</key>
 * Returns true if aObj is an object, false otherwise;
 * </odoc>
 */
const isObject = obj => {
	var type = typeof obj
	return type === 'function' || type === 'object' && !!obj
}

/**
 * <odoc>
 * <key>isFunction(aObj) : boolean</key>
 * Returns true if aObj is a function, false otherwise;
 * </odoc>
 */
const isFunction = obj => typeof obj == 'function' || false

/**
 * <odoc>
 * <key>isString(aObj) : boolean</key>
 * Returns true if aObj is a string, false otherwise
 * </odoc>
 */
const isString = obj => typeof obj == 'string' || false

/**
 * <odoc>
 * <key>isNumber(aObj) : boolean</key>
 * Returns true if aObj can be a number, false otherwise
 * </odoc>
 */
const isNumber = obj => !isNaN(parseFloat(obj)) && isFinite(obj)

/**
 * <odoc>
 * <key>isInteger(aObj) : boolean</key>
 * Returns true if aObj doesn't have a decimal component.
 * </odoc>
 */
const isInteger = obj => isNumber(obj) && Number.isSafeInteger(obj)

/**
 * <odoc>
 * <key>isDecimal(aObj) : boolean</key>
 * Returns true if aObj has a decimal component.
 * </odoc>
 */
const isDecimal = obj => isNumber(obj) && !isInteger(obj)

/**
 * <odoc>
 * <key>isTNumber(aObj) : boolean</key>
 * Returns true if aObj is of type number, false otherwise
 * </odoc>
 */
const isTNumber = obj => typeof obj === "number"

/**
 * <odoc>
 * <key>isDate(aObj) : boolean</key>
 * Returns true if aObj is a date, false otherwise
 * </odoc>
 */
const isDate = obj => (null != obj) && !isNaN(obj) && ("undefined" !== typeof obj.getDate)
/**
 * <odoc>
 * <key>isBoolean(aObj) : boolean</key>
 * Returns true if aObj is boolean, false otherwise
 * </odoc>
 */
const isBoolean = obj => typeof obj == 'boolean' || false

/**
 * <odoc>
 * <key>isNull(aObj) : boolean</key>
 * Returns true if aObj is null, false otherwise
 * </odoc>
 */
const isNull = obj => obj == null || false

/**
 * <odoc>
 * <key>isByteArray(aObj) : boolean</key>
 * Returns true if aObj is a byte array object, false otherwise.
 * </odoc>
 */
const isByteArray = function(obj) {
	try {
		return (isDef(obj.getClass) && (obj.getClass().getName() == "byte[]" || obj.getClass().getTypeName() == "byte[]"))
	} catch(e) {
		return false
	}
}

/**
 * <odoc>
 * <key>isUUID(aObj) : boolean</key>
 * Returns true if aObj is an UUID.
 * </odoc>
 */
const isUUID = function(obj) {
	if (isString(obj) && obj.match(/^\b[0-9a-f]{8}\b-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-\b[0-9a-f]{12}\b$/)) {
		return true;
	} else {
		return false;
	}
}

/**
 * <odoc>
 * <key>descType(aObject) : String</key>
 * Given aObject will try to return the apparent type withing: undefined, null, bytearray,
 * javaclass, java, boolean, array, number, string, function, date, map and object.
 * </odoc>
 */
const descType = function(aObj) {
	var __dt_t = typeof aObj
	if (__dt_t === 'boolean') return "boolean"
	if (__dt_t === 'string') return isNumber(aObj) ? "number" : "string"
	if (__dt_t === 'number' && !isNaN(aObj) && isFinite(aObj)) return "number"
	if (Array.isArray(aObj)) return "array"

	if (isUnDef(aObj)) return "undefined"
	if (isNull(aObj)) return "null"
	if (isByteArray(aObj)) return "bytearray"
	if (isJavaClass(aObj)) return "javaclass"
	if (isJavaObject(aObj)) return "java"
	if (isBoolean(aObj)) return "boolean"
	if (isArray(aObj)) return "array"
	if (isNumber(aObj)) return "number"
	if (isString(aObj)) return "string"
	if (isFunction(aObj)) return "function"
	if (isDate(aObj)) return "date"
	if (isMap(aObj)) return "map"
	if (isObject(aObj)) return "object"
}

/**
 * <odoc>
 * <key>af.fromJava2JS(aJavaObj) : Object</key>
 * Tries to convert the provided Java object to a native javascript object
 * </odoc>
 */
AF.prototype.fromJava2JS = function(aObj) {
	if (isUnDef(aObj)) return __
	if (isNull(aObj)) return null
	if (aObj instanceof java.lang.Boolean) return Boolean(aObj)
	if (aObj instanceof java.lang.Number) return Number(aObj)
	if (aObj instanceof java.lang.String) return String(aObj)
	if (aObj instanceof java.util.AbstractList) return af.fromJavaMap(aObj)
	if (isJavaArray(aObj)) aObj = af.fromJavaArray(aObj)
	if (isArray(aObj)) return pForEach(aObj, af.fromJava2JS)

	return aObj
}

/**
 * <odoc>
 * <key>toBoolean(aObj) : Boolean</key>
 * Tries to convert aObj (String, Number or Boolean) into a boolean value
 * </odoc>
 */
const toBoolean = function(aObj) {
	if (isBoolean(aObj)) return aObj;
	if (isNumber(aObj)) return Boolean(aObj);
	if (isString(aObj)) return (aObj.trim().toLowerCase() == 'true');
	return aObj;
}

var __loadedLibs
if (isUnDef(__loadedLibs)) __loadedLibs = {}

// Keep aliases and per-file monitors out of the public library metrics.
var __libAliases = Object.create(null), __libFiles = Object.create(null)
const __libEntry = af.sync(function(id, release) {
	var entry = __libFiles[id]
	if (release) {
		// Drop failed attempts only after all waiters have finished.
		if (--entry.users == 0 && !entry.loaded) delete __libFiles[id]
		return
	}
	if (isUnDef(entry)) entry = __libFiles[id] = { users: 0 }
	entry.users++
	return entry
}, {})

// Resolve symlinks on disk, preserving the exact entry inside an archive.
const __libIdentity = function(path) {
	var pos = path.indexOf("::")
	var file = pos < 0 ? path : path.substring(0, pos)
	try {
		return String(io.getCanonicalPath(file)) + (pos < 0 ? "" : path.substring(pos))
	} catch(e) {
		return path
	}
}

/**
 * <odoc format="markdown">
 * <key>loadLib(aLib, forceReload, aFunction) : boolean</key>
 * Loads a JavaScript library once, including when different oPack names or paths resolve to the same file.
 * Set `forceReload` to true to resolve and load it again. Returns true and calls `aFunction` after
 * a successful load. Returns false without calling the callback when already loaded.
 * </odoc>
 */
const loadLib = function(aLib, forceReload, aFunction) {
	// Preserve the fast name check and explicit resets of __loadedLibs.
	__signaturePolicyGuard(aLib)
	var name = aLib.toLowerCase(), force = forceReload || __loadedLibs[name] === false
	if (!force && (__loadedLibs[name] || __libAliases[name])) return false

	// Serialize only candidates that resolve to the same file.
	var loaded = __loadScript(aLib, __flags.OAF_PRECOMPILE_LEVEL >= 2, (path, execute) => {
		var id = __libIdentity(path), entry = __libEntry(id)
		try {
			return af.sync(function() {
				// A recursive load on the initializing thread must not run the script again.
				if (entry.loading) return false
				if (!force && entry.loaded) {
					__libAliases[name] = true
					return false
				}

				// Publish only after successful execution, before running the callback.
				entry.loading = true
				try {
					execute()
					entry.loaded = true
					__loadedLibs[name] = true
					return true
				} finally {
					entry.loading = false
				}
			}, entry)()
		} finally {
			__libEntry(id, true)
		}
	})

	if (loaded && isDef(aFunction)) aFunction()
	return loaded
}

const isCoreCompiledLib = function(aClass) {
	var _lc = String(aClass).toLowerCase()
	return (_lc === "openaf_js" || _lc === "openafsigil_js")
}

// Maps a compiled library class name back to its source file name (e.g. owrap_format_js -> owrap.format.js);
// none of the bundled js/ file names contain underscores so every "_" was originally a "."
const __compiledClass2Source = aClass => String(aClass).replace(/_js$/, "").replace(/_/g, ".") + ".js"

/**
 * <odoc>
 * <key>loadCompiledLib(aLibClass, forceReload, aFunction, withSync) : boolean</key>
 * Loads the corresponding compiled javascript library class and keeps track if it was already loaded or not (in __loadedLibs).
 * Optionally you can force reload and provide aFunction to execute after the successful loading.
 * Returns true if successfull, false otherwise.
 * </odoc>
 */
const loadCompiledLib = function(aClass, forceReload, aFunction, withSync) {
	__signaturePolicyGuard(getOpenAFJar() + "::js/" + __compiledClass2Source(aClass))
	if (forceReload ||
		isUnDef(__loadedLibs[aClass.toLowerCase()]) ||
		__loadedLibs[aClass.toLowerCase()] == false) {
	var _libPath = getOpenAFJar() + "::js/" + __compiledClass2Source(aClass)
	var _loadCompiled = () => {
		try {
			af.runFromClass(af.newScriptInstance(aClass))
		} catch(e) {
			if (isCoreCompiledLib(aClass)) throw e
			if (String(e).match(/ClassNotFoundException|Missing compiled companion class/)) {
				try {
					if (loadCompiled(_libPath)) {
						af.runFromClass(af.newScriptInstance(aClass))
					} else {
						loadLib(_libPath, true)
					}
				} catch(_e) {
					loadLib(_libPath, true)
				}
			} else {
				loadLib(_libPath, true)
			}
		}
		__loadedLibs[aClass.toLowerCase()] = true
	}
	if (withSync) {
		sync(() => {
				_loadCompiled()
			}, __loadedLibs)
		} else {
			_loadCompiled()
		}
		if (isDef(aFunction)) aFunction()
		return true
	}

	return false;
}

const loadCompiledRequire = function(aClass, forceReload, aFunction) {
	var _libPath = getOpenAFJar() + "::js/" + __compiledClass2Source(aClass)
	__signaturePolicyGuard(_libPath)
	if (forceReload ||
		isUnDef(__loadedLibs[aClass.toLowerCase()]) ||
		__loadedLibs[aClass.toLowerCase()] == false) {
		try {
			af.runFromClass(af.newScriptInstance(aClass))
			var exp = {}, mod = { id: aClass, uri: aClass, exports: exp }
			global["__" + aClass](loadCompiledRequire, exp, mod)
			__loadedLibs[aClass.toLowerCase()] = true
			if (isDef(aFunction)) aFunction(mod.exports)
			return mod.exports
		} catch(e) {
			if (isCoreCompiledLib(aClass)) throw e
			if (String(e).match(/ClassNotFoundException|Missing compiled companion class/)) {
				try {
					if (loadCompiled(_libPath)) {
						af.runFromClass(af.newScriptInstance(aClass))
						var exp = {}, mod = { id: aClass, uri: aClass, exports: exp }
						global["__" + aClass](loadCompiledRequire, exp, mod)
						__loadedLibs[aClass.toLowerCase()] = true
						if (isDef(aFunction)) aFunction(mod.exports)
						return mod.exports
					}
				} catch(_e) {
					// Fall back to source load below.
				}
			}
			var mod = require(_libPath)
			__loadedLibs[aClass.toLowerCase()] = true
			if (isDef(aFunction)) aFunction(mod)
			return mod
		}
	} else {
		if (isDef(global["__" + aClass])) {
			var exp = {}, mod = { id: aClass, uri: aClass, exports: exp }
			global["__" + aClass](loadCompiledRequire, exp, mod)
			return mod.exports
		} else {
			if (isCoreCompiledLib(aClass)) throw new Error("Compiled core library not loaded: " + aClass)
			return require(_libPath)
		}
	}
}

/**
 * <odoc>
 * <key>sync(aFunction, anObject)</key>
 * Will ensure that aFunction is synchronized, in multi-threaded scripts. Optionally you can provide
 * anObject to synchronized upon.
 * </odoc>
 */
const sync = function(aFunction, anObj) {
	var foundException = false;
	var exception;
	
	af.sync(function() {
		try {
			aFunction();
		} catch(e) {
			foundException = true;
			exception = e;
		}
	}, anObj)();
	
	if (foundException) throw exception;
}

/**
 * <odoc>
 * <key>syncFn(aFunction, anObject) : Object</key>
 * Will ensure that aFunction is synchronized, in multi-threaded scripts (alternative to sync). Optionally you can provide
 * anObject to synchronized upon. Returns the result of aFunction.
 * </odoc>
 */
const syncFn = function(aFunction, anObj) {
   var foundException = false, exception;

   var r = new Packages.org.mozilla.javascript.Synchronizer(function() { 
	  try { 
		 return aFunction();
	  } catch(e) {
		 foundException = true;
		 exception = e;
	  }
   }, anObj)();

   if (foundException) throw exception;
   return r;
}


//FROM https://github.com/gmac/pods.js
//BEGIN ------------------------------

//pods.js
//Tiny managers for module definition and dependency management.
//(c) 2012-2014 Greg MacWilliam.
//Freely distributed under the MIT license.

//Pod instance constructor function:
function Pod(name) {
	this.name = name;
	this._m = {};
}

//Pod static instance store:
Pod._m = {};

/**
 * <odoc>
 * <key>pods.define(aId, aDepsArray, aFactoryFunction)</key>
 * Defines a new module given aId, aDepsArray with depend id modules and a factory function.
 * </odoc>
 */
//Defines a new module.
//@param String id: the reference id for the module.
//@param Array deps: an optional array of dependency ids.
//@param Function factory: a factory function or exports object for the module.
Pod.define = function (id, deps, factory) {
	// Resolve dependency array:
	if (!(deps instanceof Array)) {
		factory = deps;
		deps = [];
	}
	
	// Error if id or factory were not provided:
	if (!id || !factory) {
		throw ('invalid definition');
	}
	
	// Resolve exports as a factory function:
	if (typeof factory != 'function') {
		var exports = factory;
		factory = function () {
			return exports;
		};
	}
	
	// Set new module definition:
	this._m[id] = {
		d: deps,
		f: factory
	};
	
	return this;
};

/**
 * <odoc>
 * <key>pods.declare(aId, exports)</key>
 * Declares a new module, aId, as the provided exports literal.
 * </odoc>
 */
//Declares a new module as the provided exports literal:
//Signature 1:
//@param String id: reference id of the module.
//@param Object exports: an object of any type to be assigned to the specified id.
//Signature 2:
//@param Object definitions: an object of key-value pairs to define as modules.
Pod.declare = function (id, exports) {
	var defs = id;
	
	if (typeof id == 'string') {
		defs = {};
		defs[id] = exports;
	}
	
	function factory(exports) {
		return function () {
			return exports;
		};
	}
	
	for (id in defs) {
		if (defs.hasOwnProperty(id)) {
			this.define(id, factory(defs[id]));
		}
	}
	return this;
};

/**
 * <odoc>
 * <key>pods.require(aIds, aCallbackFunction)</key>
 * Requires a module or a list of modules and all of its dependencies. Optionally you can provide
 * aCallbackFunction to inject the required modules into.
 * </odoc>
 */
//Requires a module. This fetches the module and all of its dependencies.
//@param String/Array req: the id (or list of ids) to require.
//@param Function callback: an optional callback to inject the required modules into.
Pod.require = function (req, callback) {
	var single = !(req instanceof Array);
	
	// Wrap a single dependency definition in an array.
	req = single ? [req] : req.slice();
	
	for (var i = 0; i < req.length; i++) {
		var id = req[i];
	
		if (this._m.hasOwnProperty(id)) {
			// Known module reference:
			// Pull module definition from key table.
			var mod = this._m[id];
	
			// If the module has no existing export,
			// Resolve dependencies and create module. 
			if (!mod.e) {
				// If module is active within the working dependency path chain,
				// throw a circular reference error.
				if (mod._) throw ('circular reference to ' + id);
	
				// Flag module as active within the path chain.
				mod._ = 1;
	
				// Run factory function with recursive require call to fetch dependencies:
				mod.e = mod.f.apply(null, this.require(mod.d));
	
				// Release module from the active path.
				mod._ = 0;
			}
	
			// Replace dependency reference with the resolved module.
			req[i] = mod.e;
		} else if (id === this.name || id === 'pod') {
			// Pod self-reference:
			req[i] = this;
		} else {
			// Error for undefined module references.
			throw (id + ' is undefined');
		}
	}
	
	// If a callback function was provided,
	// Inject dependency array into the callback.
	if (typeof callback == 'function') {
		callback.apply(null, req);
	}
	
	// If directly referenced by ID, return module.
	// otherwise, return array of all required modules.
	return single ? req[0] : req;
};

//Extend static methods to all instances:
Pod.prototype = {
	define: Pod.define,
	declare: Pod.declare,
	require: Pod.require
};

var pods;
if (isUnDef(pods)) pods = new Pod();

//FROM https://github.com/gmac/pods.js
//END --------------------------------

/**
 * 
 * loadRequire(anArrayOfPaths, useSandbox)
 * Will add the require function to the current scope. The require function optionally use anArrayOfPaths
 * to search for scripts. If anArrayOfPaths is not provided all opack directories and current working directory will be 
 * used. Optionally you can also useSandbox = true to ensure that require loading is "sandboxed". 
 *
 */
/*function loadRequire(paths, useSandbox) {
	function toURI(aPath) {
		return String(new java.io.File(aPath).toURI().toURL().toExternalForm());
	}
	
	if (isUnDef(paths)) {
		paths = [];
		var opackpaths = getOPackPaths(); 
		for(var opack in opackpaths) {
			paths.push(toURI(opackpaths[opack]));
		}
		paths.push(toURI(java.lang.System.getProperty("user.dir")));
	}
	
	af.loadRequire(paths, useSandbox);
}
loadRequire();
*/

/**
 * <odoc>
 * <key>require(aScript) : Object</key>
 * Will try to load aScript from the directories specified in the loadRequire function (by default all opack directories
 * plus the current working directory). Returns the exports object manipulated in aScript (note: results are cached)
 * </odoc>
 */
const require = function(aScript, force) {
	__signaturePolicyGuard(aScript)
	var o, f, exports = {}, module = { id: aScript, uri: aScript, exports: exports };
	
	if (isUnDef(require.cache)) require.cache = {};

	if (!force && isFunction(require.cache[aScript])) {
		f = require.cache[aScript];
	} else {	
		var fPath = aS => {
			if (!io.fileExists(aS)) {
				// Search one snapshot, keeping the last matching oPack.
				var origScript = String(aS), paths = __getOPackSnapshot().paths
				for(var opack in paths) {
					if (opack != "OpenAF") {
						var path = paths[opack] + "/" + origScript
						if (io.fileExists(path)) {
							aS = path
						}
					}
				}
			}
			return aS
		}

		if (aScript.match(/::/)) {
			var comps = aScript.match(/(.+)::(.+)/);
			plugin("ZIP");
			var zip = new ZIP();
			o = af.fromBytes2String(zip.streamGetFile(fPath(comps[1]), comps[2]));
		} else {	
			o = io.readFileString(fPath(aScript));
		}
		
		if (isUnDef(o)) throw "Couldn't load '" + aScript + "'"
		o = ";" + o
		__codeVerify(o, aScript)
		if (!__flags.OAF_CLOSED) o = __loadPreParser(o)
		f = new Function('require', 'exports', 'module', o);
		require.cache[aScript] = f;
	}

	f.call({}, require, exports, module);

	//exports = module.exports || exports;
	
	return module.exports;
}

// OpenWrap
//

var OpenWrap = function() {}
//if (isUnDef(OpenWrap))
//	OpenWrap = function() {}

//if (isUnDef(ow))
//	ow = new OpenWrap();

/**
 * <odoc>
 * <key>ow.loadDebug()</key>
 * Loads OpenWrap debug functionality.
 * </odoc>
 */
OpenWrap.prototype.loadDebug = function() { loadCompiledLib("owrap_debug_js"); if (isUnDef(ow.debug)) { ow.debug = new OpenWrap.debug(); /*pods.declare("ow.debug", ow.debug);*/ }; return ow.debug; };
/**
 * <odoc>
 * <key>ow.loadDev()</key>
 * Loads OpenWrap dev functionality. Basically functions being tested.
 * </odoc>
 */
OpenWrap.prototype.loadDev = function() { loadCompiledLib("owrap_dev_js"); if (isUnDef(ow.dev)) { ow.dev = new OpenWrap.dev(); /*pods.declare("ow.dev", ow.dev);*/ }; return ow.dev; };
/**
 * <odoc>
 * <key>ow.loadNet()</key>
 * Loads OpenWrap net functionality. Basically functions for net.
 * </odoc>
 */
OpenWrap.prototype.loadNet = function() { loadCompiledLib("owrap_net_js"); if (isUnDef(ow.net)) { ow.net = new OpenWrap.net(); /*pods.declare("ow.net", ow.net);*/ }; return ow.net; };
/**
 * <odoc>
 * <key>ow.loadSec()</key>
 * Loads OpenWrap sec functionality. Basically functions for sec.
 * </odoc>
 */
OpenWrap.prototype.loadSec = function() { loadCompiledLib("owrap_sec_js"); if (isUnDef(ow.sec)) { ow.sec = new OpenWrap.sec(); /*pods.declare("ow.sec", ow.sec);*/ }; return ow.sec; };
/**
 * <odoc>
 * <key>ow.loadFormat()</key>
 * Loads OpenWrap format functionality. Basically functions to help with the formatting of strings, numbers, dates, etc...
 * </odoc>
 */
//OpenWrap.prototype.loadFormat = function() { loadLib(getOpenAFJar() + "::js/owrap.format.js"); ow.format = new OpenWrap.format(); pods.declare("ow.format", ow.format); return ow.format; }
OpenWrap.prototype.loadFormat = function() { loadCompiledLib("owrap_format_js"); if (isUnDef(ow.format)) { ow.format = new OpenWrap.format(); /*pods.declare("ow.format", ow.format);*/ }; return ow.format; };
/**
 * <odoc>
 * <key>ow.loadTest()</key>
 * Loads OpenWrap test functionality. Basically functions to unit test other functionality.
 * </odoc>
 */
//OpenWrap.prototype.loadTest = function() { loadLib(getOpenAFJar() + "::js/owrap.test.js"); ow.test = new OpenWrap.test(); pods.declare("ow.test", ow.test); return ow.test; }
OpenWrap.prototype.loadTest = function() { loadCompiledLib("owrap_test_js"); if (isUnDef(ow.test)) { ow.test = new OpenWrap.test(); /*pods.declare("ow.test", ow.test);*/ }; return ow.test; };
/**
 * <odoc>
 * <key>ow.loadAI()</key>
 * Loads OpenWrap AI functionality.
 * </odoc>
 */
//OpenWrap.prototype.loadAI = function() { loadLib(getOpenAFJar() + "::js/owrap.ai.js"); ow.ai = new OpenWrap.ai(); pods.declare("ow.ai", ow.ai); return ow.ai; }
OpenWrap.prototype.loadAI = function() { loadCompiledLib("owrap_ai_js"); if (isUnDef(ow.ai)) { ow.ai = new OpenWrap.ai(); /*pods.declare("ow.ai", ow.ai);*/ }; return ow.ai; };
/**
 * <odoc>
 * <key>ow.loadServer()</key>
 * Loads OpenWrap Server functionality. Basically functions to wrap access to server functionality.
 * </odoc>
 */
//OpenWrap.prototype.loadServer = function() { loadLib(getOpenAFJar() + "::js/owrap.server.js"); ow.server = new OpenWrap.server(); pods.declare("ow.server", ow.server); return ow.server; }
OpenWrap.prototype.loadServer = function() {
  loadCompiledLib("owrap_server_js")
  if (isUnDef(ow.server)) ow.server = new OpenWrap.server()
  if (isUnDef(ow.server.oauth)) loadLib(getOpenAFJar() + "::js/owrap.server.oauth.js")
  if (isUnDef(ow.server.oauth.authorizationServer)) loadLib(getOpenAFJar() + "::js/owrap.server.oauth.as.js")
  return ow.server
}
/**
 * <odoc>
 * <key>ow.loadMetrics()</key>
 * Loads OpenWrap Metrics functionality. Basically functions to wrap access to server functionality.
 * </odoc>
 */
/**
 * <odoc>
 * <key>ow.loadInstrumentation()</key>
 * Loads the opt-in generic instrumentation module. Loading does not enable capture.
 * </odoc>
 */
OpenWrap.prototype.loadInstrumentation = function() { loadCompiledLib("owrap_instrumentation_js"); if (isUnDef(ow.instrumentation)) ow.instrumentation = new OpenWrap.instrumentation(); return ow.instrumentation; }

//OpenWrap.prototype.loadMetrics = function() { loadLib(getOpenAFJar() + "::js/owrap.server.js"); ow.server = new OpenWrap.server(); pods.declare("ow.server", ow.server); return ow.server; }
OpenWrap.prototype.loadMetrics = function() { loadCompiledLib("owrap_metrics_js"); if (isUnDef(ow.metrics)) { ow.metrics = new OpenWrap.metrics(); /*pods.declare("ow.metrics", ow.metrics);*/ }; return ow.metrics; };
/**
 * <odoc>
 * <key>ow.loadPython()</key>
 * Loads OpenWrap Python functionality.
 * </odoc>
 */
//OpenWrap.prototype.loadPython = function() { loadLib(getOpenAFJar() + "::js/owrap.server.js"); ow.server = new OpenWrap.server(); pods.declare("ow.server", ow.server); return ow.server; }
OpenWrap.prototype.loadPython = function() { loadCompiledLib("owrap_python_js"); if (isUnDef(ow.python)) { ow.python = new OpenWrap.python(); /*pods.declare("ow.python", ow.python);*/ }; return ow.python; };
/**
 * <odoc>
 * <key>ow.loadTemplate()</key>
 * Loads OpenWrap template functionality. Basically functions to wrap access to Handlebars functionality.
 * </odoc>
 */
//OpenWrap.prototype.loadTemplate = function() { loadLib(getOpenAFJar() + "::js/owrap.template.js"); ow.template = new OpenWrap.template(); pods.declare("ow.template", ow.template); return ow.template; }
OpenWrap.prototype.loadTemplate = function() { loadCompiledLib("owrap_template_js"); if (isUnDef(ow.template)) { ow.template = new OpenWrap.template(); /*pods.declare("ow.template", ow.template);*/ }; return ow.template; };
/**
 * <odoc>
 * <key>ow.loadObj()</key>
 * Loads OpenWrap object functionality. 
 * </odoc>
 */
//OpenWrap.prototype.loadObj = function() { loadLib(getOpenAFJar() + "::js/owrap.obj.js"); ow.obj = new OpenWrap.obj(); pods.declare("ow.obj", ow.obj); return ow.obj; }
OpenWrap.prototype.loadObj = function() { loadCompiledLib("owrap_obj_js"); if (isUnDef(ow.obj)) { ow.obj = new OpenWrap.obj(); /*pods.declare("ow.obj", ow.obj);*/ }; return ow.obj; };
/**
 * <odoc>
 * <key>ow.loadCh()</key>
 * Loads OpenWrap channels functionality. 
 * </odoc>
 */
//OpenWrap.prototype.loadCh = function() { loadLib(getOpenAFJar() + "::js/owrap.ch.js"); ow.ch = new OpenWrap.ch(); pods.declare("ow.ch", ow.ch); return ow.ch; }
OpenWrap.prototype.loadCh = function() { loadCompiledLib("owrap_ch_js"); if (isUnDef(ow.ch)) { ow.ch = new OpenWrap.ch(); /*pods.declare("ow.ch", ow.ch);*/ }; return ow.ch; };
/**
 * <odoc>
 * <key>ow.loadOJob()</key>
 * Loads OpenWrap oJob functionality. 
 * </odoc>
 */
//OpenWrap.prototype.loadOJob = function() { loadLib(getOpenAFJar() + "::js/owrap.oJob.js"); ow.oJob = new OpenWrap.oJob(); pods.declare("ow.oJob", ow.oJob); return ow.oJob; }
OpenWrap.prototype.loadOJob = function() { loadCompiledLib("owrap_oJob_js"); if (isUnDef(ow.oJob)) { ow.oJob = new OpenWrap.oJob(); /*pods.declare("ow.oJob", ow.oJob);*/ }; return ow.oJob; };
/**
 * <odoc>
 * <key>ow.loadOBook()</key>
 * Loads OpenWrap oBook functionality. 
 * </odoc>
 */
OpenWrap.prototype.loadOBook = function() { loadCompiledLib("owrap_oBook_js"); if (isUnDef(ow.oBook)) { ow.oBook = new OpenWrap.oBook(); /*pods.declare("ow.oBook", ow.oBook)*/ }; return ow.oBook }
/**
 * <odoc>
 * <key>ow.loadJava()</key>
 * Loads OpenWrap Java functionality. 
 * </odoc>
 */
OpenWrap.prototype.loadJava = function() { loadCompiledLib("owrap_java_js"); if (isUnDef(ow.java)) { ow.java = new OpenWrap.java(); /*pods.declare("ow.java", ow.java);*/ }; return ow.java; };

/**
 * <odoc>
 * <key>ow.loadDesktop(aOptions) : ow.desktop</key>
 * Loads the optional provider-independent HTML desktop facade. JavaFX support is supplied
 * by the plugin-DesktopJavaFX oPack. Toolkit initialization is deferred until the first operation.
 * </odoc>
 */
OpenWrap.prototype.loadDesktop = function(options) {
  loadCompiledLib("owrap_desktop_js")
  if (isUnDef(ow.desktop)) ow.desktop = new OpenWrap.desktop(options)
  else if (isDef(options)) ow.desktop.__configure(options)
  return ow.desktop
}

/**
 * <odoc>
 * <key>ow.loadScreen(aOptions) : ow.screen</key>
 * Loads the OpenWrap Screen TUI and terminal styling/layout library.
 * Provides full UTF-8/Unicode measurement, 16/256/truecolor ANSI and hex/RGB styling,
 * bold/italic/underline/faint/strikethrough/reverse attributes, left/center/right alignment,
 * spacing, box-drawing panels, and interactive terminal views (integrating with ow.desktop TUI).
 * </odoc>
 */
OpenWrap.prototype.loadScreen = function(options) {
  loadCompiledLib("owrap_screen_js")
  if (isUnDef(ow.screen)) ow.screen = new OpenWrap.screen(options)
  else if (isDef(options)) ow.screen.configure(options)
  return ow.screen
}

var ow = new OpenWrap()

/**
 * <odoc format="markdown">
 * <key>loadHandlebars()</key>
 * <![CDATA[
 * Loads the Handlebars javascript library into scope. Example:
 *
 * ```javascript
 * loadHandlebars();
 * var source = "<m>{{#each lines}}\t<s name=\"{{key}}\">{{value}}</s>\n{{/each}}\n</m>";
 * var data = { "lines": [ { "name": "n1", "value": "v1" }, { "name": "n2", "value": "v2" } ] };
 * var template = Handlebars.compile(source);
 * print(template(data));
 * data.lines.push({"name": "n3", "value": "v3"});
 * print(template(data));
 * ```
 *
 * See more documentation in: http://handlebarsjs.com/
 * ]]>
 * </odoc>
 */
const loadHandlebars = function() {
	var res = loadCompiledLib("handlebars_js");
	if (res) pods.declare("Handlebars", loadHandlebars());
}

/**
 * <odoc format="markdown">
 * <key>loadUnderscore()</key>
 * <![CDATA[
 * Loads the Underscore javascript library into scope (using the Lodash alternative).
 *
 * See more in: http://underscorejs.org and https://lodash.com/docs
 * ]]>
 * </odoc>
 */
const loadUnderscore = function() {
	/*var res = loadCompiledLib("lodash_js");
	if (res) pods.declare("Underscore", loadUnderscore());
	if (res) pods.declare("Lodash", loadUnderscore());*/
	try {
		loadCompiledLib("lodash_js");
	} catch(e) {
		loadLib(getOpenAFJar() + "::js/lodash.js");
	}
}

/**
 * <odoc format="markdown">
 * <key>loadFuse()</key>
 * <![CDATA[
 * Loads the FuseJS javascript library into scope.
 *
 * See more in: http://fusejs.io/
 * ]]>
 * </odoc>
 */
const loadFuse = function() {
	var res = loadCompiledLib("fusejs_js");
	if (res) pods.declare("FuseJS", loadFuse());
}

/**
 * <odoc>
 * <key>loadDiff()</key>
 * Loads the JsDiff javascript library into scope (check https://github.com/kpdecker/jsdiff).
 * </odoc>
 */
const loadDiff = function() {
	var res = loadCompiledLib("diff_js");
	global.JsDiff = global.Diff;
	if (res) pods.declare("JsDiff", loadDiff());
}

/**
 * <odoc>
 * <key>loadAjv()</key>
 * Loads the bundled Ajv v8 JSON Schema validator as global Ajv. OpenAF schema helpers automatically load it
 * and configure formats, draft routing and compatibility options. See ow.obj.schemaInit and docs/json-schema.md.
 * </odoc>
 */
const loadAjv = function() {
	var res = loadCompiledLib("ajv_js");
	if (res) pods.declare("Ajv", loadAjv());
}

/**
 * <odoc format="markdown">
 * <key>loadLodash()</key>
 * <![CDATA[
 * Loads the Lodash javascript library.
 *
 * See more in https://lodash.com/docs
 * ]]>
 * </odoc>
 */
const loadLodash = function() {
	loadUnderscore();
}

/**
 * <odoc>
 * <key>loadHelp()</key>
 * Loads into scope the ODoc objects for documentation support.
 * </odoc>
 */
const loadHelp = function() {
	var res = loadCompiledLib("odoc_js");
	if (res) pods.declare("Help", loadHelp());
}

var __odocsurl;
if (isUnDef(__odocsurl)) __odocsurl = __odoc;
var __odocs, __odocsfiles = [];
var __offlineHelp;
if (isUnDef(__offlineHelp)) {
	/*if (noHomeComms)
		__offlineHelp = true;
	else
		__offlineHelp = false;*/
	__offlineHelp = true;
}


/**
 * <odoc>
 * <key>setOfflineHelp(aBoolean)</key>
 * Forces help (odoc) to be retrieved locally (if aBoolean is true) or reestablishes the normal behaviour
 * of loading local documentation with online fallback and background refresh (if aBoolean is false)
 * </odoc>
 */
const setOfflineHelp = function(aBoolean) {
	__offlineHelp = aBoolean;
	if (isDef(__odocs)) {
		__odocs.offline = aBoolean
		__odocs = undefined
	}
	__odocsfiles = []
}

/**
 * <odoc>
 * <key>searchHelp(aTerm, aPath, anArrayOfIds) : Array</key>
 * Searches the OpenAF ODoc help system for a specific term. Optionally you can provide a path of where to 
 * search for ODoc help files. A unique result returns an array with one map containing id, key, fullkey
 * and raw text, plus format for explicitly marked entries. Ambiguous results contain id and key only.
 * Matches prefer case-sensitive exact keys, then case-insensitive exact keys, then substrings.
 * Returns an empty array when nothing is found. Optionally restrict by anArrayOfIds.
 * </odoc>
 */
const searchHelp = function(aTerm, aPath, aId) {
	loadHelp();

	if (isUnDef(__odocs)) __odocs = new ODocs(__, __, __odocsurl, __offlineHelp);
	if (isDef(aPath)) __odocs.loadFile(aPath);
	var keys = __odocs.search(aTerm, aId);

	// Discover package subjects once, including duplicates of a core key.
	{
		var newloaded = false;
		var paths = [ getOpenAFJar() ];
		try {
			paths = paths.concat(Object.keys(__getOPackSnapshot().packages))
		} catch(e) {
		}
		paths.forEach(path => {
			if (!(path.match(/\.(jar|db|zip)$/i))) path += "/"
			if (__odocsfiles.indexOf(path) < 0) {
				__odocs.loadFile(path);
				__odocsfiles.push(path);
				newloaded = true;
			}
		});

		// Try again now with the extra odocs loaded
		if (newloaded) keys = __odocs.search(aTerm, aId);
	}
	
	if (keys.length == 1) {
		var contents = __odocs.get(keys[0].id, keys[0].key);
		if (isUnDef(contents)) return []
		var result = {
			"id": keys[0].id,
			"key": keys[0].key,
			"fullkey": contents.k,
			"text": contents.t
		}
		if (isDef(contents.format)) result.format = contents.format
		return [ result ]
	}
	return uniqArray(keys);
}

/**
 * <odoc>
 * <key>saveHelp(aPath, aMapOfFiles)</key>
 * Given aMapOfFiles mapping subject ids to JavaScript or Java source filenames, each file will
 * be processed for ODoc XML tags and the corresponding ODoc database will be generated on the 
 * provided aPath suitable for offline use.
 * </odoc>
 */
const saveHelp = function(aPath, aMapOfFiles) {
	loadHelp();
	
	var odgen = new ODocsGen(aMapOfFiles);
	var odsave = new ODocs(aPath + "/", odgen.getODoc());
	odsave.save();
}

/**
 * <odoc>
 * <key>saveHelpWeb(aPath, aMapOfFiles)</key>
 * Given aMapOfFiles mapping subject ids to JavaScript or Java source filenames, each file will
 * be processed for ODoc XML tags and the corresponding ODoc database will be generated on the 
 * provided aPath suitable for online use.
 * </odoc>
 */
const saveHelpWeb = function(aPath, aMapOfFiles) {
	loadHelp();
	
	var odgen = new ODocsGen(aMapOfFiles);
	var odsave = new ODocs(aPath, odgen.getODoc());
	odsave.saveWeb();
}

// InMem DB HELP functions

/**
 * <odoc>
 * <key>createDBInMem(aName, dontClose, aLogin, aPass, inMemFileSystem, inMemCompressed, useNIO) : DB</key>
 * Creates a DB object instantiated with an in-memory database for the given name. Optionally you can 
 * specify that you don't want it to close on db.close (but all data will be lost on exiting OpenAF).
 * Optionally you can also specify aLogin and aPass. This is a H2 database so do check more documentation
 * on http://www.h2database.com/. 
 * Also optionally you can specify if you want the in-memory database to be file based (inMemFileSystem) which 
 * is slower than normal; to be compressed (inMemCompressed) which is slower than normal and inMemFileSystem;
 * to store data outside the VM's heap (useNIO). Do note that if inMemFileSystem and inMemCompressed are selected
 * only inMemCompressed will be used. And useNIO will only affect inMemFileSystem or inMemCompressed options.
 * </odoc>
 */
const createDBInMem = function(aName, dontClose, aLogin, aPass, inMemFileSystem, inMemCompressed, useNIO) {
	var suffix = (dontClose) ? ";DB_CLOSE_DELAY=-1" : "";
	var login = (isUnDef(aLogin)) ? "sa" : aLogin;
	var pass = (isUnDef(aPass)) ? "sa" : aPass;
	var type = "mem";
	if (inMemFileSystem) type = "memFS";
	if (inMemCompressed) type = "memLZF";
	if ((inMemFileSystem || inMemCompressed) && useNIO) type = "nio" + type.replace(/mem/, "Mem");
	
	return new DB("org.h2.Driver", "jdbc:h2:" + type + ":" + aName, login, pass);
}

/**
 * <odoc>
 * <key>createDBServer(aFile, aPort, aLogin, aPass) : DB</key>
 * Creates a DB object instantiated with a server based H2 database, on the provided aPort (defaults to 9090), for the aFile provided. Optionally you can use
 * aLogin and aPass(word).
 * </odoc>
 */
const createDBServer = function(aFile, aPort, aLogin, aPass) {
	aPort = _$(aPort).isNumber().default(9090);
	aFile = _$(aFile).isString().$_("Please provide a filename");

	return new DB("org.h2.Driver", "jdbc:h2:" + aFile + ";AUTO_SERVER=TRUE;AUTO_SERVER_PORT=" + aPort, aLogin, aPass);
};

/**
 * <odoc>
 * <key>createDB(aFile, aLogin, aPass) : DB</key>
 * Creates a DB object instantiated with a file based H2 database for the aFile provided. Optionally you can use
 * aLogin and aPass(word).
 * </odoc>
 */
const createDB = function(aFile, aLogin, aPass) {
	aFile = _$(aFile).isString().$_("Please provide a filename");
	return new DB("org.h2.Driver", "jdbc:h2:" + io.getCanonicalPath(aFile), aLogin, aPass);
};

/**
 * <odoc>
 * <key>showH2Console() : Console</key>
 * Instantiates and returns a H2 Console object openning a browser (if possible) to interact with the H2 Console. With 
 * the returned object you can later invoke .shutdown() or unload it from the console. Invoking a second time will result in
 * a port bind error since it the first instance wasn't shutdown.
 * </odoc>
 */
const showH2Console = function() {
	var o = new Packages.org.h2.tools.Console();
	o.runTool();
	return o;
};

/**
 * <odoc>
 * <key>persistDBInMem(aDB, aFilename) : Array</key>
 * Tries to persist a in-memory database, aDB object, previously created by the function createDBInMem into a SQL aFilename.
 * This can later be used to load again using the loadDBInMem function.
 * </odoc>
 */
const persistDBInMem = function(aDB, aFilename) {
	return aDB.q("script to '" + aFilename + "'");
}

/**
 * <odoc>
 * <key>loadDBInMem(aDB, aFilename)</key>
 * Tries to load to a in-memory database, aDB object, previously created by the function createDBInMem from a SQL aFilename
 * probably created by the function persistDBInMem.
 * </odoc>
 */
const loadDBInMem = function(aDB, aFilename) {
	return aDB.u("runscript from '" + aFilename + "'");
}

/**
 * <odoc>
 * <key>traverse(aObject, aFunction) : Map</key>
 * Traverses aObject executing aFunction for every single element. The aFunction will receive the arguments: aKey, aValue, aPath, aObject.
 * </odoc>
 */
const traverse = function(aObject, aFunction, aParent) {
	if (__flags.ALTERNATIVES.traverse) {
		let stack = [{ obj: aObject, keys: (isJavaObject(aObject)) ? [] : Object.keys(aObject), parent: "" }]

		while (stack.length > 0) {
		  let _d = stack.pop()
		  for(let _key in _d.keys) {
			var __k = _d.keys[_key]
			let value = _d.obj[__k]
			if (isDef(value) && !isNull(value) && (isArray(value) || isMap(value))) {
			  let newParent = _d.parent + (isNaN(Number(__k)) ? `.${__k}` : (isNumber(__k) ? `[${__k}]` : `["${__k}"]`))
			  stack.push({ obj: value, keys: (isJavaObject(value)) ? [] : Object.keys(value), parent: newParent })
			}
			aFunction(__k, value, _d.parent, _d.obj) 
		  }
		}
	} else {
		var keys = (isJavaObject(aObject)) ? [] : Object.keys(aObject);
		var parent = isUnDef(aParent) ? "" : aParent;

		for(var i in keys) {
			if (isObject(aObject[keys[i]])) {
				var newParent = parent + ((isNaN(Number(keys[i]))) ? 
								"." + keys[i] : 
								(isNumber(keys[i]) ? "[" + keys[i] + "]" : "[\"" + keys[i] + "\"]"));
				traverse(aObject[keys[i]], aFunction, newParent, aObject);
			}
			
			aFunction(keys[i], aObject[keys[i]], parent, aObject);
		}
	}
}

/**
 * <odoc>
 * <key>searchKeys(aObject, aSearchKey, useCase, actFunc) : Map</key>
 * Traverses aObject looking for key matches, ignoring case if useCase is true, of the regular expression aSearchKey.
 * Each element found is added to the returned Map. The element key will represent the path from aObject to it. Tip: The actFunc 
 * can use ow.obj.setPath to replace a value: "(key, value, path) => { ow.obj.setPath(aObject, path + '.' + key, replaceValue); }"
 * </odoc>
 */
const searchKeys = function(aObject, aSearchKey, useCase, actFunc) {
	var res = {};
	var usecase = useCase ? "" : "i";
	
	traverse(aObject, function(key, value, path) {
		if (key.match(new RegExp(aSearchKey, usecase))) {
			res[path + ((isNaN(Number(key))) ? "." + key : "[\"" + key + "\"]")] = (typeof value == 'object') ? clone(value) : value;
			if (isDef(actFunc) && isFunction(actFunc)) actFunc(key, value, path);
		}
	});
	return res;
}

/**
 * <odoc>
 * <key>searchValues(aObject, aSearchValue, useCase, actFunc) : Map</key>
 * Traverse aObject looking for value matches, ignoring case if useCase is true, of the regular expression aSearchKey. 
 * Each value found is added to the returned Map linked to the path representation of where it was found. Optionally
 * you can provide an actFunc that receives the key, value and path. Tip: The actFunc can use ow.obj.setPath to 
 * replace a value: "(key, value, path) => { ow.obj.setPath(aObject, path + '.' + key, replaceValue); }"
 * </odoc>
 */
const searchValues = function(aObject, aSearchValue, useCase, actFunc) {
	var res = {};
	var usecase = useCase ? "" : "i";
	
	traverse(aObject, function(key, value, path) {
		if (String(value).match(new RegExp(aSearchValue, usecase))) {
			res[path + ((isNaN(Number(key))) ? "." + key : "[\"" + key + "\"]")] = (typeof value == 'object') ? clone(value) : value;
			if (isDef(actFunc) && isFunction(actFunc)) actFunc(key, value, path);
		}
	});
	return res;
}

/**
 * <odoc>
 * <key>mapArray(anArray, selectors, limit) : Array</key>
 * Helper functions to map selectors (inputs for ow.obj.getPath) from anArray returning the filtered array. IF
 * selectors is a string or just one array entry the result will be an array with just the value results.
 * Optionally you can also limit the number of results to the first "limit" (number).
 * </odoc>
 */
const mapArray = function(anArray, selectors, limit) {
	_$(anArray).isArray("Please provide an array.");
	var res = [], c = 1;

	if (isString(selectors)) selectors = [ selectors ];
	if (isArray(selectors)) {
		for(var jj in anArray) {
			if (isDef(limit) & isNumber(limit)) {
				if (c > limit) {
					return res;
				} else {
					c++;
				}
			} 
			ow.loadObj();
			var entry = {};
			if (selectors.length == 1) {
				entry = ow.obj.getPath(anArray[jj], selectors[0]);
			} else {
				for(var ii in selectors) {
					entry[selectors[ii]]= ow.obj.getPath(anArray[jj], selectors[ii]);
				}
			}
			res.push(entry);
		}
	}

	return res;
}

/**
 * <odoc>
 * <key>searchArray(anArray, aPartialMap, useRegEx, ignoreCase, useParallel) : Array</key>
 * Shortcut to ow.obj.searchArray.
 * </odoc>
 */
const searchArray = function(anArray, aPartialMap, useRegEx, ignoreCase, useParallel) {
	ow.loadObj()
	return ow.obj.searchArray(anArray, aPartialMap, useRegEx, ignoreCase, useParallel)
}

/**
 * <odoc>
 * <key>flatten(aObject, noKeyValSeparation) : Array</key>
 * Given aObject it will traverse it and create an array where each element will have a key and a val(ue). The key will 
 * begin with a "." whenever it's a children key on aObject. This function is useful when trying to find specific keys
 * or values across a Map. Optionally you can specify that you don't want each array element with the key and the value
 * as separate elements but rather a directly as key and value.
  * </odoc>
 */
const flatten = function(aObject, noKeyValSeparation) {
	var f = []; 
	traverse(aObject, function(key, val, pat) { 
		var e = {};
		if (noKeyValSeparation) 
			e[pat + (pat.length > 0 ? "." : "") + key] = (typeof val =='object') ? clone(val) : val; 
		else
			e = { 
				"key": pat + (pat.length > 0 ? "." : "") + key,
				"val": (typeof val =='object') ? clone(val) : val
			};
		f.push(e); 
	});
	return f;
}

/**
 * <!--odoc>
 * <key>showDebugger(shouldRedirect)</key>
 * Starts the a graphical Rhino debugger instance, typically from the openaf-console. The stdin, stdout and stderr
 * can be redirected to the debugger by having shouldRedirect = true. The Rhino context will be shared between the
 * debugger and the original script that invoked it (for example: openaf-console).
 * </odoc-->
 */
/*function showDebugger(shouldRedirect) {
	print("Trying to create a debugger instance...");
	af.showDebugger(shouldRedirect);
	print("Please use File|Run to select the script you wish to debug.");
}*/

/**
 * <odoc>
 * <key>openInBrowser(anURL) : Boolean</key>
 * Tries to open anURL on the current OS desktop browser. Returns false if it's unable to open the OS desktop browser for some reason.
 * </odoc>
 */
const openInBrowser = function(aURL) {
	try { 
		java.awt.Desktop.getDesktop().browse(new java.net.URI(aURL)); 
		return true;
	} catch(e) { 
		return false;
	}
}

/**
 * <odoc>
 * <key>checkLatestVersion() : String</key>
 * Tries to determine what is the latest available version for OpenAF. Compare it with getVersion() to determine
 * if you need an update.
 * </odoc>
 */
const checkLatestVersion = function() {	
	plugin("HTTP");
	var version = -1;
	if (noHomeComms) return version;

	var homeServerURLs2 = __openafRelease;
	
	homeServerURLs2.forEach(function(aURL) {
		try { 
			var homeServer2 = new HTTP(aURL, undefined, undefined, undefined, false, 2500);
			version = homeServer2.response().trim();
		} catch(e) {
		}
	});
	
	return version;
}



/**
 * <odoc format="markdown">
 * <key>sh(commandArguments, aStdIn, aTimeout, shouldInheritIO, aDirectory, returnMap, callbackFunc, anEncoding, dontWait, envsMap, exitCallback) : String</key>
 * <![CDATA[
 * Executes `commandArguments` (a string or an array of strings) through the operating system shell as a shortcut for `AF.sh`.
 *
 * - `aStdIn`: optional standard input.
 * - `aTimeout`: optional execution timeout.
 * - `shouldInheritIO`: when true, inherits stdout, stderr and stdin from OpenAF. When false or undefined, returns the command's stdout.
 * - `aDirectory`: optional working directory.
 * - `envsMap`: a map of strings that replaces the environment variables.
 * - `returnMap`: when true, returns a map with `stdout`, `stderr` and `exitcode`.
 *
 * Check `__exitcode` and `__stderr` for the command exit code and stderr output.
 *
 * When `shouldInheritIO` is false or undefined, `callbackFunc` can receive an output stream, an error stream and an input stream (see `af.sh` for an example). With a callback, stdout and stderr are unavailable in the returned map.
 *
 * An optional `exitCallback` receives the exit code.
 * ]]>
 * </odoc>
 */
const sh = function(commandArguments, aStdIn, aTimeout, shouldInheritIO, aDirectory, returnMap, callbackFunc, anEncoding, dontWait, envsMap, exitCallback) {
	if (typeof commandArguments == "string") {
		if (java.lang.System.getProperty("os.name").match(/Windows/)) {
			return af.sh(["cmd", "/c", commandArguments], aStdIn, aTimeout, shouldInheritIO, aDirectory, returnMap, callbackFunc, anEncoding, dontWait, envsMap, exitCallback);
		} else {
			return af.sh(["/bin/sh", "-c", commandArguments], aStdIn, aTimeout, shouldInheritIO, aDirectory, returnMap, callbackFunc, anEncoding, dontWait, envsMap, exitCallback);
		}
	} else {
		return af.sh(commandArguments, aStdIn, aTimeout, shouldInheritIO, aDirectory, returnMap, callbackFunc, anEncoding, dontWait, envsMap, exitCallback);
	}
}

/**
 * <odoc>
 * <key>findRandomOpenPort() : number</key>
 * Tries to find a random open port on all network interfaces. Useful to start network servers on an available port. 
 * </odoc>
 */
const findRandomOpenPort = function() {
	try {
		var s = new java.net.ServerSocket(0);
		var port = s.getLocalPort();
		s.close();
		return port;
	} catch(e) {
		return -1;
	}
}

// STREAM HANDLING
//

var __ioNIO = true;
/**
 * <odoc>
 * <key>ioSetNIO(aFlag)</key>
 * Sets the default use of NIO in ioStream* functions. It's overridden if the ioStream* function defines
 * a value for the useNIO function argument.
 * </odoc>
 */
const ioSetNIO = function(aFlag) {
	_$(aFlag).isBoolean();
	__ioNIO = aFlag;
}

/**
 * <odoc>
 * <key>ioStreamWrite(aStream, aString, aBufferSize, useNIO)</key>
 * Given a Java input or output stream helps to write aString into the same. Optionally you can provide a different
 * aBufferSize (default: 1024) and/or also specify that Java NIO functionality should be used. 
 * </odoc>
 */
const ioStreamWrite = function(aStream, aString, aBufferSize, useNIO) {
	if (isUnDef(useNIO) && isDef(__ioNIO)) useNIO = __ioNIO;
	if (useNIO) {
		Packages.org.apache.commons.io.IOUtils.write(aString, aStream, "utf-8");
	} else {
		ioStreamWriteBytes(aStream, af.fromString2Bytes(aString, "UTF-8"), aBufferSize, false)
	}
}

/**
 * <odoc>
 * <key>ioStreamWriteBytes(aStream, aArrayBytes, aBufferSize, useNIO)</key>
 * Given a Java input or output stream helps to write aArrayBytes into the same. Optionally you can provide a different
 * aBufferSize (default: 1024) and/or also specify that Java NIO functionality should be used. 
 * </odoc>
 */
const ioStreamWriteBytes = function(aStream, aArrayBytes, aBufferSize, useNIO) {
	if (isUnDef(useNIO) && isDef(__ioNIO)) useNIO = __ioNIO;
	if (useNIO) {
		Packages.org.apache.commons.io.IOUtils.write(aArrayBytes, aStream);
	} else {
		var bufferSize = (isUnDef(aBufferSize)) ? __flags.IO.bufferSize : aBufferSize;
		if (bufferSize <= 0 || Math.floor(bufferSize) != bufferSize) throw "aBufferSize must be a positive integer"
		var channel;
		try {
			channel = aStream.getChannel();
		} catch(e) {
			channel = java.nio.channels.Channels.newChannel(aStream);
		}
		var buffer = java.nio.ByteBuffer.allocate(bufferSize);

		for (var offset = 0; offset < aArrayBytes.length;) {
			var length = Math.min(bufferSize, aArrayBytes.length - offset)
			buffer.clear()
			buffer.put(aArrayBytes, offset, length)
			buffer.flip()
			while (buffer.hasRemaining()) {
				channel.write(buffer)
			}
			offset += length
		}
	}
}

/**
 * <odoc>
 * <key>ioStreamRead(aStream, aFunction, aBufferSize, useNIO, encoding)</key>
 * Given a Java input or output stream helps to read strings by using aFunction with a string argument for each buffer size 
 * (default 1024 characters). Optionally you can provide a different aBufferSize (default: 1024) and/or also specify that 
 * Java NIO functionality should be used. If aFunction returns true the read operation stops.
 * </odoc>
 */
const ioStreamRead = function(aStream, aFunction, aBufferSize, useNIO, encoding) {
	if (isUnDef(useNIO) && isDef(__ioNIO)) useNIO = __ioNIO;
	encoding = _$(encoding).isString().default(io.getDefaultEncoding());
	var bufferSize = (isUnDef(aBufferSize)) ? __flags.IO.bufferSize : aBufferSize;
	if (bufferSize <= 0 || Math.floor(bufferSize) != bufferSize) throw "aBufferSize must be a positive integer"
	var reader = new java.io.InputStreamReader(aStream, encoding)
	if (useNIO) reader = new java.io.BufferedReader(reader, bufferSize)
	var cbuf = java.lang.reflect.Array.newInstance(java.lang.Character.TYPE, bufferSize)
	var nRead
	try {
		while ((nRead = reader.read(cbuf, 0, bufferSize)) > 0) {
			if (aFunction(String(new java.lang.String(cbuf, 0, nRead))) == true) return
		}
	} finally {
		// The non-NIO API borrows its input; the NIO API owns and closes it.
		if (useNIO) reader.close()
	}
}

/**
 * <odoc>
 * <key>ioStreamReadLines(aStream, aFunctionPerLine, aSeparator, useNIO, anEncoding)</key>
 * Given aStream will read the entire buffer and call aFunctionPerLine(withALine) per each \n found.
 * Aditionally you can specify a different aSeparator for each line other than "\n". 
 * If aFunctionPerLine returns true the read operation stops. Optionally you can also provide anEncoding.
 * </odoc>
 */
const ioStreamReadLines = function(aStream, aFunction, aSeparator, useNIO, anEncoding) {
	if (isUnDef(useNIO) && isDef(__ioNIO)) useNIO = __ioNIO;
	var buf = "", go = true;
	if (isUnDef(aSeparator)) aSeparator = __separator;
	if (aSeparator.length == 0) throw "aSeparator must not be empty"

	ioStreamRead(aStream, function(buffer) {
		if (go) {
			var res;
			buf += buffer;
			while (buf.indexOf(aSeparator) >= 0) {
				res = aFunction(buf.substring(0, buf.indexOf(aSeparator)));
				buf = buf.substring(buf.indexOf(aSeparator) + aSeparator.length)
				if (res == true) { buf = ""; go = false; return true; }
			}
			return res;
		}
	}, __, useNIO, anEncoding);
	while (buf.indexOf(aSeparator) >= 0 && go) {
		var res = aFunction(buf.substring(0, buf.indexOf(aSeparator)));
		buf = buf.substring(buf.indexOf(aSeparator) + aSeparator.length)
		if (res == true) { buf = ""; go = false; return; }
	}
	if (buf.length > 0 && go) {
		var res = aFunction(buf);
		buf = "";
		if (res == true) { buf = ""; go = false; return; }
	}
}

// Internal text/stream bridges shared by codec consumers. Keep the older-runtime
// fallback in oafp src/include/streamFns.js in sync.
const __streamCodec = (() => {
  var IO = Packages.org.apache.commons.io, Codec = Packages.org.apache.commons.codec.binary
  var charset = value => java.nio.charset.Charset.forName(String(value || java.nio.charset.Charset.defaultCharset().name()))
  var use = (resources, fn) => {
    var result, failure, failed = false
    try { result = fn() } catch(e) { failure = e; failed = true }
    resources.forEach(resource => {
      try { resource.close() } catch(e) {
        if (!failed) { failure = e; failed = true }
        else {
          try { (failure.javaException || failure).addSuppressed(e.javaException || e) } catch(ignore) {}
        }
      }
    })
    if (failed) throw failure
    return result
  }
  var textInput = (text, encoding) => new IO.input.ReaderInputStream(new java.io.StringReader(String(text)), charset(encoding))
  var textOutput = (writer, encoding) => new IO.output.WriterOutputStream(writer, charset(encoding))
  var copy = (input, output) => { IO.IOUtils.copyLarge(input, output); output.flush() }
  var encode = (input, output, gzip) => {
    if (!gzip && isFunction(af.toBase64Stream)) return af.toBase64Stream(input, output, true)
    var base64 = new Codec.Base64OutputStream(IO.output.CloseShieldOutputStream.wrap(output), true, 0, null)
    use([base64], () => {
      if (gzip) {
        if (isFunction(io.gzipStream)) io.gzipStream(input, base64, true)
        else {
          var zipped = new java.util.zip.GZIPOutputStream(IO.output.CloseShieldOutputStream.wrap(base64))
          use([zipped], () => copy(input, zipped))
        }
      } else copy(input, base64)
    })
    output.flush()
  }
  var decode = (input, output, gzip) => {
    if (!gzip && isFunction(af.fromBase64Stream)) return af.fromBase64Stream(input, output, true)
    var base64 = new Codec.Base64InputStream(IO.input.CloseShieldInputStream.wrap(input), false)
    use([base64], () => {
      if (gzip) {
        if (isFunction(io.gunzipStream)) io.gunzipStream(base64, output, true)
        else {
          var zipped = new java.util.zip.GZIPInputStream(IO.input.CloseShieldInputStream.wrap(base64))
          use([zipped], () => copy(zipped, output))
        }
      } else copy(base64, output)
    })
    output.flush()
  }
  var toText = (input, convert, encoding) => {
    var writer = new java.io.StringWriter(), output = textOutput(writer, encoding)
    use([output], () => convert(input, output))
    return String(writer.toString())
  }
  var fileInput = file => {
    if (String(file).indexOf("::") < 0) return io.readFileStream(file)
    plugin("ZIP")
    var split = String(file).indexOf("::"), zip = new ZIP()
    return zip.streamGetFileStream(String(file).substring(0, split), String(file).substring(split + 2))
  }
  return {
    use: use, textInput: textInput, textOutput: textOutput, copy: copy,
    encode: encode, decode: decode, fileInput: fileInput,
    encodeText: (text, output, gzip) => {
      var input = textInput(text)
      return use([input], () => encode(input, output, gzip))
    },
    encodeToString: (input, gzip) => toText(input, (i, o) => encode(i, o, gzip), "US-ASCII"),
    decodeToString: (input, gzip) => toText(input, (i, o) => decode(i, o, gzip)),
    encodeFile: file => {
      var input = fileInput(file)
      return use([input], () => toText(input, (i, o) => encode(i, o, false), "US-ASCII"))
    },
    gzipText: (text, output) => {
      var input = textInput(text)
      return use([input], () => {
        if (isFunction(io.gzipStream)) return io.gzipStream(input, output, true)
        var zipped = new java.util.zip.GZIPOutputStream(IO.output.CloseShieldOutputStream.wrap(output))
        return use([zipped], () => copy(input, zipped))
      })
    },
    gunzipText: input => toText(input, (i, o) => {
      if (isFunction(io.gunzipStream)) return io.gunzipStream(i, o, true)
      var zipped = new java.util.zip.GZIPInputStream(IO.input.CloseShieldInputStream.wrap(i))
      return use([zipped], () => copy(zipped, o))
    })
  }
})()

/**
 * <odoc>
 * <key>ioStreamCopy(aOutputStream, aInputStream)</key>
 * Copies the contents of a Java aInputStream to a Java aOutputStream. The two streams will 
 * be closed in the end.
 * </odoc>
 */
const ioStreamCopy = function(aOutputStream, aInputStream) {
	var failure, failed = false
	try {
		Packages.org.apache.commons.io.IOUtils.copyLarge(aInputStream, aOutputStream)
	} catch(e) {
		failure = e
		failed = true
	}
	[aInputStream, aOutputStream].forEach(stream => {
		try {
			Packages.org.apache.commons.io.IOUtils.closeQuietly(stream)
		} catch(e) {
			if (!failed) { failure = e; failed = true }
		}
	})
	if (failed) throw failure
}

/**
 * <odoc>
 * <key>ioStreamReadBytes(aStream, aFunction, aBufferSize, useNIO)</key>
 * Given a Java input or output stream helps to read an array of bytes by using aFunction with anArrayOfBytes argument for 
 * each buffer size (default 1024 characters). Optionally you can provide a different aBufferSize (default: 1024) and/or 
 * also specify that Java NIO functionality should be used. If aFunction returns true the read operation stops.
 * </odoc>
 */
const ioStreamReadBytes = function(aStream, aFunction, aBufferSize, useNIO) {
	if (isUnDef(useNIO) && isDef(__ioNIO)) useNIO = __ioNIO;
	var bufferSize = (isUnDef(aBufferSize)) ? __flags.IO.bufferSize : aBufferSize;

	if (useNIO) {
		var channel;
		try {
			channel = aStream.getChannel();
		} catch(e) {
			channel = java.nio.channels.Channels.newChannel(aStream);
		}
		var buffer = java.nio.ByteBuffer.allocate(bufferSize);

		var bRead = Packages.org.apache.commons.io.IOUtils.read(channel, buffer);
		//var bRead = channel.read(buffer);
		while(bRead > 0) {
			buffer.flip();

			/*var buf = [];
			while(buffer.hasRemaining()) {
				buf.push(Number(buffer.get()));
			}*/
			var buf = newJavaArray(java.lang.Byte.TYPE, buffer.remaining());
			buffer.get(buf, 0, buf.length);

			var res = aFunction(buf);
			if (res == true) {
				channel.close();
				aStream.close();
				return;
			}

			buffer.clear();
			bRead = Packages.org.apache.commons.io.IOUtils.read(channel, buffer);
		}

		channel.close();
		aStream.close();
	} else {
		var buffer = af.fromString2Bytes(repeat(bufferSize, ' '));

		var aRead;
		do {
			aRead = aStream.read(buffer, 0, bufferSize);
			if (aRead > 0) {
				var res = aFunction(af.fromArray2Bytes(af.fromBytes2Array(buffer).slice(0, aRead)));
				if (res == true) {
					return;
				}
			}
		} while(aRead >= 0);

		aStream.close();
	}
}

/**
 * <odoc>
 * <key>toEncoding(aString, anEncoding) : String</key>
 * Converts the provided aString to a different anEncoding (by default UTF-8).
 * </odoc>
 */
const toEncoding = function(aString, anEncoding) {
	if (isUnDef(anEncoding)) anEncoding = "UTF-8";
	return String(new java.lang.String(af.fromString2Bytes(aString), anEncoding));
}

/**
 * <odoc>
 * <key>utf8(aString) : String</key>
 * Converts the provided aString into UTF-8 encoding.
 * </odoc>
 */
const utf8 = function(aString) {
	return toEncoding(aString, "UTF-8");
}

/**
 * <odoc>
 * <key>getFromZip(aZipFile, aResource, inBytes, anEncoding, notInMemory) : anArrayOfBytes</key>
 * Retrieves aResource, as anArrayOfBytes, from aZipFile. This resource can be inBytes = true or
 * not and anEncoding can be provided. If the resource to retrieve is big you can use notInMemory = true
 * for a slower but less memory retrieval.
 * </odoc>
 */
const getFromZip = function(aZipFile, aResource, isBy, encoding, notInMemory) {
	plugin("ZIP");

	if (isDef(aResource)) {
		var zip = new ZIP(), ab;
		if (notInMemory) {
			zip.loadFile(aZipFile);
			ab = zip.getFile(aResource);
			zip.close();
		} else {
			ab = zip.streamGetFile(aZipFile, aResource);
		}
		if (isBy)
			return ab;
		else {
			ab = af.fromBytes2String(ab);
			if (isDef(encoding)) ab = toEncoding(ab, encoding);
			return ab;
		}
	} else {
		return null;
	}
}

//Array.from polyfill from MDN

//Production steps of ECMA-262, Edition 6, 22.1.2.1
//Reference: https://people.mozilla.org/~jorendorff/es6-draft.html#sec-array.from
// if (!Array.from) {
// 	Array.from = (function () {
// 		var toStr = Object.prototype.toString;
// 		var isCallable = function (fn) {
// 			return typeof fn === 'function' || toStr.call(fn) === '[object Function]';
// 		};
// 		var toInteger = function (value) {
// 			var number = Number(value);
// 			if (isNaN(number)) { return 0; }
// 			if (number === 0 || !isFinite(number)) { return number; }
// 			return (number > 0 ? 1 : -1) * Math.floor(Math.abs(number));
// 		};
// 		var maxSafeInteger = Math.pow(2, 53) - 1;
// 		var toLength = function (value) {
// 			var len = toInteger(value);
// 			return Math.min(Math.max(len, 0), maxSafeInteger);
// 		};

// 		// The length property of the from method is 1.
// 		return function from(arrayLike/*, mapFn, thisArg */) {
// 			// 1. Let C be the this value.
// 			var C = this;

// 			// 2. Let items be ToObject(arrayLike).
// 			var items = Object(arrayLike);

// 			// 3. ReturnIfAbrupt(items).
// 			if (arrayLike == null) {
// 				throw new TypeError("Array.from requires an array-like object - not null or undefined");
// 			}

// 			// 4. If mapfn is undefined, then let mapping be false.
// 			var mapFn = arguments.length > 1 ? arguments[1] : void undefined;
// 			var T;
// 			if (typeof mapFn !== 'undefined') {
// 				// 5. else      
// 				// 5. a If IsCallable(mapfn) is false, throw a TypeError exception.
// 				if (!isCallable(mapFn)) {
// 					throw new TypeError('Array.from: when provided, the second argument must be a function');
// 				}

// 				// 5. b. If thisArg was supplied, let T be thisArg; else let T be undefined.
// 				if (arguments.length > 2) {
// 					T = arguments[2];
// 				}
// 			}

// 			// 10. Let lenValue be Get(items, "length").
// 			// 11. Let len be ToLength(lenValue).
// 			var len = toLength(items.length);

// 			// 13. If IsConstructor(C) is true, then
// 			// 13. a. Let A be the result of calling the [[Construct]] internal method of C with an argument list containing the single item len.
// 			// 14. a. Else, Let A be ArrayCreate(len).
// 			var A = isCallable(C) ? Object(new C(len)) : new Array(len);

// 			// 16. Let k be 0.
// 			var k = 0;
// 			// 17. Repeat, while k < len… (also steps a - h)
// 			var kValue;
// 			while (k < len) {
// 				kValue = items[k];
// 				if (mapFn) {
// 					A[k] = typeof T === 'undefined' ? mapFn(kValue, k) : mapFn.call(T, kValue, k);
// 				} else {
// 					A[k] = kValue;
// 				}
// 				k += 1;
// 			}
// 			// 18. Let putStatus be Put(A, "length", len, true).
// 			A.length = len;
// 			// 20. Return A.
// 			return A;
// 		};
// 	}());
// }

/**
 * <odoc format="markdown">
 * <key>newJavaArray(aJavaClass, aSize) : JavaArrayClass</key>
 * <![CDATA[
 * Creates a new Java Array object for the `aJavaClass` type for a provided `aSize`.
 *
 * Examples:
 *
 * ```javascript
 * newJavaArray(java.lang.String, 5);
 * newJavaArray(java.lang.Integer.TYPE, 2);
 * ```
 * ]]>
 * </odoc>
 */
const newJavaArray = function(aJavaClass, aSize) {
	return java.lang.reflect.Array.newInstance(aJavaClass, aSize);
}

/**
 * <odoc>
 * <key>threadBox(aExecFunction, aTimeout, aStopFunction)</key>
 * Tries to execute aExecFunction inside a thread. If aTimeout is defined the thread
 * will be terminated if it's still executing after aTimeout. If aStopFunction is defined 
 * it will receive, as argument, a boolean indicating if the thread has stopped (true). If this
 * function returns true the thread execution will be terminated, if false will continue.\
 * Note: see threadBoxCtrlC as aStopFunction to stop executing on Ctrl-C
 * </odoc>
 */
const threadBox = function(aFunction, aTimeout, aStopFunction) {
	if (ow.instrumentation && ow.instrumentation._enabled) { aFunction = ow.instrumentation.bind(aFunction); aStopFunction = ow.instrumentation.bind(aStopFunction); }
	if (isUnDef(aStopFunction)) aStopFunction = (aR) => { if (!aR) sleep(25); return aR; };

	var done = false;
	var exc = __;

	plugin("Threads");
	var t = new Threads();
	t.addVirtualThread(function(uuid) {
		try {
			aFunction(uuid);
		} catch(e) {
			exc = e;
			throw e;
		} finally {
			done = true;
		}
		
		return done;
	});
	t.startNoWait();

	var res = false;
	if (isDef(aTimeout)) {
		var s = now();
		while(!res && !done && ((now() - s) < aTimeout)) {
			res = aStopFunction(done);
		}
	} else {
		while(!res && !done) {
			res = aStopFunction(done);
		}
	}
	
	t.stop(true);

	if (isDef(exc)) throw exc;
	
	return (done ? true : (res == true ? "stop" : "timeout"));
}

/**
 * <odoc format="markdown">
 * <key>$tb(aFunction) : Result</key>
 * <![CDATA[
 * Shortcut for a "thread-box" to execute `aFunction`. The "thread" will timeout with the provided execution timeout (in ms)
 * or stop whenever the stopWhen function returns true (called continuously or after each timeout). Examples:
 *
 * ```javascript
 * $tb().timeout(5000).exec(aFunc);  // Executes aFunc to a maximum of 5 seconds. Afterwards the aFunc is stopped.
 * $tb(aFunc).timeout(5000).exec();  // Sames as previous, aFunc can be provided before or on exec.
 * $tb().timeout(500).stopWhen(aStopFunc).exec(); // Stops when aStopFunc is true.
 * ```
 * ]]>
 * </odoc>
 */
const $tb = function(aFunction) {
	var tb = function(afu) {
		this._timeout  = __;
		this._stopfunc = __;
		this._func     = afu;
	};

	tb.prototype.timeout = function(aTimeout) {
		this._timeout = aTimeout;
		return this;
	};

	tb.prototype.stopWhen = function(aStopFunction) {
		this._stopfunc = aStopFunction;
		return this;
	};

	tb.prototype.exec = function(aFunc) {
		if (isDef(aFunc) && isFunction(aFunc)) this._func = aFunc;
		return threadBox(this._func, this._timeout, this._stopfunc);
	};

	return new tb(aFunction);
};

var __openaf_rest = { urls: {}, stats: false };
const $rest = function(ops) {
	ow.loadObj();
	var _toptions = {}, oauthClient;
	var _rest = function(aOptions) {
		_toptions = _$(aOptions).isMap().default({ });
		_toptions.default = _$(_toptions.default, "default").isMap().default({});
		_toptions.throwExceptions = _$(_toptions.throwExceptions, "throwExceptions").isBoolean().default(false);
		_toptions.collectAllStats = _$(_toptions.collectAllStats, "collectAllStats").isBoolean().default(__openaf_rest.stats);
		_toptions.preAction = _$(_toptions.preAction, "preAction").isFunction().default(__);
		_toptions.uriQuery = _$(_toptions.uriQuery, "uriQuery").isBoolean().default(false);
		_toptions.downloadResume = _$(_toptions.downloadResume, "downloadResume").isBoolean().default(false);
		_toptions.retry = _$(_toptions.retry, "retry").isNumber().default(0);
		_toptions.retryWait = _$(_toptions.retryWait, "retryWait").isNumber().default(1500);
		_toptions.login = _$(_toptions.login, "login").default(__);
		_toptions.pass = _$(_toptions.pass, "pass").default(__);
		_toptions.options = _$(_toptions.options, "options").isMap().default(__)
		_toptions.requestHeaders = _$(_toptions.requestHeaders, "requestHeaders").isMap().default(__flags.HTTP_DEFAULT_HEADERS ? { Accept: "*/*" } : __)
		// OAuth clients own authentication for the final request.
		if (isDef(_toptions.auth)) {
			var oauth = ow.loadServer().oauth
			if (oauth.__clients.has(_toptions.auth)) oauthClient = _toptions.auth
			else if (isMap(_toptions.auth) && _toptions.auth.type === "oauth2") oauthClient = oauth.client(_toptions.auth)
			else throw new Error("Unsupported REST authentication")
		}
	};

	var oauthExec = function(aFn, subFn, names, values, verb) {
		var params = $a2m(names, values)
		params.aVerb = verb
		if (isDef(_toptions.preAction)) params = _toptions.preAction(params) || params
		if (isDef(params.login) || isDef(params.pass)) throw new Error("Conflicting REST OAuth authentication")
		params.options = Object.assign({}, params.options, { __oauthClient: oauthClient })
		var dispatch = () => aFn[subFn].apply(aFn, $m2a(names, params))
		if (isUnDef(_toptions.timeout) && isUnDef(_toptions.stopWhen)) return dispatch()
		var result
		var completed = $tb(() => { result = dispatch() }).timeout(_toptions.timeout).stopWhen(_toptions.stopWhen).exec()
		if (completed !== true) throw new Error("OAuth HTTP request interrupted")
		return result
	}


	_rest.prototype.__check = function(aBaseURI) {
		// try URL based
		if (isDef(__openaf_rest.urls[aBaseURI])) {
			if (isDef(__openaf_rest.urls[aBaseURI]) && __openaf_rest.urls[aBaseURI].off) return false;
		} 

		if (Object.keys(__openaf_rest.urls).length > 0) {
			// try host based
			try {
				var url = java.net.URL(aBaseURI);
				var host = String(url.getHost() + ":" + url.getPort());
				
				if (isDef(__openaf_rest.urls[host]) && __openaf_rest.urls[host].off) return false;
			} catch(e) { }
		} else {
			return true;
		}

		return true;
	};
	_rest.prototype.__stats = function(aBaseURI, isFail, aETime) {
		if (_toptions.collectAllStats) {
			if (isUnDef(__openaf_rest.urls[aBaseURI])) __openaf_rest.urls[aBaseURI] = {};
			__openaf_rest.urls[aBaseURI].c = (isDef(__openaf_rest.urls[aBaseURI].c) ? __openaf_rest.urls[aBaseURI].c + 1 : 1);
			if (isFail) __openaf_rest.urls[aBaseURI].f = (isDef(__openaf_rest.urls[aBaseURI].f) ? __openaf_rest.urls[aBaseURI].f + 1 : 1);
			if (!isFail && isDef(aETime)) __openaf_rest.urls[aBaseURI].t = (isDef(__openaf_rest.urls[aBaseURI].t) ? __openaf_rest.urls[aBaseURI].t + aETime : aETime);

			if (Object.keys(__openaf_rest.urls).length > 0) {
				// try host based
				try {
					var url = java.net.URL(aBaseURI);
					var port = url.getPort();
					if (port == -1) {
						switch(String(url.getProtocol())) {
						case "http" : port = 80;  break;
						case "https": port = 443; break;
						}
					}
					var host = String(url.getHost() + ":" + port);

					if (isUnDef(__openaf_rest.urls[host])) __openaf_rest.urls[host] = {};
					__openaf_rest.urls[host].c = (isDef(__openaf_rest.urls[host].c) ? __openaf_rest.urls[host].c + 1 : 1);
					if (isFail) __openaf_rest.urls[host].f = (isDef(__openaf_rest.urls[host].f) ? __openaf_rest.urls[host].f + 1 : 1);
					if (!isFail && isDef(aETime)) __openaf_rest.urls[host].t = (isDef(__openaf_rest.urls[host].t) ? __openaf_rest.urls[host].t + aETime : aETime);
				} catch(e) { }
			}

			Packages.openaf.SimpleLog.log(Packages.openaf.SimpleLog.logtype.DEBUG, "REST call to '" + aBaseURI + "' fail=" + isFail + (!isFail ? "; time=" + aETime : ""), null);
		}
	};
	_rest.prototype.__f1 = function(aFn, aSubFn, aBaseURI, aIdxMap, retBytes, aVerb) {
		var res, parent = this;
		aIdxMap = _$(aIdxMap).isMap().default({});
		if (_toptions.uriQuery) {
			aBaseURI += "?" + $rest().query(aIdxMap);
			aIdxMap = {};
		}
		var fdef = [ "aBaseURL", "aIdxMap", "login", "pass", "conTimeout", "reqHeaders", "urlEncode", "httpClient", "retBytes", "options" ];
		if (parent.__check(aBaseURI)) {
			var c = isDef(oauthClient) ? 0 : _toptions.retry, error, __t;
			do {
				error = __;
				try {
					if (isDef(oauthClient)) {
						var names = fdef.filter(name => name !== (aSubFn === "head" ? "retBytes" : "urlEncode"))
						var values = [aBaseURI, aIdxMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders]
						if (aSubFn === "head") values.push(_toptions.urlEncode, _toptions.httpClient, _toptions.options)
						else values.push(_toptions.httpClient, retBytes, _toptions.options)
						res = oauthExec(aFn, aSubFn, names, values, aVerb)
					} else if (isDef(_toptions.timeout) || isDef(_toptions.stopWhen)) {
						var _r = $tb(() => {
							if (isDef(_toptions.preAction)) { 
								var _a = $a2m(fdef, [ aBaseURI, aIdxMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ]);
								_a.aVerb = aVerb;
								var rres = _toptions.preAction(_a);
								var args;
								if (isDef(rres) && rres != null) 
									args = $m2a(fdef, rres);
								else
									args = [ aBaseURI, aIdxMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ];
								res = aFn[aSubFn].apply(aFn, args);
							} else {
								__t = now();
								res = aFn[aSubFn](aBaseURI, aIdxMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.httpClient, retBytes, _toptions.options );
								__t = now() - __t;
							}		
						}).timeout(_toptions.timeout).stopWhen(_toptions.stopWhen).exec();
						if (_r !== true) {
							parent.__stats(aBaseURI, true, __t);
							if (_toptions.throwExceptions) throw _r; else res = _toptions.default;
						} else {
							parent.__stats(aBaseURI, false, __t);
						}
					} else {
						if (isDef(_toptions.preAction)) { 
							var _a = $a2m(fdef, [ aBaseURI, aIdxMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ]);
							_a.aVerb = aVerb;
							var rres = _toptions.preAction(_a);
							var args;
							if (isDef(rres) && rres != null) 
								args = $m2a(fdef, rres);
							else
								args = [ aBaseURI, aIdxMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ];
							__t = now();
							res = aFn[aSubFn].apply(aFn, args);
							__t = now() - __t;
						} else {
							__t = now();
							res = aFn[aSubFn](aBaseURI, aIdxMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.httpClient, retBytes, _toptions.options);
							__t = now() - __t;
						}
						parent.__stats(aBaseURI, false, __t);
					}
				} catch(e) {
					parent.__stats(aBaseURI, true, __t);
					error = e;
					c--;
					if (c > 0) sleep(_toptions.retryWait, true);
				}
			} while(isDef(error) && c > 0);

			if (isDef(error)) {
				if (_toptions.throwExceptions) {
					throw error;
				} else {
					res = merge({ error: isDef(oauthClient) ? String(error.message || "OAuth request failed") : ow.obj.rest.exceptionParse(error) }, _toptions.default);
				}
			}
		} else {
			if (_toptions.throwExceptions) 
				throw "Access to " + aBaseURI + " is currently internally disabled."; 
			else 
				res = _toptions.default;
		}
		return res;
	};
	_rest.prototype.__f2 = function(aFn, aSubFn, aBaseURI, aDataRowMap, aIdxMap, retBytes, aVerb) {
		var res, parent = this;
		aIdxMap = _$(aIdxMap).isMap().default({});
		if (_toptions.uriQuery) {
			aBaseURI += "?" + $rest().query(aIdxMap);
			aIdxMap = {};
		}
		var fdef = [ "aBaseURL", "aIdxMap", "aDataRowMap", "login", "pass", "conTimeout", "reqHeaders", "urlEncode", "httpClient", "retBytes", "aMethod", "options" ];
		if (parent.__check(aBaseURI)) {
			var c = isDef(oauthClient) ? 0 : _toptions.retry, error;
			do {
				error = __;
				try {
					if (isDef(oauthClient)) {
						var names = ["upload", "jsonUpload"].indexOf(aSubFn) >= 0 ? fdef : fdef.filter(name => name !== "aMethod")
						var values = [aBaseURI, aIdxMap, aDataRowMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, __, _toptions.options]
						if (names.length !== fdef.length) values.splice(10, 1)
						res = oauthExec(aFn, aSubFn, names, values, aVerb)
					} else if (isDef(_toptions.timeout) || isDef(_toptions.stopWhen)) {
						var _r = $tb(() => {
							if (isDef(_toptions.preAction)) { 
								var _a = $a2m(fdef, [ aBaseURI, aIdxMap, aDataRowMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ]);
								_a.aVerb = aVerb;
								var rres = _toptions.preAction(_a);
								var args;
								if (isDef(rres) && rres != null) 
									args = $m2a(fdef, rres);
								else
									args = [ aBaseURI, aIdxMap, aDataRowMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ];
								res = aFn[aSubFn].apply(aFn, args);
							} else {
								res = aFn[aSubFn](aBaseURI, aIdxMap, aDataRowMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options);
							}
						}).timeout(_toptions.timeout).stopWhen(_toptions.stopWhen).exec();
						if (_r !== true) {
							parent.__stats(aBaseURI, true);
							if (_toptions.throwExceptions) throw _r; else res = _toptions.default;
						} else {
							parent.__stats(aBaseURI, false);
						}
					} else {
						if (isDef(_toptions.preAction)) { 
							var _a = $a2m(fdef, [ aBaseURI, aIdxMap, aDataRowMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ]);
							_a.aVerb = aVerb;
							var rres = _toptions.preAction(_a);
							var args;
							if (isDef(rres) && rres != null) 
								args = $m2a(fdef, rres);
							else
								args = [ aBaseURI, aIdxMap, aDataRowMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options ];
							res = aFn[aSubFn].apply(aFn, args);
						} else {
							res = aFn[aSubFn](aBaseURI, aIdxMap, aDataRowMap, _toptions.login, _toptions.pass, _toptions.connectionTimeout, _toptions.requestHeaders, _toptions.urlEncode, _toptions.httpClient, retBytes, _toptions.options);
						}
						parent.__stats(aBaseURI, false);
					}
				} catch(e) {
					parent.__stats(aBaseURI, true);
					error = e;
					c--;
					if (c > 0) sleep(_toptions.retryWait, true);
				}
			} while(isDef(error) && c > 0);
			
			if (isDef(error)) {
				if (_toptions.throwExceptions) {
					throw error;
				} else {
					res = merge({ error: isDef(oauthClient) ? String(error.message || "OAuth request failed") : ow.obj.rest.exceptionParse(error) }, _toptions.default);
				}
			}
		} else {
			if (_toptions.throwExceptions) 
				throw "Access to " + aBaseURI + " is currently internally disabled."; 
			else 
				res = _toptions.default;
		}			
		return res;
	};
	// Keep request headers, response metadata and client ownership local to one download.
	var download = function(file, verb, method, uri, data, index) {
		var files = java.nio.file.Files, move = java.nio.file.StandardCopyOption
		var target = new java.io.File(file).toPath().toAbsolutePath()
		var resume = _toptions.downloadResume && files.exists(target)
		var offset = resume ? Number(files.size(target)) : 0
		var headers = Object.assign({}, _toptions.requestHeaders)
		if (resume) {
			Object.keys(headers).filter(k => k.toLowerCase() == "range").forEach(k => delete headers[k])
			headers.Range = "bytes=" + offset + "-"
		}

		// Use the existing authentication, preAction, timeout and retry dispatch.
		var request = $rest(Object.assign({}, _toptions, {
			requestHeaders: headers, auth: oauthClient, throwExceptions: true
		}))
		var hasBody = verb != "get" && verb != "delete"
		var dispatch = {}, client, owned, input, temporary, status, responseHeaders
		dispatch[method] = function() {
			var args = Array.prototype.slice.call(arguments)
			// preAction exposes urlEncode and aMethod even for verbs without those parameters.
			if (!hasBody && isDef(_toptions.preAction) && isUnDef(oauthClient)) args.splice(6, 1)
			if (hasBody && args.length == 12) args.splice(10, 1)
			var pos = hasBody ? 8 : 6
			owned = isUnDef(args[pos])
			client = owned ? ow.obj.rest.connectionFactory() : args[pos]
			args[pos] = client
			try {
				return ow.obj.rest[method].apply(ow.obj.rest, args)
			} catch(e) {
				if (owned && isFunction(client.close)) client.close()
				owned = false
				throw e
			}
		}

		try {
			input = hasBody ? request.__f2(dispatch, method, uri, data, index, true, verb)
			                : request.__f1(dispatch, method, uri, index, true, verb)
			if (isDef(client) && isFunction(client.responseCode)) status = client.responseCode()
			responseHeaders = isDef(client) && isFunction(client.responseHeaders) ? client.responseHeaders() || {} : {}
			var header = name => responseHeaders[Object.keys(responseHeaders).find(k => k.toLowerCase() == name)]
			if (!(input instanceof java.io.InputStream)) {
				if (isMap(input) && isDef(input.error) && Object.keys(input).length == 1) throw input.error
				if (isMap(input) && Object.keys(input).length) throw input
				throw new Error("Expected a Java InputStream for download")
			}

			// A non-throwing client can return the error page as a stream.
			if (isDef(status) && !(status >= 200 && status < 300)) {
				var diagnostic = "HTTP " + status
				try { diagnostic += " " + af.fromBytes2String(input.readNBytes(8192)) } catch(ignore) {}
				var failure = new Error(diagnostic)
				failure.responseCode = status
				failure.responseHeaders = responseHeaders
				throw failure
			}

			// Only append a complete matching suffix. A 200 replaces the whole file.
			var expected = header("content-length"), append = resume && status == 206
			if (resume && status != 200 && !append) throw new Error("Missing or invalid resume status")
			if (status == 206) {
				var requested = /^bytes=(\d*)-(\d*)$/i.exec(String(headers[Object.keys(headers).find(k => k.toLowerCase() == "range")]))
				var range = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(String(header("content-range")))
				if (!requested || !range || !(requested[1] || requested[2])) throw new Error("Invalid Content-Range")
				var total = Number(range[3])
				var start = requested[1] ? Number(requested[1]) : Math.max(0, total - Number(requested[2]))
				var end = requested[1] && requested[2] ? Math.min(total - 1, Number(requested[2])) : total - 1
				if (!Number.isSafeInteger(total) || start > end || Number(range[1]) != start || Number(range[2]) != end ||
				    (append && (start != offset || end != total - 1))) throw new Error("Mismatched Content-Range")
				var length = end - start + 1
				if (isDef(expected) && Number(expected) != length) throw new Error("Invalid range Content-Length")
				expected = length
			}

			// Stage on the destination filesystem, closing both streams before publication.
			temporary = files.createTempFile(target.getParent(), ".openaf-download-", ".part")
			var output = files.newOutputStream(temporary, java.nio.file.StandardOpenOption.WRITE, java.nio.file.LinkOption.NOFOLLOW_LINKS)
			try {
				if (append && files.copy(target, output) != offset) throw new Error("Resume source size changed")
				var count = input.transferTo(output)
				if (isDef(expected) && count != Number(expected)) throw new Error("Incomplete download")
			} finally { output.close() }
			input.close()
			input = __

			// Retain the previous mode, including executable bits.
			if (files.exists(target) && target.getFileSystem().supportedFileAttributeViews().contains("posix"))
				files.setPosixFilePermissions(temporary, files.getPosixFilePermissions(target))
			try {
				files.move(temporary, target, move.ATOMIC_MOVE, move.REPLACE_EXISTING)
			} catch(e) {
				if (!(e.javaException instanceof java.nio.file.AtomicMoveNotSupportedException)) throw e
				files.move(temporary, target, move.REPLACE_EXISTING)
			}
			temporary = __
		} catch(e) {
			if (_toptions.throwExceptions) throw e
			var detail = isMap(e) && !(e instanceof Error) ? e : ow.obj.rest.exceptionParse(e)
			if (!isMap(detail) && e && isDef(e.responseCode)) {
				status = e.responseCode
				responseHeaders = e.responseHeaders
			}
			if (!isMap(detail) && isDef(status)) detail = { responseCode: status, responseHeaders: responseHeaders, response: String(e) }
			return Object.assign({}, _toptions.default, { error: isDef(detail) ? detail : String(e) })
		} finally {
			try {
				if (input instanceof java.io.InputStream) input.close()
			} finally {
				try { if (owned && isFunction(client.close)) client.close() }
				finally { if (isDef(temporary)) files.deleteIfExists(temporary) }
			}
		}
	}

	/**
	 * <odoc>
	 * <key>$rest.get(aBaseURI, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.jsonGet (see help ow.obj.rest.jsonGet) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.get = function(aBaseURI, aIdxMap) {
		return this.__f1(ow.obj.rest, "jsonGet", aBaseURI, aIdxMap, __, "get");
	};
	/**
	 * <odoc>
	 * <key>$rest.get2Stream(aBaseURI, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.jsonGet (see help ow.obj.rest.jsonGet) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.get2Stream = function(aBaseURI, aIdxMap) {
		return this.__f1(ow.obj.rest, "get", aBaseURI, aIdxMap, true, "get");
	};
		/**
	 * <odoc>
	 * <key>$rest.get2File(aFilePath, aBaseURI, aIdxMap)</key>
	 * Shortcut for ow.obj.rest.jsonGet (see help ow.obj.rest.jsonGet) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * The destination is replaced after a successful transfer. With downloadResume enabled, a matching 206
	 * appends the remaining bytes and a full 200 replaces the existing file. Returns undefined on success.
	 * </odoc>
	 */
	_rest.prototype.get2File = function(aFilePath, aBaseURI, aIdxMap) {
		return download(aFilePath, "get", "get", aBaseURI, __, aIdxMap)
	};
	/**
	 * <odoc>
	 * <key>$rest.post(aBaseURI, aDataRowMap, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.jsonCreate (see help ow.obj.rest.jsonCreate) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.post = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "jsonCreate", aBaseURI, aDataRowMap, aIdxMap, __, "post");
	};
	/**
	 * <odoc>
	 * <key>$rest.post2Stream(aBaseURI, aDataRowMap, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.jsonCreate (see help ow.obj.rest.jsonCreate) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */	
	_rest.prototype.post2Stream = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "create", aBaseURI, aDataRowMap, aIdxMap, true, "post");
	};
	/**
	 * <odoc>
	 * <key>$rest.postUpload(aBaseURI, aDataRowMap, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.upload (see help ow.obj.rest.upload with post) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.postUpload = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "upload", aBaseURI, aDataRowMap, aIdxMap, __, "post");
	};
	/**
	 * <odoc>
	 * <key>$rest.postUpload2Stream(aBaseURI, aDataRowMap, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.upload (see help ow.obj.rest.upload with post) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.postUpload2Stream = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "upload", aBaseURI, aDataRowMap, aIdxMap, true, "post");
	};
	/**
	 * <odoc>
	 * <key>$rest.post2File(aFilePath, aBaseURI, aDataRowMap, aIdxMap)</key>
	 * Shortcut for ow.obj.rest.jsonCreate (see help ow.obj.rest.jsonCreate) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * The destination is replaced after a successful transfer. With downloadResume enabled, a matching 206
	 * appends the remaining bytes and a full 200 replaces the existing file. Returns undefined on success.
	 * </odoc>
	 */	
	_rest.prototype.post2File = function(aFilePath, aBaseURI, aDataRowMap, aIdxMap) {
		return download(aFilePath, "post", "create", aBaseURI, aDataRowMap, aIdxMap)
	};	
	/**
	 * <odoc>
	 * <key>$rest.put(aBaseURI, aDataRowMap, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.jsonSet (see help ow.obj.rest.jsonSet) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.put = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "jsonSet", aBaseURI, aDataRowMap, aIdxMap, __, "put");
	};
	/**
	 * <odoc>
	 * <key>$rest.put2Stream(aBaseURI, aDataRowMap, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.jsonSet (see help ow.obj.rest.jsonSet) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.put2Stream = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "set", aBaseURI, aDataRowMap, aIdxMap, true, "put");
	};
	/**
	 * <odoc>
	 * <key>$rest.putUpload(aBaseURI, aDataRowMap, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.upload (see help ow.obj.rest.upload with put) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.putUpload = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "upload", aBaseURI, aDataRowMap, aIdxMap, __, "put");
	};
	/**
	 * <odoc>
	 * <key>$rest.putUpload2Stream(aBaseURI, aDataRowMap, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.upload (see help ow.obj.rest.upload with post) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.putUpload2Stream = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "upload", aBaseURI, aDataRowMap, aIdxMap, true, "put");
	};
	/**
	 * <odoc>
	 * <key>$rest.put2File(aFilePath, aBaseURI, aDataRowMap, aIdxMap)</key>
	 * Shortcut for ow.obj.rest.jsonSet (see help ow.obj.rest.jsonSet) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * The destination is replaced after a successful transfer. With downloadResume enabled, a matching 206
	 * appends the remaining bytes and a full 200 replaces the existing file. Returns undefined on success.
	 * </odoc>
	 */
	_rest.prototype.put2File = function(aFilePath, aBaseURI, aDataRowMap, aIdxMap) {
		return download(aFilePath, "put", "set", aBaseURI, aDataRowMap, aIdxMap)
	};
	/**
	 * <odoc>
	 * <key>$rest.delete(aBaseURI, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.jsonRemove (see help ow.obj.rest.jsonRemove) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.delete = function(aBaseURI, aIdxMap) {
		return this.__f1(ow.obj.rest, "jsonRemove", aBaseURI, aIdxMap, __, "delete");
	};
	/**
	 * <odoc>
	 * <key>$rest.delete2Stream(aBaseURI, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.jsonRemove (see help ow.obj.rest.jsonRemove) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.delete2Stream = function(aBaseURI, aIdxMap) {
		return this.__f1(ow.obj.rest, "remove", aBaseURI, aIdxMap, true, "delete");
	};
	/**
	 * <odoc>
	 * <key>$rest.delete2File(aFilePath, aBaseURI, aIdxMap)</key>
	 * Shortcut for ow.obj.rest.jsonRemove (see help ow.obj.rest.jsonRemove) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * The destination is replaced after a successful transfer. With downloadResume enabled, a matching 206
	 * appends the remaining bytes and a full 200 replaces the existing file. Returns undefined on success.
	 * </odoc>
	 */
	_rest.prototype.delete2File = function(aFilePath, aBaseURI, aIdxMap) {
		return download(aFilePath, "delete", "remove", aBaseURI, __, aIdxMap)
	};
	/**
	 * <odoc>
	 * <key>$rest.patch(aBaseURI, aDataRowMap, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.jsonPatch (see help ow.obj.rest.jsonPatch) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.patch = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "jsonPatch", aBaseURI, aDataRowMap, aIdxMap, __, "patch");
	};
	/**
	 * <odoc>
	 * <key>$rest.patch2Stream(aBaseURI, aDataRowMap, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.jsonPatch (see help ow.obj.rest.jsonPatch) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.patch2Stream = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "patch", aBaseURI, aDataRowMap, aIdxMap, true, "patch");
	};
	/**
	 * <odoc>
	 * <key>$rest.patchUpload(aBaseURI, aDataRowMap, aIdxMap) : Map</key>
	 * Shortcut for ow.obj.rest.upload (see help ow.obj.rest.upload with patch) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.patchUpload = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "upload", aBaseURI, aDataRowMap, aIdxMap, __, "patch");
	};
	/**
	 * <odoc>
	 * <key>$rest.patchUpload2Stream(aBaseURI, aDataRowMap, aIdxMap) : JavaStream</key>
	 * Shortcut for ow.obj.rest.upload (see help ow.obj.rest.upload with patch) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.patchUpload2Stream = function(aBaseURI, aDataRowMap, aIdxMap) {
		return this.__f2(ow.obj.rest, "upload", aBaseURI, aDataRowMap, aIdxMap, true, "patch");
	};
	/**
	 * <odoc>
	 * <key>$rest.patch2File(aFilePath, aBaseURI, aDataRowMap, aIdxMap)</key>
	 * Shortcut for ow.obj.rest.jsonPatch (see help ow.obj.rest.jsonPatch) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, aDataRowMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms). 
	 * The destination is replaced after a successful transfer. With downloadResume enabled, a matching 206
	 * appends the remaining bytes and a full 200 replaces the existing file. Returns undefined on success.
	 * </odoc>
	 */
	_rest.prototype.patch2File = function(aFilePath, aBaseURI, aDataRowMap, aIdxMap) {
		return download(aFilePath, "patch", "patch", aBaseURI, aDataRowMap, aIdxMap)
	};
	/**
	 * <odoc>
	 * <key>$rest.head(aBaseURI, aIdxMap)</key>
	 * Shortcut for ow.obj.rest.head (see help ow.obj.rest.head) using aOptions ($rest(aOptions).): login (function or string),
	 *  pass (word), connectionTimeout (in ms), requestHeaders (map), urlEncode (boolean), uriQuery (boolean), httpClient (ow.obj.http object),
	 * default (map to return when there is an exception), throwExceptions (boolean defaulting to false controlling between
	 * throwing exceptions on different from 2xx http codes or connection issues or returning a map (merge with default if available) 
	 * and an error entry), collectAllStats (boolean with default false to store per uri or host:port statitics), preAction function that receives and
	 * returns a map with changes (aBaseURL, aIdxMap, login, pass, conTimeout, reqHeaders, urlEncode and httpClient), retry (number) and retryWait (time in ms).
	 * </odoc>
	 */
	_rest.prototype.head = function(aBaseURI, aIdxMap) {
		return this.__f1(ow.obj.rest, "head", aBaseURI, aIdxMap, __, "head");
	};
	/**
	 * <odoc>
	 * <key>$rest.query(aMap) : String</key>
	 * Shortcut for ow.obj.rest.writeQuery (see help ow.obj.rest.writeQuery).
	 * </odoc>
	 */
	_rest.prototype.query = function(aMap) {
		return ow.obj.rest.writeQuery(aMap);
	};
	/**
	 * <odoc>
	 * <key>$rest.index(aMap) : String</key>
	 * Shortcut for ow.obj.rest.writeIndexes (see help ow.obj.rest.writeIndexes).
	 * </odoc>
	 */	
	_rest.prototype.index = function(aMap) {
		return ow.obj.rest.writeIndexes(aMap);
	};

	return new _rest(ops);
};

/**
 * <odoc format="markdown">
 * <key>$jsonrpc(aOptions) : Map</key>
 * <![CDATA[
 * Creates a JSON-RPC 2.0 client that can communicate with JSON-RPC servers over HTTP/HTTPS
 * or with local processes using stdio. The `aOptions` parameter is a map with the following
 * possible keys:
 *
 * - `type` (string) : Connection type, either "stdio" for local process, "remote"/"http" for HTTP server, "sse" for HTTP SSE responses (default: "stdio") or "dummy"
 * - `url` (string) : Required for remote servers - the endpoint URL
 * - `timeout` (number) : Timeout in milliseconds for operations (default: 60000)
 * - `cmd` (string|map|array) : Required for stdio type - the command to execute or the map/array accepted by `$sh`
 * - `pwd` (string) : For stdio type - the working directory to use when executing cmd (default: the JSONRPC.cmd.defaultDir flag, if set)
 * - `envs` (map) : For stdio type - a map of environment variables to use when executing cmd. Note: by default these are merged over the current process environment (so secrets in the parent environment are inherited); set envsOnly to true to use only this map
 * - `envsOnly` (boolean) : For stdio type - when true the child process environment will be exactly the envs map instead of merging it with the current environment (default: false)
 * - `options` (map) : Additional options passed to `$rest` for remote connections
 * - `sse` (boolean) : When true, remote/http requests expect Server-Sent Events responses with JSON-RPC payloads in `data:` events
 * - `debug` (boolean) : Enable debug output showing JSON-RPC messages (default: false)
 * - `shared` (boolean) : Share connections between identical configurations (default: false)
 *
 * The returned client object provides these methods:
 *
 * - `type(aType)`: Set the connection type
 * - `url(aURL)`: Set the URL and switch to remote type
 * - `sh(aCommand)`: Set the command and switch to stdio type
 * - `pwd(aPath)`: Set the working directory to use for stdio execution
 * - `envs(aMap)`: Set the environment variables map to use for stdio execution (merged with the current environment unless envsOnly is true)
 * - `exec(aMethod, aParams, aNotification)`: Execute a JSON-RPC method
 * - `destroy()`: Stop the client and cleanup resources
 *
 * The exec method parameters:
 *
 * - `aMethod` (string) : The JSON-RPC method name to call
 * - `aParams` (map) : Parameters object to send with the method call
 * - `aNotification` (boolean) : If true, sends a notification (no response expected)
 *
 * For method calls (`aNotification`=false), exec returns the result directly.
 * For notifications (`aNotification`=true), exec returns undefined.
 *
 * Examples:
 *
 * ```javascript
 * // Remote JSON-RPC server
 * var client = $jsonrpc({type: "remote", url: "http://api.example.com/rpc", debug: true});
 * var result = client.exec("getUserInfo", {userId: 123});
 * log("User info:", result);
 *
 * // Send notification (no response)
 * client.exec("logEvent", {event: "user_login", userId: 123}, true);
 *
 * // Local process via stdio
 * var localClient = $jsonrpc({cmd: "python3 my_rpc_server.py"});
 * var data = localClient.exec("processData", {input: [1, 2, 3]});
 * localClient.destroy();
 * ```
 * ]]>
 * </odoc>
 */
const $jsonrpc = function (aOptions) {
	aOptions = _$(aOptions, "aOptions").isMap().default({})
	aOptions.type = _$(aOptions.type, "aOptions.type").isString().default("stdio")
	aOptions.timeout = _$(aOptions.timeout, "aOptions.timeout").isNumber().default(60000)
	aOptions.sse = _$(aOptions.sse, "aOptions.sse").isBoolean().default(false)
	// debug = true will print JSON requests and responses using print()
	aOptions.debug = _$(aOptions.debug, "aOptions.debug").isBoolean().default(false)
	aOptions.shared = _$(aOptions.shared, "aOptions.shared").isBoolean().default(false)
	// envsOnly = true will use aOptions.envs as-is instead of merging with the parent process environment
	aOptions.envsOnly = _$(aOptions.envsOnly, "aOptions.envsOnly").isBoolean().default(false)
	// stdio+url makes no sense (stdio needs cmd); a url with no cmd always means a remote
	// (Streamable HTTP) connection, whether "stdio" got there as an explicit value or as the default
	if (aOptions.type == "stdio" && isUnDef(aOptions.cmd) && isDef(aOptions.url)) {
		aOptions.type = aOptions.sse ? "sse" : "remote"
	}
	var _main_id = genUUID()

	/*const _createSharedWrapper = (entry, key) => {
		var _destroyed = false
		const _wrap = {
			type: () => _wrap,
			url : () => _wrap,
			sh  : () => _wrap,
			exec: (aMethod, aParams, aNotification) => {
				print("DEBUG!!! " + entry.count)
				_debug("jsonrpc SHARED -> " + stringify({ method: aMethod, params: aParams }, __, ""))
				return entry.base.exec(aMethod, aParams, aNotification)
			},
			destroy: () => {
				if (_destroyed) return
				_destroyed = true
				entry.count = (entry.count || 0) - 1
				if (entry.count <= 0) {
					entry.base.destroy()
					delete __jsonrpcSharedConnections[key]
				}
			}
		}
		entry.count = (entry.count || 0) + 1
		return _wrap
	}*/

	const _normalizeShareValue = value => {
		if (isMap(value)) {
			return sortMapKeys(value, true)
		} else if (Array.isArray(value)) {
			return value.map(item => _normalizeShareValue(item))
		}
		return value
	}

	const _getShareKey = () => {
		// Generate a unique key based on connection options
		if (!aOptions.shared) return __
		var _payload
		if (isString(aOptions.cmd)) {
			_payload = {
				type: "stdio",
				cmd: aOptions.cmd
			}
		} else if (isMap(aOptions.cmd) || Array.isArray(aOptions.cmd)) {
			_payload = {
				type: "stdio",
				cmd: _normalizeShareValue(aOptions.cmd)
			}
		} else if (isString(aOptions.url)) {
			_payload = {
				type: (aOptions.type == "sse" || aOptions.sse) ? "sse" : "remote",
				url: aOptions.url
			}
		} else if (aOptions.type == "dummy" || aOptions.type == "ojob") {
			_payload = {
				type: "dummy"
			}
		} else {
			_payload = clone(jsonParse(stringify(aOptions, __, "")))
		}
		if (isUnDef(_payload)) return __
		if (isDef(aOptions.options)) {
			_payload.options = isMap(aOptions.options) ? sortMapKeys(aOptions.options, true) : aOptions.options
		} else {
			_payload.options = {}
		}
		return md5(stringify(sortMapKeys(_payload, true), __, ""))
	}

	_main_id = genUUID()
	const _shareKey = _getShareKey()
	if (isDef(_shareKey) && isDef(__jsonrpcSharedConnections[_shareKey])) {
		//return _createSharedWrapper(__jsonrpcSharedConnections[_shareKey], _shareKey)
		__jsonrpcSharedConnections[_shareKey]._copies.inc()
		return __jsonrpcSharedConnections[_shareKey]
	}

	const _debug = m => {
		if (aOptions.debug) printErr(ansiColor("yellow,BOLD", "DEBUG: ") + ansiColor("yellow", m))
	}

	// Encode a MCP request metadata header value, using the Base64 sentinel for non-ASCII or sentinel-like values
	const _encodeMCPHeaderValue = aValue => {
		var _v = String(aValue)
		if (/^[\x20-\x7E]*$/.test(_v) && !/^=\?base64\?.*\?=$/.test(_v) && _v.trim() === _v) return _v
		return "=?base64?" + String(java.util.Base64.getEncoder().encodeToString(new java.lang.String(_v).getBytes("UTF-8"))) + "?="
	}
	const _pickHeaderCaseInsensitive = (headers, keyName) => {
		if (!isMap(headers)) return __
		var _target = String(keyName).toLowerCase()
		var _foundKey = Object.keys(headers).find(k => String(k).toLowerCase() == _target)
		if (isUnDef(_foundKey)) return __
		var _v = headers[_foundKey]
		if (Array.isArray(_v)) return _v.length > 0 ? _v[0] : __
		return _v
	}

	const _session = {
		mcpSessionId: __
	}

	const _mcpInfo = {
		session: _session,
		lastRequest: __,
		lastResponse: __,
		lastResponseHeaders: __,
		lastResponseCode: __,
		protocolVersion: __
	}

	const _captureSessionFromHeaders = headers => {
		var _sid = _pickHeaderCaseInsensitive(headers, "mcp-session-id")
		if ((!isString(_mcpInfo.protocolVersion) || _mcpInfo.protocolVersion < "2026-07-28") && isDef(_sid) && String(_sid).length > 0) {
			_session.mcpSessionId = String(_sid)
		}
	}

	// connectionFactory() creates a default HTTP client. Its exec() only applies the
	// connection timeout and options.timeout, so configure read/write/call limits on
	// the client's builder as well, rather than passing unused top-level REST keys.
	const _configureHTTPTimeouts = (http, options) => {
		var nested = options.options || {}
		var connect = isNumber(options.connectionTimeout) ? options.connectionTimeout : aOptions.timeout
		var read = isNumber(options.readTimeout) ? options.readTimeout : (isNumber(nested.readTimeout) ? nested.readTimeout : aOptions.timeout)
		var write = isNumber(options.writeTimeout) ? options.writeTimeout : (isNumber(nested.writeTimeout) ? nested.writeTimeout : aOptions.timeout)
		var call = isNumber(options.callTimeout) ? options.callTimeout : (isNumber(nested.timeout) ? nested.timeout : aOptions.timeout)
		options.connectionTimeout = connect
		options.options = merge(nested, { timeout: call })
		if (isDef(http.client) && "function" === typeof http.client.newBuilder) {
			http.client = http.client.newBuilder()
				.connectTimeout(connect, java.util.concurrent.TimeUnit.MILLISECONDS)
				.readTimeout(read, java.util.concurrent.TimeUnit.MILLISECONDS)
				.writeTimeout(write, java.util.concurrent.TimeUnit.MILLISECONDS)
				.callTimeout(call, java.util.concurrent.TimeUnit.MILLISECONDS).build()
		}
	}

	const _requestHandlers = Object.create(null), _notificationHandlers = Object.create(null)
	const _inbound = new java.util.concurrent.LinkedBlockingQueue(128)
	var _workers = []
	const _dispatch = message => {
		if (!isMap(message) || message.jsonrpc != "2.0" || !isString(message.method)) return __
		if (isUnDef(message.id)) {
			var fn
			_r._sy.run(() => {
				_r._notifications = _r._notifications || []
				_r._notifications.push(message)
				if (_r._notifications.length > 50) _r._notifications.shift()
				fn = _notificationHandlers[message.method]
			})
			try {
				if (isFunction(fn)) fn(message.params || {}, message)
			} catch(e) { _debug("jsonrpc notification handler error: " + e) }
			try { if (isFunction(aOptions.onNotification)) aOptions.onNotification(message) }
			catch(e) { _debug("jsonrpc onNotification error: " + e) }
			return __
		}
		var reply = { jsonrpc: "2.0", id: message.id }
		try {
			var handler
			_r._sy.run(() => { handler = _requestHandlers[message.method] })
			if (!isFunction(handler)) throw { code: -32601, message: "Method not found: " + message.method }
			var result = handler(message.params || {}, message)
			if (isUnDef(result)) throw { code: -32603, message: "Request handler returned undefined" }
			reply.result = result
		} catch(e) {
			if (isUnDef(e) || e === null) e = { message: "Request handler failed" }
			reply.error = { code: isNumber(e.code) ? e.code : -32603, message: String(e.message || e) }
			if (isDef(e.data)) reply.error.data = e.data
		}
		return reply
	}
	const _sendReply = reply => {
		if (isUnDef(reply) || _r._s) return
		if (aOptions.type == "stdio") {
			_r._sy.run(() => {
				var id = _r._ids.inc()
				_r._q[id] = { __message: reply }
				_r._wq.put(id)
			})
		} else {
			// Responses use a separate HTTP POST, including the original authentication context.
			var opts = isFunction(aOptions.getReplyOptions) ? aOptions.getReplyOptions() : {}
			opts.message = reply
			_r.exec("", {}, true, opts)
		}
	}
	const _receive = message => {
		if (_r._s || !isMap(message) || message.jsonrpc != "2.0") return
		if (isString(message.method)) {
			if (aOptions.type == "stdio") {
				if (!_inbound.offer(stringify(message, __, "")) && isDef(message.id)) {
					_sendReply({ jsonrpc: "2.0", id: message.id, error: { code: -32000, message: "Client inbound queue full" } })
				}
			} else _sendReply(_dispatch(message))
		} else if (isDef(message.id) && (Object.prototype.hasOwnProperty.call(message, "result") || isDef(message.error))) {
			_r._sy.run(() => {
				var waiter = _r._w.get(String(message.id))
				if (waiter != null) { _r._r[message.id] = message; waiter.countDown() }
			})
		}
	}

	const _defaultCmdDir = (isDef(__flags) && isDef(__flags.JSONRPC) && isDef(__flags.JSONRPC.cmd) && isDef(__flags.JSONRPC.cmd.defaultDir)) ? __flags.JSONRPC.cmd.defaultDir : __

	const _r = {
		_ids: $atomic(1, "long"),
		_p: __,
		_s: false,
		_cmd: false,
		_sy: $sync(),
		_q: {},
		_r: {},
		// stdio: ids queued for the writer thread, per-request response latches and process readiness
		// (java.util.concurrent primitives so that a signal sent before the other side waits isn't lost)
		_wq: new java.util.concurrent.LinkedBlockingQueue(),
		_w: new java.util.concurrent.ConcurrentHashMap(),
		_ready: new java.util.concurrent.CountDownLatch(1),
		_info: __,
		_pwd: _$(aOptions.pwd, "aOptions.pwd").isString().default(_defaultCmdDir),
		_envs: _$(aOptions.envs, "aOptions.envs").isMap().default(__),
		_copies: $atomic(0, "long"),
		type: type => {
			aOptions.type = type
			return _r
		},
		url: url => {
			aOptions.url = url
			aOptions.type = (aOptions.type == "sse" || aOptions.sse) ? "sse" : "remote"
			return _r
		},
		pwd: aPath => {
			_r._pwd = aPath
			return _r
		},
		envs: aMap => {
			_r._envs = aMap
			return _r
		},
		sh: cmd => {
			var _go = false
			_r._sy.run(() => {
				if (_r._cmd == false) {
					_r._cmd = true
					_go = true
				}
			})
			if (!_go) {
				// another caller is starting the process: wait until it is ready to accept requests
				_r._ready.await(aOptions.timeout, java.util.concurrent.TimeUnit.MILLISECONDS)
				return _r
			}

			if (_workers.length == 0) {
				_workers = [0, 1].map(() => $doV(() => {
					while (!_r._s) {
						var message = _inbound.poll(250, java.util.concurrent.TimeUnit.MILLISECONDS)
						if (message != null) {
							try { _sendReply(_dispatch(jsonParse(String(message)))) } catch(e) { _debug("jsonrpc dispatch error: " + e) }
						}
					}
				}))
			}
			aOptions.cmd = cmd
			aOptions.type = "stdio"
			if (isDef(_r._p)) return _r
			var _prts

			_r._p = $doV(() => {
				var _rtb = $tb(() => {
					_r._s = false
					_debug("jsonrpc threadbox started " + nowNano())
					var _cmdRunner = $sh(cmd)
					if (isDef(_r._pwd)) _cmdRunner.pwd(_r._pwd)
					if (!aOptions.envsOnly && isDef(_r._envs)) {
						_cmdRunner.envs(merge(getEnvs(), _r._envs))
					} else if (isDef(_r._envs)) {
						_cmdRunner.envs(_r._envs)
					}
					var _resh = _cmdRunner
						.exitcb(function (p) { _prts = p; if (_r._s) { _debug("jsonrpc force stopping"); pidKill(p.pid(), true); return "force" } else { sleep(250, true); return "" } })
						.cb((o, e, i) => {
							_debug("jsonrpc process started")
							$doWait($doAll(
								[
									// in stream
									$doV(() => {
										_r._ready.countDown()
										while (!_r._s) {
											var _wid = _r._wq.poll(250, java.util.concurrent.TimeUnit.MILLISECONDS)
											if (_wid == null) continue
											var _id = Number(_wid)
											var _qe
											_r._sy.run(() => { _qe = _r._q[_id]; delete _r._q[_id] })
											if (isMap(_qe) && (isDef(_qe.method) || isDef(_qe.__message))) {
												var _m = {
													jsonrpc: "2.0",
													id: _id,
													method: _qe.method,
													params: _qe.params
												}
												if (_qe.__notify) {
													delete _m.id
												}
												if (isDef(_qe.__message)) _m = _qe.__message
												var msg = stringify(_m, __, "") + "\n"
												_debug("jsonrpc -> " + msg)
												ioStreamWrite(i, msg)
												i.flush()
											}
										}
									}),
									// out stream
									$doV(() => {
										ioStreamReadLines(o, line => {
											_debug("jsonrpc <- " + line)
											try { _receive(jsonParse(line)) } catch(e) { _debug("jsonrpc malformed message: " + e) }
											return !!_r._s
										}, __, true, "UTF-8")
									}),
									// err stream (drain stderr to avoid deadlocking the child on a full pipe buffer)
									$doV(() => {
										try {
											ioStreamReadLines(e, line => {
												_debug("jsonrpc stderr: " + line)
												_r._stderr = _r._stderr || []
												_r._stderr.push(String(line))
												if (_r._stderr.length > 200) _r._stderr.shift()
												return !!_r._s
											}, __, true, "UTF-8")
										} catch(ex) {
											_debug("jsonrpc stderr read error: " + ex)
										}
									})
								]
							))
							_debug("jsonrpc process ended")
						})
						.get()
					_debug("jsonrpc process ended: " + af.toSLON(_resh))
				}).stopWhen(() => _r._s && (isDef(_prts) && !_prts.isAlive())).exec()
				_debug("jsonrpc threadbox: " + af.toSLON(_rtb))
			}).catch(e => {
				_debug("jsonrpc process error: " + e)
				$err(e)
			})
			if (!_r._ready.await(aOptions.timeout, java.util.concurrent.TimeUnit.MILLISECONDS)) _debug("jsonrpc process not ready after " + aOptions.timeout + "ms")
			_debug("jsonrpc command set to: " + cmd)
			return _r
		},
		// Reads aStream to EOF as UTF-8 text and closes it. Used for plain (non-SSE) HTTP bodies.
		_drainStream: aStream => {
			var _buf = ""
			try {
				ioStreamRead(aStream, chunk => { _buf += chunk; return false }, __, true, "UTF-8")
			} finally {
				try { aStream.close() } catch(e) {}
			}
			return _buf
		},
		// anExpectedId (optional): once a map event carrying this id (or an "error") is seen, stop
		// reading the stream instead of draining it to EOF - a Streamable HTTP server is allowed to
		// hold the response stream open (e.g. to interleave notifications), so without this a call
		// against such a server would block until aOptions.timeout. Id-less events (progress/message
		// notifications) are collected into _mcpInfo.lastNotifications and handed to
		// aOptions.onNotification when provided, without stopping the read.
		_readSSE: (aStream, anExpectedId) => {
			if (isMap(aStream)) {
				if (isDef(aStream.stream)) return _r._readSSE(aStream.stream, anExpectedId)
				if (isDef(aStream.inputStream)) return _r._readSSE(aStream.inputStream, anExpectedId)
				if (isString(aStream.response)) return _r._readSSE(af.fromString2InputStream(aStream.response), anExpectedId)
				if (isString(aStream.error)) {
					var _parsedError = jsonParse(aStream.error, __, __, true)
					return [ isDef(_parsedError) ? _parsedError : aStream ]
				}
				return [ aStream ]
			}
			if (isDef(aStream) && "function" === typeof aStream.readAllBytes && "function" !== typeof aStream.read) {
				return _r._readSSE(af.fromBytes2InputStream(aStream.readAllBytes()), anExpectedId)
			}
			var _events = []
			var _dataLines = []
			var _nonSseLines = []
			var _stopped = false
			var _flush = () => {
				if (_dataLines.length == 0) return
				var _payload = _dataLines.join("\n").trim()
				_dataLines = []
				if (_payload.length == 0 || _payload == "[DONE]") return
				var _obj = jsonParse(_payload, __, __, true)
				var _evt = isDef(_obj) ? _obj : _payload

				if (isMap(_evt) && isString(_evt.method)) {
					_receive(_evt)
					return
				}

				_events.push(_evt)
				if (isDef(anExpectedId) && isMap(_evt) && (_evt.id === anExpectedId && isUnDef(_evt.method))) {
					_stopped = true
				}
			}
			try {
				ioStreamReadLines(aStream, line => {
					var _line = String(line).replace(/\r$/, "")
					if (_line.length == 0) {
						_flush()
						return _stopped
					}
					if (_line.indexOf(":") == 0) return false
					if (_line.indexOf("data:") == 0) {
						_dataLines.push(_line.substring(5).trim())
					} else if (_line.indexOf("event:") == 0 || _line.indexOf("id:") == 0 || _line.indexOf("retry:") == 0) {
						// ignore SSE metadata
					} else {
						_nonSseLines.push(_line)
					}
					return false
				}, "\n", false, "UTF-8")
				if (!_stopped) _flush()
			} finally {
				try { aStream.close() } catch(e) {}
			}
			if (_events.length > 0) return _events
			if (_nonSseLines.length > 0) {
				var _fallback = _nonSseLines.join("\n").trim()
				if (_fallback.length > 0) {
					var _fallbackObj = jsonParse(_fallback, __, __, true)
					return [ isDef(_fallbackObj) ? _fallbackObj : _fallback ]
				}
			}
			return []
		},
		exec: (aMethod, aParams, aNotification, aExecOptions) => {
			if (_r._s) throw new Error("JSON-RPC client has been destroyed")
			aExecOptions = _$(aExecOptions, "aExecOptions").isMap().default({})
			_mcpInfo.lastRequest = {
				method: _$(aMethod, "aMethod").isString().default(__),
				params: _$(aParams, "aParams").isMap().default({}),
				notification: !!aNotification
			}
			switch (aOptions.type) {
				case "dummy":
					aOptions.options = _$(aOptions.options, "aOptions.options").isMap().default({})
					aMethod = _$(aMethod, "aMethod").isString().$_()
					aParams = _$(aParams, "aParams").isMap().default({})

					_debug("jsonrpc dummy -> " + stringify({ method: aMethod, params: aParams }, __, ""))
					if (isMap(aOptions.options.fns)) {
						if (isFunction(aOptions.options.fns[aMethod])) {
							var _res = aOptions.options.fns[aMethod](aParams)
							_mcpInfo.lastResponse = { jsonrpc: "2.0", result: _res }
							_mcpInfo.lastResponseHeaders = __
							_debug("jsonrpc dummy <- " + stringify(_mcpInfo.lastResponse, __, ""))
							if (aMethod == "initialize" && !aNotification) _r._info = _res
							return _res
						} else {
							_mcpInfo.lastResponse = { jsonrpc: "2.0", error: { code: -32601, message: "Method not found" } }
							_mcpInfo.lastResponseHeaders = __
							_debug("jsonrpc dummy <- " + stringify(_mcpInfo.lastResponse, __, ""))
							throw new Error("Method not found")
						}
					}
					return __
				case "stdio":
					if (_r._cmd === false) {
						if (isUnDef(aOptions.cmd)) {
							throw new Error("Command is not defined")
						}
						_r.sh(aOptions.cmd)
					}
					var _id, _req = {
						method: _$(aMethod, "aMethod").isString().$_(),
						params: _$(aParams, "aParams").isMap().default({}),
						__notify: !!aNotification
					}

					var _res, _wl, _completed = false
					// ids are unique per connection and responses are matched by id, so concurrent exec() calls
					// (e.g. with shared:true) can be pipelined safely
					_r._sy.run(() => {
						_id = _r._ids.inc()
						_r._q[_id] = _req
						if (!aNotification) {
							_wl = new java.util.concurrent.CountDownLatch(1)
							_r._w.put(String(_id), _wl)
						}
					})
					_r._wq.put(_id)
					// If this is a notification (no reply expected) skip waiting for a response
					if (!!aNotification) return __
					try {
						if (isFunction(aExecOptions.onRequestId)) aExecOptions.onRequestId(_id)
						if (!_wl.await(aOptions.timeout, java.util.concurrent.TimeUnit.MILLISECONDS)) {
							_r.exec("notifications/cancelled", { requestId: _id, reason: "Client timeout" }, true)
							throw new Error("JSON-RPC request " + _id + " timed out after " + aOptions.timeout + "ms")
						}
						_completed = true
					} finally {
						_r._sy.run(() => {
							_r._w.remove(String(_id))
							if (!_completed) { delete _r._q[_id]; delete _r._r[_id] }
						})
					}
					if (isMap(_r._r[_id])) {
						_res = _r._r[_id]
						delete _r._r[_id]
					}
					if (isUnDef(_res) && _r._s) throw new Error("JSON-RPC client destroyed while awaiting response")
					_mcpInfo.lastResponse = _res
					_mcpInfo.lastResponseHeaders = __
					if (aMethod == "initialize" && !aNotification) _r._info = isDef(_res) && isDef(_res.result) ? _res.result : _res
					return isMap(_res) && Object.prototype.hasOwnProperty.call(_res, "result") ? _res.result : _res
				// Unified Streamable HTTP path (2025-06-18). type:"remote"/"http" and type:"sse"/sse:true
				// are accepted aliases with identical behaviour: the spec requires the client to accept
				// both application/json and text/event-stream on every POST, and the server is free to
				// answer with either regardless of what was configured - so the response is what decides
				// how it's read, not aOptions.type.
				case "sse":
				case "remote":
				case "http":
				default:
					_$(aOptions.url, "aOptions.url").isString().$_()
					aOptions.options = _$(aOptions.options, "aOptions.options").isMap().default({})
					aMethod = _$(aMethod, "aMethod").isString().$_()
					aParams = _$(aParams, "aParams").isMap().default({})
					var _restOptions = clone(aOptions.options)
					if (isMap(aExecOptions.restOptions)) _restOptions = merge(_restOptions, aExecOptions.restOptions)
					if (isDef(aOptions.__oauthClient)) _restOptions.auth = aOptions.__oauthClient
					_restOptions.requestHeaders = _$(
						_restOptions.requestHeaders,
						"requestHeaders"
					).isMap().default({})
					// MUST include both content types on every POST (Streamable HTTP transport spec);
					// caller-supplied Accept (if any) wins
					_restOptions.requestHeaders = merge(
						{ Accept: "application/json, text/event-stream" },
						_restOptions.requestHeaders
					)
					if (isDef(_session.mcpSessionId) && isUnDef(_pickHeaderCaseInsensitive(_restOptions.requestHeaders, "mcp-session-id"))) {
						_restOptions.requestHeaders["mcp-session-id"] = _session.mcpSessionId
					}
					var _autoVersionHeader = isUnDef(_pickHeaderCaseInsensitive(_restOptions.requestHeaders, "mcp-protocol-version"))
					if (isDef(_mcpInfo.protocolVersion) && _autoVersionHeader) {
						_restOptions.requestHeaders["mcp-protocol-version"] = _mcpInfo.protocolVersion
					}
					// Set defaults for each phase; _configureHTTPTimeouts applies them to the underlying client.
					_restOptions.readTimeout  = _$(_restOptions.readTimeout, "readTimeout").isNumber().default(isMap(_restOptions.options) && isNumber(_restOptions.options.readTimeout) ? _restOptions.options.readTimeout : aOptions.timeout)
					_restOptions.writeTimeout = _$(_restOptions.writeTimeout, "writeTimeout").isNumber().default(isMap(_restOptions.options) && isNumber(_restOptions.options.writeTimeout) ? _restOptions.options.writeTimeout : aOptions.timeout)
					_restOptions.callTimeout  = _$(_restOptions.callTimeout, "callTimeout").isNumber().default(isMap(_restOptions.options) && isNumber(_restOptions.options.timeout) ? _restOptions.options.timeout : aOptions.timeout)

					var _req = {
						jsonrpc: "2.0",
						method: aMethod,
						params: aParams
					}
					// If not a notification attach an id
					if (!aNotification) {
						_req.id = aOptions.id || _r._ids.inc()
					} else {
						delete _req.id
					}
					if (!aNotification && isFunction(aExecOptions.onRequestId)) aExecOptions.onRequestId(_req.id)
					_debug("jsonrpc -> " + stringify(_req, __, ""))

					if (isMap(aExecOptions.message)) _req = aExecOptions.message

					// Set the modern (2026-07-28+) request metadata headers mirroring the sent body
					var _reqParams = isMap(_req.params) ? _req.params : {}
					var _requestProtocol = isMap(_reqParams._meta) ? _reqParams._meta["io.modelcontextprotocol/protocolVersion"] : __
					if (isUnDef(_requestProtocol)) _requestProtocol = _mcpInfo.protocolVersion
					if (isString(_requestProtocol) && _requestProtocol >= "2026-07-28" && isString(_req.method)) {
						// The header must equal the per-request version (also on the server/discover probe)
						if (_autoVersionHeader) _restOptions.requestHeaders["mcp-protocol-version"] = _requestProtocol
						_restOptions.requestHeaders["Mcp-Method"] = _req.method
						// Mcp-Name sources: core transport (name/uri) and the tasks extension (taskId)
						var _nameField = ({ "tools/call": "name", "prompts/get": "name", "resources/read": "uri", "tasks/get": "taskId", "tasks/update": "taskId", "tasks/cancel": "taskId" })[_req.method]
						if (isDef(_nameField) && isDef(_reqParams[_nameField]) && !isNull(_reqParams[_nameField]))
							_restOptions.requestHeaders["Mcp-Name"] = _encodeMCPHeaderValue(_reqParams[_nameField])
					}
					var _http = ow.loadObj().rest.connectionFactory()
					try {
						_configureHTTPTimeouts(_http, _restOptions)
						_restOptions.httpClient = _http
						var _raw = $rest(_restOptions).post2Stream(aOptions.url, _req)
						_captureSessionFromHeaders(_http.responseHeaders())
						_mcpInfo.lastResponseHeaders = clone(_http.responseHeaders())
						var _responseCode = _http.responseCode()
						_mcpInfo.lastResponseCode = _responseCode
						if (isMap(aExecOptions.diagnostics)) aExecOptions.diagnostics.responseCode = _responseCode

						var res
						// (0) shape first: with throwExceptions:false a failed call returns {error:...}
						// instead of a stream (ow.obj.rest.exceptionParse) - never sniff content-type on that
						if (isMap(_raw)) {
							var _errBody = isDef(_raw.error) ? _raw.error : _raw
							var _parsedErr = isString(_errBody) ? jsonParse(_errBody, __, __, true) : _errBody
							res = (isMap(_parsedErr) && isDef(_parsedErr.error)) ? _parsedErr
								: { jsonrpc: "2.0", error: { code: -32000, message: "HTTP " + _responseCode + ": " + stringify(_errBody, __, "") } }
						} else if (!!aNotification) {
							try { if (isDef(_raw) && "function" === typeof _raw.close) _raw.close() } catch(e) {}
							_mcpInfo.lastResponse = __
							return
						} else if (_responseCode == 202 || _responseCode == 204) {
							// server accepted but has nothing to say for a request expecting a reply
							try { if (isDef(_raw) && "function" === typeof _raw.close) _raw.close() } catch(e) {}
							res = __
						} else if (_responseCode >= 400) {
							var _errText = _r._drainStream(_raw)
							var _parsedErr2 = jsonParse(_errText, __, __, true)
							res = (isMap(_parsedErr2) && isDef(_parsedErr2.error)) ? _parsedErr2
								: { jsonrpc: "2.0", error: { code: -32000, message: "HTTP " + _responseCode + ": " + _errText } }
						} else {
							var _ct = String(_http.responseType())
							if (isString(_ct) && _ct.toLowerCase().indexOf("text/event-stream") >= 0) {
								var _events = _r._readSSE(_raw, _req.id)
								res = _events.filter(r => isMap(r)).filter(r => r.id === _req.id && isUnDef(r.method)).shift()
							} else {
								res = jsonParse(_r._drainStream(_raw), __, __, true)
							}
						}
						if (!aNotification && _responseCode >= 200 && _responseCode < 300 &&
							(!isMap(res) || res.jsonrpc != "2.0" || res.id !== _req.id ||
							(!Object.prototype.hasOwnProperty.call(res, "result") && !isMap(res.error)))) throw new Error("Invalid or mismatched JSON-RPC response for request " + _req.id)
						_mcpInfo.lastResponse = res
						// Notifications do not expect a reply
						if (!!aNotification) return
						_debug("jsonrpc <- " + stringify(res, __, ""))
						if (isDef(res)) {
							if (isDef(res.error) && (isDef(res.error.response))) return res.error.response
							if (aMethod == "initialize" && !aNotification) _r._info = res.result
							if (Object.prototype.hasOwnProperty.call(res, "result")) return res.result
							if (isDef(res.error)) return res
						}
						return __
					} finally {
						try { _http.close() } catch(e) {}
					}
			}
		},
		/**
		 * <odoc format="markdown">
		 * <key>$jsonrpc.onRequest(method, handler) : Map</key>
		 * Registers a synchronous inbound JSON-RPC request handler `(params, request)`.
		 * Throw `{code,message,data}` for a protocol error. `offRequest(method)` removes it.
		 * `onNotification(method, handler)` and `offNotification(method)` register/remove event handlers.
		 * Stdio uses two bounded callback workers; HTTP POST SSE dispatches on its response reader.
		 * `startListening(options)` / `stopListening()` manage one optional legacy HTTP GET stream.
		 * `exec(method, params, notification, {onRequestId: fn})` exposes the outgoing id for cancellation.
		 * </odoc>
		 */
		onRequest: (method, handler) => {
			_r._sy.run(() => { _requestHandlers[_$(method, "method").isString().$_()] = _$(handler, "handler").isFunction().$_() })
			return _r
		},
		offRequest: method => { _r._sy.run(() => { delete _requestHandlers[method] }); return _r },
		onNotification: (method, handler) => {
			_r._sy.run(() => { _notificationHandlers[_$(method, "method").isString().$_()] = _$(handler, "handler").isFunction().$_() })
			return _r
		},
		offNotification: method => { _r._sy.run(() => { delete _notificationHandlers[method] }); return _r },
		// Also used by modern MCP input-required continuations; no transport I/O.
		handleRequest: message => _dispatch(merge({ jsonrpc: "2.0", id: 0 }, message)),
		// One opt-in legacy Streamable HTTP GET listener, closed explicitly or on destroy.
		startListening: options => {
			_r._sy.run(() => {
				if (_r._listenerActive) return _r
				if (["remote", "http", "sse"].indexOf(aOptions.type) < 0 || _mcpInfo.protocolVersion >= "2026-07-28") throw new Error("GET listener requires legacy Streamable HTTP")
				var opts = merge(clone(aOptions.options || {}), options || {})
				if (isDef(aOptions.__oauthClient)) opts.auth = aOptions.__oauthClient
				opts.requestHeaders = merge(merge((aOptions.options || {}).requestHeaders || {}, (options || {}).requestHeaders || {}), { Accept: "text/event-stream" })
				if (isDef(_session.mcpSessionId)) opts.requestHeaders["mcp-session-id"] = _session.mcpSessionId
				if (isDef(_mcpInfo.protocolVersion)) opts.requestHeaders["mcp-protocol-version"] = _mcpInfo.protocolVersion
				opts.readTimeout = opts.callTimeout = aOptions.timeout
				var http = ow.loadObj().rest.connectionFactory(), stream
				try {
					_configureHTTPTimeouts(http, opts)
					opts.httpClient = http
					stream = $rest(opts).get2Stream(aOptions.url)
					if (http.responseCode() != 200 || String(http.responseType()).toLowerCase().indexOf("text/event-stream") < 0) throw new Error("MCP endpoint does not provide a GET event stream")
				} catch(e) {
					try { if (isDef(stream)) stream.close() } catch(ignored) {}
					http.close()
					throw e
				}
				_r._listenerActive = true
				_r._listenerStream = stream
				_r._listenerHttp = http
				_r._listener = $doV(() => {
					try { _r._readSSE(stream) } catch(e) { _mcpInfo.listenerError = String(e) }
					finally { if (_r._listenerHttp === http) _r._listenerActive = false; try { http.close() } catch(e) {} }
				})
			})
			return _r
		},
		stopListening: () => {
			try { if (isDef(_r._listenerStream)) _r._listenerStream.close() } catch(e) {}
			try { if (isDef(_r._listenerHttp)) _r._listenerHttp.close() } catch(e) {}
			_r._listenerActive = false
			return _r
		},
		getInfo: () => _r._info,
		getClientInfo: () => merge({ lastStderr: _r._stderr || [], lastNotifications: _r._notifications || [], listenerActive: !!_r._listenerActive }, _mcpInfo),
		// records the protocol version negotiated during initialize() so it can be echoed back
		// via the MCP-Protocol-Version header on every subsequent HTTP request
		setProtocolVersion: v => {
			if (isString(v) && v.length > 0) {
				_mcpInfo.protocolVersion = v
				if (v >= "2026-07-28") _session.mcpSessionId = __
			}
			return _r
		},
		// clears a captured Mcp-Session-Id, e.g. after the server reports it expired (HTTP 404)
		clearSession: () => {
			_session.mcpSessionId = __
			return _r
		},
		destroy: () => {
			if (_r._s) return
			if (_r._copies.get() > 0) {
				_r._copies.dec()
				return
			}
			_r.stopListening()
			if (isUnDef(aOptions.__oauthClient) && (aOptions.type == "remote" || aOptions.type == "http" || aOptions.type == "sse") &&
				isDef(aOptions.url) && isDef(_session.mcpSessionId)) {
				// clients that no longer need a session SHOULD explicitly terminate it; tolerate
				// servers that don't support DELETE (405) or have already expired the session (404)
				var _delHttp
				try {
					_delHttp = ow.loadObj().rest.connectionFactory()
					var _delHeaders = { "mcp-session-id": _session.mcpSessionId }
					if (isDef(_mcpInfo.protocolVersion)) _delHeaders["mcp-protocol-version"] = _mcpInfo.protocolVersion
					var _delOptions = clone(aOptions.options || {})
					if (isFunction(aOptions.getReplyOptions)) _delOptions.requestHeaders = merge(_delOptions.requestHeaders || {}, aOptions.getReplyOptions().restOptions.requestHeaders || {})
					_delOptions = merge(_delOptions || {}, { httpClient: _delHttp, timeout: aOptions.timeout })
					_delOptions.requestHeaders = merge(_delOptions.requestHeaders || {}, _delHeaders)
					if (isFunction(_delOptions.login)) _delOptions.login(_delHttp)
					else if (isString(_delOptions.login) && isString(_delOptions.pass)) _delHttp.login(_delOptions.login, _delOptions.pass, false, aOptions.url)
					_configureHTTPTimeouts(_delHttp, _delOptions)
					_delHttp.exec(aOptions.url, "DELETE", __, _delOptions.requestHeaders, false, aOptions.timeout, false,
						_delOptions.options)
				} catch(e) {
					_debug("jsonrpc session DELETE error: " + e)
				} finally {
					try { if (isDef(_delHttp)) _delHttp.close() } catch(e) {}
				}
			}
			_r._s = true
			_inbound.clear()
			Object.keys(_requestHandlers).forEach(k => delete _requestHandlers[k])
			Object.keys(_notificationHandlers).forEach(k => delete _notificationHandlers[k])
			_r._w.values().forEach(w => w.countDown())
			_r._w.clear()
			_r._wq.clear()
			_r._q = {}
			_r._r = {}
			if (isDef(_shareKey)) delete __jsonrpcSharedConnections[_shareKey]
			if (isDef(_r._p)) {
				$doWait(_r._p)
			}
		}
	}
	if (isDef(_shareKey)) {
		if (isDef(__jsonrpcSharedConnections[_shareKey]) && __jsonrpcSharedConnections[_shareKey].base !== _r) {
			//return _createSharedWrapper(__jsonrpcSharedConnections[_shareKey], _shareKey)
			__jsonrpcSharedConnections[_shareKey]._copies.inc()
			return __jsonrpcSharedConnections[_shareKey]
		}
		//__jsonrpcSharedConnections[_shareKey] = { base: _r, count: 0 }
		__jsonrpcSharedConnections[_shareKey] = _r
		//return _createSharedWrapper(__jsonrpcSharedConnections[_shareKey], _shareKey)
	}
	return _r
}

/**
 * <odoc format="markdown">
 * <key>$mcp(aOptions) : Map</key>
 * <![CDATA[
 * Creates a Model Context Protocol (MCP) client that can communicate with LLM MCP servers
 * using JSON-RPC over stdio, remote connections, dummy mode, or oJob-based servers. This client speaks the legacy,
 * initialize-handshake-based MCP protocol eras by default (protocolVersion "2024-11-05" or "2025-06-18", selectable
 * via `aOptions.protocolVersion`, default "2025-06-18") and provides access to tools, prompts, and other MCP
 * capabilities. It can optionally opt into the modern, stateless 2026-07-28+ protocol era by setting
 * `aOptions.protocolVersion` to "auto": this probes the server (server/discover on stdio, a modern request inspected
 * for a recognized error on HTTP) and negotiates the modern era when the server supports it, falling back to the
 * legacy initialize handshake otherwise -- existing callers that don't set "auto" are completely unaffected.
 *
 * The `aOptions` parameter is a map with the following possible keys:
 *
 * - `type` (string) : Connection type - "stdio" for local process, "remote"/"http" for HTTP server, "sse" for HTTP SSE responses, "dummy" for local testing, or "ojob" for oJob-based server (default: "stdio")
 * - `url` (string) : Required for remote servers - the MCP server endpoint URL
 * - `timeout` (number) : Timeout in milliseconds for operations (default: 60000)
 * - `cmd` (string|array) : Required for stdio type - the command to launch the MCP server (an array is executed directly, without going through a shell)
 * - `pwd` (string) : For stdio type - the working directory to use when launching the MCP server
 * - `envs` (map) : For stdio type - a map of environment variables to use when launching the MCP server. Note: by default these are merged over the current process environment (so secrets in the parent environment are inherited); set envsOnly to true to use only this map
 * - `envsOnly` (boolean) : For stdio type - when true the MCP server environment will be exactly the envs map instead of merging it with the current environment (default: false)
 * - `options` (map) : Additional options:
 *   - For remote/stdio: passed to underlying JSON-RPC client
 * - For dummy: { fns: map of function implementations, fnsMeta: map of function metadata }
 *   - For ojob: { job: path to oJob file, args: arguments map, init: init entry/entries to run, fns: map of additional functions, fnsMeta: map of additional function metadata }
 * - `debug` (boolean) : Enable debug output showing JSON-RPC messages (default: false)
 * - `shared` (boolean) : Enable shared JSON-RPC connections when possible (default: false)
 * - `sse` (boolean) : When true, remote/http MCP requests expect Server-Sent Events responses carrying JSON-RPC payloads
 * - `strict` (boolean) : Enable strict MCP protocol compliance (default: true)
 * - `cache` (boolean) : Opt-in response cache for server/discover, list and resources/read results honoring the server's `ttlMs`/`cacheScope` hints; "private" results are only reused for the same authorization context, and list_changed/resources/updated notifications invalidate them (default: false)
 * - `cacheMax` (number) : Maximum number of cached responses when `cache` is true (default: 500)
 * - `clientInfo` (map) : Client information sent during initialization (default: {name: "OpenAF MCP Client", version: "1.0.0"})
 * - `blacklist` (array) : Optional array of MCP tool names to hide from listTools() and block in callTool()
 * - `preFn` (function) : Function called before each tool execution with (toolName, toolArguments)
 * - `posFn` (function) : Function called after each tool execution with (toolName, toolArguments, result)
 * - `auth` (map) : Optional authentication options for remote/http type:
 *   - `type` (string): "bearer" (static token) or "oauth2" (automatic token retrieval/refresh)
 * - `token` (string): Bearer token when type is "bearer"
 *   - `tokenType` (string): Authorization scheme prefix (default: "Bearer")
 * - For oauth2: missing clientId/grantType selects automatic authorization_code login with dynamic registration and a reserved loopback callback. Explicit clientId retains the client_credentials default.
 * - `registration`: false disables DCR; a map accepts clientName, applicationType, initialAccessToken and timeoutMs (60000).
 * - `clientMetadataURL`: user-hosted HTTPS public-client metadata document, preferred when supported.
 * - `tokenEndpointAuthMethod`: none (automatic default), client_secret_basic, or client_secret_post.
 * - For oauth2: tokenURL, clientId, clientSecret, scope, audience, resource, grantType, extraParams (map), refreshWindowMs (default: 30000), authURL/redirectURI for authorization_code flow
 *   - For oauth2: if tokenURL/authURL are omitted for remote/http MCP servers they can be discovered through OAuth 2.0 Protected Resource Metadata and Authorization Server Metadata (the metadata issuer must match and discovered endpoints must use HTTPS unless they are loopback addresses or allowHTTP is true)
 * - `interactive` (boolean): false prohibits browser login and code prompts; omitted preserves existing behavior
 *   - `callback` (boolean): default true for automatic OAuth, otherwise opt-in loopback login through `ow.server.httpd.oauth2` at redirectURI, with state/PKCE validation; loginTimeoutMs defaults to 300000
 * - `tokenStore` (map): opt-in {type: "sec", profile: "default"}; optional repo (default mcp-oauth2), bucket, key, file, lockSecret, mainSecret, lockTimeoutMs (60000). Or a synchronous custom load/save/clear/withLock store.
 *   - `sendResource` (boolean): false omits the OAuth resource parameter; default true
 * - `disableOpenBrowser` (boolean): If true prevents opening a browser during OAuth2 authorization_code flow (default: false)
 * - authenticate() / getAuthStatus() / clearAuth(): authenticate, inspect non-secret status (including clientAvailable/registrationMethod), or clear local tokens. clearAuth({registration:true}) also forgets local registration.
 *
 * Type-specific details:
 *
 * "dummy" type: Creates a local testing MCP server without external processes.
 *
 * - Use options.fns to define tool implementations as functions
 * - Use options.fnsMeta to define tool metadata (description, input schema)
 * - Useful for development and testing without running actual MCP servers
 *
 * "ojob" type: Creates an MCP server based on oJob jobs as tools.
 *
 * - `options.job` (required) : Path to the oJob file containing job definitions
 * - `options.args`: Arguments to pass to the oJob
 * - `options.init`: Init entry name(s) to execute on startup (string or array)
 * - Jobs with fnsMeta property become MCP tools automatically
 * - Job names become tool names (except "tools/list", "tools/call", "initialize", "notifications/initialized")
 * - Combines oJob's job execution with MCP protocol
 *
 * The returned client object provides these methods:
 *
 * - `type(aType)`: Set the connection type
 * - `url(aURL)`: Set the URL and switch to remote type
 * - `sh(aCommand)`: Set the command and switch to stdio type
 * - `initialize(clientInfo)`: Initialize the MCP connection and exchange capabilities
 * - `listTools()`: Get list of available tools from the MCP server (modern HTTP excludes tools with invalid `x-mcp-header` annotations)
 * - `callTool(toolName, toolArguments, toolOptions)`: Execute a specific tool with given arguments and optional per-call options (modern HTTP mirrors `x-mcp-header` arguments in `Mcp-Param-{Name}` headers)
 * - `listPrompts()`: Get list of available prompts from the MCP server
 * - `getPrompt(promptName, promptArguments)`: Get a specific prompt with given arguments
 * - `toGptTools(aGptInstance, aToolNames)`: Add MCP tools to a `$gpt` instance
 * - `getCapabilities()`: Copy of the negotiated server capabilities
 * - `listResources()` / `listResourceTemplates()`: Paginated resource catalogs, preserving metadata
 * - `readResource(uri)`: Full resource result (text, base64 blobs, MIME types and metadata); URI is sent unchanged
 * - `subscribeResource(uri, callback)` / `unsubscribeResource(uri)`: Legacy resource updates when the server advertises resources.subscribe
 * - `onRequest(method, handler)` / `offRequest(method)`: Dedicated-connection inbound handlers `(params, request)`; return a result or throw `{code,message,data}`
 * - `onNotification(method, handler)` / `offNotification(method)`: Dedicated-connection event handlers `(params, notification)`
 * - `onSamplingRequest(handler)`: Opt into basic sampling; no automatic LLM calls or sampling tools
 * - `onElicitationRequest(handler, modes)`: Opt into form elicitation (default), optionally url mode on supported versions
 * - `setRoots(roots)`: Explicit file URI roots; never discovers filesystem paths automatically
 * - `continueRequest(method, originalParams, inputRequired)`: Explicit single-round modern MRTR retry using registered handlers and opaque requestState
 * - `startListening()` / `stopListening()`: Opt-in legacy HTTP GET event stream; no automatic reconnect
 * - `cancelRequest(id, reason)`: Best-effort protocol cancellation
 * - `getToolUI(name)` / `getAppResource(name)` / `hasApps()`: MCP Apps metadata and ui:// resource retrieval, without executing HTML
 * - `exec(method, params, execOptions)`: Low-level MCP/JSON-RPC; optional `onRequestId(id)` callback in execOptions
 * - `clearCache()`: Drop every response held by the opt-in response cache
 * - `destroy()`: Stop the client and cleanup resources
 *
 * Register sampling, elicitation and roots before legacy initialize(); only configured capabilities are advertised.
 * Stdio callbacks run on two bounded workers, permitting nested synchronous calls but not arbitrary nesting.
 * HTTP callbacks on POST SSE use independent authenticated response POSTs. HTTP resource subscriptions require
 * a supported GET event stream; modern subscriptions/listen is not implemented and fails explicitly.
 * Modern input_required results are never retried automatically. toGptTools retains plain text behavior and
 * serializes rich result envelopes as JSON, excluding tools marked app-only by MCP Apps visibility.
 * See docs/mcp-client.md for the full host integration contract, limitations and verified examples.
 *
 * Important: The initialize() method must be called before using listTools, callTool,
 * listPrompts, or getPrompt methods. All methods return results synchronously (not promises).
 *
 * Examples:
 *
 * ```javascript
 * // Connect to local MCP server via stdio
 * var client = $mcp({cmd: "npx @modelcontextprotocol/server-filesystem /tmp"});
 * client.initialize();
 * var tools = client.listTools();
 * log("Available tools:", tools.tools.map(t => t.name));
 *
 * var result = client.callTool("read_file", {path: "/tmp/example.txt"});
 * log("File content:", result.content);
 *
 * // Connect to remote MCP server
 * var remoteClient = $mcp({
 *   type: "remote",
 *   url: "http://localhost:8080/mcp",
 *   clientInfo: {name: "MyApp", version: "2.0.0"}
 * });
 * remoteClient.initialize();
 * // Optional per-call HTTP options (only used for remote/http MCP clients)
 * var result2 = remoteClient.callTool("read_file", {path: "/tmp/example.txt"}, { requestHeaders: { Authorization: "Bearer ..." } });
 * var prompts = remoteClient.listPrompts();
 *
 * // Remote MCP server with OAuth2 client credentials
 * var oauthClient = $mcp({
 *   type: "remote",
 *   url: "https://example.com/mcp",
 *   auth: {
 *     type: "oauth2",
 *     tokenURL: "https://example.com/oauth/token",
 *     clientId: "my-client",
 *     clientSecret: "my-secret",
 *     scope: "mcp:read mcp:write"
 *   }
 * });
 * oauthClient.initialize();
 *
 * // OAuth2 authorization_code flow (opens browser by default)
 * var oauthCodeClient = $mcp({
 *   type: "remote",
 *   url: "https://example.com/mcp",
 *   auth: {
 *     type: "oauth2",
 *     grantType: "authorization_code",
 *     authURL: "https://example.com/oauth/authorize",
 *     tokenURL: "https://example.com/oauth/token",
 *     redirectURI: "http://localhost/callback",
 *     clientId: "my-client",
 *     clientSecret: "my-secret",
 *     disableOpenBrowser: false
 *   }
 * });
 *
 * // Dummy mode for testing
 * var dummyClient = $mcp({
 *   type: "dummy",
 *   options: {
 *     fns: {
 *       "test_tool": (params) => ({ result: "test" })
 *     },
 *     fnsMeta: {
 *       "test_tool": {
 *         description: "A test tool",
 *         inputSchema: { type: "object", properties: {} }
 *       }
 *     }
 *   }
 * });
 * dummyClient.initialize();
 * dummyClient.callTool("test_tool", {});
 *
 * // oJob-based MCP server
 * var ojobClient = $mcp({
 *   type: "ojob",
 *   options: {
 *     job: "mytools.yaml",
 *     args: { env: "prod" },
 *     init: "setup"
 *   }
 * });
 * ojobClient.initialize();
 * var jobTools = ojobClient.listTools();
 *
 * client.destroy();
 * remoteClient.destroy();
 * dummyClient.destroy();
 * ojobClient.destroy();
 * ```
 * ]]>
 * </odoc>
 */
const $mcp = function(aOptions) {
	aOptions = _$(aOptions, "aOptions").isMap().default({})
	aOptions.type = _$(aOptions.type, "aOptions.type").isString().default("stdio")
	aOptions.timeout = _$(aOptions.timeout, "aOptions.timeout").isNumber().default(60000)
	aOptions.sse = _$(aOptions.sse, "aOptions.sse").isBoolean().default(false)
	// debug = true will enable printing of JSON-RPC requests/responses
	aOptions.strict = _$(aOptions.strict, "aOptions.strict").isBoolean().default(true)
	aOptions.debug = _$(aOptions.debug, "aOptions.debug").isBoolean().default(false)
	aOptions.shared = _$(aOptions.shared, "aOptions.shared").isBoolean().default(false)
	aOptions.clientInfo = _$(aOptions.clientInfo, "aOptions.clientInfo").isMap().default({
		name: "OpenAF MCP Client",
		version: "1.0.0"
	})
	aOptions.blacklist = _$(aOptions.blacklist, "aOptions.blacklist").isArray().default([])
	aOptions.options = _$(aOptions.options, "aOptions.options").isMap().default(__)
	// Keep the borrowed client by identity so transport option merges cannot clone it.
	const _sharedOAuth = isMap(aOptions.auth) && isFunction(aOptions.auth.authenticate) &&
		ow.loadServer().oauth.__clients.has(aOptions.auth) ? aOptions.auth : __
	aOptions.__oauthClient = _sharedOAuth
	if (isDef(_sharedOAuth) && ["remote", "http", "sse"].indexOf(aOptions.type) < 0) {
		throw new Error("OAuth clients require an MCP HTTP transport")
	}
	aOptions.auth = isDef(_sharedOAuth) ? {} : _$(aOptions.auth, "aOptions.auth").isMap().default({})
	aOptions.preFn = _$(aOptions.preFn, "aOptions.preFn").isFunction().default(__)
	aOptions.posFn = _$(aOptions.posFn, "aOptions.posFn").isFunction().default(__)
	aOptions.protocolVersion = _$(aOptions.protocolVersion, "aOptions.protocolVersion").isString().default("2025-06-18")
	// Opt-in response cache honoring the server's CacheableResult hints (ttlMs/cacheScope)
	aOptions.cache = _$(aOptions.cache, "aOptions.cache").isBoolean().default(false)
	aOptions.cacheMax = _$(aOptions.cacheMax, "aOptions.cacheMax").isNumber().default(500)
	// Optional client capabilities are added by handler registration below; none are enabled by default.
	aOptions.capabilities = _$(aOptions.capabilities, "aOptions.capabilities").isMap().default({})

  // Missing client identity selects delegated browser login; explicit clients retain legacy defaults.
  const _automaticOAuth = String(aOptions.auth.type).toLowerCase() == "oauth2" && ["remote", "http", "sse"].indexOf(aOptions.type) >= 0 && isUnDef(aOptions.auth.clientId)
  if (_automaticOAuth && isUnDef(aOptions.auth.grantType)) aOptions.auth.grantType = "authorization_code"
  if (_automaticOAuth && aOptions.auth.grantType == "authorization_code" && isUnDef(aOptions.auth.callback)) aOptions.auth.callback = true

	const _toolBlacklist = Object.create(null)
	aOptions.blacklist.forEach(toolName => {
		toolName = _$(toolName, "aOptions.blacklist[]").isString().$_()
		_toolBlacklist[toolName] = true
	})

	const _buildSyntheticCapabilities = fns => {
		var _caps = {}
		fns = _$(fns, "fns").isMap().default({})
		var _fnNames = Object.keys(fns)
		var _hasCustomTools = _fnNames.some(name => ["tools/list", "tools/call", "initialize", "notifications/initialized"].indexOf(name) < 0)
		if (_hasCustomTools || isDef(fns["tools/list"]) || isDef(fns["tools/call"])) _caps.tools = { listChanged: false }
		if (isDef(fns["prompts/list"]) || isDef(fns["prompts/get"])) _caps.prompts = { listChanged: false }
		if (isDef(fns["resources/list"]) || isDef(fns["resources/read"]) || isDef(fns["resources/templates/list"])) _caps.resources = { listChanged: false }
		if (isDef(fns["logging/setLevel"])) _caps.logging = {}
		if (isDef(fns["agents/list"]) || isDef(fns["agents/get"]) || isDef(fns["agents/send"])) _caps.agents = {}
		return _caps
	}

	const _buildSyntheticInitializeResult = opts => {
		opts = _$(opts, "opts").isMap().default({})
		var _result = {
			protocolVersion: _$(opts.protocolVersion, "opts.protocolVersion").isString().default(aOptions.protocolVersion)
		}
		var _serverInfo = _$(opts.serverInfo, "opts.serverInfo").isMap().default(__)
		var _capabilities = _$(opts.capabilities, "opts.capabilities").isMap().default(__)
		if (isMap(_serverInfo)) _result.serverInfo = clone(_serverInfo)
		if (isMap(_capabilities)) _result.capabilities = clone(_capabilities)
		return _result
	}

	const _defaultCmdDir = (isDef(__flags) && isDef(__flags.JSONRPC) && isDef(__flags.JSONRPC.cmd) && isDef(__flags.JSONRPC.cmd.defaultDir)) ? __flags.JSONRPC.cmd.defaultDir : __
	const _isToolBlacklisted = toolName => _toolBlacklist[toolName] === true
	// Modern (2026-07-28+) Streamable HTTP tools mirror x-mcp-header annotated arguments in Mcp-Param-{Name} headers
	const _toolSchemas = {}, _rejectedTools = {}
	const _clearToolSchemas = () => {
		Object.keys(_toolSchemas).forEach(k => delete _toolSchemas[k])
		Object.keys(_rejectedTools).forEach(k => delete _rejectedTools[k])
	}
	const _usesParamHeaders = () => _r._era == "modern" && ["remote", "http", "sse"].indexOf(aOptions.type) >= 0
	const _filterToolsList = toolsRes => {
		if (isMap(toolsRes) && isArray(toolsRes.tools) && Object.keys(_toolBlacklist).length > 0) {
			toolsRes.tools = toolsRes.tools.filter(tool => !_isToolBlacklisted(tool.name))
		}

		// Exclude (and remember) tools with invalid x-mcp-header annotations
		if (isMap(toolsRes) && isArray(toolsRes.tools) && _usesParamHeaders()) {
			ow.loadServer()
			toolsRes.tools = toolsRes.tools.filter(tool => {
				if (!isMap(tool) || !isString(tool.name)) return true
				var _ann = ow.server.mcp.headerAnnotations(tool.inputSchema)
				if (_ann.valid) {
					_toolSchemas[tool.name] = tool.inputSchema
					delete _rejectedTools[tool.name]
					return true
				}
				delete _toolSchemas[tool.name]
				_rejectedTools[tool.name] = _ann.error
				logWarn("MCP tool '" + tool.name + "' rejected: " + _ann.error)
				return false
			})
		}
		return toolsRes
	}
	// Returns a tool's Mcp-Param-{Name} headers for the arguments from the inputSchema learned by listTools();
	// refresh re-lists the tools first (used after a HeaderMismatch). Unlisted tools mirror no headers.
	const _paramHeadersFor = (toolName, toolArguments, refresh) => {
		if (!_usesParamHeaders()) return {}
		if (refresh) {
			delete _toolSchemas[toolName]
			_cacheInvalidate("tools/list")
			try { _r.listTools() } catch(e) { if (aOptions.debug) printErr(ansiColor("yellow", "MCP tools/list for Mcp-Param headers failed: " + e)) }
		}
		if (isDef(_rejectedTools[toolName])) throw new Error("MCP tool '" + toolName + "' was rejected: " + _rejectedTools[toolName])
		return isDef(_toolSchemas[toolName]) ? ow.server.mcp.paramHeaders(_toolSchemas[toolName], toolArguments) : {}
	}
	// Adds headers to per-call HTTP options; caller-supplied request headers win over the mirrored ones
	const _toolRestOptions = (restOptions, headers) => {
		if (!isMap(headers) || Object.keys(headers).length == 0) return restOptions
		var _o = merge({}, isMap(restOptions) ? restOptions : {})
		_o.requestHeaders = merge(headers, isMap(_o.requestHeaders) ? _o.requestHeaders : {})
		return _o
	}

	const _auth = {
		token: __,
		tokenType: "Bearer",
		expiresAt: 0,
		refreshToken: __,
		authorizationCode: _$(aOptions.auth.code, "aOptions.auth.code").isString().default(_$(aOptions.auth.authorizationCode, "aOptions.auth.authorizationCode").isString().default(__)),
		pkceVerifier: __,
		resource: __,
		protectedResourceMetadataURL: __,
		protectedResourceMetadata: __,
		authorizationServerIssuer: __,
		authorizationServerMetadataURL: __,
		authorizationServerMetadata: __,
		discoveredAuthURL: __,
		discoveredTokenURL: __,
		discoveredRegistrationURL: __
	}

	const _urlEnc = v => String(java.net.URLEncoder.encode(String(v), "UTF-8"))
	const _base64URL = aBytes => String(af.fromBytes2String(af.toBase64Bytes(aBytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "")
	const _uriToString = aURI => {
		var _s = String(aURI.getScheme()).toLowerCase()
		var _h = isDef(aURI.getHost()) ? String(aURI.getHost()).toLowerCase() : __
		var _p = aURI.normalize().getPath()
		if (isUnDef(_p) || _p == "/") _p = ""
		return String(new java.net.URI(_s, aURI.getUserInfo(), _h, aURI.getPort(), _p, null, null).toString())
	}
	const _canonicalizeResourceURI = aURL => {
		var _uri = new java.net.URI(String(aURL))
		if (isUnDef(_uri.getScheme()) || isUnDef(_uri.getHost())) throw new Error("Invalid MCP remote URL for OAuth resource discovery: " + aURL)
		return _uriToString(_uri)
	}
	const _buildWellKnownURL = (aURL, aSuffix) => {
		var _uri = new java.net.URI(String(aURL))
		if (isUnDef(_uri.getScheme()) || isUnDef(_uri.getHost())) throw new Error("Invalid URL for OAuth metadata discovery: " + aURL)
		var _scheme = String(_uri.getScheme()).toLowerCase()
		var _host = String(_uri.getHost()).toLowerCase()
		var _path = _uri.normalize().getPath()
		if (isUnDef(_path) || _path == "/") _path = ""
		return String(new java.net.URI(_scheme, _uri.getUserInfo(), _host, _uri.getPort(), "/.well-known/" + aSuffix + _path, null, null).toString())
	}
  const _validateOAuthURL = (url, label) => {
    var uri
    try { uri = new java.net.URI(String(url)) } catch(e) { throw new Error("Invalid OAuth " + label + " URL") }
    var scheme = String(uri.getScheme()), host = String(uri.getHost())
    if (uri.getHost() === null || uri.getRawUserInfo() !== null || uri.getRawFragment() !== null ||
        (scheme != "https" && !(scheme == "http" && (aOptions.auth.allowHTTP === true ||
        ["127.0.0.1", "localhost", "::1", "[::1]"].indexOf(host) >= 0)))) {
      throw new Error("OAuth " + label + " requires HTTPS (HTTP is allowed for loopback hosts or auth.allowHTTP=true)")
    }
    return uri
  }
  const _fetchJSON = aURL => {
    _validateOAuthURL(aURL, "metadata")
    var http = ow.loadObj().rest.connectionFactory()
    var limit = aOptions.timeout
    http.client = http.client.newBuilder().followRedirects(false).followSslRedirects(false)
      .callTimeout(limit, java.util.concurrent.TimeUnit.MILLISECONDS).build()
    try {
      http.setThrowExceptions(false)
      return { body: $rest({ httpClient: http, requestHeaders: { Accept: "application/json" } }).get(aURL),
        headers: http.responseHeaders(), status: http.responseCode() }
    } catch(e) { throw new Error("OAuth metadata request failed; check connectivity and provider configuration") }
    finally { try { http.close() } catch(ignore) {} }
  }
  const _oauthHeader = (headers, name) => {
    var key = Object.keys(headers || {}).filter(k => String(k).toLowerCase() == name)[0]
    var value = isDef(key) ? headers[key] : __
    return isArray(value) ? value.join(", ") : value
  }
  const _oauthChallenge = () => {
    var response = _fetchJSON(aOptions.url)
    if (response.status != 401) return {}
    var header = String(_oauthHeader(response.headers, "www-authenticate") || "")
    var bearer = /(?:^|,)\s*Bearer\s+(.+?)(?=,\s*[A-Za-z]+\s+[^=]|$)/i.exec(header)
    var params = {}, text = bearer ? bearer[1] : "", pattern = /([a-z_]+)\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^,\s]+))/gi, match
    while ((match = pattern.exec(text)) !== null) params[String(match[1]).toLowerCase()] = isDef(match[2]) ? match[2].replace(/\\(.)/g, "$1") : match[3]
    return params
  }
  const _firstOAuthMetadata = urls => {
    for (var i = 0; i < urls.length; i++) {
      var response = _fetchJSON(urls[i])
      if (response.status == 404 || response.status == 405) continue
      if (response.status < 200 || response.status >= 300 || !isMap(response.body)) throw new Error("OAuth metadata endpoint returned an invalid response")
      return { url: urls[i], body: response.body }
    }
    throw new Error("OAuth metadata not found; configure explicit metadata URLs")
  }

	const _getOAuthResource = () => {
		if (aOptions.auth.sendResource === false) return __
		if (isDef(_auth.resource)) return _auth.resource
		_auth.resource = _$(aOptions.auth.resource, "aOptions.auth.resource").isString().default(_canonicalizeResourceURI(aOptions.url))
		return _auth.resource
	}
	const _getPKCEVerifier = () => {
		if (isDef(_auth.pkceVerifier)) return _auth.pkceVerifier
		var _seed = String(genUUID()) + String(genUUID())
		_auth.pkceVerifier = _base64URL(af.fromString2Bytes(_seed))
		return _auth.pkceVerifier
	}
	const _getPKCEChallenge = () => {
		var _digest = java.security.MessageDigest.getInstance("SHA-256")
		return _base64URL(_digest.digest(af.fromString2Bytes(_getPKCEVerifier())))
	}
	const _discoverOAuthMetadata = () => {
		if (isDef(_auth.authorizationServerMetadata)) return _auth.authorizationServerMetadata
		if (!_automaticOAuth && isDef(aOptions.auth.tokenURL) && isDef(aOptions.auth.authURL)) return __
		var _resource = _getOAuthResource() || _canonicalizeResourceURI(aOptions.url)
    var challenge = _automaticOAuth && isUnDef(aOptions.auth.protectedResourceMetadataURL) ? _oauthChallenge() : {}
    if (isUnDef(aOptions.auth.scope) && isString(challenge.scope) && challenge.scope.length) aOptions.auth.scope = challenge.scope
    var root = new java.net.URI(_resource)
    var origin = String(new java.net.URI(root.getScheme(), null, root.getHost(), root.getPort(), null, null, null))
    var resourceURLs = isString(aOptions.auth.protectedResourceMetadataURL) ? [aOptions.auth.protectedResourceMetadataURL] :
      (isString(challenge.resource_metadata) ? [challenge.resource_metadata] :
        [_buildWellKnownURL(_resource, "oauth-protected-resource"), origin + "/.well-known/oauth-protected-resource"])
    var resourceResult = _firstOAuthMetadata(resourceURLs)
    var _resourceMetadataURL = resourceResult.url, _resourceMetadata = resourceResult.body
    if (isDef(_resourceMetadata.resource) && _canonicalizeResourceURI(_resourceMetadata.resource) != _canonicalizeResourceURI(_resource)) throw new Error("OAuth protected resource metadata resource mismatch")
    if (_automaticOAuth && !isString(_resourceMetadata.resource)) throw new Error("OAuth protected resource metadata requires resource")
    if (!isArray(_resourceMetadata.authorization_servers) || !_resourceMetadata.authorization_servers.length) throw new Error("OAuth protected resource metadata doesn't contain authorization_servers")
    var _issuer = aOptions.auth.authorizationServer || aOptions.auth.authorizationServerIssuer || _resourceMetadata.authorization_servers[0]
    _validateOAuthURL(_issuer, "issuer")
    var issuerURI = new java.net.URI(_issuer)
    var issuerPath = String(issuerURI.getPath() || "").replace(/\/$/, "")
    var issuerOrigin = String(new java.net.URI(issuerURI.getScheme(), null, issuerURI.getHost(), issuerURI.getPort(), null, null, null))
    var metadataURLs = isString(aOptions.auth.authorizationServerMetadataURL) ? [aOptions.auth.authorizationServerMetadataURL] :
      [_buildWellKnownURL(_issuer, "oauth-authorization-server"), _buildWellKnownURL(_issuer, "openid-configuration")]
    if (issuerPath.length) metadataURLs.push(issuerOrigin + issuerPath + "/.well-known/openid-configuration")
    var serverResult = _firstOAuthMetadata(metadataURLs)
    var _authServerMetadataURL = serverResult.url, _authServerMetadata = serverResult.body
    if ((_automaticOAuth || isDef(_authServerMetadata.issuer)) && _authServerMetadata.issuer !== _issuer) throw new Error("OAuth authorization server metadata issuer mismatch")
    ;["authorization_endpoint", "token_endpoint", "registration_endpoint"].forEach(k => {
      if (isDef(_authServerMetadata[k])) _validateOAuthURL(_authServerMetadata[k], k)
    })

		_auth.protectedResourceMetadataURL = _resourceMetadataURL
		_auth.protectedResourceMetadata = _resourceMetadata
		_auth.authorizationServerIssuer = _issuer
		_auth.authorizationServerMetadataURL = _authServerMetadataURL
		_auth.authorizationServerMetadata = _authServerMetadata
		_auth.discoveredAuthURL = _authServerMetadata.authorization_endpoint
		_auth.discoveredTokenURL = _authServerMetadata.token_endpoint
		_auth.discoveredRegistrationURL = _authServerMetadata.registration_endpoint
		return _authServerMetadata
	}
	const _getResolvedAuthURL = () => {
		var _authURL = isString(aOptions.auth.authURL) ? String(aOptions.auth.authURL) : __
		if (isDef(_authURL)) return _authURL
		_discoverOAuthMetadata()
		return isString(_auth.discoveredAuthURL) ? String(_auth.discoveredAuthURL) : __
	}
	const _getResolvedTokenURL = () => {
		var _tokenURL = isString(aOptions.auth.tokenURL) ? String(aOptions.auth.tokenURL) : __
		if (isDef(_tokenURL)) return _tokenURL
		_discoverOAuthMetadata()
		if (!isString(_auth.discoveredTokenURL)) throw new Error("OAuth authorization server metadata doesn't contain token_endpoint")
		return String(_auth.discoveredTokenURL)
	}
	const _openAuthBrowser = aURL => {
		if (_$(aOptions.auth.disableOpenBrowser, "aOptions.auth.disableOpenBrowser").isBoolean().default(false)) return
		try {
			if (java.awt.Desktop.isDesktopSupported()) {
				java.awt.Desktop.getDesktop().browse(new java.net.URI(String(aURL)))
			}
		} catch(e) {
			if (aOptions.debug) printErr(ansiColor("yellow", "OAuth2 browser open failed: " + e))
		}
	}

    var _oauthPending, _authStore, _authStoreKey, _authStoreHasRecord, _authStoreFailed = false
    const _authLockName = "mcp-oauth-" + genUUID()
    var _registration, _registrationKey, _registrationStore, _registrationIdentity, _registrationFailed = false
    var _callbackReservation, _oauthDestroyed = false
    const _requestedRedirectURI = aOptions.auth.redirectURI
    const _requestedAuthMethod = aOptions.auth.tokenEndpointAuthMethod
    const _releaseCallback = () => {
      if (isDef(_callbackReservation)) {
        try { ow.server.httpd.stop(_callbackReservation) } finally { _callbackReservation = __ }
      }
    }
    const _validateCallback = redirect => {
      var uri
      try { uri = new java.net.URI(String(redirect)) } catch(e) { throw new Error("Invalid OAuth callback URI") }
      if (String(uri.getScheme()) != "http" || ["127.0.0.1", "localhost", "::1", "[::1]"].indexOf(String(uri.getHost())) < 0 ||
          uri.getPort() <= 0 || uri.getPort() > 65535 || uri.getRawQuery() !== null || uri.getRawFragment() !== null || uri.getRawUserInfo() !== null) {
        throw new Error("OAuth callback requires an HTTP loopback URI with an explicit port")
      }
      return uri
    }
    const _reserveCallback = redirect => {
      if (isDef(_callbackReservation)) return redirect
      ow.loadServer()
      plugin("HTTPServer")
      var uri = isDef(redirect) ? _validateCallback(redirect) : __
      try {
        _callbackReservation = new HTTPd(isDef(uri) ? Number(uri.getPort()) : 0,
          isDef(uri) ? String(uri.getHost()).replace(/^\[|\]$/g, "").replace(/^localhost$/, "127.0.0.1") : "127.0.0.1", __, __, __, __, 30000, "java")
      } catch(e) { throw new Error("OAuth callback port unavailable; close the conflicting listener or clear the registration") }
      return isDef(redirect) ? redirect : "http://127.0.0.1:" + _callbackReservation.getPort() + "/oauth/callback"
    }
    const _withRegistrationLock = fn => {
      if (isUnDef(_registrationStore)) return fn()
      var entered = 0, active = true, result, callbackError
      try {
        _registrationStore.withLock(_registrationKey, () => {
          if (!active || ++entered != 1) throw new Error("OAuth registration withLock must invoke its callback synchronously once")
          try { result = fn() } catch(e) { callbackError = e; throw e }
        })
      } catch(e) {
        if (isDef(callbackError)) throw callbackError
        throw new Error("OAuth registration storage lock failed or timed out")
      } finally { active = false }
      if (isDef(callbackError)) throw callbackError
      if (entered != 1) throw new Error("OAuth registration withLock must invoke its callback synchronously once")
      return result
    }
    const _resolveOAuthClient = (readOnly, clearing) => {
      if (!_automaticOAuth || aOptions.auth.grantType != "authorization_code") return
      if (_registrationFailed && !clearing) throw new Error("OAuth registration failed; clearAuth({registration:true}) or recreate the client before retrying")
      var metadata = _discoverOAuthMetadata(), cfg = aOptions.auth.tokenStore
      var options = isMap(aOptions.auth.registration) ? aOptions.auth.registration : {}
      var identity = _registrationIdentity || sha256(stringify(sortMapKeys({ version: 1,
        issuer: _auth.authorizationServerIssuer, url: aOptions.url,
        profile: isMap(cfg) ? cfg.profile || cfg.key || "default" : "default",
        redirectURI: _requestedRedirectURI, scope: aOptions.auth.scope,
        metadataURL: aOptions.auth.clientMetadataURL, clientName: options.clientName,
        applicationType: options.applicationType, method: _requestedAuthMethod }, true), __, ""))
      _registrationIdentity = identity
      _registrationKey = "oauth2-registration-v1-" + identity
      if (isDef(cfg)) {
        _$(cfg, "auth.tokenStore").isMap().$_()
        if (isDef(cfg.type) && cfg.type != "sec") throw new Error("Unsupported OAuth tokenStore type")
        if (["load", "save", "clear", "withLock"].some(k => isDef(cfg[k]))) {
          ;["load", "save", "clear", "withLock"].forEach(k => _$(cfg[k], "auth.tokenStore." + k).isFunction().$_())
          _registrationStore = cfg
        } else _registrationStore = _secTokenStore(cfg)
      }
      _withRegistrationLock(() => {
        if (isDef(_registrationStore)) {
          try { _registration = _registrationStore.load(_registrationKey) }
          catch(e) { throw new Error("OAuth registration storage read failed") }
        }
        if (isDef(_registration) && (!isMap(_registration) || _registration.version != 1 || _registration.identity != identity ||
            !isString(_registration.clientId) || !_registration.clientId.length || !isString(_registration.redirectURI) ||
            ["none", "client_secret_basic", "client_secret_post"].indexOf(_registration.method) < 0 ||
            (_registration.method != "none" && (!isString(_registration.clientSecret) || !_registration.clientSecret.length)))) {
          if (!clearing) throw new Error("OAuth registration profile is invalid; clearAuth({registration:true})")
        }
        if (isUnDef(_registration)) {
          if (readOnly) {
            aOptions.auth.clientId = __
            aOptions.auth.clientSecret = __
            _resetAuth()
            return
          }
          if (aOptions.auth.interactive === false) throw new Error("OAuth login required; interactive authentication is disabled")
          var redirect = _requestedRedirectURI, clientId, secret, expires, kind = "dynamic"
          var method = _requestedAuthMethod || "none"
          if (isArray(metadata.token_endpoint_auth_methods_supported) && metadata.token_endpoint_auth_methods_supported.indexOf(method) < 0) throw new Error("OAuth server does not support the requested client authentication method")
          if (isArray(metadata.code_challenge_methods_supported) && metadata.code_challenge_methods_supported.indexOf("S256") < 0) throw new Error("OAuth server does not support PKCE S256")
          if (["none", "client_secret_basic", "client_secret_post"].indexOf(method) < 0) throw new Error("Unsupported OAuth client authentication method")
          if (isString(aOptions.auth.clientMetadataURL) && metadata.client_id_metadata_document_supported === true) {
            var uri = _validateOAuthURL(aOptions.auth.clientMetadataURL, "client metadata")
            if (String(uri.getScheme()) != "https" || !String(uri.getPath()).length || String(uri.getPath()) == "/" || uri.getRawQuery() !== null) throw new Error("OAuth client metadata requires an HTTPS URL with a path")
            var documentResponse = _fetchJSON(aOptions.auth.clientMetadataURL), doc = documentResponse.body
            if (documentResponse.status != 200 || !isMap(doc) || doc.client_id != aOptions.auth.clientMetadataURL || !isString(doc.client_name) || !doc.client_name.length || !isArray(doc.redirect_uris)) throw new Error("Invalid OAuth client metadata document")
            if (isUnDef(redirect)) {
              redirect = doc.redirect_uris.filter(v => { try { _validateCallback(v); return true } catch(e) { return false } })[0]
            }
            _validateCallback(redirect)
            if (doc.redirect_uris.indexOf(redirect) < 0 || method != "none" || (isDef(doc.token_endpoint_auth_method) && doc.token_endpoint_auth_method != "none")) throw new Error("OAuth client metadata is incompatible with callback or authentication method")
            clientId = aOptions.auth.clientMetadataURL
            kind = "metadata"
          } else {
            if (aOptions.auth.registration === false || !isString(metadata.registration_endpoint)) throw new Error("OAuth clientId required; server does not support automatic registration")
            _validateOAuthURL(metadata.registration_endpoint, "registration")
            if (aOptions.auth.callback === true) redirect = _reserveCallback(redirect)
            _validateCallback(redirect)
            var payload = { client_name: options.clientName || "OpenAF", redirect_uris: [redirect],
              application_type: options.applicationType || "native", grant_types: ["authorization_code", "refresh_token"],
              response_types: ["code"], token_endpoint_auth_method: method }
            if (isDef(aOptions.auth.scope)) payload.scope = aOptions.auth.scope
            var limit = isDef(options.timeoutMs) ? options.timeoutMs : 60000
            if (!isNumber(limit) || !isFinite(limit) || limit <= 0) throw new Error("OAuth registration timeout must be positive")
            var connection = ow.loadObj().rest.connectionFactory(), response, status
            try {
              connection.client = connection.client.newBuilder().followRedirects(false).followSslRedirects(false)
                .callTimeout(limit, java.util.concurrent.TimeUnit.MILLISECONDS).build()
              connection.setThrowExceptions(false)
              var headers = { Accept: "application/json" }
              if (isString(options.initialAccessToken)) headers.Authorization = "Bearer " + options.initialAccessToken
              // A lost response may already have created a client: never repeat this POST automatically.
              _registrationFailed = true
              response = $rest({ httpClient: connection, requestHeaders: headers }).post(metadata.registration_endpoint, payload)
              status = connection.responseCode()
            } catch(e) { throw new Error("OAuth client registration request failed; reset the registration before retrying") }
            finally { try { connection.close() } catch(ignore) {} }
            if (status != 201 || !isMap(response) || !isString(response.client_id) || !response.client_id.length) throw new Error("OAuth client registration failed; provider did not return a client identity")
            if (isDef(response.token_endpoint_auth_method) && response.token_endpoint_auth_method != method) throw new Error("OAuth registration returned an incompatible authentication method")
            if (method != "none" && (!isString(response.client_secret) || !response.client_secret.length)) throw new Error("OAuth registration did not return a client secret")
            if (isDef(response.redirect_uris) && (!isArray(response.redirect_uris) || response.redirect_uris.indexOf(redirect) < 0)) throw new Error("OAuth registration rejected the callback URI")
            if (isDef(response.client_secret_expires_at) && (!isNumber(response.client_secret_expires_at) || !isFinite(response.client_secret_expires_at) || response.client_secret_expires_at < 0)) throw new Error("OAuth registration returned invalid secret expiry")
            clientId = response.client_id
            secret = method == "none" ? __ : response.client_secret
            expires = response.client_secret_expires_at
          }
          var record = { version: 1, identity: identity, clientId: clientId, clientSecret: secret,
            redirectURI: redirect, method: method, kind: kind, secretExpiresAt: expires }
          if (isDef(_registrationStore)) {
            try { _registrationStore.save(_registrationKey, record) }
            catch(e) { _registrationFailed = true; throw new Error("OAuth registration storage write failed; reset the registration before retrying") }
          }
          _registration = record
          _registrationFailed = false
        }
        if (!clearing) {
          _validateCallback(_registration.redirectURI)
          if (isNumber(_registration.secretExpiresAt) && _registration.secretExpiresAt > 0 && _registration.secretExpiresAt * 1000 <= now()) throw new Error("OAuth client secret expired; clearAuth({registration:true}) before retrying")
        }
        aOptions.auth.clientId = _registration.clientId
        aOptions.auth.clientSecret = _registration.clientSecret
        aOptions.auth.redirectURI = _registration.redirectURI
        aOptions.auth.tokenEndpointAuthMethod = _registration.method
      })
    }
    const _authFingerprint = () => {
        // Resolve both endpoints before selecting the entry: login must not change its identity.
        _getResolvedTokenURL()
        if (String(aOptions.auth.grantType || "client_credentials").toLowerCase() == "authorization_code") _getResolvedAuthURL()
        var scope = String(aOptions.auth.scope || "").split(/\s+/).filter(v => v.length > 0).sort()
        return sha256(stringify(sortMapKeys({
            version: 1, url: aOptions.url, clientId: aOptions.auth.clientId,
            tokenEndpointAuthMethod: aOptions.auth.tokenEndpointAuthMethod,
            tokenURL: _getResolvedTokenURL(), authURL: aOptions.auth.authURL || _auth.discoveredAuthURL,
            issuer: _auth.authorizationServerIssuer || aOptions.auth.authorizationServer || aOptions.auth.authorizationServerIssuer,
            scope: scope.filter((v, i) => i == 0 || v != scope[i - 1]),
            resource: _getOAuthResource(), audience: aOptions.auth.audience, tokenType: aOptions.auth.tokenType,
            redirectURI: aOptions.auth.redirectURI,
            grantType: String(aOptions.auth.grantType || "client_credentials").toLowerCase(),
            profile: aOptions.auth.tokenStore.profile || aOptions.auth.tokenStore.key || "default",
            extraParams: sha256(stringify(sortMapKeys(aOptions.auth.extraParams || {}, true), __, "")),
            extraAuthParams: sha256(stringify(sortMapKeys(aOptions.auth.extraAuthParams || {}, true), __, ""))
        }, true), __, ""))
    }
    const _resetAuth = () => {
        _auth.token = __; _auth.refreshToken = __; _auth.expiresAt = 0
        _auth.tokenType = "Bearer"; _auth.authorizationCode = __; _auth.pkceVerifier = __
    }
    const _authStatus = () => ({
        authenticated: isString(_auth.token) && _auth.expiresAt > now() && !_authStoreFailed,
        expiresAt: _auth.expiresAt, refreshable: isString(_auth.refreshToken),
        clientAvailable: isString(aOptions.auth.clientId),
        registrationMethod: isDef(_registration) ? _registration.kind : (isString(aOptions.auth.clientId) ? "explicit" : __),
        persistent: isMap(aOptions.auth.tokenStore)
    })
    const _deleteAuth = () => {
        if (isDef(_authStore) && _authStoreHasRecord) {
            try { _authStore.clear(_authStoreKey); _authStoreHasRecord = false; }
            catch(e) { _authStoreFailed = true; throw new Error("OAuth credential storage delete failed"); }
        }
    }
    const _saveAuth = () => {
        if (isDef(_authStore)) {
            try {
                _authStore.save(_authStoreKey, {
                    version: 1, fingerprint: _authFingerprint(), token: _auth.token,
                    tokenType: _auth.tokenType,
                    expiresAt: _auth.expiresAt == Number.MAX_SAFE_INTEGER ? null : _auth.expiresAt,
                    refreshToken: _auth.refreshToken
                })
                _authStoreHasRecord = true
            } catch(e) {
                _authStoreFailed = true
                throw new Error("OAuth credential storage write failed; clearAuth or recreate the client before retrying")
            }
        }
    }
    const _secTokenStore = cfg => {
        ow.loadServer()
        return ow.server.httpd.__oauth2SecTokenStore(cfg, "mcp-oauth2")
    }
    const _runAuthStore = (fn, clearing) => {
        var cfg = aOptions.auth.tokenStore
        if (isUnDef(cfg) || ["remote", "http", "sse"].indexOf(aOptions.type) < 0) return fn()
        _$(cfg, "auth.tokenStore").isMap().$_()
        if (String(aOptions.auth.type).toLowerCase() != "oauth2") throw new Error("OAuth tokenStore requires auth.type=oauth2")
        if (_authStoreFailed && !clearing) throw new Error("OAuth credential storage failed; clearAuth or recreate the client before retrying")
        var reserved = ["grant_type", "client_id", "client_secret", "code", "redirect_uri", "code_verifier", "refresh_token", "scope", "audience", "resource"]
        if (isMap(aOptions.auth.extraParams) && reserved.some(k => isDef(aOptions.auth.extraParams[k]))) {
            throw new Error("OAuth tokenStore does not allow protocol field overrides in extraParams")
        }
        if (isDef(cfg.profile)) _$(cfg.profile, "auth.tokenStore.profile").isString().$_()
        if (isDef(cfg.key)) _$(cfg.key, "auth.tokenStore.key").isString().$_()
        var fingerprint = _authFingerprint()
        var key = isString(cfg.key) ? cfg.key : "oauth2-v1-" + fingerprint
        var store
        if (isDef(cfg.type) && cfg.type != "sec") throw new Error("Unsupported OAuth tokenStore type")
        if (cfg.type == "sec" || !["load", "save", "clear", "withLock"].some(name => isDef(cfg[name]))) store = _secTokenStore(cfg)
        else {
            ["load", "save", "clear", "withLock"].forEach(name => _$(cfg[name], "auth.tokenStore." + name).isFunction().$_())
            store = cfg
        }
        var entered = 0, active = true, completed = false, callbackError, result
        try {
            store.withLock(key, () => {
                entered++
                if (!active || entered > 1) throw new Error("OAuth tokenStore withLock must invoke its callback synchronously once")
                try {
                    var record
                    try { record = store.load(key); }
                    catch(e) { throw new Error("OAuth credential storage read failed"); }
                    _authStore = store; _authStoreKey = key; _authStoreHasRecord = isDef(record)
                    if (!clearing && isDef(record)) {
                        if (!isMap(record) || record.version !== 1 || record.fingerprint !== fingerprint) {
                            throw new Error("OAuth credential profile configuration mismatch; use another profile or clearAuth()")
                        }
                        if (!isString(record.token) || !record.token.length || !isString(record.tokenType) ||
                            !(record.expiresAt === null || (isNumber(record.expiresAt) && isFinite(record.expiresAt))) ||
                            (isDef(record.refreshToken) && !isString(record.refreshToken))) {
                            throw new Error("OAuth credential profile is invalid")
                        }
                        var sameUnknownToken = record.expiresAt === null && _auth.token === record.token && _auth.expiresAt == Number.MAX_SAFE_INTEGER
                        _auth.token = record.token; _auth.tokenType = record.tokenType
                        _auth.expiresAt = record.expiresAt === null ? (sameUnknownToken ? Number.MAX_SAFE_INTEGER : 0) : record.expiresAt
                        _auth.refreshToken = record.refreshToken
                    } else if (!clearing) {
                        _auth.token = __; _auth.refreshToken = __; _auth.expiresAt = 0
                    }
                    result = fn()
                    completed = true
                    return result
                } catch(e) { callbackError = e; throw e; }
                finally { _authStore = __; }
            })
        } catch(e) {
            if (isDef(callbackError)) throw callbackError
            throw new Error("OAuth credential storage lock failed or timed out")
        } finally { active = false; }
        if (isDef(callbackError)) throw callbackError
        if (entered > 1) throw new Error("OAuth tokenStore withLock must invoke its callback once")
        if (!completed) throw new Error("OAuth tokenStore withLock must invoke its callback synchronously")
        return result
    }
    const _withAuthStore = (fn, clearing) => {
        var localLock = $lock(_authLockName), result
        var cfg = aOptions.auth.tokenStore
        if (isDef(cfg)) {
            var timeout = _$(cfg.lockTimeoutMs, "auth.tokenStore.lockTimeoutMs").isNumber().default(60000)
            if (!isFinite(timeout) || timeout <= 0) throw new Error("OAuth tokenStore lockTimeoutMs must be positive")
            if (!localLock.tryLock(() => { result = _runAuthStore(fn, clearing); }, timeout)) {
                throw new Error("OAuth credential storage lock timed out")
            }
            return result
        }
        localLock.lock()
        try { return _runAuthStore(fn, clearing); }
        finally { localLock.unlock(); }
    }

    const _getAuthorizationCode = (_clientId, _scope, _audience, _resource) => {
        if (isDef(_auth.authorizationCode)) return _auth.authorizationCode
        if (aOptions.auth.interactive === false) throw new Error("OAuth login required; interactive authentication is disabled")
        var _authURL = _getResolvedAuthURL()
        _$( _authURL, "authorization_endpoint").isString().$_()
        var _redirectURI = _$(aOptions.auth.redirectURI, "aOptions.auth.redirectURI").isString().$_()
        var _state = genUUID()
        // Keep legacy supplied state behavior unless the validating callback listener is enabled.
        if (aOptions.auth.callback !== true && isString(aOptions.auth.state)) _state = aOptions.auth.state
        var _authParams = merge(isMap(aOptions.auth.extraAuthParams) ? aOptions.auth.extraAuthParams : {}, {
            response_type: "code", client_id: _clientId, redirect_uri: _redirectURI, state: _state,
            code_challenge: _getPKCEChallenge(), code_challenge_method: "S256"
        })
        if (isDef(_scope)) _authParams.scope = _scope
        if (isDef(_audience)) _authParams.audience = _audience
        if (isDef(_resource)) _authParams.resource = _resource
        var _query = Object.keys(_authParams).map(k => _urlEnc(k) + "=" + _urlEnc(_authParams[k])).join("&")
        var _authFullURL = _authURL + (_authURL.indexOf("?") >= 0 ? "&" : "?") + _query
        _openAuthBrowser(_authFullURL)
        if (isFunction(aOptions.auth.onAuthorizationURL)) aOptions.auth.onAuthorizationURL(_authFullURL)
        if (_$(aOptions.auth.promptForCode, "aOptions.auth.promptForCode").isBoolean().default(true)) {
            _auth.authorizationCode = String(ask("OpenAF MCP OAuth2 - paste the authorization code: "))
        } else throw new Error("OAuth2 authorization code required. Set auth.code/auth.authorizationCode or enable promptForCode.")
        return _auth.authorizationCode
    }

    const _getOAuthHeaders = (reauthorizing) => {
        if (!isMap(aOptions.auth) || Object.keys(aOptions.auth).length == 0) return __
        if (["remote", "http", "sse"].indexOf(aOptions.type) < 0) return __
        var type = String(aOptions.auth.type || "bearer").toLowerCase()
        if (type == "bearer") {
            var token = _$(aOptions.auth.token, "aOptions.auth.token").isString().$_()
            return { Authorization: (aOptions.auth.tokenType || "Bearer") + " " + token }
        }
        if (type != "oauth2") throw new Error("Unsupported MCP authentication type")
        var method = aOptions.auth.tokenEndpointAuthMethod
        if (isDef(method) && ["none", "client_secret_basic", "client_secret_post"].indexOf(method) < 0) throw new Error("Unsupported OAuth client authentication method")
        if ((method == "client_secret_basic" || method == "client_secret_post") && (!isString(aOptions.auth.clientSecret) || !aOptions.auth.clientSecret.length)) throw new Error("OAuth client authentication requires a client secret")
        var windowMs = _$(aOptions.auth.refreshWindowMs, "auth.refreshWindowMs").isNumber().default(30000)
        if (isUnDef(_auth.token) || _auth.expiresAt <= now() + windowMs) {
            var tokenURL = _getResolvedTokenURL()
            var clientId = _$(aOptions.auth.clientId, "auth.clientId").isString().$_()
            var scope = aOptions.auth.scope, resource = _getOAuthResource(), audience = aOptions.auth.audience
            var grant = String(aOptions.auth.grantType || "client_credentials").toLowerCase()
            var params, res
            if (!isString(_auth.refreshToken) && grant == "authorization_code" &&
                aOptions.auth.callback === true && isUnDef(_auth.authorizationCode)) {
                if (aOptions.auth.interactive === false) throw new Error("OAuth login required; interactive authentication is disabled")
                ow.loadServer()
                // MCP owns the storage transaction, refresh and identity. The helper owns this login only.
                if (_automaticOAuth) _reserveCallback(aOptions.auth.redirectURI)
                var loginOptions = merge(aOptions.auth, {
                    authURL: _getResolvedAuthURL(), tokenURL: tokenURL, resource: resource, tokenStore: false,
                    authorizationServerIssuer: _auth.authorizationServerIssuer,
                    authorizationResponseIssuerRequired: isMap(_auth.authorizationServerMetadata) &&
                        _auth.authorizationServerMetadata.authorization_response_iss_parameter_supported === true
                })
                loginOptions.__callbackReservation = _callbackReservation
                _oauthPending = ow.server.httpd.oauth2(loginOptions)
                params = { grant_type: "authorization_code" }
                try { res = _oauthPending.authenticate(); }
                catch(e) {
                    if (e.oauthError == "invalid_grant" || e.oauthError == "interaction_required") res = { error: e.oauthError }
                    else if (e.oauthError == "invalid_client") throw new Error("OAuth client credentials rejected; check explicit credentials or clearAuth({registration:true}) before retrying")
                    else throw e
                } finally { _oauthPending = __; _auth.authorizationCode = __; _auth.pkceVerifier = __; }
            } else {
                if (isString(_auth.refreshToken)) params = { grant_type: "refresh_token", refresh_token: _auth.refreshToken, client_id: clientId }
                else if (grant == "authorization_code") params = {
                    grant_type: grant, client_id: clientId,
                    code: _getAuthorizationCode(clientId, scope, audience, resource),
                    redirect_uri: aOptions.auth.redirectURI, code_verifier: _getPKCEVerifier()
                }
                else params = { grant_type: grant, client_id: clientId }
                try {
                    res = ow.loadServer().oauth.__exchange(Object.assign({}, aOptions.auth, {
                        scope: scope, resource: resource, audience: audience
                    }), tokenURL, params, true)
                } catch(e) {
                    if (isDef(e.oauthError)) res = { error: e.oauthError }
                    else throw e
                } finally {
                    if (params.grant_type == "authorization_code") { _auth.authorizationCode = __; _auth.pkceVerifier = __ }
                }
            }
            if (!isMap(res) || !isString(res.access_token) || res.access_token.length == 0) {
                if (isMap(res) && res.error == "invalid_client") throw new Error("OAuth client credentials rejected; check explicit credentials or clearAuth({registration:true}) before retrying")
                if (isMap(res) && (res.error == "invalid_grant" || res.error == "interaction_required")) {
                    _resetAuth()
                    _deleteAuth()
                    if (isDef(_authStore) && params.grant_type == "refresh_token" && res.error == "invalid_grant" && !reauthorizing) return _getOAuthHeaders(true)
                    throw new Error("OAuth login required; credentials expired or revoked")
                }
                throw new Error("OAuth token request failed; provider did not return an access token")
            }
            _auth.token = res.access_token
            if (isString(res.refresh_token) && res.refresh_token.length > 0) _auth.refreshToken = res.refresh_token
            _auth.tokenType = aOptions.auth.tokenType || res.token_type || "Bearer"
            var lifetime = Number(res.expires_in)
            _auth.expiresAt = isDef(res.expires_in) && res.expires_in !== null && isFinite(lifetime) && lifetime >= 0 ? now() + lifetime * 1000 : Number.MAX_SAFE_INTEGER
            _saveAuth()
        }
        return { Authorization: _auth.tokenType + " " + _auth.token }
    }
    const _withOAuthOperation = fn => {
      var lock = $lock(_authLockName), result
      var cfg = aOptions.auth.tokenStore
      if (isMap(cfg)) {
        var timeout = _$(cfg.lockTimeoutMs, "auth.tokenStore.lockTimeoutMs").isNumber().default(60000)
        if (!isFinite(timeout) || timeout <= 0) throw new Error("OAuth tokenStore lockTimeoutMs must be positive")
        if (!lock.tryLock(() => { result = fn() }, timeout)) throw new Error("OAuth credential storage lock timed out")
        return result
      }
      lock.lock()
      try { return fn() } finally { lock.unlock() }
    }
    const _getAuthHeaders = () => _withOAuthOperation(() => {
      try {
        if (_oauthDestroyed) throw new Error("MCP client destroyed")
        _resolveOAuthClient()
        if (_oauthDestroyed) throw new Error("OAuth login cancelled")
        return _withAuthStore(() => _getOAuthHeaders(false))
      }
      finally { _releaseCallback() }
    })

	const _taskExtension = "io.modelcontextprotocol/tasks"
	const _clientCapabilities = version => {
		var caps = clone(aOptions.capabilities)
		if (version >= "2026-07-28" && aOptions.tasks === true) {
			if (!isMap(caps.extensions)) caps.extensions = {}
			caps.extensions[_taskExtension] = {}
		} else if (isMap(caps.extensions)) {
			delete caps.extensions[_taskExtension]
		}
		if (version < "2025-06-18") delete caps.elicitation
		else if (version < "2025-11-25" && isMap(caps.elicitation)) {
			delete caps.elicitation.url
			if (!isMap(caps.elicitation.form)) delete caps.elicitation
		}
		if (version >= "2026-07-28" && isMap(caps.roots)) delete caps.roots.listChanged
		return caps
	}

	// Protocol version eras this client knows how to speak. Legacy (initialize-handshake-based) eras stay the
	// default for every caller that doesn't opt into aOptions.protocolVersion == "auto"; the modern (stateless,
	// per-request) era is only ever used after a successful _negotiateModernEra() probe below.
	const _MCP_KNOWN_VERSIONS = ["2024-11-05", "2025-03-26", "2025-06-18", "2025-11-25", "2026-07-28"]
	const _MCP_MODERN_THRESHOLD = "2026-07-28"

	// Probes the server for the modern (2026-07-28+) stateless protocol era via server/discover, per the spec's
	// backward-compatibility guidance ("probe with server/discover and fall back on any error that is not a
	// recognized modern error" on stdio; "attempt a modern request and inspect the response" on HTTP - this
	// client's transport abstraction already normalizes both into the same result/error shape, so one code path
	// covers both). Returns true and negotiates _r._era/_r._negotiatedVersion/_r._initResult on success; returns
	// false (leaving _r untouched) on any response/error that doesn't identify a modern server, so the caller can
	// fall back to the legacy initialize handshake exactly as it would without "auto".
	const _negotiateModernEra = clientInfo => {
		var _probeMeta = {
			"io.modelcontextprotocol/protocolVersion": _MCP_MODERN_THRESHOLD,
			"io.modelcontextprotocol/clientCapabilities": _clientCapabilities(_MCP_MODERN_THRESHOLD),
			"io.modelcontextprotocol/clientInfo": clientInfo
		}
		var _discover
		try {
			_discover = _execWithAuth("server/discover", { _meta: _probeMeta }, false, {})
		} catch (e) {
			return false
		}
		var _versions = __
		if (isMap(_discover) && isArray(_discover.protocolVersions)) {
			_versions = _discover.protocolVersions
		} else if (isMap(_discover) && isMap(_discover.error) && isMap(_discover.error.data) && isArray(_discover.error.data.supported)) {
			// UnsupportedProtocolVersionError is still a "recognized modern error": the server understood the
			// request shape, it just doesn't support the version this probe declared.
			_versions = _discover.error.data.supported
		}
		if (isUnDef(_versions)) return false
		// Only modern-era versions can skip the initialize handshake; a server that only lists legacy
		// versions must go through the legacy initialize fallback instead
		var _mutual = _versions.filter(v => _MCP_KNOWN_VERSIONS.indexOf(v) >= 0 && v >= _MCP_MODERN_THRESHOLD).sort()
		if (_mutual.length == 0) return false

		_r._negotiatedVersion = _mutual[_mutual.length - 1]
		_r._era = "modern"
		_jsonrpc.setProtocolVersion(_r._negotiatedVersion)
		_r._capabilities = (isMap(_discover) && isMap(_discover.capabilities)) ? _discover.capabilities : {}
		_r._initResult = _buildSyntheticInitializeResult({
			protocolVersion: _r._negotiatedVersion,
			serverInfo     : isMap(_discover) ? _discover.serverInfo : __,
			capabilities   : _r._capabilities
		})
		return true
	}

	// Opt-in response cache for CacheableResult methods. Entries are keyed by method, params and a fingerprint of
	// _meta (protocol version, client capabilities and identity are request parameters too); "private" entries are
	// also keyed by a fingerprint of the current authorization context so they're never reused across credentials.
	// Freshness follows ttlMs from the time the request was sent.
	const _MCP_CACHEABLE = ["server/discover", "tools/list", "prompts/list", "resources/list", "resources/templates/list", "resources/read"]
	const _cache = {}
	const _cacheKeyOf = (method, params, notification, execOptions) => {
		if (!aOptions.cache || notification || _MCP_CACHEABLE.indexOf(method) < 0) return __
		if (isMap(execOptions) && (isDef(execOptions.message) || isDef(execOptions.restOptions))) return __
		var _p = isMap(params) ? merge({}, params) : {}
		// MRTR retries must never be cached
		if (isDef(_p.inputResponses) || isDef(_p.requestState)) return __
		var _meta = isMap(_p._meta) ? _p._meta : {}
		delete _p._meta
		// The params part comes first so _cacheInvalidate can match on method and params prefixes
		return method + " " + stringify(_p, __, "") + " " + sha256(stringify(sortMapKeys(_meta, true), __, ""))
	}
	const _cacheGet = (key, authFP) => {
		var _t = nowNano()
		var _keys = [key + " public", key + " private " + authFP]
		for (var i = 0; i < _keys.length; i++) {
			var _e = _cache[_keys[i]]
			if (isUnDef(_e)) continue
			if (_e.expires <= _t) {
				delete _cache[_keys[i]]
				continue
			}
			// Report the remaining lifetime, never the original one
			var _res = clone(_e.result)
			_res.ttlMs = Math.max(0, Math.floor((_e.expires - _t) / 1000000))
			return _res
		}
		return __
	}
	const _cachePut = (key, authFP, result, received) => {
		if (!isMap(result) || isDef(result.error) || (isDef(result.resultType) && result.resultType != "complete")) return
		if (!isNumber(result.ttlMs) || !isFinite(result.ttlMs) || result.ttlMs <= 0) return
		var _ck = key + (result.cacheScope === "public" ? " public" : " private " + authFP)

		// Keep the cache bounded: drop expired entries first, then the one closest to expiring
		var _keys = Object.keys(_cache)
		if (isUnDef(_cache[_ck]) && _keys.length >= aOptions.cacheMax) {
			var _t = nowNano()
			_keys.forEach(k => { if (_cache[k].expires <= _t) delete _cache[k] })
			_keys = Object.keys(_cache)
			if (_keys.length >= aOptions.cacheMax) {
				var _drop = _keys[0]
				_keys.forEach(k => { if (_cache[k].expires < _cache[_drop].expires) _drop = k })
				delete _cache[_drop]
			}
		}
		_cache[_ck] = { result: clone(result), expires: received + Math.floor(result.ttlMs) * 1000000 }
	}
	const _cacheInvalidate = (method, params) => {
		var _prefix = method + " " + (isDef(params) ? stringify(params, __, "") + " " : "")
		Object.keys(_cache).forEach(k => { if (k.indexOf(_prefix) == 0) delete _cache[k] })
	}
	const _cacheClear = () => Object.keys(_cache).forEach(k => delete _cache[k])

	const _execWithAuth = (method, params, notification, execOptions) => {
		execOptions = _$(execOptions, "execOptions").isMap().default({})
		// Modern era (2026-07-28+): every request stamps its protocol version/capabilities/identity in
		// params._meta instead of relying on a prior initialize handshake -- there isn't one in this era.
		if (_r._era == "modern") {
			params = merge({}, isMap(params) ? params : {})
			params._meta = merge({
				"io.modelcontextprotocol/protocolVersion": _r._negotiatedVersion,
				"io.modelcontextprotocol/clientCapabilities": _clientCapabilities(_r._negotiatedVersion),
				"io.modelcontextprotocol/clientInfo": aOptions.clientInfo
			}, isMap(params._meta) ? params._meta : {})
		}
		var _cacheKey = isDef(_sharedOAuth) ? __ : _cacheKeyOf(method, params, notification, execOptions)
		var _isHttp = (aOptions.type == "remote" || aOptions.type == "http" || aOptions.type == "sse")
		var _authHeaders
		if (_isHttp) {
			_authHeaders = _getAuthHeaders()
			if (isMap(_authHeaders)) {
				var _restOptions = _$(execOptions.restOptions, "execOptions.restOptions").isMap().default({})
				_restOptions.requestHeaders = merge(_authHeaders, _$(_restOptions.requestHeaders, "requestHeaders").isMap().default({}))
				execOptions.restOptions = _restOptions
			}
		}

		// Serve a still-fresh cached response
		var _authFP
		if (isDef(_cacheKey)) {
			_authFP = sha256(stringify(isMap(_authHeaders) ? _authHeaders : {}, __, ""))
			var _hit = _cacheGet(_cacheKey, _authFP)
			if (isDef(_hit)) return _hit
		}

		var _received = nowNano()
		execOptions.diagnostics = {}
		var _result = _jsonrpc.exec(method, params, notification, execOptions)

		// HTTP 404 with a Mcp-Session-Id set means the session expired (per the Streamable HTTP
		// transport spec): clear it, re-initialize and retry once. Guard against servers that
		// (non-compliantly) answer an unknown method with a plain 404 - that's a JSON-RPC -32601
		// error, not a session issue, and must not trigger a re-initialize loop.
		if (_isHttp && !notification && ["tools/list", "prompts/list", "resources/list", "resources/templates/list", "resources/read"].indexOf(method) >= 0) {
			var _clientInfo = _jsonrpc.getClientInfo()
			var _isMethodNotFound = isMap(_result) && isMap(_result.error) && _result.error.code == -32601
			if (execOptions.diagnostics.responseCode == 404 && isDef(_clientInfo.session) && isDef(_clientInfo.session.mcpSessionId) && !_isMethodNotFound) {
				_jsonrpc.clearSession()
				try {
					_r.initialize()
					_received = nowNano()
					_result = _jsonrpc.exec(method, params, notification, execOptions)
				} catch(e) {
					if (aOptions.debug) printErr(ansiColor("yellow", "MCP re-initialize after session expiry failed: " + e))
				}
			}
		}

		// Store a cacheable complete response
		if (isDef(_cacheKey)) _cachePut(_cacheKey, _authFP, _result, _received)
		return _result
	}

	if (aOptions.type == "ojob") {
		ow.loadOJob()
		aOptions.options         = _$(aOptions.options, "aOptions.options").isMap().default({})
		aOptions.options.job     = _$(aOptions.options.job, "aOptions.options.job").isString().$_()
		aOptions.options.args    = _$(aOptions.options.args, "aOptions.options.args").isMap().default({})
		aOptions.options.tplDesc = _$(aOptions.options.tplDesc, "aOptions.options.tplDesc").isBoolean().default(false)
		aOptions.options.toolPrefix = _$(aOptions.options.toolPrefix, "aOptions.options.toolPrefix").isString().default("")
		aOptions.options.description = _$(aOptions.options.description, "aOptions.options.description").isMap().default({})
		aOptions.options.fns     = _$(aOptions.options.fns, "aOptions.options.fns").isMap().default({})
		aOptions.options.fnsMeta = _$(aOptions.options.fnsMeta, "aOptions.options.fnsMeta").isMap().default({})
		aOptions.options.init    = _$(aOptions.options.init, "aOptions.options.init").default(__)

		// Load jobs from the oJob 
		var fnsMeta = {}, fns = {}, _initMeta = {} 
		var _applyTemplate = (meta, allStrings) => {
			if (!aOptions.options.tplDesc) return meta
			var _walk = obj => {
				if (isString(obj) && allStrings) return $t(obj, aOptions.options.args)
				if (isArray(obj)) return obj.map(_walk)
				if (isMap(obj)) {
					Object.keys(obj).forEach(k => {
						if (isString(obj[k]) && (allStrings || k == "description")) {
							obj[k] = $t(obj[k], aOptions.options.args)
						} else {
							obj[k] = _walk(obj[k])
						}
					})
				}
				return obj
			}
			return _walk(meta)
		}
		var _applyTemplateToMeta = meta => _applyTemplate(meta, true)
		var _prefixToolName = n => (aOptions.options.toolPrefix.length > 0 ? aOptions.options.toolPrefix + n : n)
		var _resolveToolName = n => {
			if (aOptions.options.toolPrefix.length > 0 && isString(n) && n.startsWith(aOptions.options.toolPrefix)) {
				return n.substring(aOptions.options.toolPrefix.length)
			}
			return n
		}
		var _toToolMeta = k => {
			var _meta = isDef(fnsMeta[k]) ? _applyTemplateToMeta(clone(fnsMeta[k])) : {
				name: k,
				description: k,
				inputSchema: {}
			}
			if (!isMap(_meta)) _meta = { name: k, description: String(_meta), inputSchema: {} }
			_meta.name = _prefixToolName(k)
			return _meta
		}
		var jobsTemp = io.createTempFile("ojob_mcp_", ".yaml")
		var jobsPreD = aOptions.options.job.endsWith(".json") ? io.readFileJSON(_defaultCmdDir + String(java.io.File.separator) + aOptions.options.job) : io.readFileYAML(_defaultCmdDir + String(java.io.File.separator) + aOptions.options.job)
		if (isDef(jobsPreD.ojob) && isDef(jobsPreD.ojob.daemon)) delete jobsPreD.ojob.daemon
		if (aOptions.options.job.endsWith(".json"))
			io.writeFileJSON(jobsTemp, jobsPreD)
		else
			io.writeFileYAML(jobsTemp, jobsPreD)
		var jobsData
		try {
			jobsData = ow.oJob.loadJobs(jobsTemp, aOptions.options.args)
		} finally {
			try {
				io.rm(jobsTemp)
			} catch(e) {}
		}

		// Run init entries if any
		if (isDef(aOptions.options.init)) {
			if (isString(aOptions.options.init)) {
				aOptions.options.init = [ aOptions.options.init ]
			}
			if (isArray(aOptions.options.init)) {
				aOptions.options.init.forEach(initEntry => $job(initEntry, aOptions.options.args))
			}
		}

		// Extract fnsMeta and fns
		if (isObject(jobsData)) {
			// fnsMeta
			var fMeta = searchKeys(jobsData, "fnsMeta")
			if (isMap(fMeta)) {
				var kfMeta = Object.keys(fMeta).filter(k => k.match(/fnsMeta/))
				if (kfMeta.length > 0) {
					fnsMeta = fMeta[kfMeta[0]]
				} else {
					throw new Error("No functions found in oJob fnsMeta data loaded from " + aOptions.options.job)
				}
			} else {
				throw new Error("Invalid oJob fnsMeta data loaded from " + aOptions.options.job)
			}
			// fns
			var fFns = searchKeys(jobsData, "fns")
			if (isMap(fFns)) {
				var kfns = Object.keys(fFns).filter(k => k.match(/fns[^M]/))
				if (kfns.length > 0) {
					fns = fFns[kfns[0]]
				} else {
					throw new Error("No functions found in oJob fns data loaded from " + aOptions.options.job)
				}
			} else {
				throw new Error("Invalid oJob fns data loaded from " + aOptions.options.job)
			}
		} else {
			throw new Error("Invalid oJob data loaded from " + aOptions.options.job)
		}

		var _serverInfoEntries = searchKeys(jobsPreD, "serverInfo")
		if (isMap(_serverInfoEntries)) {
			var _serverInfoKey = Object.keys(_serverInfoEntries).find(k => isMap(_serverInfoEntries[k]))
			if (isDef(_serverInfoKey)) _initMeta.serverInfo = clone(_serverInfoEntries[_serverInfoKey])
		}
		var _capabilitiesEntries = searchKeys(jobsPreD, "capabilities")
		if (isMap(_capabilitiesEntries)) {
			var _capabilitiesKey = Object.keys(_capabilitiesEntries).find(k => isMap(_capabilitiesEntries[k]))
			if (isDef(_capabilitiesKey)) _initMeta.capabilities = clone(_capabilitiesEntries[_capabilitiesKey])
		}
		var _protocolVersionEntries = searchKeys(jobsPreD, "protocolVersion")
		if (isMap(_protocolVersionEntries)) {
			var _protocolVersionKey = Object.keys(_protocolVersionEntries).find(k => isString(_protocolVersionEntries[k]))
			if (isDef(_protocolVersionKey)) _initMeta.protocolVersion = String(_protocolVersionEntries[_protocolVersionKey])
		}
		var _descriptionEntries = searchKeys(jobsPreD, "description")
		if (isMap(_descriptionEntries)) {
			var _descriptionKey = Object.keys(_descriptionEntries).find(k => isMap(_descriptionEntries[k]))
			if (isDef(_descriptionKey)) _initMeta.description = clone(_descriptionEntries[_descriptionKey])
		}

		aOptions.type = "dummy"
		aOptions.options.fnsMeta = fnsMeta
		aOptions.options.description = _applyTemplate(clone(merge({
			protocolVersion: aOptions.protocolVersion,
			serverInfo: {
				name: "OpenAF oJob MCP",
				title: "OpenAF oJob MCP server",
				version: "1.0.0"
			},
			capabilities: {
				prompts: { listChanged: true },
				tools: { listChanged: true }
			}
		}, _$( _initMeta.description, "_initMeta.description").isMap().default({}), aOptions.options.description)), true)
		aOptions.options.serverInfo = _$(aOptions.options.serverInfo, "aOptions.options.serverInfo").isMap().default(_$( _initMeta.serverInfo, "_initMeta.serverInfo").isMap().default({
			name: "OpenAF oJob MCP",
			version: "1.0.0"
		}))
		aOptions.options.capabilities = _$(aOptions.options.capabilities, "aOptions.options.capabilities").isMap().default(_$( _initMeta.capabilities, "_initMeta.capabilities").isMap().default(_buildSyntheticCapabilities(fns)))
		aOptions.options.protocolVersion = _$(aOptions.options.protocolVersion, "aOptions.options.protocolVersion").isString().default(_$( _initMeta.protocolVersion, "_initMeta.protocolVersion").isString().default(aOptions.protocolVersion))
		aOptions.options.fns["tools/list"] = params => {
			return { 
				tools: Object.keys(fns)
				       .filter(k => k != "tools/list" && k != "tools/call" && k != "initialize" && k != "notifications/initialized")
				       .map(k => _toToolMeta(k))
			}
		}
		aOptions.options.fns["tools/call"] = params => {
			var _toolName = _resolveToolName(params.name)
			return $job(fns[_toolName], params.arguments)
		}
		aOptions.options.fns["initialize"] = params => {
			return merge(_buildSyntheticInitializeResult(aOptions.options), aOptions.options.description)
		}
		aOptions.options.fns["notifications/initialized"] = params => {
			return {}
		}
	} else if (aOptions.type == "dummy") {
		aOptions.options         = _$(aOptions.options, "aOptions.options").isMap().default({})
		aOptions.options.fns     = _$(aOptions.options.fns, "aOptions.options.fns").isMap().default({})
		aOptions.options.fnsMeta = _$(aOptions.options.fnsMeta, "aOptions.options.fnsMeta").isMap().default({})
		aOptions.options.serverInfo = _$(aOptions.options.serverInfo, "aOptions.options.serverInfo").isMap().default({
			name: "OpenAF Dummy MCP",
			version: "1.0.0"
		})
		aOptions.options.capabilities = _$(aOptions.options.capabilities, "aOptions.options.capabilities").isMap().default(_buildSyntheticCapabilities(aOptions.options.fns))
		aOptions.options.protocolVersion = _$(aOptions.options.protocolVersion, "aOptions.options.protocolVersion").isString().default(aOptions.protocolVersion)

		aOptions.options.fns["tools/list"] = params => {
			return { 
				tools: Object.keys(aOptions.options.fns)
				       .filter(k => k != "tools/list" && k != "tools/call" && k != "initialize" && k != "notifications/initialized")
				       .map(k => {
					return aOptions.options.fnsMeta[k] || { name: k, description: "No description available" }
				})
			}
		}
		aOptions.options.fns["tools/call"] = params => {
			return aOptions.options.fns[params.name](params.arguments)
		}
		aOptions.options.fns["initialize"] = params => {
			return _buildSyntheticInitializeResult(aOptions.options)
		}
		aOptions.options.fns["notifications/initialized"] = params => {
			return {}
		}
		// A2A agent stubs
		/*aOptions.options.agents = _$(aOptions.options.agents, "aOptions.options.agents").isArray().default([])
		aOptions.options.fns["agents/list"] = params => {
			return { agents: aOptions.options.agents }
		}
		aOptions.options.fns["agents/get"] = params => {
			var agent = $from(aOptions.options.agents).equals("id", params.id).at(0)
			if (isUnDef(agent)) {
				throw "Agent not found: " + params.id
			}
			return agent
		}
		aOptions.options.fns["agents/send"] = params => {
			var agent = $from(aOptions.options.agents).equals("id", params.id).at(0)
			if (isUnDef(agent)) {
				return {
					content: [{ type: "text", text: "Agent not found: " + params.id }],
					isError: true
				}
			}
			if (isDef(agent.handler) && isFunction(agent.handler)) {
				return agent.handler(params.message, params.options || {})
			}
			return {
				content: [{ type: "text", text: "Echo: " + stringify(params.message) }],
				isError: false
			}
		}*/
	}
	// Non-cache metadata comes from the first successful page. Only cache bounds and the
	// continuation cursor are combined with subsequent pages. Conflicting scopes disable caching.
	// Preserve the response envelope while collecting list pages through the authenticated transport.
	// An unsuccessful page is returned intact, never presented as a successful partial/empty list.
	const _listPages = (method, field, filter) => {
		var all, cursor, pages = 0, expires, scope, hasTTL = false, hasScope = false, scopeChanged = false
		do {
			var started = nowNano()
			var page = _execWithAuth(method, isDef(cursor) ? { cursor: cursor } : {})
			if (!isMap(page) || isDef(page.error) ||
				(isDef(page.resultType) && page.resultType != "complete") || !isArray(page[field])) return page

			if (pages == 0) {
				all = clone(page)
				scope = page.cacheScope
			} else {
				all[field] = all[field].concat(page[field])
				if (scope !== page.cacheScope) scopeChanged = true
			}
			// Missing/invalid lifetime on any page makes an aggregate uncacheable. Account for
			// elapsed request time; never extend the earliest page's validity while fetching others.
			var expiry = started + (isNumber(page.ttlMs) && isFinite(page.ttlMs) && page.ttlMs >= 0 ? page.ttlMs : 0) * 1000000
			expires = pages == 0 ? expiry : Math.min(expires, expiry)
			hasTTL = hasTTL || isDef(page.ttlMs)
			hasScope = hasScope || isDef(page.cacheScope)
			cursor = page.nextCursor
			pages++
		} while (isDef(cursor) && pages < 1000)

		if (isDef(cursor)) all.nextCursor = cursor
		else delete all.nextCursor
		if (pages > 1) {
			if (hasTTL || (hasScope && scopeChanged)) all.ttlMs = scopeChanged ? 0 : Math.max(0, Math.floor((expires - nowNano()) / 1000000))
			if (hasScope && scopeChanged) all.cacheScope = "private"
		}
		return isDef(filter) ? filter(all) : all
	}

	// Responses to inbound HTTP requests and session DELETE use the same auth provider.
	var _originalNotification = aOptions.onNotification
	aOptions.onNotification = message => {
		// Change notifications invalidate the related cached responses
		if (isMap(message)) {
			if (message.method == "notifications/tools/list_changed") {
				_cacheInvalidate("tools/list")
				_clearToolSchemas()
			}
			else if (message.method == "notifications/prompts/list_changed") _cacheInvalidate("prompts/list")
			else if (message.method == "notifications/resources/list_changed") {
				_cacheInvalidate("resources/list")
				_cacheInvalidate("resources/templates/list")
			}
			else if (message.method == "notifications/resources/updated" && isMap(message.params) && isDef(message.params.uri)) _cacheInvalidate("resources/read", { uri: message.params.uri })
		}
		if (message.method == "notifications/resources/updated" && isMap(message.params) && isFunction(_subscriptions[message.params.uri])) _subscriptions[message.params.uri](message.params, message)
		if (isFunction(_originalNotification)) _originalNotification(message)
	}
	aOptions.getReplyOptions = () => {
      // Session cleanup may use the last credential, but must never start another login.
      var headers
      if (!_oauthDestroyed) headers = _getAuthHeaders()
      else if (isString(_auth.token)) headers = { Authorization: _auth.tokenType + " " + _auth.token }
      else if (isString(aOptions.auth.token)) headers = { Authorization: (aOptions.auth.tokenType || "Bearer") + " " + aOptions.auth.token }
      return { restOptions: { requestHeaders: headers } }
    }
	// Advertise implemented optional capabilities only after explicit handler registration.
	delete aOptions.capabilities.sampling
	delete aOptions.capabilities.elicitation
	delete aOptions.capabilities.roots
	const _subscriptions = Object.create(null)
	var _roots = [], _elicitationModes = { form: {} }
	const _requireResources = () => {
		if (!_r._initialized) throw new Error("MCP client not initialized. Call initialize() first.")
		if (!isMap(_r._capabilities.resources)) throw new Error("MCP server does not advertise resources")
	}
	const _taskRequest = (method, taskId, responses) => {
		if (!_r._initialized || _r._era !== "modern" || !isMap(_r._capabilities.extensions) ||
		    !isMap(_r._capabilities.extensions[_taskExtension])) throw new Error("MCP server does not advertise modern Tasks")
		var params = { taskId: _$(taskId, "taskId").isString().$_() }
		if (isDef(responses)) params.inputResponses = _$(responses, "inputResponses").isMap().$_()
		return _execWithAuth(method, params)
	}
	const _answerInputRequests = requests => {
		var responses = Object.create(null)
		Object.keys(requests || {}).forEach(key => {
			var response = _jsonrpc.handleRequest(requests[key])
			if (isDef(response.error)) throw new Error("MCP input request failed: " + response.error.message)
			responses[key] = response.result
		})
		return responses
	}
	const _requireSkills = () => {
		_requireResources()
		if (!isMap(_r._capabilities.extensions) || !isMap(_r._capabilities.extensions["io.modelcontextprotocol/skills"]))
			throw new Error("MCP server does not advertise skills")
	}
	const _resourceURI = uri => {
		uri = _$(uri, "uri").isString().$_()
		if (!(new java.net.URI(uri)).isAbsolute()) throw new Error("MCP resource URI must be absolute")
		return uri
	}
	// Create underlying JSON-RPC client
	const _jsonrpc = $jsonrpc(aOptions)
	
        const _r = {
                _initialized: false,
                _capabilities: {},
                _initResult: __,
                _era: __,
                _negotiatedVersion: __,
                type: type => {
                        _jsonrpc.type(type)
                        return _r
                },
                url: url => {
			_jsonrpc.url(url)
			return _r
		},
		sh: cmd => {
			_jsonrpc.sh(cmd)
			return _r
		},
		initialize: (clientInfo) => {
        	clientInfo = _$(clientInfo, "clientInfo").isMap().default({})
            clientInfo = merge(aOptions.clientInfo, clientInfo)
			_cacheClear()
			_clearToolSchemas()

			// Modern era already negotiated: there's no handshake to repeat in this era.
			if (_r._era == "modern") return _r

			if (aOptions.protocolVersion == "auto" || aOptions.protocolVersion == _MCP_MODERN_THRESHOLD) {
				if (_negotiateModernEra(clientInfo)) {
					_r._initialized = true
					return _r
				}
				if (aOptions.protocolVersion != "auto") throw new Error("Server does not support the requested stateless MCP version")
				// Not a modern server (or no usable response): fall back to the legacy initialize
				// handshake below, using this client's default legacy version, exactly as a caller
				// that never set "auto" would.
				aOptions.protocolVersion = "2025-06-18"
			}

			var initResult = _execWithAuth("initialize", {
				protocolVersion: aOptions.protocolVersion,
				capabilities: _clientCapabilities(aOptions.protocolVersion),
				clientInfo: clientInfo
			})

			if (isDef(initResult) && isUnDef(initResult.error)) {
				if (isString(initResult.protocolVersion) && _MCP_KNOWN_VERSIONS.indexOf(initResult.protocolVersion) < 0) throw new Error("Unsupported negotiated MCP version: " + initResult.protocolVersion)
                _r._initialized = true
                _r._era = "legacy"
                _r._negotiatedVersion = initResult.protocolVersion || aOptions.protocolVersion
                _r._capabilities = initResult.capabilities || {}
                _r._initResult = initResult
                // Echo the negotiated version in the MCP-Protocol-Version header on later requests.
                _jsonrpc.setProtocolVersion(isString(initResult.protocolVersion) ? initResult.protocolVersion : aOptions.protocolVersion)

                // Send initialized notification
                if (aOptions.strict) {
                    try {
                        // send as a notification (no response expected)
						_execWithAuth("notifications/initialized", {}, true)
					} catch(e) {
						// Notifications might not return responses, ignore errors
					}
				}

				return _r
			} else {
				var _initError = "Unknown error"
				if (isString(initResult)) _initError = initResult
				if (isMap(initResult) && isDef(initResult.error)) {
					if (isString(initResult.error)) _initError = initResult.error
					if (isMap(initResult.error) && isDef(initResult.error.message)) _initError = initResult.error.message
				}
                throw new Error("MCP initialization failed: " + _initError)
            }
        },
        getInfo: () => _r._initResult,
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.getCapabilities() : Map</key>
		 * Returns a copy of the negotiated server capabilities.
		 * </odoc>
		 */
		getCapabilities: () => clone(_r._capabilities),
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.startListening() : Map</key>
		 * Opens one opt-in legacy HTTP GET event stream on an initialized dedicated client. Does not reconnect automatically.
		 * </odoc>
		 */
		startListening: () => {
			if (!_r._initialized || aOptions.shared) throw new Error("Listener requires initialized dedicated MCP connection")
			_jsonrpc.startListening({ requestHeaders: _getAuthHeaders() })
			return _r
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.stopListening() : Map</key>
		 * Closes the optional HTTP event stream; returns the client.
		 * </odoc>
		 */
		stopListening: () => { _jsonrpc.stopListening(); return _r },
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.onRequest(method, handler) : Map</key>
		 * Registers a synchronous inbound handler `(params, request)` on a dedicated connection. Return the protocol result or throw `{code,message,data}`.
		 * </odoc>
		 */
		onRequest: (method, handler) => {
			if (aOptions.shared) throw new Error("Inbound handlers require a dedicated MCP connection (shared:false)")
			_jsonrpc.onRequest(method, handler); return _r
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.offRequest(method) : Map</key>
		 * Removes the inbound handler and its optional capability from future requests.
		 * </odoc>
		 */
		offRequest: method => {
			_jsonrpc.offRequest(method)
			var cap = { "sampling/createMessage": "sampling", "elicitation/create": "elicitation", "roots/list": "roots" }[method]
			if (isDef(cap)) delete aOptions.capabilities[cap]
			return _r
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.onNotification(method, handler) : Map</key>
		 * Registers one event callback `(params, message)` per method on a dedicated connection. Re-registration replaces it.
		 * </odoc>
		 */
		onNotification: (method, handler) => {
			if (aOptions.shared) throw new Error("Inbound handlers require a dedicated MCP connection (shared:false)")
			_jsonrpc.onNotification(method, handler); return _r
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.offNotification(method) : Map</key>
		 * Removes the registered notification callback.
		 * </odoc>
		 */
		offNotification: method => { _jsonrpc.offNotification(method); return _r },
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.onSamplingRequest(handler) : Map</key>
		 * Opts into basic sampling using a synchronous application handler. Register before legacy initialization. No automatic LLM calls; sampling tools are rejected.
		 * </odoc>
		 */
		onSamplingRequest: handler => {
			_$(handler, "handler").isFunction().$_()
			_r.onRequest("sampling/createMessage", params => {
				if (isDef(params.tools) || isDef(params.toolChoice)) throw { code: -32602, message: "Sampling tools are not supported" }
				return handler(params)
			})
			aOptions.capabilities.sampling = {}
			return _r
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.onElicitationRequest(handler, modes) : Map</key>
		 * Opts into elicitation; modes defaults to `{form:{}}`. URL mode requires version 2025-11-25 or later and explicit `{url:{}}` support.
		 * </odoc>
		 */
		onElicitationRequest: (handler, modes) => {
			_$(handler, "handler").isFunction().$_()
			_elicitationModes = clone(modes || { form: {} })
			if (!isMap(_elicitationModes.form) && !isMap(_elicitationModes.url)) throw new Error("Select form and/or url elicitation")
			_r.onRequest("elicitation/create", params => {
				var mode = params.mode || "form"
				if (_r._negotiatedVersion < "2025-06-18" || !isMap(_elicitationModes[mode]) || (mode == "url" && _r._negotiatedVersion < "2025-11-25")) throw { code: -32602, message: "Unsupported elicitation mode" }
				return handler(params)
			})
			aOptions.capabilities.elicitation = clone(_elicitationModes)
			return _r
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.setRoots(roots) : Map</key>
		 * Sets explicit absolute file URI roots and registers roots/list. An empty array shares no roots; no paths are discovered automatically.
		 * </odoc>
		 */
		setRoots: roots => {
			_$(roots, "roots").isArray().$_()
			var validated = roots.map(root => {
				if (!isMap(root) || !isString(root.uri)) throw new Error("MCP roots require explicit file URIs")
				var uri = new java.net.URI(root.uri)
				if (String(uri.getScheme()).toLowerCase() != "file" || uri.isOpaque() || !String(uri.getPath()).startsWith("/")) throw new Error("MCP roots require absolute file URIs")
				return clone(root)
			})
			_roots = validated
			_r.onRequest("roots/list", () => ({ roots: clone(_roots) }))
			aOptions.capabilities.roots = { listChanged: true }
			if (_r._initialized && _r._era == "legacy") _execWithAuth("notifications/roots/list_changed", {}, true)
			return _r
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.getTask(taskId) : Map</key>
		 * Polls an MCP task. Pass tasks: true when constructing the client to opt into task creation.
		 * </odoc>
		 */
		getTask: taskId => _taskRequest("tasks/get", taskId),
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.updateTask(taskId, inputResponses) : Map</key>
		 * Sends answers keyed by the outstanding task input request IDs.
		 * </odoc>
		 */
		updateTask: (taskId, inputResponses) => _taskRequest("tasks/update", taskId, _$(inputResponses).isMap().$_()),
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.cancelTask(taskId) : Map</key>
		 * Requests cooperative cancellation of an MCP task.
		 * </odoc>
		 */
		cancelTask: taskId => _taskRequest("tasks/cancel", taskId),
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.continueTask(task) : Map</key>
		 * Explicitly invokes the registered handlers for a paused task, then sends their answers.
		 * </odoc>
		 */
		continueTask: task => {
			if (!isMap(task) || task.status !== "input_required" || !isMap(task.inputRequests))
				throw new Error("Expected an MCP task waiting for input")
			return _taskRequest("tasks/update", task.taskId, _answerInputRequests(task.inputRequests))
		},
		// Explicit MRTR retry only: callers supply the original method and params, never global lastRequest.
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.continueRequest(method, originalParams, inputRequired) : Map</key>
		 * Explicitly continues one modern input_required round using registered handlers, keyed inputResponses and opaque requestState. Never called automatically.
		 * </odoc>
		 */
		continueRequest: (method, params, inputRequired) => {
			if (_r._era != "modern" || !_r.isInputRequired(inputRequired)) throw new Error("Expected modern input_required result")
			if (method == "tools/call" && _isToolBlacklisted(params.name)) throw new Error("MCP tool is blacklisted")
			var next = clone(params || {})
			next.inputResponses = _answerInputRequests(inputRequired.inputRequests)
			if (isDef(inputRequired.requestState)) next.requestState = inputRequired.requestState
			var _contHeaders = method == "tools/call" && isString(next.name) ? _paramHeadersFor(next.name, next.arguments) : {}
			if (method == "tools/call" && isFunction(aOptions.preFn)) aOptions.preFn(next.name, next.arguments)
			var result = _execWithAuth(method, next, __, { restOptions: _toolRestOptions(__, _contHeaders) })
			if (method == "tools/call" && isFunction(aOptions.posFn)) aOptions.posFn(next.name, next.arguments, result)
			return result
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.listResources() : Map</key>
		 * Collects resource pages with metadata. Requires advertised resources capability; unsuccessful responses remain intact.
		 * </odoc>
		 */
		listResources: () => { _requireResources(); return _listPages("resources/list", "resources") },
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.listSkills() : Map</key>
		 * Collects skill entries from a server that advertises the Skills extension.
		 * </odoc>
		 */
		listSkills: () => { _requireSkills(); return _listPages("skills/list", "skills") },
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.getSkill(uri) : Map</key>
		 * Retrieves skill metadata by its SKILL.md resource URI. Use readResource to fetch files.
		 * </odoc>
		 */
		getSkill: uri => { _requireSkills(); return _execWithAuth("skills/get", { uri: _resourceURI(uri) }) },
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.listResourceTemplates() : Map</key>
		 * Collects resourceTemplates pages. URI template expansion is the caller's responsibility.
		 * </odoc>
		 */
		listResourceTemplates: () => { _requireResources(); return _listPages("resources/templates/list", "resourceTemplates") },
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.readResource(uri) : Map</key>
		 * Reads an absolute resource URI through MCP, retaining all text/blob contents, MIME types, metadata and unknown fields. Does not dereference URLs locally.
		 * </odoc>
		 */
		readResource: uri => { _requireResources(); return _execWithAuth("resources/read", { uri: _resourceURI(uri) }) },
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.subscribeResource(uri, callback) : Map</key>
		 * Subscribes on a dedicated legacy transport with resources.subscribe. Callback receives `(params, message)`. HTTP requires GET SSE; modern subscriptions/listen is unsupported.
		 * </odoc>
		 */
		subscribeResource: (uri, callback) => {
			_requireResources()
			if (aOptions.shared || _r._era == "modern" || _r._capabilities.resources.subscribe !== true) throw new Error("Resource subscriptions require dedicated legacy transport and server resources.subscribe")
			uri = _resourceURI(uri)
			_$(callback, "callback").isFunction().$_()
			_subscriptions[uri] = callback
			var result
			try {
				if (aOptions.type != "stdio") _r.startListening()
				result = _execWithAuth("resources/subscribe", { uri: uri })
			} catch(e) { delete _subscriptions[uri]; throw e }
			if (isMap(result) && isDef(result.error)) delete _subscriptions[uri]
			return result
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.unsubscribeResource(uri) : Map</key>
		 * Unsubscribes and removes its callback after a successful response.
		 * </odoc>
		 */
		unsubscribeResource: uri => {
			_requireResources()
			if (aOptions.shared || _r._era == "modern" || _r._capabilities.resources.subscribe !== true) throw new Error("Resource subscriptions require dedicated legacy transport and server resources.subscribe")
			uri = _resourceURI(uri)
			var result = _execWithAuth("resources/unsubscribe", { uri: uri })
			if (!isMap(result) || isUnDef(result.error)) delete _subscriptions[uri]
			return result
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.getToolUI(name) : Map</key>
		 * Returns a copy of a discovered tool's `_meta.ui` or undefined.
		 * </odoc>
		 */
		getToolUI: name => {
			var listed = _r.listTools()
			if (!isArray(listed.tools)) throw new Error("Unable to discover MCP tools")
			var tool = listed.tools.filter(t => t.name == name)[0]
			return isDef(tool) && isMap(tool._meta) && isMap(tool._meta.ui) ? clone(tool._meta.ui) : __
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.getAppResource(name) : Map</key>
		 * Reads a tool's ui:// App resource, retaining the complete envelope. Never evaluates returned HTML or JavaScript.
		 * </odoc>
		 */
		getAppResource: name => {
			var ui = _r.getToolUI(name)
			if (!isMap(ui) || !isString(ui.resourceUri) || ui.resourceUri.indexOf("ui://") != 0) throw new Error("Tool has no MCP App ui:// resource")
			return _r.readResource(ui.resourceUri)
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.hasApps() : Boolean</key>
		 * Reports whether discovered tools reference UI resources; does not imply a browser host or trusted content.
		 * </odoc>
		 */
		hasApps: () => {
			var listed = _r.listTools()
			return isArray(listed.tools) && listed.tools.some(t => isMap(t._meta) && isMap(t._meta.ui) && isString(t._meta.ui.resourceUri))
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.cancelRequest(id, reason) : Map</key>
		 * Sends best-effort notifications/cancelled. Does not roll back remote side effects. Low-level execOptions.onRequestId exposes outgoing ids.
		 * </odoc>
		 */
		cancelRequest: (id, reason) => { _execWithAuth("notifications/cancelled", { requestId: id, reason: reason || "Client cancellation" }, true); return _r },
		getClientInfo: () => {
			var _clientInfo = _jsonrpc.getClientInfo()
			if (isMap(_r._initResult)) {
				_clientInfo.initialize = clone(_r._initResult)
			}
			// era is "legacy" (initialize-handshake, the default) or "modern" (2026-07-28+ stateless,
			// only ever reached via aOptions.protocolVersion == "auto") once initialize() has run.
			_clientInfo.era = _r._era
			return _clientInfo
		},
		// True when result carries the modern era's InputRequiredResult shape (resultType "input_required"),
		// meaning the server needs more information (sampling/elicitation/roots) before it can complete the
		// request -- see the MRTR pattern. Callers can explicitly continue it using registered handlers.
		isInputRequired: result => isMap(result) && result.resultType == "input_required",
		listTools: () => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			return _listPages("tools/list", "tools", _filterToolsList)
		},
		callTool: (toolName, toolArguments, toolOptions) => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			toolName = _$(toolName, "toolName").isString().$_()
			toolArguments = _$(toolArguments, "toolArguments").isMap().default({})
			toolOptions = _$(toolOptions, "toolOptions").isMap().default(__)
			if (_isToolBlacklisted(toolName)) {
				throw new Error("MCP tool '" + toolName + "' is blacklisted.")
			}
			
			// Mirror x-mcp-header annotated arguments (modern Streamable HTTP)
			var _headers = _paramHeadersFor(toolName, toolArguments)

			// Call pre-function if provided
			if (aOptions.preFn) {
				aOptions.preFn(toolName, toolArguments)
			}
			// Call the tool
			var _res = _execWithAuth("tools/call", {
				name: toolName,
				arguments: toolArguments
			}, __, { restOptions: _toolRestOptions(toolOptions, _headers) })

			// On HeaderMismatch refresh the tool's inputSchema and retry once if the mirrored headers changed
			if (_usesParamHeaders() && isMap(_res) && isMap(_res.error) && _res.error.code == -32020) {
				var _newHeaders = _paramHeadersFor(toolName, toolArguments, true)
				if (stringify(sortMapKeys(_newHeaders), __, "") != stringify(sortMapKeys(_headers), __, "")) {
					_res = _execWithAuth("tools/call", {
						name: toolName,
						arguments: toolArguments
					}, __, { restOptions: _toolRestOptions(toolOptions, _newHeaders) })
				}
			}
			// Call post-function if provided
			if (aOptions.posFn) {
				aOptions.posFn(toolName, toolArguments, _res)
			}
			return _res
		},
		listPrompts: () => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			return _listPages("prompts/list", "prompts")
		},
		getPrompt: (promptName, promptArguments) => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			promptName = _$(promptName, "promptName").isString().$_()
			promptArguments = _$(promptArguments, "promptArguments").isMap().default({})

			return _execWithAuth("prompts/get", {
				name: promptName,
				arguments: promptArguments
			})
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.listAgents() : Map</key>
		 * <![CDATA[
		 * Lists all available A2A agents from the MCP server.
		 * Returns a map with an 'agents' array containing agent metadata (id, name, title, version, tags, capabilities).
		 * return _buildSyntheticInitializeResult(`aOptions.options`)
		 *
		 * Example:
		 *
		 * ```javascript
		 * var client = $mcp({cmd: "ojob a2a-server.yaml"});
		 * client.initialize();
		 * var agents = client.listAgents();
		 * print(agents.agents);
		 * ```
		 * ]]>
		 * </odoc>
		 */
		listAgents: () => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			return _execWithAuth("agents/list", {})
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.getAgent(agentId) : Map</key>
		 * <![CDATA[
		 * Retrieves metadata for a specific A2A agent by ID.
		 * Returns the agent's metadata map (id, name, title, version, tags, capabilities).
		 * Throws an error if the agent is not found.
		 * Must call initialize() first.
		 *
		 * Example:
		 *
		 * ```javascript
		 * var client = $mcp({cmd: "ojob a2a-server.yaml"});
		 * client.initialize();
		 * var agent = client.getAgent("weather-agent");
		 * print(agent);
		 * ```
		 * ]]>
		 * </odoc>
		 */
		getAgent: (agentId) => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			agentId = _$(agentId, "agentId").isString().$_()
			return _execWithAuth("agents/get", { id: agentId })
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.sendToAgent(agentId, message, options) : Map</key>
		 * <![CDATA[
		 * Sends a `message` to the specified A2A agent and returns the response.
		 *
		 * - `agentId`: String identifier of the target agent
		 * - `message`: String or Map containing the `message` content
		 * - `options`: Optional map with request `options`
		 *
		 * Returns MCP-style response: `{ content: [{type: "text", text: "..."}], isError: false }`
		 *
		 * Supports preFn and posFn hooks if configured in the MCP client `options`.
		 * Must call initialize() first.
		 *
		 * Example:
		 *
		 * ```javascript
		 * var client = $mcp({cmd: "ojob a2a-server.yaml"});
		 * client.initialize();
		 * var response = client.sendToAgent("echo-agent", "Hello World");
		 * print(response.content[0].text);
		 * ```
		 * ]]>
		 * </odoc>
		 */
		sendToAgent: (agentId, message, options) => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			agentId = _$(agentId, "agentId").isString().$_()
			options = _$(options, "options").isMap().default({})

			// Call pre-function hook if provided
			if (aOptions.preFn) {
				aOptions.preFn("agents/send", { id: agentId, message: message, options: options })
			}

			var result = _execWithAuth("agents/send", {
				id: agentId,
				message: message,
				options: options
			})

			// Call post-function hook if provided
			if (aOptions.posFn) {
				aOptions.posFn("agents/send", { id: agentId, message: message, options: options }, result)
			}

			return result
		},
		/**
		 * <odoc format="markdown">
		 * <key>$mcp.toGptTools(aGptInstance, aToolNames) : $mcp</key>
		 * <![CDATA[
		 * Automatically adds this MCP client's tools to a `$gpt` instance using the `$gpt.withTool` method.
		 * The `aGptInstance` should be an initialized `$gpt` object. If `aToolNames` is provided (array of strings),
		 * only those specific tools will be added. Otherwise, all available tools are added.
		 * Each MCP tool will be converted to a GPT-compatible tool using the MCP tool's JSON schema.
		 *
		 * Example:
		 *
		 * ```javascript
		 * var mcpClient = $mcp({cmd: "npx @modelcontextprotocol/server-filesystem /tmp"});
		 * mcpClient.initialize();
		 * var gpt = $gpt({type: "openai", options: {key: "your-key"}});
		 * mcpClient.toGptTools(gpt); // Adds all MCP tools to GPT
		 * // or mcpClient.toGptTools(gpt, ["read_file", "write_file"]); // Adds only specific tools
		 *
		 * var response = gpt.prompt("Read the file /tmp/example.txt");
		 * ```
		 * ]]>
		 * </odoc>
		 */
		toGptTools: (aGptInstance, aToolNames) => {
			if (!_r._initialized) {
				throw new Error("MCP client not initialized. Call initialize() first.")
			}
			_$(aGptInstance, "aGptInstance").isMap().$_()
			aToolNames = _$(aToolNames, "aToolNames").isArray().default(__)

			var toolsList = _r.listTools()
			if (!isArray(toolsList.tools)) {
				throw new Error("Unable to retrieve tools from MCP client")
			}

			var toolsToAdd = toolsList.tools
			if (isDef(aToolNames)) {
				toolsToAdd = toolsList.tools.filter(tool => aToolNames.indexOf(tool.name) >= 0)
			}

			toolsToAdd = toolsToAdd.filter(tool => !isMap(tool._meta) || !isMap(tool._meta.ui) || !isArray(tool._meta.ui.visibility) || tool._meta.ui.visibility.indexOf("model") >= 0)
			toolsToAdd.forEach(tool => {
				var gptParams = clone(tool.inputSchema || { type: "object", properties: {} })

				var mcpToolFn = function(args) {
					try {
						var result = _r.callTool(tool.name, args)
						if (Object.keys(result).some(k => ["content", "isError"].indexOf(k) < 0) || result.isError === true ||
							(isArray(result.content) && result.content.some(c => c.type != "text"))) return stringify(result)
						if (isDef(result.content) && isArray(result.content)) {
							// Extract text content from MCP result
							return result.content.map(c => c.text || c.data || stringify(c)).join("\n")
						} else if (isDef(result.content)) {
							return result.content
						} else {
							return stringify(result)
						}
					} catch(e) {
						return "Error calling MCP tool '" + tool.name + "': " + e.message
					}
				}

				aGptInstance.withTool(tool.name, tool.description, gptParams, mcpToolFn)
			})

			return _r
		},
        // Explicit operator authentication; never returns credentials.
        authenticate: () => {
            if (isDef(_sharedOAuth)) {
                if (_oauthDestroyed) throw new Error("MCP client destroyed")
                ow.server.oauth.__clients.get(_sharedOAuth)(aOptions.url, "POST")
                return _sharedOAuth.getAuthStatus()
            }
            _getAuthHeaders()
            return _authStatus()
        },
        getAuthStatus: () => isDef(_sharedOAuth) ? _sharedOAuth.getAuthStatus() : _withOAuthOperation(() => { _resolveOAuthClient(true); return _automaticOAuth && isUnDef(_registration) ? _authStatus() : _withAuthStore(() => _authStatus()); }),
        clearAuth: (options) => isDef(_sharedOAuth) ? _sharedOAuth.clearAuth() : _withOAuthOperation(() => {
            _resolveOAuthClient(true, true)
            var result = _automaticOAuth && isUnDef(_registration) ? _authStatus() : _withAuthStore(() => {
                _resetAuth()
                _deleteAuth()
                _authStoreFailed = false
                return _authStatus()
            }, true)
            if (isMap(options) && options.registration === true && _automaticOAuth) {
                _withRegistrationLock(() => {
                    if (isDef(_registrationStore)) {
                        try { _registrationStore.clear(_registrationKey) }
                        catch(e) { throw new Error("OAuth registration storage delete failed") }
                    }
                    _registration = __
                    _registrationFailed = false
                    aOptions.auth.clientId = __
                    aOptions.auth.clientSecret = __
                    aOptions.auth.redirectURI = _requestedRedirectURI
                    aOptions.auth.tokenEndpointAuthMethod = _requestedAuthMethod
                })
                _releaseCallback()
                return _authStatus()
            }
            return result
        }),

		exec: (method, params, execOptions) => {
			return _execWithAuth(method, params, false, execOptions)
		},
		destroy: () => {
            _oauthDestroyed = true
            if (isDef(_oauthPending)) {
                _oauthPending.cancel()
            }
            _releaseCallback()
			Object.keys(_subscriptions).forEach(k => delete _subscriptions[k])
			_cacheClear()
			_jsonrpc.destroy()
		},
		/**
		 * <odoc>
		 * <key>$mcp.clearCache() : Map</key>
		 * Drops every response held by the opt-in response cache (aOptions.cache). Returns the client.
		 * </odoc>
		 */
		clearCache: () => {
			_cacheClear()
			return _r
		}
	}
	return _r
}
 
/**
 * <odoc format="markdown">
 * <key>$fetch(aURL, aOptions) : oPromise</key>
 * <![CDATA[
 * Tries to fetch `aURL` using the provided `aOptions` (a map with the following possible keys: method, body, headers, requestHeaders, downloadResume,
 * connectionTimeout, uriQuery, urlEncode, login, pass, httpClient and retry). The method will return a promise that will resolve to a response object
 * with the following methods: body, bodyUsed, headers, ok, status, json, bytes, blob and text. Example:
 *
 * ```javascript
 * var response = $fetch("https://httpbin.org/post", { method: "POST", body: { a: 1, b: 2 }, headers: { "Content-Type": "application/json" } });
 * response.then(function(aResponse) { print(aResponse.status); });
 * ```
 *
 * The response object will have the following methods:
 *
 * - `body()`: returns a Java InputStream with the response body
 * - `bodyUsed`: returns true if the body was already read
 * - `headers`: returns a map with the response headers
 * - `ok`: returns true if the response status is between 200 and 299
 * - `status`: returns the response status
 * - `json()`: returns the response body as a JSON object
 * - `bytes()`: returns the response body as a byte array
 * - `blob()`: returns the response body as a byte array
 * - `text()`: returns the response body as a string
 * ]]>
 * </odoc>
 */
const $fetch = function(aURL, aOptions) {
	aOptions = _$(aOptions, "aOptions").isMap().default({ method: "GET"})

	ow.loadObj()
	var _h = new ow.obj.http()
	aOptions.headers = aOptions.requestHeaders
	aOptions.httpClient = _h

	var _pR = (_hc, _m) => {
		// TODO: incomplete, check https://developer.mozilla.org/en-US/docs/Web/API/Response
		var bodyUsed = false
		var _rr = $rest(aOptions)[_m + "2Stream"](aURL, aOptions.body)
		var _fn = isS => {
			var ostream = af.newOutputStream()
			try {
				ioStreamCopy(ostream, _rr)
				bodyUsed = true
				if (isS) {
					return ostream.toString()
				} else {
					return ostream.toByteArray()
				}
			} finally {
				try { if (isDef(_rr) && "function" === typeof _rr.close) _rr.close() } catch(e) {}
				try { _h.close() } catch(e) {}
			}
		}
		return {
			body: () => _fn(true),
			bodyUsed: bodyUsed,
			headers: _hc.responseHeaders(),
			ok: _hc.responseCode() >= 200 && _hc.responseCode() < 300,
			status: _hc.responseCode(),
			json: () => jsonParse(_fn(true)),
			bytes: () => _fn(false),
			blob: () => _fn(false),
			text: () => _fn(true),
			close: () => {
				try { if (isDef(_rr) && "function" === typeof _rr.close) _rr.close() } catch(e) {}
				try { _h.close() } catch(e) {}
			}
		}
	}

	return $do(() => {
		switch(aOptions.method.toUpperCase()) {
		case "GET"   : return _pR( _h, "get" ) 
		case "POST"  : return _pR( _h, "post" ) 
		case "PUT"   : return _pR( _h, "put" ) 
		case "DELETE": return _pR( _h, "delete" ) 
		case "PATCH" : return _pR( _h, "patch" ) 
		case "HEAD"  : return _pR( _h, "head" ) 
		}
	})
}

/**
 * <odoc>
 * <key>$pyStart()</key>
 * Start python process on the background. Should be stopped with $pyStop.
 * </odoc>
 */
const $pyStart = function() {
	ow.loadPython();
	ow.python.startServer();
};

/**
 * <odoc>
 * <key>$py(aPythonCodeOrFile, aInput, aOutputArray, throwExceptions, shouldFork) : Map</key>
 * Executes aPythonCodeOrFile using a map aInput as variables in python and returns a map with python 
 * variables in aOutputArray. Starts an embedded session once if needed. throwExceptions defaults to false;
 * true throws on stderr, nonzero exit or bridge failure. shouldFork=true isolates this call.
 * </odoc>
 */
const $py = function(aPythonCode, aInput, aOutputArray, throwExceptions, shouldFork) {
	ow.loadPython()
	ow.python.__ensureServer(false)
	if (aPythonCode.indexOf("\n") < 0 && aPythonCode.endsWith(".py") && io.fileExists(aPythonCode)) aPythonCode = io.readFileString(aPythonCode);
	return ow.python.exec(aPythonCode, aInput, aOutputArray, throwExceptions, shouldFork)
};

/**
 * <odoc>
 * <key>$pyExec(aPythonCodeOrFile, aInput, throwExceptions, aArgv) : Map</key>
 * Runs a standalone script with callbacks and returns a process result including exitcode. aInput is reserved.
 * aArgv overrides launcher environment arguments; throwExceptions defaults to false.
 * </odoc>
 */
const $pyExec = function(aPythonCodeOrFile, aInput, throwExceptions, aArgv) {
	ow.loadPython()
	return ow.python.execStandalone(aPythonCodeOrFile, aInput, throwExceptions, aArgv)
}

/**
 * <odoc>
 * <key>$pyStop()</key>
 * Stops the background python process started by $pyStart.
 * </odoc>
 */
const $pyStop = function() {
	ow.python.stopServer(__, true);
};

/**
 * <odoc>
 * <key>$openaf(aScript, aPMIn, aOpenAF, extraJavaParamsArray) : Object</key>
 * Tries to start an external process running openaf (if aOpenAF is provided, as a string or array, it will be used as the command to invoke openaf) to execute
 * aScript setting the __pm variable to aPMIn. Upon execution end the __pm contents will be returned by the function.
 * </odoc>
 */
const $openaf = function(aScript, aPMIn, aOpenAF, extraJavaParamsArray) {
	var javaPath = java.lang.System.getProperty("java.home") + java.io.File.separator + "bin" + java.io.File.separator + "java";

	if (isUnDef(aOpenAF)) {
		if (isDef(__forcedOpenAFJar)) 
			aOpenAF = [ javaPath, "-jar", __forcedOpenAFJar ]; 
		else
			aOpenAF = [ javaPath, "-jar", getOpenAFJar() ];
	} else {
		if (isString(aOpenAF)) {
			if (aOpenAF.indexOf("-jar") < 0 && aOpenAF.indexOf("java") < 0) {
				// Needs java prefixed
				aOpenAF = javaPath + " -jar " + aOpenAF;
			}
		} else if (isArray(aOpenAF)) {
			// it's okay
		} else {
			throw "Please provide a string or array for the aOpenAF parameter.";
		}
	}
	var arr = [java.lang.System.getProperty("java.home") + java.io.File.separator + "bin" + java.io.File.separator + "java"];
	if (isArray(extraJavaParamsArray)) arr = arr.concat(extraJavaParamsArray)
	
	aOpenAF = _$(aOpenAF).default(arr.concat(["-jar", getOpenAFJar()]));
	aPMIn   = _$(aPMIn).isObject().default({});
	var cmd;
	if (isArray(aOpenAF)) {
		cmd = aOpenAF;
		cmd.push("-p");
		cmd.push("-i");
		cmd.push("script");
	} else {
		cmd = aOpenAF + " -p -i script";
	}

	var separator = "-=?OpEnAf?=-";
	var res = $sh().sh(cmd, "__pm = jsonParse(" + stringify(aPMIn, __, "") + "); load('" + aScript.replace(/\\/g, "/") + "'); print('" + separator + "' + stringify(__pm, __, ''));").get(0);
	res = res.stdout.substr(res.stdout.indexOf(separator) + separator.length, res.stdout.length);
	return jsonParse(res);
};

__$f = {
	//locale: java.util.Locale.US
}
/**
 * <odoc format="markdown">
 * <key>$f(aString, arg1, arg2, ...) : String</key>
 * <![CDATA[
 * Formats `aString` with `arg1`, `arg2` and any other arguments provided using java.util.Formatter. The format is composed
 * of "%[argument_index$][flags][width][.precision]conversion". Do note that javascript numbers are converted to java.lang.Float. If you
 * need it to convert to Integer, Long, Double, Float and BigDecimal please use `$ft`. The javascript Date type will be converted to java Calendar.
 * So possible values:
 *
 * argument_index: number
 *
 * - `flags`: '-' (left-justified); '#'; '+' (include sign); ' ' (leading space); '0' (zero-padded); ',' (separators); '(' (enclose negative values)
 * - `conversion`: b/B (boolean), h/H (hash), s/S (string), "-" (left justify), c/C (character)
 *
 * Examples:
 *
 * ```javascript
 * $f("Time %tT", new Date())
 * $f("Date: %1$tm %1te, %1tY %1$tT", new Date())
 *
 * $f("%.2f", 1.9)
 * $f("%10.2f", 1.9)
 * ```
 * ]]>
 * </odoc>
 */
const $f = function() {
	var ff;
	if (isDef(__$f.locale)) {
		ff = new java.util.Formatter(__$f.locale);
	} else {
		ff = new java.util.Formatter();
	}
	var f = ff.format;

	for (var k in arguments) {
		if (isDate(arguments[k])) {
			var sdf = new java.text.SimpleDateFormat();
			sdf.format(arguments[k]);
			arguments[k] = sdf.getCalendar()
		}
	}

	return String(f.apply(ff, arguments));
}

/**
 * <odoc>
 * <key>$ft(aString, arg1, arg2, ...) : String</key>
 * Equivalant to $f but number types are converted to Integer, Long, Double, Float and BigDecimal.
 * </odoc>
 */
const $ft = function() {
	var ff;
	if (isDef(__$f.locale)) {
		ff = new java.util.Formatter(__$f.locale);
	} else {
		ff = new java.util.Formatter();
	}
	var f = ff.format;

	for (var k in arguments) {
		if (isDate(arguments[k])) {
			var sdf = new java.text.SimpleDateFormat();
			sdf.format(arguments[k]);
			arguments[k] = sdf.getCalendar()
		}
		if (isNumber(arguments[k]) && !isDecimal(arguments[k])) {
			if (arguments[k] > java.lang.Integer.MAX_VALUE || arguments[k] < java.lang.Integer.MIN_VALUE) {
				arguments[k] = new java.lang.Long(arguments[k]);
			} else {
				if (arguments[k] > java.lang.BigDecimal.MAX_VALUE || arguments[k] < java.lang.BigDecimal.MIN_VALUE) {
					arguments[k] = new java.math.BigDecimal(arguments[k]);
				} else {
					arguments[k] = new java.lang.Integer(arguments[k]);
				}
			}
		}
	}

	return String(f.apply(ff, arguments));
}

const $bottleneck = function(aName, aFn) {
	if (isUnDef(global.__bottleneck)) global.__bottleneck = {};
	var parent = this;

	var __b = function(aN, aF) {
		aN = _$(aN).default("bottleneck");
		this.name = aN;
		this.attw = -1;
		this.aF = aF;
		this.ance = __cpucores * __threadPoolFactor;
		this.atomic = $atomic();
	};

	/**
	 * <odoc>
	 * <key>$bottleneck.maxWait(aMs) : Object</key>
	 * Creates a bottleneck holding the function execution for a max period of aMs.
	 * </odoc>
	 */
	__b.prototype.maxWait = function(aTTW) { this.attw = aTTW; return this; };
	/**
	 * <odoc>
	 * <key>$bottleneck.maxExec(aMaxNumber) : Object</key>
	 * Creates a bottleneck to a maximum concurrent execution number of aMaxNumber.
	 * </odoc>
	 */	
	__b.prototype.maxExec = function(aNCE) { this.ance = aNCE; return this; };
	/**
	 * <odoc>
	 * <key>$bottleneck.destroy()</key>
	 * Destroys any existing bottleneck definition.
	 * </odoc>
	 */
	__b.prototype.destroy = function() {
		delete global.__bottleneck[aName];
	};

	/**
	 * <odoc format="markdown">
	 * <key>$bottleneck.exec(args) : Object</key>
	 * <![CDATA[
	 * Creates a bottleneck `aName` to execute `aFunction` with the provided `args`. Returns what the function returns:
	 *
	 * ```javascript
	 * $bottleneck("myFunc", (a, b) => { ... return result; })
	 * .maxExec(3)
	 * .maxWait(5000)
	 * .exec(2, 4);
	 *
	 * $bottleneck("myFunc").exec(2, 2);
	 * ```
	 * ]]>
	 * </odoc>
	 */
	__b.prototype.exec = function(args) {
		var timeout = false, init = now();
		while (this.atomic.get() >= this.ance && !timeout) {
			if (this.attw > 0) {
				if ((now() - init) > this.attw) timeout = true;
				
				sleep(this.attw, true);
			} 
		}
		this.atomic.inc();
		var res;
		try {
			res = this.aF.apply(parent, arguments);
			this.atomic.dec();
		} catch(e) {
			this.atomic.dec();
			throw e;
		}
		return res;
	};

	if (isUnDef(global.__bottleneck[aName])) 
		global.__bottleneck[aName] = new __b(aName, aFn);
	else {
		if (isDef(aFn)) global.__bottleneck[aName].aF = aFn;
	}

	return global.__bottleneck[aName];
};

const $cache = function(aName) {
	if (isUnDef(global.__$cache)) global.__$cache = {}

	var __c = function(aN) {
		aN = _$(aN).default("cache")
		this.name  = aN
		this.func  = k => k
		this.attl  = __
		this.ach   = __
		this.msize = __
		this.method = "t"
		this.default = __
		this.achType  = __
		this.achOpts  = __
		this.achOwned = false
	}

	/**
	 * <odoc>
	 * <key>$cache.fn(aFunction) : Object</key>
	 * Defines the aFunction use to get aKey. The returned object will be cached.
	 * </odoc>
	 */
	__c.prototype.fn        = function(aFunc) { this.func   = aFunc;    return this }
	/**
	 * <odoc>
	 * <key>$cache.ttl(aTTL) : Object</key>
	 * Defines the time-to-live (aTTL) to consider a cached result as valid.
	 * </odoc>
	 */
	__c.prototype.ttl       = function(aTtl)  { this.attl   = aTtl;     return this }
	/**
	 * <odoc>
	 * <key>$cache.ch(aChannelName) : Object</key>
	 * Uses a pre-existing channel (e.g. aChannelName) as the cache channel.
	 * </odoc>
	 */
	__c.prototype.ch        = function(aCh)   {
		this.ach      = aCh
		this.achType  = __
		this.achOpts  = __
		this.achOwned = false
		return this
	}
	/**
	 * <odoc format="markdown">
	 * <key>$cache.chType(aType, aOptions, aChName) : Object</key>
	 * <![CDATA[
	 * Uses a new channel of type `aType` (e.g. `mvs`, `redis`, `etcd`) created with `aOptions` as the cache channel instead of the default one.
	 * Optionally `aChName` can be provided to name the channel (defaults to `<cache name>::chcache`). The channel is created on `.create()`
	 * (if it doesn't exist yet) and destroyed on `.destroy()`. To use an already existing channel use `$cache.ch` instead.
	 *
	 * ```javascript
	 * $cache("users")
	 * .ttl(60000)
	 * .fn(k => ...)
	 * .chType("mvs", { file: "users.db", compact: true })
	 * .create()
	 * ```
	 * ]]>
	 * </odoc>
	 */
	__c.prototype.chType = function(aType, aOptions, aChName) {
		_$(aType, "aType").isString().$_()

		this.achType  = aType
		this.achOpts  = _$(aOptions, "aOptions").isMap().default({})
		this.ach      = _$(aChName, "aChName").isString().default(this.name + "::chcache")
		this.achOwned = true

		return this
	}
	/**
	 * <odoc>
	 * <key>$cache.maxSize(aSize) : Object</key>
	 * Establishes the max number of entries cached at any given point in time.
	 * </odoc>
	 */
	__c.prototype.maxSize   = function(asize) { this.msize  = asize;    return this }
	/**
	 * <odoc>
	 * <key>$cache.inFile(aFile) : Object</key>
	 * Creates a mvs channel to hold the cache data in aFile. Shortcut for $cache.chType("mvs", {...}). Note: don't use $cache.ch if you use this option.
	 * </odoc>
	 */
	__c.prototype.inFile = function(aFile) {
		return this.chType("mvs", {
			file: aFile,
			compact: true,
			map: this.name
		}, this.name + "::filecache")
	}
	/**
	 * <odoc>
	 * <key>$cache.byPopularity() : Object</key>
	 * Changes the behaviour of the cache to use the most popular entries and prefer to discard the least popular ones 
	 * when the cache is full (maxSize is defined).
	 * </odoc>
	 */
	__c.prototype.byPopularity = function() {
		this.method = "p"
		return this
	}
	/**
	 * <odoc>
	 * <key>$cache.byDefault(useDefault, aDefault) : Object</key>
	 * Changes the behaviour of the cache to either use the default value (aDefault) if useDefault is true
	 * (launching the cache function in background) or try to use the previous value in the cache if useDefault 
	 * is false (if a previous value is not available the cache function will be called and the .get will wait for it).
	 * </odoc>
	 */
	__c.prototype.byDefault = function(useDefault, aDefault) {
		this.useDefault = useDefault
		this.default = aDefault
		return this
	}
	__c.prototype.create = function() {
		_$(this.func).isFunction().$_("Please provide a function (fn).")

		syncFn(() => {
			if ($ch().list().indexOf(this.name) < 0) {
				// Create owned backing channel
				if (isDef(this.achType) && $ch().list().indexOf(this.ach) < 0) $ch(this.ach).create(1, this.achType, this.achOpts)

				$ch(this.name).create(1, "cache", {
					func: this.func,
					ttl: this.attl,
					ch: this.ach,
					size: this.msize,
					method: this.method,
					default: this.default,
					useDefault: this.useDefault
				})
			}
		}, this.name)

		return this
	}
	/**
	 * <odoc format="markdown">
	 * <key>$cache.get(aKey) : Object</key>
	 * <![CDATA[
	 * Shortcut to use a cache channel. Returns an object that can be used like this:
	 *
	 * ```javascript
	 * $cache("numbers")
	 * .ttl(30000)
	 * .fn((aKey) => { ... return result; })
	 * .create()
	 *
	 * $cache("numbers").get(myKey);
	 *
	 * $cache("numbers").destroy();
	 *
	 * // Using a specific channel type for the cache data
	 * $cache("persisted").fn(k => ...).chType("mvs", { file: "cache.db" }).create()
	 * ```
	 * ]]>
	 * </odoc>
	 */
	__c.prototype.get    = function(aK) {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}

		return $ch(this.name).get(aK)
	}
	__c.prototype.destroy = function() {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}
		
		// Destroy only owned backing channels
		if (isDef(this.ach) && this.achOwned) {
			if (isString(this.ach)) 
				$ch(this.ach).destroy()
			else
				this.ach.destroy()
		}
		$ch(this.name).destroy()
		delete global.__$cache[this.name]
	}
	__c.prototype.unset  = function(aK) {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}
		
		$ch(this.name).unset(aK)
		return this
	}
	__c.prototype.size   = function() {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}
		
		return $ch(this.name).size()
	}
	__c.prototype.set    = function(aK, aV) {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}
		$ch(this.name).set(aK, aV)
		return this
	}
	__c.prototype.setAll = function(aK, aV) {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}
		$ch(this.name).setAll(aK, aV)
		return this
	}
	__c.prototype.getAll = function() {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}
		return $ch(this.name).getAll()
	};
	__c.prototype.getKeys = function() {
		if ($ch().list().indexOf(this.name) < 0) {
			this.create()
		}
		return $ch(this.name).getKeys()
	}

	if (isUnDef(global.__$cache[aName])) global.__$cache[aName] = new __c(aName)

	return global.__$cache[aName]
}

/**
 * <odoc format="markdown">
 * <key>$sync() : Object</key>
 * <![CDATA[
 * Returns an object with a 'run(`aFn`)' function that will execute the provided `aFn` in a synchronized way.
 * The run function will lock the execution until the `aFn` is finished. This is useful to
 * ensure that only one thread is executing the `aFn` at a time.
 *
 * Example:
 *
 * ```javascript
 * var s = $sync()
 * s.run(() => {
 *     // Your code here, only one thread will execute this at a time
 * })
 * ```
 * ]]>
 * </odoc>
 */
function $sync() {
	const _l = new java.util.concurrent.locks.ReentrantLock()

	const fnS = function(aFn) {
		_l.lock()
		try {
			aFn()
		} finally {
			_l.unlock()
		}
	}

	return {
		run: fnS
	}
}

/**
 * <odoc format="markdown">
 * <key>$queue(anArray) : Object</key>
 * <![CDATA[
 * Returns an object with the following methods:
 *
 * - `add(aItem)`: adds `aItem` to the queue and returns true if successful
 * - `remove(aItem)`: removes `aItem` from the queue and returns true if successful
 * - `addAll(aItems)`: adds all `aItems` to the queue and returns true if successful
 * - `has(aItem)`: returns true if `aItem` is in the queue
 * - `isEmpty()`: returns true if the queue is empty
 * - `size()`: returns the size of the queue
 * - `toArray()`: returns the queue as an array
 * - `peek()`: returns the first item in the queue without removing it
 * - `poll()`: returns the first item in the queue and removes it
 *
 * The queue is implemented using a java.util.concurrent.ConcurrentLinkedQueue, which is thread-safe and allows concurrent access.
 * If `anArray` is provided, it will be added to the queue using addAll.
 * ]]>
 * </odoc>
 */
const $queue = function(anArray) {
	var _r = {
		_q    : new java.util.concurrent.ConcurrentLinkedQueue(),
		add   : aItem => Boolean(_r._q.add(aItem)),
		remove: aItem => Boolean(_r._q.remove(aItem)),
		addAll: aItems => Boolean(_r._q.addAll(aItems)),
		has   : aItem => Boolean(_r._q.contains(aItem)),
		isEmpty: () => Boolean(_r._q.isEmpty()),
		size  : () => Number(_r._q.size()),
		toArray: () => af.fromJava2JS(_r._q.toArray()),
		peek  : () => af.fromJava2JS(_r._q.peek()),
		poll  : () => af.fromJava2JS(_r._q.poll())
	}
	if (isArray(anArray)) _r.addAll(anArray)
	return _r
}

/**
 * <odoc>
 * <key>threadBoxCtrlC() : Boolean</key>
 * Meant to be use as a stopFunction for threadBox will return true if
 * Ctrl-C is detected and false otherwise. If the current terminal can't
 * support ANSI if will default to false.
 * </odoc>
 */
const threadBoxCtrlC = function() {
	if (isUnDef(__conStatus)) __initializeCon();
	var c = new Console();
	if (__conAnsi) {
		if (c.readCharNB() == 3) return true; else return false;
	} else {
		return false;
	}
}

var alert;
if (isUnDef(alert)) alert = function(msg) {
	printErr(String(msg));
};

var __timeout = {};
/**
 * <odoc format="markdown">
 * <key>setTimeout(aFunction, aPeriod)</key>
 * <![CDATA[
 * Tries to execute `aFunction` after `aPeriod` milliseconds. Note: this function will block the
 * main thread, so use it with caution. If you need to execute `aFunction` in a different thread and avoid blocking the main thread, please use setInterval with a clearInterval after the first execution.
 *
 * Example:
 *
 * ```javascript
 * setTimeout(() => { print("Hello after 2 seconds"); }, 2000);
 *
 * // or using setInterval to avoid blocking the main thread
 * var id = setInterval(() => { print("Hello after 2 seconds"); clearInterval(id); }, 2000);
 * ```
 * ]]>
 * </odoc>
 */
const setTimeout = function(aFunction, aPeriod) {
	sleep(aPeriod);
	var args = [];
	for(var i = 2; i <= arguments.length; i++) { args.push(arguments[i]); }
	aFunction.apply(this, args);
}

/**
 * <odoc>
 * <key>setInterval(aFunction, aPeriod) : String</key>
 * Tries to execute aFunction every aPeriod milliseconds. Returns an id that can be used to clear the interval with clearInterval. Note: this function uses Threads plugin, so it will execute aFunction in a different thread and it won't block the main thread. Also, do note that the aFunction execution time is not included in the aPeriod, so if aFunction takes 2 seconds to execute and aPeriod is 5 seconds, the next execution will be 5 seconds after aFunction finishes, so it will be 7 seconds after the previous execution start.
 * </odoc>
 */
const setInterval = function(aFunction, aPeriod) {
	plugin("Threads");
	var t = new Threads();

	var args = [];
	for(var i = 2; i <= arguments.length; i++) { args.push(arguments[i]); }
	var pf = aFunction;
	var parent = this;

	var f = function(uuid) {
	  aFunction.apply(parent, args);
	}

	var uuid = t.addThread(f);
	__timeout[uuid] = t;
	t.startAtFixedRate(aPeriod);
	return uuid;
}

/**
 * <odoc>
 * <key>clearInterval(uuid)</key>
 * Clears the interval with the provided uuid returned by setInterval.
 * </odoc>
 */
const clearInterval = function(uuid) {
	var t = __timeout[uuid];
	t.stop();
	delete __timeout[uuid];
}

/**
 * <odoc>
 * <key>range(aCount, aStart, aStep) : Array</key>
 * Generates an array with aCount of numbers starting at 1. Optionally you can provide a different
 * aStart number and/or aStep increment.
 * </odoc>
 */
const range = (aCount, aStart, aStep) => {
	aStart = _$(aStart, "aStart").isNumber().default(1)
	aCount = _$(aCount, "aCount").isNumber().default(1)
	aStep  = _$(aStep, "aStep").isNumber().default(1)


	return Array.from(Array(aCount).keys(), n => (n + aStart) * aStep)
}

/**
 * <odoc>
 * <key>deleteFromArray(anArray, anIndex) : Array</key>
 * Deletes the array element at anIndex from the provided anArray. Returns the new array with the element removed.
 * </odoc>
 */
const deleteFromArray = function(anArray, anIndex) {
	anArray.splice(anIndex, 1);
	return anArray;
}

// ****
// oJob

// Hash list of oJob urls and filepaths (each key value is a the url/canonical filepath; value is [hash-alg]-[hash])
// Do note that ojob.io urls need to be converted: ojob.io/echo -> https://ojob.io/echo.json
var OJOB_INTEGRITY = getEnvsDef("OJOB_INTEGRITY", OJOB_INTEGRITY, {}, true)
// If OJOB_INTEGRITY_WARN is false oJob execution is halted if any integrity hash is found to be different
var OJOB_INTEGRITY_WARN = getEnvsDef("OJOB_INTEGRITY_WARN", OJOB_INTEGRITY_WARN, true) 
// If OJOB_INTEGRITY_STRICT is true no oJob will execute if it's integrity is not verified.
var OJOB_INTEGRITY_STRICT = getEnvsDef("OJOB_INTEGRITY_STRICT", OJOB_INTEGRITY_STRICT, false)
// If OJOB_SIGNATURE_STRICT is true no oJob will execute if it's signature is not valid.
var OJOB_SIGNATURE_STRICT = getEnvsDef("OJOB_SIGNATURE_STRICT", OJOB_SIGNATURE_STRICT, false)
// Use OJOB_SIGNATURE_KEY key java object to validate oJob signatures;
var OJOB_SIGNATURE_KEY = getEnvsDef("OJOB_SIGNATURE_KEY", OJOB_SIGNATURE_KEY, __)
// If OJOB_VALIDATION_STRICT = true no oJob will execute if the signature doesn't exist or is not valid or if it's integrity wasn't checked & passed.
var OJOB_VALIDATION_STRICT = getEnvsDef("OJOB_VALIDATION_STRICT", OJOB_VALIDATION_STRICT, false)

/**
 * <odoc>
 * <key>oJobRunFile(aFile, args, aId, aOptionsMap, isSubJob)</key>
 * Runs a oJob aFile with the provided args (arguments).
 * Optionally you can provide aId to segment these specific jobs.
 * </odoc>
 */ 
const oJobRunFile = function(aYAMLFile, args, aId, aOptionsMap, isSubJob) {
	var oo
	if (isDef(aId)) {
		loadCompiledLib("owrap_oJob_js")
		oo = new OpenWrap.oJob()
	} else {
		oo = ow.loadOJob()
	}

	aOptionsMap = _$(aOptionsMap, "aOptionsMap").isMap().default({ shareArgs: false })

	$set("res", {})
	var _h = oo.__help
	oo.__help = {}
	oo.runFile(aYAMLFile, args, aId, isSubJob, aOptionsMap)
	oo.__help = _h
}

/**
 * <odoc>
 * <key>oJobRunFileAsync(aFile, args, aId, aOptionsMap, isSubJob) : oPromise</key>
 * Runs a oJob aFile async with the provided args (arguments).
 * Optionally you can provide aId to segment these specific jobs.
 * Returns the corresponding promise.
 * </odoc>
 */
const oJobRunFileAsync = function(aYAMLFile, args, aId, aOptionsMap, isSubJob) {
	return $do(() => {
		var oo = (isDef(aId) ? new OpenWrap.oJob() : ow.loadOJob());
		return oo.runFile(aYAMLFile, args, aId, isSubJob, aOptionsMap);
	});
}

/**
 * <odoc>
 * <key>oJobRun(aJson, args, aId)</key>
 * Runs a oJob from aJson definition with the provided args (arguments).
 * Optionally you can provide aId to segment these specific jobs.
 * </odoc>
 */
const oJobRun = function(aJson, args, aId) {
	var oo;
	if (isDef(aId)) {
		loadCompiledLib("owrap_oJob_js");
		oo = new OpenWrap.oJob();
	} else {
		oo = ow.loadOJob();
	}

	var s = oo.loadJSON(aJson);
	oo.load(s.jobs, s.todo, s.ojob, args, aId, s.init);
	oo.start(args, true, aId);
}

/**
 * <odoc>
 * <key>oJobRunJob(aJob, args, aId, waitForFinish) : boolean</key>
 * Shortcut for ow.oJob.runJob. Please see help for ow.oJob.runJob.
 * Optionally you can provide aId to segment this specific job. If aJob is a string it will try to retrieve the job
 * from the jobs channel. Returns true if the job executed or false otherwise (e.g. failed deps).
 * </odoc>
 */
const oJobRunJob = function(aJob, args, aId, rArgs) {
	var oo;
	if (isDef(aId)) {
		loadCompiledLib("owrap_oJob_js");
		oo = new OpenWrap.oJob();
		oo.__ojob = clone(ow.oJob.__ojob)
	} else {
		oo = ow.loadOJob();
	}
	aJob = oo.parseTodo(aJob)
	if (isString(aJob)) {
		if (isUnDef(aId)) aId = "";
		var job = oo.getJobsCh().get({ name: aJob })
		
		if (isDef(job)) {
			return oo.runJob(job, args, aId, rArgs, rArgs);
		} else {
			throw "Job '" + aJob + "' not found.";
		}
	} else {
		var job = oo.getJobsCh().get({ name: aJob.name })
		if (isDef(job)) {
			return oo.runJob(merge(job, aJob), args, aId, rArgs, rArgs)
		} else {
			return oo.runJob(aJob, args, aId, rArgs, rArgs)
		}
	}
}

/**
 * <odoc>
 * <key>$job(aJob, args, aId, isolate) : Object</key>
 * Shortcut to oJobRunJob and ow.oJob.runJob to execute aJob with args and returned the changed arguments.
 * Optionally aId can be also provided. If isolate=true it will also clean the key 'res' and try to return the result of ow.oJob.output.
 * </odoc>
 */
const $job = function(aJob, args, aId, isolate) {
	isolate = _$(isolate, "isolate").isBoolean().default(false)

	if (isUnDef(aId)) aId = "|" + genUUID()
	if (isolate) {
		$set("res", {})
		var _b = oJobRunJob(aJob, merge(args, { __format: "key", __key: aId}), aId, true)
		if (_b) {
			var _r = $get(aId)
			$unset(aId)
			return _r
		} else {
			return __
		}
	} else {
		return oJobRunJob(aJob, args, aId, true)
	}
}

/**
 * <odoc>
 * <key>oJobRunJobAsync(aJob, args, aId) : oPromise</key>
 * Creates an oPromise to run the same arguments for oJobRunJob thus executing the job async. Returns
 * the generate oPromise.
 * </odoc>
 */
const oJobRunJobAsync = function(aJob, args, aId) {
	return $doV(() => {
		oJobRunJob(aJob, args, aId);
		return true
	});
}

/**
 * <odoc>
 * <key>getEnv(anEnvironmentVariable) : String</key>
 * Returns the current value of the operating system anEnvironmentVariable.
 * </odoc>
 */
const getEnv = function(anEnvironmentVariable) {
	var r = java.lang.System.getenv().get(anEnvironmentVariable);
	if (isNull(r)) return __;
	return String(r); 
}

/**
 * <odoc>
 * <key>loadJSYAML()</key>
 * Loads the JS-YAML library.
 * </odoc>
 */
const loadJSYAML = function() {
	loadCompiledLib("js-yaml_js", __, __, true)
}

/**
 * <odoc>
 * <key>loadTOON()</key>
 * Loads the TOON image encoding/decoding library.
 * </odoc>
 */
const loadTOON = function() {
	if (isUnDef(global.toon) || global.toon.decode || global.toon.encode)
		global.toon = require(getOpenAFJar() + "::js/toon.js")
}

/**
 * <odoc format="markdown">
 * <key>loadOAFP()</key>
 * <![CDATA[
 * Loads the OpenAF processor that can be used with the function oafp. Example:
 *
 * ```javascript
 * // Thread unsafe example
 * oafp({ data: "(abc: 123, xyz: 456)", out: "pm" })
 * sprint(__pm._map)
 *
 * // Thread safe example
 * oafp({ data: "(abc: 123, xyz: 456)", out: "key", __key: "myresult" })
 * sprint($get("myresult"))
 * ```
 * ]]>
 * </odoc>
 */
const loadOAFP = function() {
	if (isDef(global.oafp)) return
	let origExpr = __expr, origParams = global.params

	__expr = "____ojob=true"
	global.params = { ____ojob: true }
	var procPath = getOPackPath("oafproc")
	if (isDef(procPath)) {
		loadLib(procPath + "/oafp.js")
	} else {
		loadLib(getOpenAFJar() + "::js/oafp.js")
	}

	__expr = origExpr
	global.params = origParams
}

loadCompiledLib("openafsigil_js")

/**
 * <odoc>
 * <key>_i$(aValue, aPrefixMessage) : Object</key>
 * Same as _$ but if aValue is not defined and aPrefixMessage if defined it will use ask() or askEncrypt() to 
 * interactively ask the user for the value with the prompt "[aPrefixMessage]: ". Should only be
 * used if user interaction is expected but to force not be interactiv you can set __i$interactive to false). Note: askEncrypt will be used if aPrefixMessage has any reference to "secret" or "pass".
 * </odoc>
 */
var __i$interactive = true;
const _i$ = (aValue, aPrefixMessage) => {
	if (__i$interactive && isUnDef(aValue) && isString(aPrefixMessage)) {
		if (aPrefixMessage.toLowerCase().indexOf("secret") >= 0 || 
			aPrefixMessage.toLowerCase().indexOf("pass") >= 0
		   ) {
			aValue = askEncrypt(aPrefixMessage + ": ");
		} else {
			aValue = ask(aPrefixMessage + ": ");
		}
		if (aValue == "") aValue = __;
	}
	return _$(aValue, aPrefixMessage);
}

var __correctYAML = false;

const __gHDir = () => {
	var _e = getEnv("OAF_HOME")
	if (isDef(_e)) return _e
	var d = String(java.lang.System.getProperty("user.home"))
	if (io.fileInfo(d).permissions.indexOf("w") < 0) d = __flags.ALTERNATIVE_HOME
	return d
}

/**
 * <odoc>
 * <key>newFn() : Function</key>
 * Builds a new Function handling any debug needs if necessary.
 * </odoc>
 */
const newFn = function() {
	var args = []
	for(var i in arguments) {
		args.push(arguments[i])
	}
	
	if (isDef(global.__debugLoadPreParser)) {
		var code = args.pop()
		code = ow.debug.debug(code, __, true)
		args.push(code)
	}
	//return af.eval("(function(" + args.join(",") + "){" + code + "})")
	return Function.apply(null, args)
}

/**
 * <odoc format="markdown">
 * <key>af.runFromExternalClass(aClassName, aPath)</key>
 * <![CDATA[
 * Tries to "execute" `aClassName` from a previously compiled OpenAF script, with `af.compileToClasses`, on `aPath`.
 *
 * Example:
 *
 * ```javascript
 * af.compileToClasses("MyClass", "var myOpen = 'AF Class'", ".");
 * af.runFromExternalClass("MyClass", ".");
 * myOpen; // AF Class
 * ```
 * ]]>
 * </odoc>
 */
AF.prototype.runFromExternalClass = function(aClass, aPath) {
	try {
		var cl = af.externalClass([ (new java.io.File(aPath)).toURI().toURL() ], aClass)
		af.runFromClass(af.newScriptInstance(cl))
		return
	} catch(e) {
		if (String(e).match(/ClassNotFoundException/)) {
			// Fall through to the default loader below.
		} else {
			throw e
		}
	}
	try {
		af.runFromClass(af.newScriptInstance(aClass))
	} catch(e) {
		if (String(e).match(/ClassNotFoundException/)) {
			var cl = af.externalClass([ (new java.io.File(aPath)).toURI().toURL() ], aClass);
			af.runFromClass(af.newScriptInstance(cl))
		} else {
			throw e
		}
	}
};
/**
 * <odoc>
 * <key>AF.fromJavaArray(aJavaArray) : Array</key>
 * Tries to convert aJavaArray into a native an array.
 * </odoc>
 */
AF.prototype.fromJavaArray = function(aJavaArray) {
	var ar = [];
	for(var el in aJavaArray) {
		ar.push(aJavaArray[el]);
	}
	return ar;
};

/**
 * <odoc>
 * <key>AF.swap(anArray, anIndex1, anIndex2) : Array</key>
 * Swaps the elements at anIndex1 and anIndex2 in anArray.
 * Returns the new array with the elements swapped.
 * </odoc>
 */
AF.prototype.swap = function(anArray, anIndex1, anIndex2) {
	_$(anIndex1, "anIndex1").isNumber().$_()
	_$(anIndex2, "anIndex2").isNumber().$_()
	_$(anArray, "anArray").isArray().$_("Please provide an array to swap elements in.");

	var pp = java.util.ArrayList(anArray)
	java.util.Collections.swap(pp, anIndex1, anIndex2)
	return af.fromJavaArray(pp)
}

/**
 * <odoc>
 * <key>AF.printStackTrace(aFunction) : Object</key>
 * Executes aFunction but if it throws an exception and the exception is a Java exception
 * it will print the exception's stack trace.
 * </odoc>
 */
AF.prototype.printStackTrace = function(aFn) {
	try {
		return aFn();
	} catch(e) {
		if (isDef(e.javaException)) 
			e.javaException.printStackTrace();
		else
			throw e;
	}
};
/**
 * <odoc>
 * <key>AF.getEncoding(anArrayOfBytesORString) : String</key>
 * Given anArrayOfBytesORString will try to detect which encode is used and returns a string with the identified charset encoding.
 * </odoc>
 */
AF.prototype.getEncoding = function(aBytesOrString) {
	var res; 

	if (isString(aBytesOrString)) aBytesOrString = af.fromString2Bytes(aBytesOrString);

	// Performance + correctness: avoid recalculating expressions and fix last chunk length calculation
	var detector = new Packages.org.mozilla.universalchardet.UniversalDetector(null);
	var bufSize = __flags.IO.bufferSize;
	var totalLen = aBytesOrString.length;
	for (var ii = 0; ii < totalLen && !detector.isDone(); ii += bufSize) {
		var remaining = totalLen - ii;
		var len = remaining >= bufSize ? bufSize : remaining; // previous code had a bug using (totalLen - bufSize)
		detector.handleData(aBytesOrString, ii, len);
	}
	detector.dataEnd();
	res = detector.getDetectedCharset();
	detector.reset();

	return res;
};

/**
 * <odoc>
 * <key>AF.setInteractiveTerminal()</key>
 * Sets the current terminal to be interactive (no echo, no buffering).
 * </odoc>
 */
AF.prototype.setInteractiveTerminal = () => isDef(__con) ? __con.getTerminal().settings.set("-icanon min 1 -echo") : __
/**
 * <odoc>
 * <key>AF.unsetInteractiveTerminal()</key>
 * Unsets the current terminal to be interactive (no echo, no buffering).
 * </odoc>
 */
AF.prototype.unsetInteractiveTerminal = () => isDef(__con) ? __con.getTerminal().settings.set("icanon echo") : __
/**
 * <odoc>
 * <key>AF.toYAML(aJson, multiDoc, sanitize, shouldColor) : String</key>
 * Tries to dump aJson into a YAML string. If multiDoc = true and aJson is an array the output will be multi-document. If sanitize = true all Java objects will be converted to avoid parsing errors.
 * </odoc>
 */
AF.prototype.toYAML = function(aJson, multiDoc, sanitize, shouldColor) { 
	loadJSYAML()
	if (sanitize) {
		aJson = clone(aJson)
		traverse(aJson, (aK, aV, aP, aO) => { if (isJavaObject(aV)) aO[aK] = String(aV) })
	}
	var dumpOpts = { indent: __flags.YAML.indent, noArrayIndent: !__flags.YAML.arrayIndent, lineWidth: __flags.YAML.lineWidth }
	var _r = (isArray(aJson) && multiDoc) ? aJson.map(y => jsyaml.dump(y, dumpOpts)).join("\n---\n\n") : jsyaml.dump(aJson, dumpOpts)
	if (!shouldColor) return _r

	// Performance refactor: avoid pForEach + repeated regex + replace passes; compile regex once and build output directly
	const reKeyInArray = /^(\-|\s+\-)([^#/:]+)\:( +.*)?$/
	const reQuotedKeyInArray = /^(\-|\s+\-)\s+['"][^'"]+:/
	const reArray = /^(\-|\s+\-)(.+)/
	const reKeyVal = /^([^#/:][^:]*)\:( +.*)?$/

	const fn = (orig, s) => {
		if (!isString(s)) return ansiColor(__colorFormat.default, orig)
		var ts = s.trim()
		if (ts === "true" || ts === "false") ts = toBoolean(ts)
		switch (descType(ts)) {
		case "string": return ansiColor(__colorFormat.string, orig)
		case "number": return ansiColor(__colorFormat.number, orig)
		case "boolean": return ansiColor(__colorFormat.boolean, orig)
		case "date": return ansiColor(__colorFormat.date, orig)
		default: return orig
		}
	}

	var lines = _r.split("\n")
	for (var i = 0, L = lines.length; i < L; i++) {
		var s = lines[i]
		var m
		// key in array (but not quoted key like - "a:")
		if ((m = reKeyInArray.exec(s)) && !reQuotedKeyInArray.test(s.trim())) {
			var val = isDef(m[3]) ? m[3] : ""
			lines[i] = ansiColor(__colorFormat.key, m[1]) + ansiColor(__colorFormat.key, m[2] + ":") + fn(val, val)
			continue
		}
		// array entry (plain)
		if ((m = reArray.exec(s))) {
			lines[i] = ansiColor(__colorFormat.default, m[1]) + fn(m[2], m[2])
			continue
		}
		// key: value
		if ((m = reKeyVal.exec(s))) {
			var v2 = isDef(m[2]) ? m[2] : ""
			lines[i] = ansiColor(__colorFormat.key, m[1] + ":") + fn(v2, v2)
			continue
		}
		// default
		lines[i] = ansiColor(__colorFormat.default, s)
	}
	return lines.join("\n")
}

/**
 * <odoc format="markdown">
 * <key>AF.toKYAML(aJson, multiDoc, sanitize, shouldColor, perEntryNewLine) : String</key>
 * <![CDATA[
 * Converts `aJson` to a Kubernetes-style YAML (flow) string using these rules:
 *
 * - Double-quoted string values.
 * - Unquoted keys unless ambiguous.
 * - Flow style `{}` for maps and `[]` for arrays.
 * - If `perEntryNewLine` (or `__flags.YAML.perEntryNewLine`) is true, each entry or element appears on its own line, similar to JSON pretty-print.
 *
 * If `multiDoc` is true and `aJson` is an array, multiple documents are emitted separated by `---`.
 * If `sanitize` is true, Java objects are stringified. Toggle color with `shouldColor`.
 * ]]>
 * </odoc>
 */
AF.prototype.toKYAML = function(aJson, multiDoc, sanitize, shouldColor, perEntryNewLine) {
	loadJSYAML()
	/* Kubernetes YAML style (custom kyaml):
	   - Always double-quoting value strings
	   - Keys unquoted unless ambiguous (spaces, control chars, YAML specials, starts with '-' or '?' or contains ':', '#', '{', '}', '[', ']', ',')
	   - Always flow style for mappings -> { k: v, ... }
	   - Always flow style for sequences -> [ v1, v2, ... ]
	*/
	if (sanitize) {
		aJson = clone(aJson)
		traverse(aJson, (aK, aV, aP, aO) => { if (isJavaObject(aV)) aO[aK] = String(aV) })
	}

	// Determine if a key needs quoting (stricter ambiguity detection)
	const needsQuotingKey = (k) => {
		if (!isString(k)) return false
		if (k.length === 0) return true
		var trimmed = k.trim()
		if (trimmed !== k) return true // leading/trailing spaces
		var lw = k.toLowerCase()
		// Reserved / special scalars in YAML 1.2 core + k8s common values
		if (["true","false","null","~","yes","no","on","off","nan","inf","-inf"].indexOf(lw) >= 0) return true
		// Numeric / timestamp like
		if (/^[-+]?\d+(?:_\d+)*(?:\.?\d+)?$/.test(k)) return true
		if (/^\d{4}-\d{2}-\d{2}(?:[tT ]\d{2}:\d{2}:\d{2}(?:\.[0-9]+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(k)) return true
		// Starts with or contains YAML special indicators
		if (/^[\-?:,\[\]{}#&*!|>'"%@`]/.test(k)) return true
		if (/[:#{}\[\],]/.test(k)) return true
		if (/\s/.test(k)) return true
		// Contains non-printable
		if (/[^\x20-\x7E]/.test(k)) return true
		return false
	}

	// Escape and quote a string value
	const quoteString = (v) => {
		if (!isString(v)) return v
		return '"' + String(v)
			.replace(/\\/g, "\\\\")
			.replace(/"/g, '\\"')
			.replace(/\n/g, "\\n")
			.replace(/\r/g, "\\r")
			.replace(/\t/g, "\\t") + '"'
	}

	// Render any JS value to kyaml scalar/collection
	const IND = __flags.YAML.indent || 2
	perEntryNewLine = isDef(perEntryNewLine) ? perEntryNewLine : (__flags.YAML.perEntryNewLine === true)
	const lineLimit = (__flags.YAML.lineWidth && __flags.YAML.lineWidth > 0) ? __flags.YAML.lineWidth : -1

	// Retrieve ordered key-value pairs preserving insertion order for Map or plain objects
	const orderedEntries = (obj) => {
		if (obj instanceof Map) return Array.from(obj.entries())
		// Plain object - Object.keys preserves insertion order (except for numeric keys which are sorted ascending per spec); keep as is.
		if (isMap(obj)) return Object.keys(obj).map(k => [k, obj[k]])
		return []
	}

	const render = (val, depth) => {
		if (val === null || typeof val === 'undefined') return 'null'
		if (isDate(val)) return quoteString(af.fromDate(val))
		if (isString(val)) return quoteString(val)
		if (isNumber(val)) return String(val)
		if (isBoolean(val)) return String(val)
		if (isArray(val)) {
			if (val.length === 0) return '[]'
			var inner = val.map(v => render(v, depth + 1))
			var single = '[ ' + inner.join(', ') + ' ]'
			if (perEntryNewLine || (lineLimit > 0 && single.length > lineLimit)) {
				var pad = repeat(depth * IND, ' ')
				var padIn = repeat((depth + 1) * IND, ' ')
				return '[\n' + padIn + inner.join(',\n' + padIn) + '\n' + pad + ']'
			}
			return single
		}
		// Map / Object / JS Map
		if ((isMap(val) || isObject(val)) && !(val instanceof Date)) {
			// Avoid treating arrays as object
			if (isArray(val)) return render(Array.from(val), depth)
			var entries = orderedEntries(val)
			if (entries.length === 0) return '{}'
			var parts = entries.map(([k,v]) => {
				var rk = needsQuotingKey(k) ? quoteString(k) : k
				return rk + ': ' + render(v, depth + 1)
			})
			var single = '{ ' + parts.join(', ') + ' }'
			if (perEntryNewLine || (lineLimit > 0 && single.length > lineLimit)) {
				var pad = repeat(depth * IND, ' ')
				var padIn = repeat((depth + 1) * IND, ' ')
				return '{\n' + padIn + parts.join(',\n' + padIn) + '\n' + pad + '}'
			}
			return single
		}
		// Fallback to quoted string
		try { return quoteString(String(val)) } catch(e) { return quoteString('') }
	}

	var docs
	if (multiDoc && isArray(aJson)) {
		docs = aJson.map(d => render(d, 0))
	} else {
		docs = [ render(aJson, 0) ]
	}
	var out = docs.join('\n---\n')

	if (!shouldColor) return out

	// Colorization without lookbehinds for broader engine support
	var colored = out
	// Strings
	colored = colored.replace(/"([^"\\]|\\.)*"/g, function(m){ return ansiColor(__colorFormat.string, m) })
	// Keys (unquoted simple words before colon)
	colored = colored.replace(/\b[A-Za-z0-9_\-]+(?=:\s)/g, function(m){ return ansiColor(__colorFormat.key, m) })
	// Quoted keys (already strings) keep string coloring; ensure colon after remains uncolored
	// Numbers
	colored = colored.replace(/(^|[\s\[,\{:])(-?\d+(?:\.\d+)?)(?=([,\]\}\s]|$))/g, function(_, p1, num){ return p1 + ansiColor(__colorFormat.number, num) })
	// Booleans
	colored = colored.replace(/(^|[\s\[,\{:])(true|false)(?=([,\]\}\s]|$))/gi, function(_, p1, b){ return p1 + ansiColor(__colorFormat.boolean, b) })
	// Null
	colored = colored.replace(/(^|[\s\[,\{:])(null)(?=([,\]\}\s]|$))/gi, function(_, p1, n){ return p1 + ansiColor(__colorFormat.default, n) })
	return colored
}

/**
 * <odoc>
 * <key>AF.toTOON(aObj, alternative) : String</key>
 * Tries to convert aObj into a TOON string. If alternative = true (or, if unset, defaults to
 * __flags.ALTERNATIVES.toTOON) a native Java TOON engine will be used instead of the bundled
 * Javascript one (faster and lower memory footprint on bigger payloads).
 * </odoc>
 */
AF.prototype.toTOON = function(aObj, alternative) {
	if (_$(alternative).default(__flags.ALTERNATIVES.toTOON)) {
		return af.toTOONJava(aObj)
	} else {
		loadTOON()
		return toon.encode(aObj)
	}
}

/**
 * <odoc>
 * <key>AF.fromTOON(aTOONStr, alternative) : Object</key>
 * Tries to parse aTOONStr into a javascript object. If alternative = true (or, if unset, defaults
 * to __flags.ALTERNATIVES.fromTOON) a native Java TOON engine will be used instead of the bundled
 * Javascript one (faster and lower memory footprint on bigger payloads).
 * </odoc>
 */
AF.prototype.fromTOON = function(aTOONStr, alternative) {
	if (_$(alternative).default(__flags.ALTERNATIVES.fromTOON)) {
		return af.fromTOONJava(aTOONStr)
	} else {
		loadTOON()
		return toon.decode(aTOONStr)
	}
}

/**
 * <odoc>
 * <key>AF.fromYAML(aYaml) : Object</key>
 * Tries to parse aYaml into a javascript map.
 * </odoc>
 */
AF.prototype.fromYAML = function(aYAML, unsafe) { 
	loadJSYAML(); 
	//if (__correctYAML) aYAML = aYAML.replace(/^(\t+)/mg, (m) => { if (isDef(m)) return repeat(m.length, "  "); }); 
		var res;
		if (__flags.YAML.unsafe && unsafe) {
				var t = new jsyaml.Type('tag:yaml.org,2002:js/eval', { kind: 'scalar', resolve: function() { return true }, construct: function(d){ return eval(d) }, predicate: isString, represent: function(o) { return o } });
				var s = jsyaml.DEFAULT_SCHEMA.extend([t]); 
			res = jsyaml.loadAll(aYAML, { schema: s }); 
		} else {
		res = jsyaml.loadAll(aYAML); 
		}
	if (isArray(res) && res.length == 1) {
		return res[0];
	} else {
		return res;
	}
};

/**
 * <odoc format="markdown">
 * <key>af.fromJSONC(aString, options) : Object</key>
 * <![CDATA[
 * Parses JSON with line and block comments into ordinary JavaScript values,
 * discarding comments. `options.allowTrailingComma` defaults to false. Accepts a
 * leading BOM. Invalid, empty or comment-only input throws; input is never evaluated.
 * Example: `af.fromJSONC('{"port":8080, // HTTP\n}', {allowTrailingComma:true})`.
 * ]]>
 * </odoc>
 */
AF.prototype.fromJSONC = function(aString, options) {
  if (!isString(aString)) throw new TypeError("JSONC input must be a string")

  options = options || {}
  if (isDef(options.allowTrailingComma) && typeof options.allowTrailingComma !== "boolean") throw new TypeError("allowTrailingComma must be boolean")

  var input = String(aString), out = [], quoted = false, escaped = false
  for (var i = 0; i < input.length; i++) {
    var c = input.charAt(i), next = input.charAt(i + 1)

    if (i === 0 && c === "\uFEFF") { out.push(" "); continue }
    if (quoted) {
      out.push(c)
      if (escaped) escaped = false
      else if (c === "\\") escaped = true
      else if (c === '"') quoted = false
    } else if (c === '"') {
      quoted = true
      out.push(c)
    } else if (c === "/" && next === "/") {
      out.push(" ", " ")
      i += 2
      while (i < input.length && input.charAt(i) !== "\n" && input.charAt(i) !== "\r") { out.push(" "); i++ }
      i--
    } else if (c === "/" && next === "*") {
      out.push(" ", " ")
      i += 2
      while (i < input.length && !(input.charAt(i) === "*" && input.charAt(i + 1) === "/")) {
        out.push(/[\r\n]/.test(input.charAt(i)) ? input.charAt(i) : " ")
        i++
      }
      if (i >= input.length) throw new SyntaxError("Unterminated JSONC block comment")
      out.push(" ", " ")
      i++
    } else out.push(c)
  }

  var text = out.join("")
  if (options.allowTrailingComma) {
    quoted = false
    escaped = false
    var previous = ""
    for (var j = 0; j < out.length; j++) {
      var ch = out[j]
      if (quoted) {
        if (escaped) escaped = false
        else if (ch === "\\") escaped = true
        else if (ch === '"') { quoted = false; previous = '"' }
      } else if (ch === '"') quoted = true
      else if (!/\s/.test(ch)) {
        if (ch === "," && /["\]0-9}el]/.test(previous)) {
          var k = j + 1
          while (k < out.length && /\s/.test(out[k])) k++
          if (out[k] === "}" || out[k] === "]") {
            out[j] = " "
          }
        }
        previous = ch
      }
    }
    text = out.join("")
  }

  return JSON.parse(text)
}

/**
 * <odoc format="markdown">
 * <key>af.toJSONC(aValue, comments, options) : String</key>
 * <![CDATA[
 * Serializes with native JSON semantics and optional comments. `options.indent`
 * defaults to 2 (integer 1-10). `comments` maps JSON Pointer paths to leading
 * text or `{before:"text", inline:"text"}`. The empty path addresses the root;
 * escape `~` as `~0` and `/` as `~1`. Example:
 * `af.toJSONC({port:8080}, {"/port":{before:"HTTP port",inline:"Restart required"}})`.
 * Leading text may span lines; inline text must be single-line. Comments use
 * `//`; container inline comments follow the closing delimiter and any comma.
 * Invalid comments, unmatched paths, cycles and values without JSON output throw.
 * Original formatting and comments are not preserved. Output uses LF without trailing commas.
 * ]]>
 * </odoc>
 */
AF.prototype.toJSONC = function(aValue, comments, options) {
  options = options || {}

  var indent = isDef(options.indent) ? options.indent : 2

  if (typeof indent !== "number" || indent % 1 !== 0 || indent < 1 || indent > 10) throw new TypeError("indent must be an integer from 1 to 10")

  var serialized = JSON.stringify(aValue)
  if (typeof serialized !== "string") throw new TypeError("Value has no JSON representation")

  var value = JSON.parse(serialized), entries = Object.create(null), seen = Object.create(null)

  comments = isUnDef(comments) ? {} : comments
  if (!isMap(comments)) throw new TypeError("comments must be a map")
  Object.keys(comments).forEach(function(path) {
    if (path !== "" && (path.charAt(0) !== "/" || /~(?![01])/.test(path))) throw new Error("Invalid JSON Pointer: " + path)

    var entry = comments[path]

    if (isString(entry)) entry = { before: String(entry) }
    if (!isMap(entry) || Object.keys(entry).some(function(key) { return key !== "before" && key !== "inline" })) throw new TypeError("Invalid comment at " + path)
    ;["before", "inline"].forEach(function(key) {
      if (Object.prototype.hasOwnProperty.call(entry, key) && !isString(entry[key])) throw new TypeError("Comment must be text at " + path)
    })
    if (isDef(entry.inline) && /[\r\n\u2028\u2029]/.test(entry.inline)) throw new TypeError("Inline comment must be single-line at " + path)
    entries[path] = entry
  })

  var lines = []
  function emit(v, path, depth, prefix, comma) {
    seen[path] = true
    var pad = new Array(depth * indent + 1).join(" "), entry = entries[path] || {}
    if (isDef(entry.before)) String(entry.before).split(/\r\n|[\n\r\u2028\u2029]/).forEach(function(line) { lines.push(pad + "// " + line) })
    var container = v !== null && typeof v === "object", array = Array.isArray(v)
    var keys = container ? Object.keys(v) : []
    if (container && keys.length) {
      lines.push(pad + prefix + (array ? "[" : "{"))
      keys.forEach(function(key, index) {
        emit(v[key], path + "/" + key.replace(/~/g, "~0").replace(/\//g, "~1"), depth + 1, array ? "" : JSON.stringify(key) + ": ", index < keys.length - 1)
      })
      lines.push(pad + (array ? "]" : "}") + (comma ? "," : "") + (isDef(entry.inline) ? " // " + entry.inline : ""))
    } else lines.push(pad + prefix + JSON.stringify(v) + (comma ? "," : "") + (isDef(entry.inline) ? " // " + entry.inline : ""))
  }

  emit(value, "", 0, "", false)
  Object.keys(entries).forEach(function(path) { if (!seen[path]) throw new Error("Unmatched JSON Pointer: " + path) })

  return lines.join("\n")
}

/**
 * <odoc format="markdown">
 * <key>io.readFileJSONC(aFile, options) : Object</key>
 * Reads and parses JSONC using `af.fromJSONC`. Options include `allowTrailingComma`
 * (false) and `encoding` (UTF-8). Parsing and I/O errors propagate.
 * </odoc>
 */
IO.prototype.readFileJSONC = function(aFile, options) {
  options = options || {}
  return af.fromJSONC(io.readFileString(aFile, options.encoding || "UTF-8"), options)
}

/**
 * <odoc format="markdown">
 * <key>io.writeFileJSONC(aFile, aValue, comments, options)</key>
 * Writes `af.toJSONC` output. Options include `indent` (2) and `encoding` (UTF-8).
 * Serialization and comment validation complete before opening the destination.
 * See `af.toJSONC` for comment-map examples. I/O errors propagate.
 * </odoc>
 */
IO.prototype.writeFileJSONC = function(aFile, aValue, comments, options) {
  options = options || {}
  var text = af.toJSONC(aValue, comments, options)
  io.writeFileString(aFile, text, options.encoding || "UTF-8")
}

/**
 * <odoc>
 * <key>af.fromTOML(aTOML) : Object</key>
 * Tries to parse aTOML into a javascript object
 * </odoc>
 */
AF.prototype.fromTOML = function(aTOML) {
	var tm = new Packages.com.fasterxml.jackson.dataformat.toml.TomlMapper()
	return jsonParse(tm.readTree(aTOML).toString())
}

/**
 * <odoc>
 * <key>io.readFileTOML(aFile) : Object</key>
 * Tries to read aFile and parse it as TOML into a javascript object.
 * </odoc>
 */
IO.prototype.readFileTOML = function(aFile) {
	return af.fromTOML(new java.io.File(aFile))
}

/**
 * <odoc>
 * <key>af.toTOML(aObj) : String</key>
 * Tries to convert aObj into a TOML string.
 * </odoc>
 */
AF.prototype.toTOML = function(aObj) {
	var tm = new Packages.com.fasterxml.jackson.dataformat.toml.TomlMapper()
	if (isMap(aObj)) {
		return String(tm.writeValueAsString(af.toJavaMap(aObj)))
	} else {
		return __
	}
}

/**
 * <odoc>
 * <key>af.nvl(aValue, aDefault) : Object</key>
 * Returns aValue if it is defined or aDefault otherwise.
 * </odoc>
 */
AF.prototype.nvl = (aValue, aDefault) => ("undefined" !== typeof aValue) && (aValue != null) ? aValue : aDefault

/**
 * <odoc>
 * <key>io.writeFileTOML(aFile, aObj)</key>
 * Tries to write aObj into aFile as TOML.
 * </odoc>
 */
IO.prototype.writeFileTOML = function(aFile, aObj) {
	io.writeFileString(aFile, af.toTOML(aObj))
}

/**
 * <odoc format="markdown">
 * <key>io.unzip(zipFile, targetDir, logFn, logErrFn)</key>
 * <![CDATA[
 * Tries to unzip a `zipFile` into `targetDir`. Optionally you can provide a `logFn` and `logErrFn` to log the progress.
 * The `logFn` will receive the following object:
 *
 * ```javascript
 * { type: "file" | "dir", source: [zip entry], target: [targetPath] }
 * ```
 * ]]>
 * </odoc>
 */
IO.prototype.unzip = function(zipFile, targetDir, logFn, logErrFn) {
	logFn     = _$(logFn, "logFn").isFunction().default(print)
	logErrFn  = _$(logErrFn, "logErrFn").isFunction().default(printErr)
	zipFile   = _$(zipFile, "zipFile").isString().$_()
	targetDir = _$(targetDir, "targetDir").isString().default(".")

	var rootFile = new java.io.File(targetDir).getCanonicalFile()
	if (!rootFile.exists()) io.mkdir(String(rootFile))
	var rootPath = rootFile.toPath()
	var files = java.nio.file.Files
	var resolveEntry = function(entryName) {
		if (entryName.indexOf("\\") >= 0 || entryName.indexOf("/") == 0 || /^[A-Za-z]:/.test(entryName)) {
			throw "Unsafe ZIP entry path: " + entryName
		}

		var relativePath = java.nio.file.Paths.get(entryName).normalize()
		for (var i = 0; i < relativePath.getNameCount(); i++) {
			if (String(relativePath.getName(i)) == "..") throw "Unsafe ZIP entry path: " + entryName
		}

		var entryPath = rootPath.resolve(relativePath).normalize()
		if (!entryPath.startsWith(rootPath)) throw "Unsafe ZIP entry path: " + entryName

		var currentPath = rootPath
		for (var i = 0; i < relativePath.getNameCount(); i++) {
			currentPath = currentPath.resolve(relativePath.getName(i))
			if (files.isSymbolicLink(currentPath) && !files.exists(currentPath)) throw "Unsafe ZIP entry symlink: " + entryName
		}
		if (!new java.io.File(String(entryPath)).getCanonicalFile().toPath().startsWith(rootPath)) {
			throw "Unsafe ZIP entry symlink: " + entryName
		}
		return entryPath
	}

	var fis, zis
	try {
		fis = new java.io.FileInputStream(zipFile)
		zis = Packages.openaf.core.ArchiveLimits.zip(fis)

		var ne = zis.getNextEntry()
		while (!isNull(ne)) {
			var entryName = String(ne.getName())
			try {
				var entryPath = resolveEntry(entryName)
				var dirPath = ne.isDirectory() ? entryPath : entryPath.getParent()
				var p = entryName.lastIndexOf("/")
				var targetPath = targetDir + "/" + entryName
				var targetDirPath = targetDir + "/" + entryName.substring(0, p)
				if (!isNull(dirPath) && !files.exists(dirPath)) {
					logFn("Creating dir " + targetDirPath, {
						type: "dir",
						target: targetDirPath
					})
					io.mkdir(String(dirPath))
					resolveEntry(entryName)
				}

				if (!ne.isDirectory() && String(entryPath.getFileName()).length > 0) {
					resolveEntry(entryName)
					logFn("Extracting " + entryName + " -> " + targetPath, {
						type: "file",
						source: entryName,
						target: targetPath
					})
                    var wtmp, temporary
                    try {
                        temporary = files.createTempFile(entryPath.getParent(), ".openaf-unzip-", ".part")
                        wtmp = io.writeFileStream(String(temporary))
                        Packages.org.apache.commons.io.IOUtils.copyLarge(zis, wtmp)
                        wtmp.close()
                        wtmp = undefined
                        resolveEntry(entryName)
                        // Publish only validated content through a normal file stream, preserving
                        // existing permissions and the usual creation mode for new files.
                        var staged = io.readFileStream(String(temporary))
                        try {
                            wtmp = io.writeFileStream(String(entryPath))
                            Packages.org.apache.commons.io.IOUtils.copyLarge(staged, wtmp)
                        } finally { staged.close() }
                    } finally {
                        try { if (isDef(wtmp)) wtmp.close() }
                        finally { if (isDef(temporary)) files.deleteIfExists(temporary) }
                    }
				}
			} catch(e) {
                // Quota failures are fatal: never drain or continue the rejected archive.
                var cause = e.javaException || e
                if (cause instanceof Packages.openaf.core.ArchiveLimits.LimitException) throw e
				logErrFn("ERROR: [" + entryName + "] " + e, e)
			}

			zis.closeEntry()
			ne = zis.getNextEntry()
		}
	} finally {
		if (isDef(zis)) zis.close()
		else if (isDef(fis)) fis.close()
	}
}

/**
 * <odoc format="markdown">
 * <key>io.zip(targetDir, zipFile, logFn, logErrFn)</key>
 * <![CDATA[
 * Tries to zip a `targetDir` into a `zipFile`. Optionally you can provide a `logFn` and `logErrFn` to log the progress.
 * The `logFn` will receive the following object:
 *
 * ```javascript
 * { type: "file" | "dir", source: [io.listFile entry], target: [targetPath] }
 * ```
 * ]]>
 * </odoc>
 */
IO.prototype.zip = function(targetDir, zipFile, logFn, logErrFn) {
	logFn     = _$(logFn, "logFn").isFunction().default(print)
	logErrFn  = _$(logErrFn, "logErrFn").isFunction().default(printErr)
	targetDir = _$(targetDir, "targetDir").isString().$_()
	zipFile   = _$(zipFile, "zipFile").isString().$_()

	var fos = new java.io.FileOutputStream(zipFile)
	var zos = new java.util.zip.ZipOutputStream(fos)

	listFilesRecursive(targetDir).forEach(f => {
		try {
			var zipEntryName = f.filepath.substring(targetDir.length + 1)
			if (f.isFile) {
				logFn("Adding " + f.filepath + " to zip as " + zipEntryName, {
					type: "file",
					source: f,
					target: zipEntryName
				})
				var fis = new java.io.FileInputStream(f.filepath)
				zos.putNextEntry(new java.util.zip.ZipEntry(zipEntryName))
				Packages.org.apache.commons.io.IOUtils.copyLarge(fis, zos)
				zos.closeEntry()
				fis.close()
			} else {
				logFn("Adding directory " + f.filepath + " to zip as " + zipEntryName, {
					type: "dir",
					source: f,
					target: zipEntryName + "/"
				})
				zos.putNextEntry(new java.util.zip.ZipEntry(zipEntryName + "/"))
				zos.closeEntry()
			}
		} catch(e) {
			logErrFn("ERROR: [" + f.filepath + "] " + e, e)
		}
	})

	zos.close()
	fos.close()
}

/**
 * <odoc>
 * <key>io.lz4(anInput) : bytes</key>
 * Compresses anInput using LZ4 compression and returns the compressed bytes.
 * </odoc>
 */
IO.prototype.lz4 = function(anInput) {
	if (isUnDef(anInput)) return anInput
	if (isMap(anInput) || isArray(anInput)) anInput = stringify(anInput, __, true)

	var byteOut
	if (isString(anInput)) anInput = af.fromString2Bytes(anInput)
	if (isJavaArray(anInput) && !isJavaObject(anInput)) {
		// It's not a Java stream
		byteOut = new java.io.ByteArrayOutputStream()
	} else {
		byteOut = anInput
	}
	
	var lz4Out
	try {
		lz4Out = new org.apache.commons.compress.compressors.lz4.FramedLZ4CompressorOutputStream(byteOut)
		lz4Out.write(anInput)
	} catch(e) {
		throw e
	} finally {
		if (isDef(lz4Out)) lz4Out.close()
	}
	return byteOut.toByteArray()
}

/**
 * <odoc>
 * <key>io.writeFileLZ4Stream(aFile) : InputStream</key>
 * Reads aFile as a LZ4 compressed file and returns the InputStream to read
 * from. This is useful to read large files that are compressed with LZ4 without decompressing them
 * into memory.
 * </odoc>
 */
IO.prototype.writeFileLZ4Stream = function(aFile) {
	var byteOut = io.writeFileStream(aFile)
	var lz4Out = new org.apache.commons.compress.compressors.lz4.FramedLZ4CompressorOutputStream(byteOut)
	return lz4Out
}

/**
 * <odoc>
 * <key>io.unlz4(anInput) : Map/String</key>
 * Decompresses anInput using LZ4 compression and returns the decompressed map or string.
 * </odoc>
 */
IO.prototype.unlz4 = function(anInput) {
	if (isUnDef(anInput)) return anInput
	
	var byteIn
	if (isJavaArray(anInput) && !isJavaObject(anInput)) {
		// It's not a Java stream
		byteIn = new java.io.ByteArrayInputStream(anInput)
	} else {
		byteIn = anInput
	}

	var resultOut = new java.io.ByteArrayOutputStream(), lz4In
	try {
		lz4In = new org.apache.commons.compress.compressors.lz4.FramedLZ4CompressorInputStream(byteIn)
		var buffer = newJavaArray(java.lang.Byte.TYPE, __flags.IO.bufferSize)
		var len = lz4In.read(buffer)
		while (len !== -1) {
			resultOut.write(buffer, 0, len)
			len = lz4In.read(buffer)
		}
	} catch(e) {
		throw e
	} finally {
		if (isDef(lz4In)) lz4In.close()
	}

	var out = resultOut.toString("UTF-8")
	return jsonParse(out)
}

/**
 * <odoc>
 * <key>io.readFileLZ4Stream(aFile) : InputStream</key>
 * Reads aFile as a LZ4 compressed stream and returns the InputStream to read from.
 * This is useful to read large files that are compressed with LZ4 without decompressing them
 * into memory.
 * </odoc>
 */
IO.prototype.readFileLZ4Stream = function(aFile) {
	var byteIn = io.readFileStream(aFile)
	var lz4In = new org.apache.commons.compress.compressors.lz4.FramedLZ4CompressorInputStream(byteIn)
	return lz4In
}

/**
 * <odoc>
 * <key>AF.toSLON(aObject, aTheme) : String</key>
 * Converts aObject map/array into SLON representation (see more in help for ow.format.toSLON)
 * </odoc>
 */
AF.prototype.toSLON = function(aObject, aTheme) {
	ow.loadFormat();
	return ow.format.toSLON(aObject, aTheme);
}

/**
 * <odoc>
 * <key>AF.toCSLON(aObject, aTheme) : String</key>
 * Converts aObject map/array into SLON representation with ansi colors (see more in help for ow.format.toCSLON)
 * </odoc>
 */
AF.prototype.toCSLON = function(aObject, aTheme) {
	ow.loadFormat()
	return ow.format.toCSLON(aObject, aTheme)
}

/**
 * <odoc>
 * <key>AF.fromSLON(aString) : Map</key>
 * Converts a SLON (https://github.com/nmaguiar/slon) string representation into the original map.
 * </odoc>
 */
AF.prototype.fromSLON = function(aString) {
	if (!isString(aString) || aString == "" || isNull(aString)) return ""

	var _sp = loadCompiledRequire("slonParse_js")
	return _sp.parse(aString)
}

/**
 * <odoc>
 * <key>AF.fromJSSLON(aString) : Object</key>
 * Tries to convert the provided aString into an object. The string might be JSON or SLON.
 * </odoc>
 */
AF.prototype.fromJSSLON = function(aString) {
	if (!isString(aString) || aString == "" || isNull(aString)) return aString

	try {
		aString = aString.trim()
		if (aString.startsWith("$raw$")) return aString.substring(5)
		if (aString.startsWith("{") || /^\[\s*\{.+\}\s*\]$/.test(aString)) {
			return jsonParse(aString, __, __, true)
		} else {
			return af.fromSLON(aString)
		}
	} catch(e) {
		return aString
	}
}

/**
 * <odoc>
 * <key>AF.fromNLinq(aString) : Map</key>
 * Converts a nLinq chained command line string representation into a suitable map to be used with $from.query.
 * </odoc>
 */
AF.prototype.fromNLinq = function(aString) {
	if (!isString(aString) || aString == "" || isNull(aString)) return {}

	var _np = loadCompiledRequire("nlinqParse_js")
	return _np.parse(aString)
}

/**
 * <odoc>
 * <key>AF.fromSQL(aString) : Map</key>
 * Converts a SQL expression into an ASP map.
 * </odoc>
 */
AF.prototype.fromSQL = function(aString) {
	if (!isString(aString) || aString == "" || isNull(aString)) return {}

	var _np = loadCompiledRequire("sqlParse_js")
	return _np.parse(aString)
}

/**
 * <odoc>
 * <key>AF.fromSQL2NLinq(aSQL) : Map</key>
 * Converts a SQL expression into a suitable map to be used with $from.query.
 * </odoc>
 */
AF.prototype.fromSQL2NLinq = function(sql, preParse) {
	var ast = (isDef(preParse) ? preParse : af.fromSQL(sql))

	var _r = { transform: [] }
	if (isDef(ast) && isArray(ast.ast)) {
	  var _ast = ast.ast[0]
  
	  // SELECT
	  if (_ast.type == "select") {
		// from
		if (isArray(_ast.from)) {
			_r.from = _ast.from[0].table
		}
		// columns
		if (isArray(_ast.columns)) {
		  var everything = false
		  _r.select = {}
		  _ast.columns.forEach(c => {
			if (c.expr.column == "*") everything = true
			if (isDef(c.expr) && c.expr.type == "column_ref" && c.expr.column != "*") {
			  _r.select[c.expr.column] = ""
			}
			if (isDef(c.expr) && c.expr.type == "double_quote_string") {
			  _r.select[c.expr.value] = ""
			}
		  })
		  if (everything) delete _r.select
		}
		// where
		if (isMap(_ast.where)) {
		  _r.where = []
  
		  var _begin = (p) => _r.where.push({ cond: (p ? "or" : "and") + "Begin", args: [] })
		  var _end   = () => _r.where.push({ cond: "end", args: [] })

		  var _operator = (op, isOr, isNot) => {
			var _a = op.left
			var _b = op.right
			var _p
  
			switch(op.operator) {
			case "<" : _p = isOr ? (isNot ? "orNotL" : "orL") : (isNot ? "notL" : "l"); _r.where.push({ cond: _p + 'ess', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
			case ">" : _p = isOr ? (isNot ? "orNotG" : "orG") : (isNot ? "notG" : "g"); _r.where.push({ cond: _p + 'reater', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
			case "<=": _p = isOr ? (isNot ? "orNotL" : "orL") : (isNot ? "notL" : "l"); _r.where.push({ cond: _p + 'essEquals', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
			case ">=": _p = isOr ? (isNot ? "orNotG" : "orG") : (isNot ? "notG" : "g"); _r.where.push({ cond: _p + 'reaterEquals', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
			case "<>":
			case "!=": _p = isOr ? (!isNot ? "orNotE" : "orE") : (!isNot ? "notE" : "e"); _r.where.push({ cond: _p + 'quals', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
			case "=" : _p = isOr ? (isNot ? "orNotE" : "orE") : (isNot ? "notE" : "e"); _r.where.push({ cond: _p + 'quals', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
  
			case "RLIKE":
			case "LIKE" : 
				_p = isOr ? (isNot ? "orNotM" : "orM") : (isNot ? "notM" : "m")
				var _re = "^" + _b.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[%_]|\\[[^]]*\\]|[^%_[]+/g, function(match) {
					if (match === "%") {
						return ".*"
					}
					if (match === "_") {
						return "."
					}
					if (match.startsWith("[") && match.endsWith("]")) {
						return match
					}
					return match
				}) + "$"

				_r.where.push({ cond: _p + "atch", args: [ (isDef(_a.value) ? _a.value : _a.column), _re ] })
				break
			case "NOT LIKE" : 
				_p = isOr ? "orNotM" : "notM"
				var _re = "^" + _b.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[%_]|\\[[^]]*\\]|[^%_[]+/g, function(match) {
					if (match === "%") {
						return ".*"
					}
					if (match === "_") {
						return "."
					}
					if (match.startsWith("[") && match.endsWith("]")) {
						return match
					}
					return match
				}) + "$"

				_r.where.push({ cond: _p + "atch", args: [ (isDef(_a.value) ? _a.value : _a.column), _re ] })
				break

			case "AND": _begin(op, false); _process(_a, false, isNot); _process(_b, false, isNot); _end(); break
			case "OR" : _begin(op, true); _process(_a, false, isNot); _process(_b, true, isNot); _end(); break
  
			case "IS"     : _p = isOr ? (isNot ? "orNotE" : "orE") : (isNot ? "notE" : "e"); _r.where.push({ cond: _p + 'quals', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
			case "IS NOT" : _p = isOr ? (isNot ? "orE" : "orNotE") : (isNot ? "e" : "notE"); _r.where.push({ cond: _p + 'quals', args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ]}); break
			case "REGEXP" : _p = isOr ? (isNot ? "orNotM" : "orM") : (isNot ? "notM" : "m"); _r.where.push({ cond: _p + "atch", args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value ] }); break
			case "BETWEEN": _p = isOr ? (isNot ? "orNotB" : "orB") : (isNot ? "notB" : "b"); _r.where.push({ cond: _p + "etweenEquals", args: [ (isDef(_a.value) ? _a.value : _a.column), _b.value[0].value, _b.value[1].value ] }); break

			case "IN":
				_p = isOr ? (isNot ? "orNotM" : "orM") : (isNot ? "notM" : "m")
				var _vs = "^(" + _b.value.map(r => r.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join("|") + ")$"
				_r.where.push({ cond: _p + "atch", args: [ (isDef(_a.value) ? _a.value : _a.column), _vs ] });
				break
			}
		  }
  
		  var _process = (op, isOr, isNot) => {
			switch(op.type) {
			case "binary_expr": 
				_operator(op, isOr, isNot)
				break
			case "function"   : _operator(op.args.value[0], isOr, true); break;
			}
		  }
		  
		  _process(_ast.where)
		}
		// order by
		if (isArray(_ast.orderby)) {
		  var _args = []
		  _ast.orderby.forEach(k => {
			if (k.expr.type == "column_ref") {
			  if (k.type == "DESC") {
				_args.push("-" + (isDef(k.expr.value) ? k.expr.value : k.expr.column))
			  } else {
				_args.push((isDef(k.expr.value) ? k.expr.value : k.expr.column))
			  }
			}
		  })
		  _r.transform.push({ func: "sort", args: _args })
		}
		// limit
		if (isMap(_ast.limit)) {
		  if (isArray(_ast.limit.value)) {
			if (_ast.limit.value[0].type == "number") _r.transform.push({ func: "limit", args: [ _ast.limit.value[0].value ] })
		  }
		}
	  }
	}
  
	return _r
}
 
/**
 * <odoc>
 * <key>$llm(aModel, aEmbeddingConfig) : $llm</key>
 * Shortcut for $gpt on the owrap.AI library.
 * </odoc>
 */
const $llm = function(aModel, aEmbeddingConfig) {
        if (global.$gpt) return $gpt(aModel, aEmbeddingConfig)
        ow.loadAI()
        return $gpt(aModel, aEmbeddingConfig)
}

/**
 * <odoc format="markdown">
 * <key>$sql(aObject, aSQL, aMethod) : Array</key>
 * <![CDATA[
 * Given an `aObject` (map or array) will try to execute `aSQL` (SQL expression) and return the corresponding results.
 * Optionally you can provide `aMethod` to be used (e.g. "auto" (default) or "nlinq" or "h2"). "nlinq" it's the fastest but doesn't
 * support aggregations or multi-field combinations; "h2" is the more complete but will require a lot more resources, it's slower.
 *
 * NOTE: In "h2" you can use the table _TMP for your queries.
 * ]]>
 * </odoc>
 */
const $sql = function(aObj, aSQL, aMethod) {
	var _sql, chain = false
	
	if (isUnDef(aObj) || (isDef(aObj) && isUnDef(aSQL))) chain = true
	if (isDef(aSQL)) aSQL = aSQL.trim()

	// Determine method ot use
	if (chain) aMethod = "h2"
	if (isUnDef(aMethod)) {
		if (__flags.SQL_QUERY_METHOD == "auto") {
			_sql = af.fromSQL(aSQL)
			if (isDef(_sql) && isArray(_sql.ast) && _sql.ast.length > 0) {
				if (_sql.ast[0].groupby != null ||
					aSQL.match(/FROM +_TMP(,|$| )/i) ||
					$from(_sql.ast[0].columns)
					.notEquals("expr.type", "column_ref")
					.notEquals("expr.type", "double_quote_string")
					.any() ||
					Object.keys(searchValues(_sql.ast[0], "function"))
					.filter(r => r.endsWith(".type"))
					.length > 0) {
						aMethod = "h2"
				}
			}
		} else {
			aMethod = __flags.SQL_QUERY_METHOD
		}
	}

	if (aMethod != "h2") {
		if (isUnDef(_sql)) _sql = af.fromSQL(aSQL)
		var _r = af.fromSQL2NLinq(aSQL, _sql)
		return $from(isDef(_r.from) ? $$(aObj).get(_r.from) : aObj).query(_r)
	} else {
		let db, tf, defs = {}
		ow.loadObj()

		let createDB = () => {
			if (isMap(aObj) && isDef(aObj.db)) {
				db = aObj.db
			} else {
				var _n = nowNano()
				if (__flags.SQL_QUERY_H2_INMEM) {
					db = createDBInMem("t" + _n)
				} else {
					tf = io.createTempFile("openaf_query")
					db = new DB("jdbc:h2:" + tf, "sa", "sa")
				}
			}
			db.convertDates(true)
		}

		let __objGetSamples = aObj => {
			var r = new Set()
			if (isArray(aObj)) {
				if (aObj.length > 0) {
					var s = Math.min(__flags.SQL_QUERY_COLS_DETECT_SAMPLE, aObj.length)
					for(var i = 0; i < s; i++) {
						r.add(aObj[Math.floor(Math.random() * aObj.length)])
					}
				}
			}
			return Array.from(r)
		}

		let __sql = {
			close: () => {
				db.close()
				if (isDef(tf)) io.rm(tf)
			},
			getTableDef: (aTable) => {
				aTable = _$(aTable, "aTable").isString().default("_TMP")
				return defs[aTable]
			},
			streamTable: (aTable, aStreamReadFn, aErrFn, aBufferSize, aFieldOveride) => {
				aTable = _$(aTable, "aTable").isString().default("_TMP")
				aStreamReadFn = _$(aStreamReadFn, "aStreamReadFn").isFunction().$_()
				aBufferSize = _$(aBufferSize, "aBufferSize").isNumber().default(__flags.IO.bufferSize)
				aErrFn = _$(aErrFn, "aErrFn").isFunction().default(logErr)

				var dumpFn = arrData => {
					try {
						ow.obj.fromArray2DB(arrData, db, aTable, __, true, (_e, sql, value) => printErr("Error while dumping data for sql query: " + _e))
					} catch(e) {
						db.rollback()
						aErrFn("Error while dumping data: " + e)
					}
				}

				var c = 0, _bufData = []
				do {
					var _d = aStreamReadFn()
					if (isUnDef(defs[aTable]) && isMap(_d)) {
						// Create the table
						defs[aTable] = ow.obj.fromObj2DBTableCreate(aTable, _d, aFieldOveride, true)
						try {
							db.u(defs[aTable])
							db.commit()
						} catch(e) {
							db.rollback()
							aErrFn("Error while creating table: " + e)
						}
					}
					// Buffer data
					_bufData.push(_d)
					c++

					// Dump data if necessary (buffer size)
					if (c % aBufferSize == 0) {
						dumpFn(_bufData)
						_bufData = []
					}
				} while(isDef(_d))

				// Dump remaining data
				if (_bufData.length > 0) {
					dumpFn(_bufData)
					_bufData = []
				}
				
				return __sql
			},
			table: (aTable, _obj, aFieldOveride) => {
				aTable = _$(aTable, "aTable").isString().default("_TMP")
				
				// Convert map to array
				if (isUnDef(_obj)) _obj = [{}]
				if (isMap(_obj)) _obj = $from(_obj).select()
				if (isArray(_obj)) {
					if (_obj.length != 0) {
						try {
							defs[aTable] = ow.obj.fromObj2DBTableCreate(aTable, __objGetSamples(_obj), aFieldOveride, true)
							db.u(defs[aTable])
							ow.obj.fromArray2DB(_obj, db, aTable, __, true, (_e, sql, value) => printErr("Error while dumping data for sql query: " + _e))
							db.commit()
						} catch(e) {
							db.rollback()
							throw e
						}
					}
				}

				return __sql
			},
			query: (_sql, dontClose) => {
				dontClose = _$(dontClose, "dontClose").isBoolean().default(true)

				// Remove from of aSQL			
				if (!chain && !_sql.match(/FROM _TMP(,|$| )/i)) 
					_sql = _sql.trim().replace(/(FROM .+?)?( +GROUP| +LIMIT| +ORDER| +WHERE|$)/i, " FROM _TMP$2")

				// Execute the query
				var _r
				try {
					_r = db.q(_sql)
				} catch(e) {
					throw e
				} finally {
					if (!dontClose) {
						__sql.close()
					}
				}

				if (isDef(_r) && isDef(_r.results)) {
					traverse(_r.results, (aK, aV, aP, aO) => {
						if (aV == "TRUE" || aV == "FALSE") aO[aK] = toBoolean(aV)
					})
					return _r.results
				} else {
					return __
				}
			},
			closeQuery: (_sql) => __sql.query(_sql, false)
		}

		createDB()
		if (isDef(aObj))
			return __sql.table("_TMP", aObj).closeQuery(aSQL)
		else
			return __sql
	}
}

/**
 * <odoc>
 * <key>af.fromXML2Obj(xml, ignored, aPrefix, reverseIgnored) : Object</key>
 * Tries to convert a XML object into a javascript object. Tag attributes will be ignored unless the corresponding tag name is included
 * on the ignored array and attributes will be added to the corresponding map with a prefix "_" (or aPrefix).
 * Optionally if reverseIgnored = true the ignored array will be used to not include the tag name in the ignored array.
 * </odoc>
 */
AF.prototype.fromXML2Obj = function (xml, ignored, aPrefix, reverseIgnored) {
	ignored = _$(ignored).isArray().default(__);
	aPrefix = _$(aPrefix).isString().default("_");
	reverseIgnored = _$(reverseIgnored).isBoolean().default(false)

	if (typeof xml != "xml") {
		if (isString(xml)) {
			xml = xml.replace(/^<\?xml[^?]*\?>/, "");
			xml = new XMLList("<xml>" + xml + "</xml>");
		} else {
			throw "Please provide a string or a XML object.";
		}
	}

	var r, children = xml.children(), attributes = xml.attributes(), length = children.length();
	if (length == 0) {
		r = xml.toString();
	} else if (length == 1 && isNull(children[0].localName())) {
		var text = String(children[0].toString())
		if (text) {
			r = text;
		}
	}
	if (r == __) {
		r = {};
		for (var ichild in children) {
			var child = children[ichild];
			var name
			if (!isNull(child.localName())) {
				name = String(child.localName())
				var json = af.fromXML2Obj(child, ignored, aPrefix, reverseIgnored)
				var value = r[name];
				if (isDef(value)) {
					if (isString(value)) {
						r[name] = [value]
						r[name].push(json);
					} else {
						if (!isArray(value)) {
							value = [ value ];
							r[name] = value;
						}
						value.push(json);
					}
				} else {
					r[name] = json;
				}
			}
		}
	}
	if (attributes.length()) {
		var a = {}, c = 0;
		for (var iattribute in attributes) {
			var attribute = attributes[iattribute]
			var name = String(attribute.localName())
			var _go = ignored && ignored.indexOf(name) == -1
			if ((!reverseIgnored && _go) || (reverseIgnored && !_go)) {
				a[aPrefix + name] = attribute.toString()
				c++
			}
		}
		if (c > 0) {
			if (isMap(r)) a = merge(a, r); else (isString(r) && r.length > 0 ? a[aPrefix] = r : __);
			return a;
		}
	}

	return r;
};

/**
 * <odoc>
 * <key>af.fromObj2XML(aMap, sanitize, aAttrKey) : String</key>
 * Tries to convert aMap into a similiar XML strucuture returned as string.
 * Note that no validation of XML strucuture is performed. 
 * If aAttrKey string is defined it will be used to prefix attributes (from af.fromXML2Obj).
 * Tips: ensure each map is under a map key.
 * </odoc>
 */
AF.prototype.fromObj2XML = function (obj, sanitize, aAttrKey, aPrefix, aSuffix) {
	aPrefix = _$(aPrefix).isString().default("")
	aSuffix = _$(aSuffix).isString().default("")
	if (sanitize) {
		obj = clone(obj)
		traverse(obj, (aK, aV, aP, aO) => {
			if (isJavaObject(aV)) aO[aK] = String(aV)
		})
	}
	var keys
	if (isString(aAttrKey)) {
		keys = Object.keys(obj).sort((a, b) => {
			if (a === "_") return 1
			if (b === "_") return -1
			return 0
		})
	} else {
		keys = Object.keys(obj)
	}
	var xml = aPrefix;
	for (var i = 0; i <= keys.length - 1; i++) {
		var prop = keys[i]
		if (obj[prop] instanceof Array) {
			for (var array in obj[prop]) {
				xml += af.fromObj2XML(new Object(obj[prop][array]), sanitize, aAttrKey, "<" + prop + ">", "</" + prop + ">")
			}
		} else if (isDate(obj[prop])) {
			xml += "<" + prop + ">" + obj[prop].toISOString() + "</" + prop + ">"
		} else if (typeof obj[prop] == "object") {
			xml += af.fromObj2XML(new Object(obj[prop]), sanitize, aAttrKey, "<" + prop + ">", "</" + prop + ">")
		} else {
			if (isString(aAttrKey) && prop.startsWith("_")) {
				if (prop == "_") {
					xml += obj[prop]
				} else {
					xml = xml.replace(/>$/, ` ${prop.substring(1)}="${obj[prop]}">`)
				}
			} else {
				xml += "<" + prop + ">" + obj[prop] + "</" + prop + ">"
			}
		}
	}
	xml += aSuffix
	xml = xml.replace(/<\/?[0-9]{1,}>/g, '');
	return xml;
};

/**
 * <odoc>
 * <key>AF.encryptText()</key>
 * Interactevly asks to enter a text and then uses af.encrypt to print to stdout the result.
 * </odoc>
 */
AF.prototype.encryptText = function() { plugin("Console"); print("Encrypted text: " + af.encrypt((new Console()).readLinePrompt("Enter text: ", "*"))); };

/**
 * <odoc>
 * <key>AF.endOpenAFAndStart(aCommandLineArray, noStop, redirectOutput)</key>
 * Calls endOpenAFAndStart to start a detached process and then end the current OpenAF execution.
 * noStop=true can be used to avoid exiting the current OpenAF process.
 * If redirectOutput is true (default), output is redirected to /dev/null on Unix (on Windows output is always visible).
 * Set redirectOutput to false to keep the output visible.
 * </odoc>
 */
AF.prototype.endOpenAFAndStart = function(aCommandLineArray, noStop, redirectOutput) {
	return endOpenAFAndStart(aCommandLineArray, noStop, redirectOutput)
}

/**
 * <odoc>
 * <key>AF.endOpenAFAndStartOpenAF(aCommandLineArray, preCommandLineArray, noStop, redirectOutput)</key>
 * Calls endOpenAFAndStartOpenAF to detach and start another OpenAF with current arguments plus extras.
 * If redirectOutput is true (default), output is redirected to /dev/null on Unix (on Windows output is always visible).
 * Set redirectOutput to false to keep the output visible.
 * </odoc>
 */
/*AF.prototype.endOpenAFAndStartOpenAF = function(aCommandLineArray, preLineArray, noStop, redirectOutput) {
	return endOpenAFAndStartOpenAF(aCommandLineArray, preLineArray, noStop, redirectOutput)
}*/

/**
 * <odoc>
 * <key>AF.protectSystemExit(shouldProtect, aMessage)</key>
 * Protects the current execution against a exit instruction if shouldProtect = true (otherwise it will unprotect). If protected
 * a security exception with aMessage (string) followed by the exit status will be thrown or the result of calling function aMessage
 * with the exit status as a parameter.
 * </odoc>
 */
AF.prototype.protectSystemExit = function(shouldProtect, aMessage) {
	if(shouldProtect) {
		var fn;
		if (isDef(aMessage) && isString(aMessage)) {
			fn = function(status) { return aMessage + status; };
		} else {
			if (isDef(aMessage) && isFunction(aMessage)) {
				fn = aMessage;
			} else {
				fn = function(status) { return "Ignoring exit with status: " + status; }; 
			}
		}
		java.lang.System.setSecurityManager(new JavaAdapter(java.lang.SecurityManager, { checkExit: (status) => { throw fn(status); }, checkPermission: (perm) => { }}));
	} else {
		java.lang.System.setSecurityManager(new JavaAdapter(java.lang.SecurityManager, { checkExit: (status) => { }, checkPermission: (perm) => { }}));
	}
};
/**
 * <odoc>
 * <key>io.pipeLn(aFunc)</key>
 * Starts a wait on stdin calling aFunc everytime a line is sent to stdin. The wait cycle breaks
 * when aFunc returns true.
 * </odoc>
 */
IO.prototype.pipeLn = function(aFunc) {
	var is = new java.io.InputStreamReader(java.lang.System.in)
	var br = new java.io.BufferedReader(is)

	var cont = true
	while(cont) {
		var line = br.readLine()
		if (line != null) cont = !aFunc(line); else cont = false
	}
}
/**
 * <odoc>
 * <key>io.pipeCh(aFunc)</key>
 * Starts a wait on stdin calling aFunc everytime a character is sent to stdin. The wait cycle breaks
 * when aFunc returns true.
 * </odoc>
 */
IO.prototype.pipeCh = function(aFunc) {
	var br = new java.io.BufferedReader(new java.io.InputStreamReader(java.lang.System.in))
  
	var cont = true
	while(cont) {
	  var c = br.read()
	  if (c != null) cont = !aFunc(c); else cont = false
	}
}
/**
 * <odoc>
 * <key>io.readFileBytesRO(aFile) : ByteArray</key>
 * Tries to read aFile in read-only mode (even if being used by another process) and returns the corresponding byte array.
 * </odoc>
 */
IO.prototype.readFileBytesRO = function(aFile) {
	var buffer = newJavaArray(java.lang.Byte.TYPE, io.fileInfo(aFile).size)
	var fc = java.nio.channels.FileChannel.open((new java.io.File(aFile)).toPath(), java.nio.file.StandardOpenOption.READ)
	var dst = java.nio.ByteBuffer.wrap(buffer)
	fc.read(dst)
	fc.close()
	return buffer
}
/**
 * <odoc>
 * <key>io.readFileTARBytes(aTARFile, aFilePath, isGzip) : ByteArray</key>
 * Given aTARFile (or stream) will try to retrieve aFilePath and return the corresponding byte array. If aTARFile is a stream
 * you should specify with isGzip = true/false if it has been "gzipped".
 * </odoc>
 */
IO.prototype.readFileTARBytes = function(aTARFile, aFilePath, isGzip) {
	var br
	io.readFileTAR2Stream(aTARFile, isGzip, _is => {
		if (_is != "null") {
			var _e = _is.getNextTarEntry()
			while(_e != null && _e.getName() != aFilePath) {
				_e = _is.getNextTarEntry()	
			}
			if (_e != null && _e.getName() == aFilePath) {
				br = Packages.org.apache.commons.io.IOUtils.toByteArray(_is)
			}
		}
	})
	return br
}
/**
 * <odoc>
 * <key>io.readFileTARStream(aTARFile, aFilePath, isGzip, aFunc)</key>
 * Given aTARFile (or stream) will try to retrieve aFilePath and call aFunc(tion) with the corresponding Java input stream. If aTARFile is a stream
 * you should specify with isGzip = true/false if it has been "gzipped".
 * </odoc>
 */
IO.prototype.readFileTARStream = function(aTARFile, aFilePath, isGzip, aFunc) {
	io.readFileTAR2Stream(aTARFile, isGzip, _is => {
		if (_is != "null") {
			var _e = _is.getNextTarEntry()
			while(_e != null && _e.getName() != aFilePath) {
				_e = _is.getNextTarEntry()	
			}
			if (_e != null && _e.getName() == aFilePath) {
				aFunc(_is)
			}
		}
	})
}
/**
 * <odoc>
 * <key>io.readFileTAR2Stream(aTARfile, isGzip, aFunc)</key>
 * Given aTARFile (or stream) will call aFunc(tion) with the corresponding Java TAR input stream. If aTARFile is a stream
 * you should specify with isGzip = true/false if it has been "gzipped". Note: for direct usage use io.readFileTARStream
 * </odoc>
 */
IO.prototype.readFileTAR2Stream = function(aTARfile, isGzip, aFunc) {
	isGzip = _$(isGzip, "isGzip").isBoolean().default(false)
	aFunc  = _$(aFunc, "aFunc").isFunction().$_()

	var isJ, isGZ
	if (isJavaObject(aTARfile)) {
		isJ = true
	} else {
		isJ = false
		isGZ = isGzip || (aTARfile.endsWith(".tar.gz") || aTARfile.endsWith(".tgz"))
	}

	var iss
	if (!isJ) {
		if (isGZ) 
			iss = io.readFileGzipStream(aTARfile)
		else
			iss = io.readFileStream(aTARfile)
	} else {
		if (isGZ)
			iss = java.util.zip.GZIPInputStream(aTARfile)
		else
			iss = aTARfile
	}
	var _is = Packages.org.apache.commons.compress.archivers.tar.TarArchiveInputStream(iss)

	aFunc(_is)

	_is.close()
	iss.close()
}
/**
 * <odoc>
 * <key>io.writeFileTAR4Stream(aTARfile, isGzip, aFunc)</key>
 * Given aTARfile (or output stream (with isGzip = true/false)) will call aFunc with the Java TAR output stream.
 * Note: for direct usage use io.writeFileTARStream
 * </odoc>
 */
IO.prototype.writeFileTAR4Stream = function(aTARfile, isGzip, aFunc) {
	isGzip = _$(isGzip, "isGzip").isBoolean().default(false)
	aFunc  = _$(aFunc, "aFunc").isFunction().$_()

	var isJ, isGZ
	if (isJavaObject(aTARfile)) {
		isJ = true
	} else {
		isJ = false
		isGZ = isGzip || (aTARfile.endsWith(".tar.gz") || aTARfile.endsWith(".tgz"))
	}

	var oss
	if (!isJ) {
		if (isGZ) 
			oss = io.writeFileGzipStream(aTARfile)
		else
			oss = io.writeFileStream(aTARfile)
	} else {
		if (isGZ)
			oss = java.util.zip.GZIPOutputStream(aTARfile)
		else
			oss = aTARfile
	}
	var _os = Packages.org.apache.commons.compress.archivers.tar.TarArchiveOutputStream(oss)
	_os.setLongFileMode(Packages.org.apache.commons.compress.archivers.tar.TarArchiveOutputStream.LONGFILE_GNU)

	aFunc(_os)

	Packages.org.apache.commons.io.IOUtils.closeQuietly(oss)
	Packages.org.apache.commons.io.IOUtils.closeQuietly(_os)
}
/**
 * <odoc>
 * <key>io.writeFileTARBytes(aTARfile, aFilePath, isGzip, aArrayBytes)</key>
 * Given aTARfile (or output stream (with isGzip = true/false)) will write aArrayBytes into aFilePath in the TAR file/stream.
 * Note: for multiple files use io.writeFileTARStream
 * </odoc>
 */
IO.prototype.writeFileTARBytes = function(aTARFile, aFilePath, isGzip, aArrayBytes) {
	io.writeFileTARStream(aTARFile, isGzip, aFn => {
		aFn(aFilePath, af.fromBytes2InputStream(aArrayBytes))
	})
}
/**
 * <odoc>
 * <key>io.writeFileTARStream(aTARfile, isGzip, aFunc, aDefaultMap)</key>
 * Given aTARfile (or output stream (with isGzip = true/false)) will call aFunc(tion) providing, as argument, a writer function
 * with three arguments: aFilePath, a Java input stream for the contents and the modification date for the target file. 
 * Optionally aDefaultDate can be provided to be used whenever a date is not provided or for folders.
 * </odoc>
 */
IO.prototype.writeFileTARStream = function(aTARFile, isGzip, aFunc, aDefaultMap) {
	aDefaultMap = _$(aDefaultMap, "aDefaultMap").isMap().default({ lastModified: new Date() })

	io.writeFileTAR4Stream(aTARFile, isGzip, _os => {
		if (_os != "null") {
			aFunc((aFilePath, aStream, aInfoMap) => {
				aInfoMap = _$(aInfoMap, "aInfoMap").isMap().default(aDefaultMap)
				if (isNumber(aInfoMap.lastModified)) aInfoMap.lastModified = new Date(aInfoMap.lastModified)

				var f = new java.io.File(aFilePath)
				var _e = _os.createArchiveEntry(f, aFilePath)
				if (isNumber(aInfoMap.size)) _e.setSize(aInfoMap.size); else _e.setSize(aStream.available())
				_e.setModTime(aInfoMap.lastModified)
				if (isNumber(aInfoMap.uid)) _e.setUserId(aInfoMap.uid)
				if (isNumber(aInfoMap.gid)) _e.setGroupId(aInfoMap.gid)
				if (isNumber(aInfoMap.mode)) _e.setMode(aInfoMap.mode)
				_os.putArchiveEntry(_e)
				Packages.org.apache.commons.io.IOUtils.copyLarge(aStream, _os)
				_os.closeArchiveEntry()
			})
		}
	})
}
/**
 * <odoc>
 * <key>io.listFilesTAR(aTARfile, isGzip) : Array</key>
 * Given aTARfile (or output stream (with isGzip = true/false)) will return an array with the TAR file entries. Each entry will
 * have: isDirectory (boolean), isFile (boolean), canonicalPath (string), filepath (string), filename (string), size (number),
 * lastModified (date), groupId (string), group (string), userId (string) and user (string). 
 * </odoc> 
 */
IO.prototype.listFilesTAR = function(aTARfile, isGzip) {
	var files = new Set()
	var m2l = mode => (mode & 0o400 ? 'r' : '-') + (mode & 0o200 ? 'w' : '-') + (mode & 0o100 ? 'x' : '-') + (mode & 0o040 ? 'r' : '-') + (mode & 0o020 ? 'w' : '-') + (mode & 0o010 ? 'x' : '-') + (mode & 0o004 ? 'r' : '-') + (mode & 0o002 ? 'w' : '-') + (mode & 0o001 ? 'x' : '-')
	
	io.readFileTAR2Stream(aTARfile, isGzip, _is => {
		if (_is != "null") {
			var _e = _is.getNextEntry()
			while(_e != null) {
				files.add({
					isDirectory  : _e.isDirectory(),
					isFile       : _e.isFile(),
					isLink       : _e.isLink(),
					isSymLink    : _e.isSymbolicLink(),
					canonicalPath: String(_e.getName()),
					filepath     : String(_e.getName()),
					filename     : String(_e.getName()).substring(String(_e.getName()).lastIndexOf("/")+1),
					size         : Number(_e.getSize()),
					lastModified : (_e.getLastModifiedDate() == null ? __ : new Date(_e.getLastModifiedDate().getTime())),
					groupId      : Number(_e.getGroupId()),
					group        : String(_e.getGroupName()),
					userId       : Number(_e.getUserId()),
					user         : String(_e.getUserName()),
					mode         : Number(_e.getMode()),
					permissions  : m2l(Number(_e.getMode())),
					linkName	 : String(_e.getLinkName())
				})
				_e = _is.getNextTarEntry()
			}
		}
	})

	return Array.from(files)
}
/**
 * <odoc>
 * <key>io.readFileYAML(aYAMLFile) : Object</key>
 * Tries to read aYAMLFile into a javascript object. 
 * </odoc>
 */
IO.prototype.readFileYAML = function(aYAMLFile, unsafe) { 
	var r = io.readFileString(aYAMLFile); 
	if (__flags.YAML.unsafe && !unsafe) {
		r = r.replace(/(\!\!js\/eval .+)/g, "\"$1\"");
	}
	return af.fromYAML(r, unsafe); 
}
/**
 * <odoc>
 * <key>io.readFileJSON(aJSONFile) : Object</key>
 * Tries to read aJSONFile into a javascript object. 
 * </odoc>
 */
IO.prototype.readFileJSON = function(aJSONFile, unsafe) { 
	return jsonParse(io.readFileString(aJSONFile), true, unsafe); 
}
/**
 * <odoc>
 * <key>io.writeFileYAML(aYAMLFile, aObj, multidoc)</key>
 * Tries to write a javascript aObj into a aYAMLFile. If multiDoc = true and aJson is an array the output will be multi-document.
 * </odoc>
 */
IO.prototype.writeFileYAML = function(aYAMLFile, aObj, multidoc) { return io.writeFileString(aYAMLFile, af.toYAML(aObj, multidoc)); };
/**
 * <odoc>
 * <key>io.writeFileJSON(aJSONFile, aObj, aSpace)</key>
 * Tries to write a javascript aObj into a aJSONFile with an optional aSpace.
 * </odoc>
 */
IO.prototype.writeFileJSON = function(aJSONFile, aObj, aSpace) { return io.writeFileString(aJSONFile, stringify(aObj, __, aSpace)) };

/**
 * <odoc>
 * <key>io.writeLineNDJSON(aNDJSONFile, aObj, aEncode)</key>
 * Writes aObj into a single line on aNDJSONFile (newline delimited JSON) (or an output stream). Optionally you can provide
 * an encoding (only is a string filename is provided)
 * </odoc>
 */
IO.prototype.writeLineNDJSON = function(aNDJSONFile, aObj, aEncode) {
	if (!isJavaObject(aNDJSONFile)) {
		io.writeFileString(aNDJSONFile, stringify(aObj, __, "")+__separator, aEncode, true)
	} else {
		ioStreamWrite(aNDJSONFile, stringify(aObj, __, "")+__separator)
	}
};

/**
 * <odoc>
 * <key>io.readLinesNDJSON(aNDJSONFile, aFuncCallback, aErrorCallback, anEncoding)</key>
 * Opens aNDJSONFile (a newline delimited JSON) (a filename or an input stream) as a stream call aFuncCallback with each parse JSON. If
 * aFuncCallback returns true the cycle will be interrupted. For any parse error it calls the aErrorCallback 
 * with each exception.
 * </odoc>
 */
IO.prototype.readLinesNDJSON = function(aNDJSONFile, aFuncCallback, aErrorCallback, anEncoding) {
	var rfs
	if (!isJavaObject(aNDJSONFile)) {
		rfs = io.readFileStream(aNDJSONFile)
	} else {
		rfs = aNDJSONFile
	}
	ioStreamReadLines(rfs, (line) => {
		try {
			return aFuncCallback(jsonParse(line, true));
		} catch(e) {
			aErrorCallback(e);
		}
	}, __, __, anEncoding)
};

/**
 * <odoc>
 * <key>io.readJSONArray(source, callback, encoding, raw) : Number</key>
 * Reads a top-level JSON array from a filename or a Java input stream, retaining only one element at a time.
 * Calls callback(value, zeroBasedIndex) for each element. Return true to stop early.
 * Encoding defaults to UTF-8. With raw=true the callback receives each element as JSON text instead.
 * Returns the number of delivered elements. Non-array roots, malformed JSON and trailing content throw.
 * Filename streams are closed even on errors; caller-provided streams remain owned by the caller.
 * </odoc>
 */
IO.prototype.readJSONArray = function(source, callback, encoding, raw) {
    var owned = Object.prototype.toString.call(source) == "[object String]"
    var stream = owned ? io.readFileStream(source) : source
    var count = 0
    try {
        var reader = new java.io.InputStreamReader(stream, encoding || "UTF-8")
        var json = new Packages.com.google.gson.stream.JsonReader(reader)
        json.setLenient(false)
        json.beginArray()
        while (json.hasNext()) {
            var text = String(Packages.com.google.gson.internal.Streams.parse(json).toString())
            if (callback(raw === true ? text : jsonParse(text), count++) === true) return count
        }
        json.endArray()
        if (String(json.peek()) != "END_DOCUMENT") throw "Unexpected content after JSON array"
        return count
    } finally {
        if (owned) stream.close()
    }
}

/**
 * <odoc format="markdown">
 * <key>io.readStreamJSON(aJSONFile, aValFunc) : Map</key>
 * <![CDATA[
 * Reads a JSON file (`aJSONFile`) without loading all structures to memory (useful to handling large JSON files).
 * The `aValFunc` receives a single string argument with the current JSON path being processed (for example $.log.entries[123].request),
 * where "$" is the root of the JSON document. When `aValFunc` returns true the current JSON structure is recorded in memory.
 * If `aValFunc` is not defined it will return true for all paths. Returns the JSON structure recorded in memory.
 *
 * Example:
 *
 * ```javascript
 * var amap = io.readStreamJSON("someFile.har",
 *                              path => (/^\$\.log\.entries\[\d+\]\.request/).test(path))
 * ```
 * ]]>
 * </odoc>
 */
IO.prototype.readStreamJSON = function(aJSONFile, aValFunc) {
	_$(aJSONFile, "aJSONFile").isString().$_()
	aValFunc = _$(aValFunc, "aValFunc").isFunction().default(() => true)

	var is = java.io.FileReader(aJSONFile)
	var jr = Packages.com.google.gson.stream.JsonReader(is)
	jr.setLenient(true)
	
	try {
		var pending = 0, nam, res = new Set()

		do {
			var val = __, hasVal = false, path = String(jr.getPath())
			var next = String(jr.peek().toString())

			switch(next) {
			case "BEGIN_OBJECT": jr.beginObject(); pending++; break
			case "BEGIN_ARRAY" : jr.beginArray();  pending++; break
			case "END_OBJECT"  : jr.endObject();   pending--; break
			case "END_ARRAY"   : jr.endArray();    pending--; break
			case "STRING"      : hasVal = true; val = String(jr.nextString())   ; break
			case "BOOLEAN"     : hasVal = true; val = Boolean(jr.nextBoolean()) ; break
			case "DOUBLE"      : hasVal = true; val = Number(jr.nextDouble())   ; break
			case "NUMBER"      : hasVal = true; val = Number(jr.nextDouble())   ; break
			case "INT"         : hasVal = true; val = Number(jr.nextInt())      ; break
			case "LONG"        : hasVal = true; val = Number(jr.nextLong())     ; break
			case "NULL"        : hasVal = true; val = jr.nextNull()             ; break
			case "NAME"        : nam = String(jr.nextName()); break
			case "END_DOCUMENT": pending = 0; break
			default            : if (!jr.hasNext()) pending = 0
			}
		
			if (hasVal && aValFunc(path) > 0) {
				res.add({ k: path, v: val })
			}
		} while(pending > 0)
	} catch(e) {
		throw e
	} finally {
		jr.close()
		is.close()
	}

	var tmp = Array.from(res)
	var result = {}
	tmp.forEach(r => $$(result).set(r.k.substring(2), r.v))
	
	return result
}

/**
 * <odoc>
 * <key>io.scanJSON(aFile, aVisitor, aOptions) : Map</key>
 * Visits UTF-8 JSON without materializing values. Events have phase (value/end), path (an array
 * of literal keys/indices), type, start and, on end, end (exclusive byte offsets) and size for
 * traversed containers. Return "skip" on a value to skip its children, or "stop" to stop.
 * Options: cancel (function), progress (function receiving byte offset), maxNodes.
 * A stopped scan does not validate the unread suffix. The file and parser are always closed.
 * </odoc>
 */
IO.prototype.scanJSON = function(aFile, aVisitor, aOptions) {
  _$(aFile, "aFile").isString().$_()
  _$(aVisitor, "aVisitor").isFunction().$_()
  var opts = aOptions || {}, parser
  var ranges = new java.io.RandomAccessFile(aFile, "r"), stack = [], nodes = 0, roots = 0, stopped = false
  var offset = () => Number(parser.currentTokenLocation().getByteOffset())
  var emit = e => { if (aVisitor(e) == "stop") stopped = true; }
  // Jackson leaves strings lazy. Advancing skips their text; trim only the JSON separators.
  var endScalar = end => {
    while (end > 0) {
      ranges.seek(end - 1)
      var c = ranges.read()
      if (c != 32 && c != 9 && c != 10 && c != 13 && c != 44) break
      end--
    }
    return end
  }
  try {
    for (var i = 0; i < Math.min(4, Number(ranges.length())); i++) {
      var byte = ranges.read()
      if (byte == 0 || byte == 254 || byte == 255) throw "io.scanJSON requires UTF-8 JSON"
    }
    parser = new Packages.com.fasterxml.jackson.core.JsonFactory().createParser(new java.io.File(aFile))
    var token = parser.nextToken()
    while (token != null && !stopped) {
      if (nodes % 4096 == 0 && isFunction(opts.cancel) && opts.cancel()) throw "JSON scan cancelled"
      if (isFunction(opts.progress) && nodes % 4096 == 0) opts.progress(offset())
      var name = String(token), parent = stack[stack.length - 1]
      if (name == "FIELD_NAME") {
        parent.key = String(parser.currentName())
        token = parser.nextToken()
        continue
      }
      if (name == "END_OBJECT" || name == "END_ARRAY") {
        var frame = stack.pop()
        emit({phase:"end", path:frame.path, type:frame.type, start:frame.start,
              end:Number(parser.currentLocation().getByteOffset()), size:frame.count})
        token = stopped ? null : parser.nextToken()
        continue
      }
      if (!parent && roots++ > 0) throw "Multiple JSON root values"
      var path = parent ? parent.path.concat([parent.type == "array" ? parent.count : parent.key]) : []
      if (parent) parent.count++
      var type = name == "START_OBJECT" ? "map" : name == "START_ARRAY" ? "array" :
                 name == "VALUE_STRING" ? "string" : name == "VALUE_NULL" ? "null" :
                 name == "VALUE_TRUE" || name == "VALUE_FALSE" ? "boolean" : "number"
      var event = {phase:"value", path:path, type:type, start:offset()}
      if (++nodes > (opts.maxNodes || Infinity)) throw "JSON node limit exceeded"
      var action = aVisitor(event)
      if (action == "stop") { stopped = true; break; }
      if (type == "map" || type == "array") {
        if (action != "skip") {
          stack.push({path:path, type:type, start:event.start, count:0})
          token = parser.nextToken()
          continue
        }
        parser.skipChildren()
        event.end = Number(parser.currentLocation().getByteOffset())
        token = parser.nextToken()
      } else {
        token = parser.nextToken()
        event.end = endScalar(token == null ? Number(ranges.length()) : offset())
      }
      emit({phase:"end", path:event.path, type:event.type, start:event.start, end:event.end})
    }
    if (!stopped && (roots != 1 || stack.length)) throw "Incomplete JSON document"
    return {complete:!stopped, nodes:nodes, bytes:Number(parser.currentLocation().getByteOffset())}
  } finally { try { if (parser) parser.close(); } finally { ranges.close(); } }
}

/**
 * <odoc>
 * <key>io.copyJSONRange(aFile, aStart, anEnd, anOutputStream, aOptions)</key>
 * Copies an exclusive byte range discovered by io.scanJSON using bounded buffers.
 * The output is borrowed and remains open. Input is always closed. Optional cancel/progress functions work as in io.scanJSON.
 * </odoc>
 */
IO.prototype.copyJSONRange = function(aFile, aStart, anEnd, anOutputStream, aOptions) {
  var input = new java.io.RandomAccessFile(aFile, "r"), opts = aOptions || {}, chunks = 0
  try {
    if (aStart < 0 || anEnd < aStart || anEnd > Number(input.length())) throw "Invalid JSON byte range"
    input.seek(aStart)
    var buffer = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 65536), left = anEnd - aStart
    while (left > 0) {
      if (chunks++ % 64 == 0) {
        if (isFunction(opts.cancel) && opts.cancel()) throw "JSON copy cancelled"
        if (isFunction(opts.progress)) opts.progress(anEnd - aStart - left)
      }
      var n = input.read(buffer, 0, Math.min(left, buffer.length))
      if (n < 0) throw "JSON source changed during copy"
      anOutputStream.write(buffer, 0, n)
      left -= n
    }
  } finally { input.close(); }
}

/**
 * <odoc>
 * <key>io.extractJSON(aFile, aPath, anOutputStream, aOptions) : boolean</key>
 * Copies the JSON value at a literal key/index path to a borrowed output stream.
 * An empty path selects the root. Returns false without writing when absent.
 * Uses bounded buffers and preserves original JSON bytes. The source must remain
 * unchanged during extraction. Options cancel/progress/maxNodes apply to scanning;
 * copy progress restarts at zero. Early selection does not validate the unread suffix.
 * </odoc>
 */
IO.prototype.extractJSON = function(aFile, aPath, anOutputStream, aOptions) {
  _$(aPath, "aPath").isArray().$_()
  aPath.forEach(k => {
    if (!isString(k) && !(isNumber(k) && k >= 0 && Math.floor(k) == k)) throw "Invalid JSON path segment"
  })
  var selected
  this.scanJSON(aFile, e => {
    var prefix = e.path.length <= aPath.length && e.path.every((k, i) => k === aPath[i])
    if (e.phase == "value" && (!prefix || e.path.length == aPath.length)) return "skip"
    if (e.phase == "end" && prefix && e.path.length == aPath.length) {
      selected = e
      return "stop"
    }
  }, aOptions)
  if (!selected) return false
  this.copyJSONRange(aFile, selected.start, selected.end, anOutputStream, aOptions)
  return true
}

/**
 * <odoc>
 * <key>askConsole() : Map</key>
 * Opens an independent controlling terminal (including with piped stdin/redirected stdout).
 * Returns console/write/ansi/close for injection into askChoose and ask. Close in finally.
 * Throws if no controlling terminal is available. Does not replace process input or output.
 * </odoc>
 */
const askConsole = () => {
  plugin("Console")
  var con = new Console(true), term = con.getConsoleReader().getTerminal().unwrap()
  return {
    console:con, ansi:con.isAnsiSupported() && String(term.getType()) != "windows",
    write:function(text, newline) { term.writer().print((isDef(text) ? String(text) : "") + (newline === false ? "" : "\n")); term.writer().flush(); },
    close:function() { con.close(); },
    // Raw code reader (-2 on timeout, -1 on EOF); blocking when aTimeoutMs is undefined. Used by askKey.
    read:function(aTimeoutMs) { return isDef(aTimeoutMs) ? Number(term.reader().read(aTimeoutMs)) : Number(term.reader().read()); },
    size:function() { return { width: Number(term.getWidth()), height: Number(term.getHeight()) }; },
    // Runs aFn with the terminal in raw mode, always restoring the previous attributes.
    raw:function(aFn) { var attrs = term.enterRawMode(); try { return aFn(); } finally { term.setAttributes(attrs); } },
    // Switches the alternate screen buffer (and hides/shows the cursor) on or off.
    altScreen:function(on) { term.writer().print(on ? "\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H" : "\x1b[?25h\x1b[?1049l"); term.writer().flush(); }
  }
}

/**
 * <odoc>
 * <key>askKey(aUI, aTimeoutMs, aOptions) : String|Map</key>
 * Reads a single key from aUI (a map returned by askConsole or compatible, providing read(aTimeoutMs) that returns a character code,
 * -2 on timeout and -1 on end of input) and returns a normalized name: "up", "down", "left", "right", "home", "end", "pgup", "pgdn",
 * "delete", "insert", "enter", "tab", "shift-tab", "backspace", "esc", "eof", "ctrl-&lt;letter&gt;", "alt-&lt;char&gt;" or the printable character itself.
 * With aOptions.mouse true, also returns { type: "mouse", button, x, y, release } for SGR mouse reports (1-based cells).
 * Mouse reports are otherwise consumed without returning a key.
 * Returns undefined if aTimeoutMs expires without input. A lone ESC is told apart from escape sequences with a short timeout.
 * </odoc>
 */
const askKey = (aUI, aTimeoutMs, aOptions) => {
  _$(aUI, "aUI").isMap().$_()
  _$(aUI.read, "aUI.read").isFunction().$_()
  var rd = t => Number(aUI.read(t))
  var c = rd(aTimeoutMs)
  if (c == -2) return __
  if (c == -1) return "eof"
  if (c == 27) {
    var n = rd(50)
    if (n < 0) return "esc"
    if (n != 91 && n != 79) return "alt-" + String.fromCharCode(n)
    var param = "", f
    for (var i = 0; i < 32; i++) {
      f = rd(50)
      if (f < 0) return "esc"
      if (f >= 64 && f <= 126) break
      param += String.fromCharCode(f)
    }
    if (n == 91 && param.charAt(0) == "<") {
      var mouse = /^<(\d{1,5});(\d{1,5});(\d{1,5})$/.exec(param)
      if (mouse && (f == 77 || f == 109) && aOptions && aOptions.mouse && Number(mouse[2]) > 0 && Number(mouse[3]) > 0)
        return { type: "mouse", button: Number(mouse[1]), x: Number(mouse[2]), y: Number(mouse[3]), release: f == 109 }
      return __
    }
    // Consume legacy X10 reports too, so coordinates cannot become input text.
    if (n == 91 && f == 77 && param == "") { rd(50); rd(50); rd(50); return __ }
    var p = param.split(";")[0]
    switch(String.fromCharCode(f)) {
    case "A": return "up"
    case "B": return "down"
    case "C": return "right"
    case "D": return "left"
    case "H": return "home"
    case "F": return "end"
    case "Z": return "shift-tab"
    case "~": return ({ "1": "home", "2": "insert", "3": "delete", "4": "end", "5": "pgup", "6": "pgdn", "7": "home", "8": "end" })[p]
    }
    return __
  }
  if (c == 13 || c == 10) return "enter"
  if (c == 9) return "tab"
  if (c == 127 || c == 8) return "backspace"
  if (c >= 1 && c <= 26) return "ctrl-" + String.fromCharCode(96 + c)
  if (c < 32) return __
  var r = String.fromCharCode(c)
  if (c >= 0xD800 && c <= 0xDBFF) { var lo = rd(50); if (lo >= 0) r += String.fromCharCode(lo) }
  return r
}

/**
 * <odoc>
 * <key>io.isBinaryFile(aFile, confirmLimit) : boolean</key>
 * Tries to determine if the provided aFile is a binary or text file by checking the first 1024 chars (limit can be changed using
 * confirmLimit). Returns true if file is believed to be binary. Based on the function isBinaryArray.
 * </odoc>
 */
IO.prototype.isBinaryFile = function(aFile, confirmLimit) {
	var rstream = io.readFileStream(aFile);
	var rcstream = 0;
	var isBin = true;
	confirmLimit = _$(confirmLimit).isNumber().default(1024);

	var v = [];
	while((rstream.available() > 0) && (confirmLimit > 0 && rcstream < confirmLimit)) {
		rcstream++;
		v.push(rstream.read());
	}
	rstream.close();
	isBin = isBinaryArray(v, confirmLimit);
	
	return isBin;
};

/**
 * <odoc format="markdown">
 * <key>io.onDirEvent(aPath, aFn, aFnErr) : Promise</key>
 * <![CDATA[
 * Given `aPath` of a directory will return a promise (`$do`) that, for every create, modify or delete event that happens on `aPath` it will call `aFn` with two parameters: kind and filename.
 * The 'kind' string can be one of four events: ENTRY_CREATE, ENTRY_DELETE, ENTRY_MODIFY, OVERFLOW (meaning events were lost or discarded). The 'filename' represents the filename affected.
 * Optionally `aFnErr` function can be provided to handle any errors and, in case `aPath` no longer exists, `aFnErr` will be called with the string "ENTRY_NA". Example:
 *
 * ```javascript
 * var p = io.onDirEvent("myDir", (kind, filename) => {
 *    log("Event '" + kind + "' on '" + filename + "'");
 * }, e => {
 *    if (isString(e) && e == "ENTRY_NA") logWarn("myDir no longer exists."); else logErr(e);
 * });
 *
 * $doWait(p);
 * ```
 * ]]>
 * </odoc>
 */
IO.prototype.onDirEvent = function(aPath, aFn, aFnErr) {
	_$(aPath, "path").isString().$_();
	_$(aFn, "fn").isFunction().$_();

	if(!io.fileExists(aPath)) throw "'" + aPath + "' doesn't exist.";
	if(!io.fileInfo(aPath).isDirectory) throw "'" + aPath + "' is not a directory.";

	aFnErr = _$(aFnErr, "fnErr").isFunction().default(e => { if (!(isString(e) && e == "ENTRY_NA")) printErr(e); });

	return $do(() => {
		var watcher = java.nio.file.FileSystems.getDefault().newWatchService();
		var path = java.nio.file.Paths.get(aPath);
		path.register(watcher, java.nio.file.StandardWatchEventKinds.ENTRY_CREATE, java.nio.file.StandardWatchEventKinds.ENTRY_DELETE, java.nio.file.StandardWatchEventKinds.ENTRY_MODIFY);
		
		var goOn = true;
		do {
			var key = watcher.take();
			if (!isNull(key)) {
				var events = key.pollEvents();
				for(var eventI in events.toArray()) {
					var event = events.toArray()[eventI];
					aFn(String(event.kind()), String(event.context()));
				}
				if (!key.reset()) goOn = false;
			} else {
				goOn = false;
			}
		} while(goOn);
		
		aFnErr("ENTRY_NA");
	})
	.catch((e) => {
		aFnErr(e);
	});
};

/**
 * <odoc>
 * <key>csv.fromArray2File(anArray, aFile, withHeadersOrStreamFormat) : Number</key>
 * Tries to wirte anArray to aFile. If withHeadersOrStreamFormat is provided, if an array it will 
 * be interpreted as the files of headers otherwise as the new streamFormat object to use.
 * </odoc>
 */
CSV.prototype.fromArray2File = function(anArray, aFile, withHeadersOrStreamFormat) {
	var os = io.writeFileStream(aFile);

	if (anArray.length <= 0) return 0;
	var csv = new CSV();

	if (isDef(withHeadersOrStreamFormat)) {
		if (isArray(withHeadersOrStreamFormat)) {
			csv.setStreamFormat({ withHeaders: withHeadersOrStreamFormat });
		} else {
			if (isMap(withHeadersOrStreamFormat) && isUnDef(withHeadersOrStreamFormat.withHeaders)) withHeadersOrStreamFormat.withHeaders = Object.keys(anArray[0]);
			csv.setStreamFormat(withHeadersOrStreamFormat);
		}
	} else {
		csv.setStreamFormat({ withHeaders: Object.keys(anArray[0]) });
	}
	 
	var c = 0;
	try {
		csv.toStream(os, function() {
			if (c < anArray.length) return anArray[c++];
		});
	} finally {
		os.close();
	}
	return c;
};

/**
 * <odoc>
 * <key>csv.fromFile2Array(aFile, withHeadersOrStreamFormat) : Array</key>
 * Tries to read a CSV file and convert it into an array. If withHeadersOrStreamFormat is provided, if an array it will 
 * be interpreted as the files of headers otherwise as the new streamFormat object to use.
 * </odoc>
 */
CSV.prototype.fromFile2Array = function(aFile, withHeadersOrStreamFormat) {
	var res = [];
	var is = io.readFileStream(aFile);
	var csv = new CSV();

	if (isDef(withHeadersOrStreamFormat)) {
		if (isArray(withHeadersOrStreamFormat)) {
			csv.setStreamFormat({ withHeaders: withHeadersOrStreamFormat });
		} else {
			csv.setStreamFormat(withHeadersOrStreamFormat);
		}
	} else {
		csv.setStreamFormat({ withHeader: true });
	}

	try {
		csv.fromStream(is, function(m) {
			res.push(m);
		});
	} finally {
		is.close();
	}

	return res;
};


/**
 * <odoc>
 * <key>$fnDef4Help(aFnName) : Array</key>
 * Tries to retrieve an array of function argument names for the provided search string aFnName.
 * </odoc>
 */
const $fnDef4Help = (aFnName) => {
	_$(aFnName, "aFnName").isString().$_()
	aFnName = aFnName.replace(/^(global\.|this\.)/, "")

	if (isUnDef(global.__oaf_fnDef_cache)) global.__oaf_fnDef_cache = {}
	if (isDef(__oaf_fnDef_cache[aFnName])) return __oaf_fnDef_cache[aFnName]
	var res = searchHelp(aFnName)

	if (isArray(res) && res.length == 1 && isString(res[0].fullkey)) {
		var _r = res[0].fullkey.replace(/ +/g, "").replace(/.+\((.*)\) *:*.*/, "$1").split(/,/)
		__oaf_fnDef_cache[aFnName] = _r
		return _r
	}
	return []; 
};

/**
 * <odoc format="markdown">
 * <key>$m2a(aDef, aMap) : Array</key>
 * <![CDATA[
 * Tries to convert `aMap` into an array using the `aDef` array of keys for the values order in the output array. Example:
 *
 * ```javascript
 * $m2a(['c', 'b', 'a'], { a: 1, b: 2, c: 3 })    // [ 3, 2, 1 ]
 * ```
 * ]]>
 * </odoc>
 */
const $m2a = (aDef, aMap) => {
	aDef = _$(aDef).isArray().default([]);
	aMap = _$(aMap).isMap().default({});

	var args = [], c = 0;
	for (var ii in aDef) {
		if (isDef(aMap[aDef[ii]])) args[c] = aMap[aDef[ii]];
		c++;
	}
	return args;
}

/**
 * <odoc>
 * <key>sortMapKeys(aMap, moreLevels) : Map</key>
 * Tries to sort the first level map keys returning the rewritten map. 
 * If moreLevels=true it will try to recursively map sub maps.
 * </odoc>
 */
const sortMapKeys = (aMap, moreLevels) => {
	let keys = Object.keys(aMap).sort()
	let result = {}

	for(let i = 0; i < keys.length; i++) {
		let key = keys[i]
		let value = aMap[key]

		if (Array.isArray(value)) {
			result[key] = value.map(item => {
				if (typeof item === 'object' && item !== null && item !== undefined) {
					return sortMapKeys(item, moreLevels)
				} else {
					return item
				}
			})
		} else if (moreLevels && typeof value === 'object' && value !== null && value !== undefined) {
			result[key] = sortMapKeys(value, moreLevels)
		} else {
			result[key] = value
		}
	}

	return result
}

/**
 * <odoc format="markdown">
 * <key>$a4m(anArray, aKey, dontRemove) : Array</key>
 * <![CDATA[
 * Tries to create a map of maps from the provided `anArrays`. Optionally if `aKey` is provided
 * it will be used to create the map keys (otherwise will fallback to "row[number]"). And can also
 * optionally indicate by `dontRemove` = true that `aKey` shouldn't be removed from each map.
 *
 * ```javascript
 * var a = [
 *   { "abc": "123", "xpt": "000", "key": "A1" },
 *   { "abc": "456", "xpt": "001", "key": "A2" },
 *   { "abc": "789", "xpt": "002", "key": "A3" }
 * ]
 *
 * $a4m(a, "key");
 * // {
 * //   "A1": { "abc": "123", "xpt": "000" },
 * //   "A2": { "abc": "456", "xpt": "001" },
 * //   "A3": { "abc": "789", "xpt": "002" }
 * // }
 * ```
 * ]]>
 * </odoc>
 */
const $a4m = (anArray, aKey, dontRemove) => {
	ow.loadObj()
	return ow.obj.fromArray2Obj(anArray, aKey, dontRemove)
}

/**
 * <odoc format="markdown">
 * <key>$m4a(aMap, aKey) : Array</key>
 * <![CDATA[
 * Tries to create an array of maps from the provided `aMap` map of maps. Optionally if `aKey` is provided
 * it will be added to each array map with the map key. Example:
 *
 * ```javascript
 * var a = {
 *    "A1": { "abc": "123", "xpt": "000" },
 *    "A2": { "abc": "456", "xpt": "001" },
 *    "A3": { "abc": "789", "xpt": "002" }
 * }
 *
 * $m4a(a, "key");
 * // [
 * //  { "key": "A1", "abc": "123", "xpt": "000" },
 * //  { "key": "A2", "abc": "456", "xpt": "001" },
 * //  { "key": "A3", "abc": "789", "xpt": "002" }
 * // ]
 * ```
 * ]]>
 * </odoc>
 */
const $m4a = (aMap, aKey) => {
	ow.loadObj()
	return ow.obj.fromObj2Array(aMap, aKey)
}

/**
 * <odoc format="markdown">
 * <key>$a2m(aDef, aArray) : Array</key>
 * <![CDATA[
 * Tries to convert `aArray` into a map using the `aDef` array of keys for the map keys' value assignment in the output map. Example:
 *
 * ```javascript
 * $a2m(['a', 'b', 'c'], [1, 2, 3])    // { a: 1, b: 2, c: 3 }
 * ```
 * ]]>
 * </odoc>
 */
const $a2m = (aDef, aArray) => {
	aDef = _$(aDef).isArray().default([]);
	aArray = _$(aArray).isArray().default([]);

	var args = {};
	for (var ii in aDef) {
		args[aDef[ii]] = aArray[ii];
	}
	return args;
}

/**
 * <odoc format="markdown">
 * <key>$fnM2A(aFn, aInstance, aDefinitionArray, aMap) : Object</key>
 * <![CDATA[
 * Tries to execute `aFn`, with `aInstance` if it's a function of an instance, using `aMap` of arguments that translate to `aFn` list of
 * arguments. Returns whatever the function executed returns. Example:
 *
 * ```javascript
 * plugin("HTTP");
 * var h = new HTTP();
 * $fnM2A(h.get, h, $fnDef4Help("HTTP.get"), { aUrl: "https://openaf.io/build", isBytes: false, returnStream: false });
 * ```
 * ]]>
 * </odoc>
 */
const $fnM2A = (aFn, aInst, aDef, aMap) => {
	_$(aFn).isFunction().$_("Please provide a function.");
	aInst = _$(aInst).isObject().default(null);

	return aFn.apply(aInst, $m2a(aDef, aMap));
}

/**
 * <odoc format="markdown">
 * <key>$fnM(aFnName, aMap) : Object</key>
 * <![CDATA[
 * Calls `aFnName` function trying to determine the name of the arguments from OpenAF's help or accessible source code (throws an exception
 * if it can't determine the arguments) and then builds the arguments used to call `aFnName` using the values of keys in `aMap`. Example:
 *
 * ```javascript
 * plugin("HTTP"); var h = new HTTP();
 * $fnM("h.get", { aUrl: "https://openaf.io/release" });
 * ```
 * ]]>
 * </odoc>
 */
const $fnM = (aFnName, aMap) => {
	_$(aFnName).isString().$_("Please provide a function name string.");
	aMap = _$(aMap).isMap().default({});

	var [ , aInst, aFn ] = aFnName.match(/(.+)\.([^.]+)/);

	var objType = Object.prototype.toString.call(Object.getPrototypeOf(eval(aInst))).replace(/\[object (.+)\]/, "$1");
	var fnArgs = $fnDef4Help((objType == "Object" ? aInst : objType) + "." + aFn);

	if (isUnDef(fnArgs)) {
		fnArgs = eval(aFnName + ".toString().split(/\n/)[1].replace(/function .+\((.+)\).*/, '$1').split(/,/)");
		if (isDef(fnArgs) && isArray(fnArgs) && fnsArgs[0].match(/^ +/)) throw "can't determine arguments";
	}

	if (isDef(fnArgs) && isArray(fnArgs)) {
		return $fnM2A(eval(aFnName), eval(aInst), fnArgs, aMap);
	} else {
		throw "can not determine arguments.";
	}
}

// var $sec = function() { 
// 	ow.loadSec(); 
// 	return $sec.apply(this, arguments);
// }
ow.loadSec();

// Count physical terminal rows, ignoring ANSI styling and respecting wide characters.
const __askRows = (text, con) => {
	var width = Math.max(1, Number(con.getConsoleReader().getTerminal().getWidth()))
	return Math.max(1, Number(Packages.org.jline.utils.AttributedString.fromAnsi(String(text))
		.columnSplitLength(width, false, false).size()))
}

// Shared prompt polling. Callbacks run on the reader thread and may return false
// to cancel. Existing calls without options keep their original input path.
const __askOptions = options => {
  if (isUnDef(options)) return __
  _$(options, "prompt options").isMap().$_()
  if (isUnDef(options.onIdle)) return __
  _$(options.onIdle, "onIdle").isFunction().$_()
  var interval = _$(options.pollInterval, "pollInterval").isNumber().default(50)
  if (!isFinite(interval) || interval < 1 || interval > 2147483647) throw "Invalid prompt polling interval"
  return { onIdle: options.onIdle, pollInterval: interval }
}

const __askPollChar = (ui, options) => {
  var term = !isFunction(ui.read) ? ui.console.getConsoleReader().getTerminal().unwrap() : __
  var readCode = timeout => term ? Number(term.reader().read(timeout)) : Number(ui.read(timeout))
  var read = () => {
    while (true) {
      if (options.onIdle() === false) return "\u0003"
      var code = readCode(options.pollInterval)
      if (code == -1) return "\uffff"
      if (code != -2) return String.fromCharCode(code)
    }
  }
  if (term) {
    var attrs = term.enterRawMode()
    try { return read() } finally { term.setAttributes(attrs) }
  }
  return isFunction(ui.raw) ? ui.raw(read) : read()
}

// Adapter for borrowed key-only UIs. Native consoles use JLine instead, retaining
// completion, history, masking and full cursor editing.
const __askUILine = (prompt, mask, ui, options) => {
  ow.loadScreen()
  if (mask === "") mask = __
  var run = () => {
    var chars = [], cursor = 0, lastWidth = 0
    var masked = () => isUnDef(mask) ? chars.join("") : mask == "\u0000" ? "" : repeat(chars.length, String(mask).charAt(0))
    var draw = () => {
      var text = masked(), width = ow.screen.width(text)
      var prefix = isUnDef(mask) ? chars.slice(0, cursor).join("") : mask == "\u0000" ? "" : repeat(cursor, String(mask).charAt(0))
      ui.write("\r" + prompt + text + repeat(Math.max(0, lastWidth - width), " ") + repeat(Math.max(lastWidth, width) - ow.screen.width(prefix), "\b"), false)
      lastWidth = width
    }
    ui.write(prompt, false)
    while (true) {
      if (options.onIdle() === false) { ui.write(""); return null }
      var key = askKey(ui, options.pollInterval)
      if (isUnDef(key)) continue
      if (key == "eof" || key == "ctrl-c") { ui.write(""); return null }
      if (key == "enter") { ui.write(""); return chars.join("") }
      if (key == "left") cursor = Math.max(0, cursor - 1)
      else if (key == "right") cursor = Math.min(chars.length, cursor + 1)
      else if (key == "home" || key == "ctrl-a") cursor = 0
      else if (key == "end" || key == "ctrl-e") cursor = chars.length
      else if (key == "backspace" && cursor > 0) { chars.splice(--cursor, 1) }
      else if (key == "delete") chars.splice(cursor, 1)
      else if (key == "ctrl-u") { chars = chars.slice(cursor); cursor = 0 }
      else if (isString(key) && (key.length == 1 || key.length == 2 && key.charCodeAt(0) >= 0xD800 && key.charCodeAt(0) <= 0xDBFF) && ow.screen.width(key) >= 0 && !/[\x00-\x1f\x7f]/.test(key)) {
        chars.splice(cursor++, 0, key)
        // Keep combining characters attached to their preceding grapheme.
        var prefix = ow.screen.graphemes(chars.slice(0, cursor).join(""))
        chars = prefix.concat(chars.slice(cursor))
        cursor = prefix.length
      } else continue
      draw()
    }
  }
  return isFunction(ui.raw) ? ui.raw(run) : run()
}

/**
 * <odoc>
 * <key>ask(aPrompt, aMask, aConsole, noAnsi, aWrite) : String</key>
 * Stops for user interaction prompting aPrompt waiting for an entire line of characters and, optionally, masking the user input with aMask (e.g. "*").
 * Returns the user input. An optional sixth aOptions map accepts onIdle and
 * pollInterval (milliseconds, default 50). onIdle runs on the input thread;
 * returning false cancels with null. aConsole also accepts an askConsole UI map.
 * Native line editing/history are preserved; masked input is not added to history.
 * </odoc>
 */
const ask = (aPrompt, aMask, _con, noAnsi, aWrite, aOptions) => {
  var polling = __askOptions(aOptions), ui = _con && (isFunction(_con.read) || isDef(_con.console)) ? _con : __
  if (ui) { _con = ui.console; aWrite = aWrite || ui.write; if (isUnDef(noAnsi)) noAnsi = !ui.ansi }
  if (polling && ui && isUnDef(_con)) return __askUILine(_$(aPrompt).isString().default("> "), aMask, ui, polling)
	aPrompt = _$(aPrompt, "aPrompt").isString().default("> ");
	if (isUnDef(_con)) { plugin("Console"); _con = new Console(); }
  var read = prompt => {
    if (!polling) return _con.readLinePrompt(prompt, aMask)
    try { return _con.readLinePromptPolling(prompt, aMask, polling.onIdle, polling.pollInterval) }
    catch(e) {
      if (e.javaException && e.javaException instanceof Packages.jline.console.UserInterruptException) return null
      throw e
    }
  }
	if (__conAnsi && __flags.ANSICOLOR_ASK && !noAnsi) {
		var _prompt = ansiColor(__colorFormat.askPre, "? ") + ansiColor(__colorFormat.askQuestion, aPrompt)
		var _v = read(_prompt)
    if (_v == null) return null
		var _m = (isUnDef(aMask) ? _v : (aMask == String.fromCharCode(0) ? "---" : repeat(_v.length, aMask)))
		;(aWrite || printErr)("\x1b[" + __askRows(_prompt + (_v == null || aMask == String.fromCharCode(0) ? "" : _m), _con) + "A\x1b[0G\x1b[0J" + ansiColor(__colorFormat.askPos, "\u2713") + " " + aPrompt + "[" + ansiColor(__colorFormat.string, _m) + "]")
		return _v
	} else {
		return read(aPrompt)
	}
}

/**
 * <odoc>
 * <key>askEncrypt(aPrompt, aConsole, noAnsi, aWrite) : String</key>
 * Similar to ask but the return user input will be encrypted.
 * If an empty string is entered by the user the function will return undefined.
 * An optional fifth aOptions forwards onIdle/pollInterval to ask; cancellation returns undefined.
 * </odoc>
 */
const askEncrypt = (aPrompt, _con, noAnsi, aWrite, aOptions) => {
	aPrompt = _$(aPrompt).isString().default(": ");
	var v = ask(aPrompt, String.fromCharCode(0), _con, noAnsi, aWrite, aOptions)
	if (v == null || isString(v) && v == "") return __
	return af.encrypt(v);
}

/**
 * <odoc>
 * <key>ask1(aPrompt, allowed, aConsole, aWrite) : String</key>
 * Stops for user interaction prompting aPrompt waiting for a single character within the allowed string (a set of characters).
 * An optional fifth aOptions accepts onIdle/pollInterval; cancellation returns null.
 * Returns the user input.
 * </odoc>
 */
const ask1 = (aPrompt, allowed, _con, aWrite, aOptions) => {
  var polling = __askOptions(aOptions), ui = _con && (isFunction(_con.read) || isDef(_con.console)) ? _con : __
  if (polling && !ui && isDef(_con)) ui = { console: _con, write: aWrite || printnl }
  if (polling && !ui) {
    var ownedUI = askConsole()
    try { return ask1(aPrompt, allowed, ownedUI, aWrite, aOptions) } finally { ownedUI.close() }
  }
  if (ui) { _con = ui.console; aWrite = aWrite || ui.write }
  if (polling) {
    if (isDef(aPrompt)) (aWrite || printnl)(aPrompt, false)
    while (true) {
      var ch = __askPollChar(ui, polling)
      if (ch == "\u0003" || ch == "\uffff") return null
      if (!allowed || allowed.indexOf(ch) >= 0) return ch
    }
  }
	if (isDef(aPrompt)) { if (aWrite) aWrite(aPrompt, false); else printnl(aPrompt); }
	if (isUnDef(_con)) { plugin("Console"); _con = new Console(); }
	return _con.readChar(allowed);
}

/**
 * <odoc>
 * <key>askN(aPromptFn, aStopFn, aConsole) : String</key>
 * An optional fourth aOptions forwards onIdle/pollInterval to each line prompt.
 * Stops for a multi-line user interaction prompting, for each line, the result of calling aPromptFn that receives the current user input 
 * (if a string is provided it will default to a function that returns that string). The interaction will stop when aStopFn function, that receives the current
 * user input as an argument, returns true (if the function is not provided it will default to 3 new lines).
 * </odoc>
 */
const askN = (aPromptFn, aStopFn, _con, aOptions) => {
	aStopFn = _$(aStopFn, "aStopFn").isFunction().default(text => {
		return text.match(/\n\n\n$/);
	});
	if (isString(aPromptFn)) aPromptFn = new Function("return " + aPromptFn);
	if (isUnDef(_con)) { plugin("Console"); _con = new Console(); }
	var r = "";
	do {
		var l = isDef(aOptions) ? ask(aPromptFn(r), __, _con, true, __, aOptions) : _con.readLinePrompt(aPromptFn(r))
		if (l == null) return r
		r += l + "\n";
	} while (!aStopFn(r));
	return r;
}

/**
 * <odoc>
 * <key>askDef(aInit, aQuestion, isSecret, isVoidable, aUI) : String</key>
 * An optional sixth aOptions forwards onIdle/pollInterval to the input helper.
 * If aInit is not defined will ask aQuestion (if isSecret = true it will askEncrypt) and return
 * the value. If isVoidable = true and no answer is provided it will return undefined.
 * </odoc>
 */
const askDef = (aInit, aQuestion, isSecret, isVoidable, aUI, aOptions) => {
	aQuestion = _$(aQuestion, "aQuestion").isString().default("Question: ");
	if (isUnDef(aInit)) {
		var r;
		if (isSecret) r = askEncrypt(aQuestion, aUI, aUI && !aUI.ansi, aUI && aUI.write, aOptions)
		else r = ask(aQuestion, __, aUI, aUI && !aUI.ansi, aUI && aUI.write, aOptions)
		if (isVoidable && isString(r) && r.length == 0) r = __;
		return r; 
	} else {
		return aInit;
	}
}

/**
 * <odoc>
 * <key>askChoose(aPrompt, anArray, aMaxDisplay, aHelpText, aUI) : Number</key>
 * Stops for user interaction prompting aPrompt waiting for a single character to choose from the provided anArray of options. Optionally
 * you can provide aMaxDisplay to limit the number of options displayed at a time. Returns the index of the chosen option.\
 * Optional aUI is the console/write/ansi map returned by askConsole (or a compatible injected UI).
 * An optional sixth aOptions accepts onIdle and pollInterval as in ask; cancellation returns undefined.
 * </odoc>
 */
const askChoose = (aPrompt, anArray, aMaxDisplay, aHelpText, aUI, aOptions) => {
  var polling = __askOptions(aOptions)
  if (polling && !aUI) {
    var ownedUI = askConsole()
    try { return askChoose(aPrompt, anArray, aMaxDisplay, aHelpText, ownedUI, aOptions) } finally { ownedUI.close() }
  }

	_$(aPrompt, "aPrompt").isString().$_()
	_$(anArray, "anArray").isArray().$_()
	aMaxDisplay = _$(aMaxDisplay, "aMaxDisplay").isNumber().default(5)
	aHelpText = _$(aHelpText, "aHelpText").isString().default(ansiColor("FAINT,ITALIC","(arrows to move, enter to select)"))

	if (!anArray.length) return __
	var _write = aUI ? aUI.write : printErr
	var _display = aUI ? aUI.write : print
	var _move = n => aUI ? _write("\x1b[" + n + "A", false) : ow.format.string.ansiMoveUp(n)
	if (aUI && !aUI.ansi) {
		while (true) {
			anArray.forEach((text, i) => _write((i + 1) + ". " + text))
			var answer = ask(aPrompt + " [number, blank to cancel]: ", __, aUI, true, _write, aOptions)
			if (answer == null || answer === "") return __
			if (/^\d+$/.test(answer) && Number(answer) >= 1 && Number(answer) <= anArray.length) return Number(answer) - 1
		}
	}
	let chooseLine = __colorFormat.askChooseChars.chooseLine
	let chooseLineSize = visibleLength(chooseLine) + 1
	let chooseUp = __colorFormat.askChooseChars.chooseUp
	let chooseDown = __colorFormat.askChooseChars.chooseDown
	let chooseDirSize = Math.max(visibleLength(chooseUp), visibleLength(chooseDown)) + 1
	let filter = ""

	if (aUI ? aUI.ansi : __flags.ANSICOLOR_ASK) {
		anArray = clone(anArray)
		plugin("Console")
		let _con = aUI ? aUI.console : new Console(), _maxl = _con.getConsoleReader().getTerminal().getWidth(), _maxls = Math.max(chooseDirSize, chooseLineSize)
		anArray = anArray.map(l => {
			if (l.length + _maxls >= _maxl)
				return l.substring(0, _maxl - _maxls - 4) + "..."
			else
				return l
		})

		if (anArray.length < aMaxDisplay) aMaxDisplay = anArray.length
		var _v = ansiColor(__colorFormat.askPre, "? ") + ansiColor(__colorFormat.askQuestion, aPrompt) + " " + aHelpText
		_write("\x1B[?25l" + _v)

		aMaxDisplay = Math.max(1, Math.floor(aMaxDisplay))
		let option = 0, firstTime = true, span = 0, cancelled = false
		let maxSpace = anArray.reduce((a, b) => { return a.length > b.length ? a : b }).length
		ow.loadFormat()
		let _print = () => {
			if (option > (aMaxDisplay-2)) span = option - aMaxDisplay + 1; else span = 0
			var _o = anArray
					 .map((l, i) => {
						if (i >= span && i - span < aMaxDisplay) {
							if (i == option) {
								var _l = ansiColor(__colorFormat.askChoose, chooseLine + " " + l + repeat(maxSpace - l.length + chooseLineSize -1, " "))
								if (filter.length > 0) {
									_l = _l.replace(filter, ansiColor(__colorFormat.askChooseFilter, filter))
								}
								return _l
							} else {
								var s = ((span > 0 && i == span) ? chooseUp : ((i - span == aMaxDisplay-1 && anArray.length > aMaxDisplay) ? chooseDown : " "))
								return ansiColor("RESET", ansiColor(__colorFormat.askChoose, s) + " " + l + repeat(maxSpace - l.length + chooseDirSize -1, " "))
							}
						}
						return ""
					 })
					 .filter(l => l.length > 0)
					 .join("\n")
			if (!firstTime) _move(aMaxDisplay); else firstTime = false
			_display(_o)
		}

		var readChar = () => polling ? __askPollChar(aUI, polling) : _con.readChar("")
		let c = 0
		try {
		do {
			_print()
			var _c = readChar()
			c = String(_c).charCodeAt(0)
			if (c == 3 || c == 65535) { cancelled = true; break }
			if (c == 27) {
				c = String(readChar()).charCodeAt(0)
				if (c == 27) {
					cancelled = true
					break
				} else {
					filter = ""
					if (c == 91 || c == 79) {
						c = String(readChar()).charCodeAt(0)
						if (c == 66) option = (option + 1) % anArray.length
						if (c == 65) option = (option - 1 + anArray.length) % anArray.length
					}
				}
			} else {
				if (c == 127) {
					if (filter.length > 0) filter = filter.substring(0, filter.length - 1)
				} else {
					if (c >= 32 && c < 255) filter += _c
				}
				if (filter.length > 0) {
					var found = anArray.findIndex(v => v.toLowerCase().indexOf(filter.toLowerCase()) >= 0)
					if (found >= 0) option = found
				}
			}
		} while (c != 13 && c != 10)
		_move(aMaxDisplay + __askRows(_v, _con))
		_write("\x1b[0G\x1b[0J", false)
		if (!cancelled) {
			_write(ansiColor(__colorFormat.askPos, "\u2713") + " " + aPrompt + "[" + ansiColor(__colorFormat.string, anArray[option]) + "]")
		}
		_write("\x1B[?25h", false)

		return cancelled ? __ : option
		} finally { _write("\x1B[?25h", false) }
	} else {
		throw "Choose options not supported on the current terminal."
	}

	return __
}

/**
 * <odoc>
 * <key>askChooseMultiple(aPrompt, anArray, aMaxDisplay, aHelpText, aUI) : Array</key>
 * Stops for user interaction prompting aPrompt waiting for a single character to choose multiple from the provided anArray of options. Optionally
 * you can provide aMaxDisplay to limit the number of options displayed at a time. Returns an array with the chosen options.
 * An optional sixth aOptions accepts onIdle and pollInterval as in ask; cancellation returns undefined.
 * </odoc>
 */
const askChooseMultiple = (aPrompt, anArray, aMaxDisplay, aHelpText, aUI, aOptions) => {
  var polling = __askOptions(aOptions)
  if (polling && !aUI) {
    var ownedUI = askConsole()
    try { return askChooseMultiple(aPrompt, anArray, aMaxDisplay, aHelpText, ownedUI, aOptions) } finally { ownedUI.close() }
  }

	_$(aPrompt, "aPrompt").isString().$_()
	_$(anArray, "anArray").isArray().$_()
	aMaxDisplay = _$(aMaxDisplay, "aMaxDisplay").isNumber().default(5)
	aHelpText = _$(aHelpText, "aHelpText").isString().default(ansiColor("FAINT,ITALIC","(arrows to move, space to select, enter to submit)"))


  if (!anArray.length) return []
  var _write = aUI ? aUI.write : printErr
  var _move = n => aUI ? _write("\x1b[" + n + "A", false) : ow.format.string.ansiMoveUp(n)
  if (aUI && !aUI.ansi) {
    while (true) {
      anArray.forEach((text, i) => _write((i + 1) + ". " + text))
      var answer = ask(aPrompt + " [comma-separated numbers, blank for none]: ", __, aUI, true, _write, aOptions)
      if (answer == null) return __
      if (answer.trim() === "") return []
      var parts = answer.split(",").map(v => v.trim())
      if (parts.every(v => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= anArray.length)) {
        var indices = parts.map(Number)
        return anArray.filter((v, i) => indices.indexOf(i + 1) >= 0)
      }
    }
  }

	let chooseMultipleSelected = __colorFormat.askChooseChars.chooseMultipleSelected
	let chooseMultipleEmpty    = __colorFormat.askChooseChars.chooseMultipleUnselected
	let chooseMultipleSize     = Math.max(visibleLength(chooseMultipleSelected), visibleLength(chooseMultipleEmpty)) + 1

	let chooseLine = __colorFormat.askChooseChars.chooseLine
	let chooseLineSize = visibleLength(chooseLine) + 1
	let chooseUp = __colorFormat.askChooseChars.chooseUp
	let chooseDown = __colorFormat.askChooseChars.chooseDown
	let chooseDirSize = Math.max(visibleLength(chooseUp), visibleLength(chooseDown)) + 1
	let filter = ""

	if (aUI ? aUI.ansi : __flags.ANSICOLOR_ASK) {
		var aSelectMap = new Map()
		plugin("Console")
		let _con = aUI ? aUI.console : new Console(), _maxl = _con.getConsoleReader().getTerminal().getWidth(), _maxls = Math.max(chooseDirSize, chooseLineSize) + chooseMultipleSize
		anArray = anArray.map(l => {
			if (l.length + _maxls >= _maxl)
				return l.substring(0, _maxl - _maxls - 4) + "..."
			else
				return l
		})
		anArray.forEach(v => aSelectMap.set(v, false) )

		if (anArray.length < aMaxDisplay) aMaxDisplay = anArray.length
		var _v = ansiColor(__colorFormat.askPre, "? ") + ansiColor(__colorFormat.askQuestion, aPrompt) + " " + aHelpText
		_write("\x1B[?25l" + _v)

		aMaxDisplay = Math.max(1, Math.floor(aMaxDisplay))
		let option = 0, firstTime = true, span = 0, cancelled = false
		let maxSpace = anArray.reduce((a, b) => { return a.length > b.length ? a : b }).length
		let _print = () => {
			if (option > (aMaxDisplay-2)) span = option - aMaxDisplay + 1; else span = 0
			var _o = anArray
					 .map((l, i) => {
						if (i >= span && i - span < aMaxDisplay) {
							var selectChar = (aSelectMap.get(l) ? chooseMultipleSelected : chooseMultipleEmpty)
							if (i == option) {
								var _l = ansiColor(__colorFormat.askChoose, chooseLine + " " + selectChar + " " + l + repeat(maxSpace - l.length + chooseLineSize + chooseMultipleSize -5, " "))
								if (filter.length > 0) {
									_l = _l.replace(filter, ansiColor(__colorFormat.askChooseFilter, filter))
								}
								return _l
							} else {
								var s = ((span > 0 && i == span) ? chooseUp : ((i - span == aMaxDisplay-1 && anArray.length > aMaxDisplay) ? chooseDown : " "))
								return ansiColor("RESET", ansiColor(__colorFormat.askChoose, s) + " " + selectChar + " " + l + repeat(maxSpace - l.length + chooseDirSize + chooseMultipleSize -5, " "))
							}
						}
						return ""
					 })
					 .filter(l => l.length > 0)
					 .join("\n")
			if (!firstTime) _move(aMaxDisplay); else firstTime = false
			_write(_o)
		}

		var readChar = () => polling ? __askPollChar(aUI, polling) : _con.readChar("")
		let c = 0
		try {
		do {
			_print()
			var _c = readChar()
			c = String(_c).charCodeAt(0)
			if (c == 3 || c == 65535) { cancelled = true; break; }
			if (c == 27) {
				c = String(readChar()).charCodeAt(0)
				if (c == 27) {
					cancelled = true
					break
				} else {
					filter = ""
					if (c == 91 || c == 79) {
						c = String(readChar()).charCodeAt(0)
						if (c == 66) option = (option + 1) % anArray.length
						if (c == 65) option = (option - 1 + anArray.length) % anArray.length
					}
				}
			} else if (c == 32) {
				aSelectMap.set(anArray[option], !aSelectMap.get(anArray[option]))
			} else {
				if (c == 127) {
					if (filter.length > 0) filter = filter.substring(0, filter.length - 1)
				} else {
					if (c > 32 && c < 255) filter += _c
				}
				if (filter.length > 0) {
					var found = anArray.findIndex(v => v.toLowerCase().indexOf(filter.toLowerCase()) >= 0)
					if (found >= 0) option = found
				}
			}
		} while (c != 13 && c != 10)
		_move(aMaxDisplay + __askRows(_v, _con))
		_write("\x1b[0G\x1b[0J", false)

		if (!cancelled) {
			let options = []
			aSelectMap.forEach((v, k) => { if (v) options.push(k) })
			_write(ansiColor(__colorFormat.askPos, "\u2713") + " " + aPrompt + "[" + ansiColor(__colorFormat.string, options.join(", ") ) + "]")
			_write("\x1B[?25h", false)

			return options
		}
		_write("\x1B[?25h", false)

		return __
		} finally { _write("\x1B[?25h", false); }
	} else {
		throw "Choose options not supported on the current terminal."
	}

	return __
}

/**
 * <odoc format="markdown">
 * <key>askStruct(anArrayOfQuestions, aUI) : Array</key>
 * <![CDATA[
 * Given `anArrayOfQuestions` with a structure like:
 *
 * ```javascript
 * [
 *  { name: "question1", prompt: "Question 1", type: "question" },
 *  { name: "question2", prompt: "Question 2", type: "secret" },
 *  { name: "question3", prompt: "Question 3", type: "char", options: "YN" },
 *  { name: "question4", prompt: "Question 4", type: "choose", options: ["Option 1", "Option 2", "Option 3"], output: "index" },
 *  { name: "question5", prompt: "Question 5", type: "multiple", options: ["Option 1", "Option 2", "Option 3"], max: 2 }
 * ]
 * ```
 *
 * Will prompt the user for each question and return an array with the answers.
 *
 * The type can be:
 *
 * - "question" (default)
 * - "secret"
 * - "char" (requires options)
 * - "choose" (requires options)
 * - "multiple" (requires options)
 * ]]>
 * An optional third aOptions forwards onIdle/pollInterval to each input helper.
 * </odoc>
 */
const askStruct = (ar, aUI, aOptions) => {
	if (isArray(ar)) {
		var _r = ar.map(t => {
			_$(t.name, "name").isString().$_()
			var __r = { name: t.name }
			
			t.prompt = _$(t.prompt, 'prompt').isString().default(t.name + ':') 
			t.type   = _$(t.type, 'type').oneOf(['?', 'question', 'secret', 'char', 'choose', 'multiple']).default('?')
			if (!t.prompt.endsWith(" ")) t.prompt += " "
			if (isString(t.help)) t.help = ansiColor("FAINT,ITALIC", t.help)

			switch(t.type) {
			case 'secret'  : __r.answer = askEncrypt(t.prompt, aUI, aUI && !aUI.ansi, aUI && aUI.write, aOptions); break
			case 'char'    : __r.answer = ask1(t.prompt, t.options, aUI, aUI && aUI.write, aOptions); break
			case 'choose'  : __r.answer = t.options[askChoose(t.prompt, t.options, t.max, t.help, aUI, aOptions)]; break
			case 'multiple': __r.answer = askChooseMultiple(t.prompt, t.options, t.max, t.help, aUI, aOptions); break
			case "question": 
			case '?'       : 
			default        : __r.answer = ask(t.prompt, __, aUI, aUI && !aUI.ansi, aUI && aUI.write, aOptions)
			}
			if (isDef(t.output) && t.output == "index") {
				if (isArray(__r.answer)) {
					__r.answer = __r.answer.map(a => t.options.indexOf(a))
				} else {
					__r.answer = t.options.indexOf(__r.answer)
				}
			}
			return __r
		})
		return _r
	}
}

/**
 * <odoc format="markdown">
 * <key>$channels(aChannel)</key>
 * <![CDATA[
 * Please check more details with the help from `ow.ch`. The available methods are:
 *
 * Channel basics:
 *
 * - `create(shouldCompress, aType, options)`
 * - `list()`
 * - `destroy()`
 * - `size()`
 * - `subscribe(aFunction, onlyFromNow, anId)`
 * - `unsubscribe(aId)`
 * - `forEach(aFunction)`
 * - `getAll(fullInfo)`
 * - `getKeys(fullInfo)`
 * - `getSortedKeys(fullInfo)`
 * - `set(aKey, aValue, aForcedTimestamp)`
 * - `setAll(keysArray, valuesArray, aForcedTimestamp)`
 * - `unsetAll(keysArray, valuesArray, aForcedTimestamp)`
 * - `get(aKey)`
 * - `getSet(aMatch, aKey, aValue, aForcedTimestamp)`
 * - `unset(aKey, aForcedTimestamp)`
 * - `push(aKey, aValue)`
 * - `pop(aKey)`
 * - `shift(aKey)`
 * - `stopJobs()`
 * - `waitForJobs(aTimeout)`
 * - `getName()`
 *
 * Channel basic persistence:
 *
 * - `storeAdd(aFilename, anArrayOfKeys, shouldCompress, runSubscribersForAll)`
 * - `storeRestore(aFilename, anArrayOfKeys)`
 *
 * Inter-channel HTTP REST:
 *
 * - `expose(aLocalPortOrServer, aPath, aLogin, aPassword)`
 * - `peer(aLocalPortOrServer, aPath, aRemoteURL, aAuthFunc, aUnAuthFunc, aMaxTime, aMaxCount)`
 * - `unpeer(aRemoteURL)`
 * - `createRemote(aURL, aTimeout, aLogin, aPass)`
 * ]]>
 * </odoc>
 */
const $channels = function(a) {
	ow.loadCh();
	
	return {
		getName      : function() { return a; },
		create       : function(shouldCompress, type, opts) { 
			if (isString(shouldCompress) && isMap(type)) {
				ow.ch.create(a, 1, shouldCompress, type)
			} else {
				ow.ch.create(a, shouldCompress, type, opts); return $channels(a)
			}
		},
		list         : function() { return ow.ch.list(); },
		destroy      : function() { ow.ch.destroy(a); return $channels(a); },
		size         : function() { return ow.ch.size(a); },
		subscribe    : function(aFunction, onlyFromNow, anId, options) { return ow.ch.subscribe(a, aFunction, onlyFromNow, anId, options) },
		unsubscribe  : function(aId) { ow.ch.unsubscribe(a, aId); return $channels(a); },
		forEach      : function(aFunction, x) { ow.ch.forEach(a, aFunction, x); return $channels(a); },
		getAll       : function(x) { return ow.ch.getAll(a, x); },
		getKeys      : function(full, x) { return ow.ch.getKeys(a, full, x); },
		getSortedKeys: function(full, x) { return ow.ch.getSortedKeys(a, full, x); },
		set          : function(aKey, aValue, aTs, aU, x) { return ow.ch.set(a, aKey, aValue, aTs, aU, x); },
		setAll       : function(aKeys, aValues, aTs, aU, x) { return ow.ch.setAll(a, aKeys, aValues, aTs, aU, x); },
		unsetAll     : function(aKeys, aValues, aTs, aU, x) { return ow.ch.unsetAll(a, aKeys, aValues, aTs, aU, x); },
		get          : function(aKey, x) { return ow.ch.get(a, aKey, x); },
		getSet       : function(aMatch, aKey, aValue, aForcedTimestamp, aU, x) { return ow.ch.getSet(a, aMatch, aKey, aValue, aForcedTimestamp, aU, x); },
		unset        : function(aKey, aTs, aU, x) { ow.ch.unset(a, aKey, aTs, aU, x); return $channels(a); },
		push         : function(aKey, aValue) { ow.ch.push(a, aKey, aValue); return $channels(a); },
		pop          : function(aKey) { return ow.ch.pop(a, aKey); },
		shift        : function(aKey) { return ow.ch.shift(a, aKey); },
		getVersion   : function() { return ow.ch.getVersion(a); },
		
		storeAdd     : function(aFilename, anArrayOfKeys, shouldCompress, forAll) { ow.ch.persistence.create(a, aFilename, anArrayOfKeys, shouldCompress, forAll); return $channels(a) },
		storeRestore : function(aFilename, anArrayOfKeys) { ow.ch.persistence.restore(a, aFilename, anArrayOfKeys); return $channels(a); },
		
		expose       : function(aLocalPortOrServer, aPath, aAuthFunc, aUnAuthFunc, noCheck) { return ow.ch.server.expose(a, aLocalPortOrServer, aPath, aAuthFunc, aUnAuthFunc, noCheck); },
		peer         : function(aLocalPortOrServer, aPath, aRemoteURL, aAuthFunc, aUnAuthFunc, aMaxTime, aMaxCount) { return ow.ch.server.peer(a, aLocalPortOrServer, aPath, aRemoteURL, aAuthFunc, aUnAuthFunc, aMaxTime, aMaxCount); },
		unpeer       : function(aRemoteURL) { return ow.ch.server.unpeer(a, aRemoteURL); },
		
		createRemote : function(aURL, aTimeout, aLogin, aPassword) {
			var u = new java.net.URL(Packages.openaf.AFCmdBase.afc.fURL(aURL));
			var urlPort = u.getPort();
			
			if (urlPort < 0 && u.getProtocol() == "https") urlPort = 443;
			if (urlPort < 0) urlPort = 80;
			
			var login, pass;
			if (isUnDef(aLogin)) {
				login = (u.getUserInfo() != null) ? String(java.net.URLDecoder.decode(u.getUserInfo().substring(0, u.getUserInfo().indexOf(":")), "UTF-8")) : undefined;
				pass  = (u.getUserInfo() != null) ? String(java.net.URLDecoder.decode(u.getUserInfo().substring(u.getUserInfo().indexOf(":") + 1), "UTF-8")) : undefined;
			} else {
				login = aLogin;
				pass  = aPassword;
			};

			var opts = {
				"login"   : login,
				"password": pass,
				"url"     : String(u.getProtocol() + "://" + u.getHost() + ":" + urlPort + u.getPath())
			};
			
			ow.ch.create(a, true, "remote", opts);
			return $channels(a);
		},
		
		stopJobs     : function() { ow.ch.stopAllJobs(a); return $channels(a); },
		waitForJobs  : function(aTimeout, report) { ow.ch.waitForJobs(a, aTimeout, report); return $channels(a); }
	}
}

/**
 * <odoc format="markdown">
 * <key>$ch(aChannel)</key>
 * <![CDATA[
 * Please check more details with the help from `ow.ch`. The available methods are:
 *
 * Channel basics:
 *
 * - `create(shouldCompress, aType, options)`
 * - `list()`
 * - `destroy()`
 * - `size()`
 * - `subscribe(aFunction, onlyFromNow, anId)`
 * - `unsubscribe(aId)`
 * - `forEach(aFunction)`
 * - `getAll()`
 * - `getKeys(fullInfo)`
 * - `getSortedKeys(fullInfo)`
 * - `set(aKey, aValue, aForcedTimestamp)`
 * - `setAll(keysArray, valuesArray, aForcedTimestamp)`
 * - `get(aKey)`
 * - `getSet(aMatch, aKey, aValue, aForcedTimestamp)`
 * - `unset(aKey, aForcedTimestamp)`
 * - `push(aKey, aValue)`
 * - `pop(aKey)`
 * - `shift(aKey)`
 * - `stopJobs()`
 * - `waitForJobs(aTimeout)`
 * - `getName()`
 *
 * Channel basic persistence:
 *
 * - `storeAdd(aFilename, anArrayOfKeys, shouldCompress)`
 * - `storeRestore(aFilename, anArrayOfKeys)`
 *
 * Inter-channel HTTP REST:
 *
 * - `expose(aLocalPortOrServer, aPath, aAuthFunc, aUnAuthFunc)`
 * - `peer(aLocalPortOrServer, aPath, aRemoteURL, aAuthFunc, aUnAuthFunc)`
 * - `unpeer(aRemoteURL)`
 * - `createRemote(aURL, aTimeout)`
 * ]]>
 * </odoc>
 */
const $ch = $channels;

var __threadPools
var __threadPoolFactor = 2
var __virtualExecutor
// Parallel array to __threadPools: true at index i means a task submitted to __threadPools[i] was cancelled
// after running past its caller's timeout, so the pool may have a permanently stuck worker holding a slot.
// Once degraded a pool is excluded from reuse (a fresh one is created instead) so it doesn't keep starving
// unrelated future callers, which is what happened in the original mini-a incident.
var __threadPoolsDegraded = []

const __resetThreadPool = function(poolFactor) {
	__threadPoolFactor = poolFactor
   if (isDef(__threadPools)) { __threadPools.forEach(r => r.shutdown()); __threadPools.length = 0 }
   // Shutdown virtual thread executor if present
   if (isDef(__virtualExecutor)) { __virtualExecutor.shutdown(); __virtualExecutor = undefined; }
	__threadPools = __
	__threadPoolsDegraded = []
	__getThreadPool()
}

const __getThreadPool = function(wantVirt) {
   // Use virtual threads if flag enabled
   if (wantVirt) {
	   if (isUnDef(__virtualExecutor)) {
		   // Create a virtual-thread-per-task executor
		   __virtualExecutor = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor();
	   }
	   return __virtualExecutor;
   }
   if (isUnDef(__threadPools)) {
	   if (isUnDef(__cpucores)) __cpucores = getNumberOfCores()
	   __threadPools = [ new java.util.concurrent.ForkJoinPool(__cpucores * __threadPoolFactor, java.util.concurrent.ForkJoinPool.defaultForkJoinWorkerThreadFactory, null, true) ]
	   __threadPoolsDegraded = [ false ]
   }

	// Retire degraded pools once their stuck workers are gone (keeping at least one pool)
	for(let i = __threadPools.length - 1; i >= 0 && __threadPools.length > 1; i--) {
		if (__threadPoolsDegraded[i] && __threadPools[i].isQuiescent()) {
			__threadPools[i].shutdown()
			__threadPools.splice(i, 1)
			__threadPoolsDegraded.splice(i, 1)
		}
	}

	for(let i = 0; i < __threadPools.length; i++) {
		if (!__threadPoolsDegraded[i] && __threadPools[i].getActiveThreadCount() < __threadPools[i].getParallelism()) return __threadPools[i]
	}
	__threadPools.push( new java.util.concurrent.ForkJoinPool(__cpucores * __threadPoolFactor, java.util.concurrent.ForkJoinPool.defaultForkJoinWorkerThreadFactory, null, true) )
	__threadPoolsDegraded.push(false)
	return __threadPools[__threadPools.length - 1]
}

// Marks aPool (a pool previously returned by __getThreadPool()) as degraded so it stops being handed out to
// future callers. Called when a caller (e.g. pForEach) had to cancel a task on it after it ran past its
// configured deadline, since the underlying worker may still be stuck occupying a slot.
const __degradeThreadPool = function(aPool) {
	if (isUnDef(__threadPools) || isUnDef(aPool)) return
	for (let i = 0; i < __threadPools.length; i++) {
		if (__threadPools[i] === aPool) { __threadPoolsDegraded[i] = true; return }
	}
}

const __getThreadPools = function() {
	var _r = {
		pools: 0,
		active: 0,
		running: 0,
		queued: 0,
		steals: 0,
		tasks: 0,
		parallelism: 0,
		poolSize: 0,
		degraded: 0
	}

	if (isDef(__threadPools)) {
		__threadPools.forEach((r, i) => {
			_r.pools += 1
			_r.active += r.getActiveThreadCount()
			_r.running += r.getRunningThreadCount()
			_r.queued += r.getQueuedSubmissionCount()
			_r.steals += r.getStealCount()
			_r.tasks += r.getQueuedTaskCount()
			_r.parallelism += r.getParallelism()
			_r.poolSize += Number(r.getPoolSize())
			if (__threadPoolsDegraded[i]) _r.degraded += 1
		})
	}

	return _r
}

/**
 * <odoc>
 * <key>oPromise(aFunction, aRejFunction, useVirtualThreads) : oPromise</key>
 * Custom Promise-like implementation. If you provide aFunction, this aFunction will be executed async in a thread and oPromise
 * object will be immediatelly returned. Optionally this aFunction can receive a resolve and reject functions for to you use inside
 * aFunction to provide a result with resolve(aResult) or an exception with reject(aReason). If you don't call theses functions the
 * returned value will be used for resolve or any exception thrown will be use for reject. You can use the "then" method to add more
 * aFunction that will execute once the previous as executed successfully (in a stack fashion). The return/resolve value from the 
 * previous function will be passed as the value for the second. You can use the "catch" method to add aFunction that will receive
 * a string or exception for any exception thrown with the reject functions. You can also provide a aRejFunction that works like a "catch"
 * method as previously described. 
 * Optionally if useVirtualThreads is true, the aFunction will be executed in a virtual thread, otherwise it will be executed in a normal thread.
 * </odoc>
 */
const oPromise = function(aFunction, aRejFunction, useVirtualThreads) {
	if (ow.instrumentation && ow.instrumentation._enabled) { aFunction = ow.instrumentation.bind(aFunction); aRejFunction = ow.instrumentation.bind(aRejFunction); }
        this.states = {
                NEW: 0, FULFILLED: 1, PREFAILED: 2, FAILED: 3
        };

        this.state = $atomic(this.states.NEW, "int");
        this.executing = $atomic(false, "boolean");
        this.executors = new java.util.concurrent.ConcurrentLinkedQueue();
        this.vThreads = useVirtualThreads || false
        this.__thread = __
	
	this.then(aFunction, aRejFunction);
};

/**
 * <odoc>
 * <key>oPromise.then(onFulfilled, onRejected) : oPromise</key>
 * Adds onFulfilled to the current oPromise stack to execute if the previous function was resolved successfully and receives the resolve/return
 * value as parameter. Also adds onRejected to the current oPromise stack to execute if the previous function was rejected and receives the
 * reason as parameter.
 * </odoc>
 */
oPromise.prototype.then = function(aResolveFunc, aRejectFunc) {
	if (ow.instrumentation && ow.instrumentation._enabled) { aResolveFunc = ow.instrumentation.bind(aResolveFunc); aRejectFunc = ow.instrumentation.bind(aRejectFunc); }
	if (isDef(aRejectFunc) && isFunction(aRejectFunc)) this.executors.add({ type: "reject", func: aRejectFunc });
	if (isDef(aResolveFunc) && isFunction(aResolveFunc)) {
		this.executors.add({ type: "exec", func: aResolveFunc});
		this.__exec();
	}
	return this;
};

/**
 * <odoc>
 * <key>oPromise.catch(onReject) : oPromise</key>
 * Adds onRejected to the current oPromise stack to execute if the previous function was rejected and receives the
 * reason as parameter.
 * </odoc>
 */
oPromise.prototype.catch = function(onReject) {
	if (ow.instrumentation && ow.instrumentation._enabled) { onReject = ow.instrumentation.bind(onReject); }
	if (isDef(onReject) && isFunction(onReject)) {
		this.executors.add({ type: "reject", func: onReject });
		this.__exec();
	}
	return this;
};

/**
 * <odoc>
 * <key>oPromise.all(anArray) : oPromise</key>
 * Returns an oPromise that will be resolved when all oPromise part of the anArray are fullfiled. If any of the oPromises
 * fails/rejects the returned oPromise will also be rejected/fail.
 * </odoc>
 */
oPromise.prototype.all = function(anArray) {
	if (this.state.get() != this.states.NEW || this.executing.get() == true) throw "oPromise is already executing.";

	var parent = this;

	this.then((res, rej) => {
		var shouldStop = false;
		var values = [];
		
		try {
			while(!shouldStop) {
				for(var iii in anArray) {
					if (anArray[iii] != null) {
						if (anArray[iii] instanceof oPromise) {
							if (!anArray[iii].executing.get()) {
								switch(anArray[iii].state.get()) {
								case anArray[iii].states.NEW:
									shouldStop = false;
									break;
								case anArray[iii].states.PREFAILED:
									shouldStop = false;
									break;
								case anArray[iii].states.FAILED:
									shouldStop = true;
									rej(anArray[iii].reason);
									break;
								case anArray[iii].states.FULFILLED:
									values.push(anArray[iii].value);
									anArray = deleteFromArray(anArray, iii);
									break;
								}
							} else {
								shouldStop = false;
							}
						} else {
							values.push(anArray[iii]);
							anArray = deleteFromArray(anArray, iii);
						}
					}
				}
				if (anArray.length <= 0) shouldStop = true;
			}
		
			res(values);
		} catch(e) {
			rej(e);
		}

		return values;
	});

	return this;
};

/**
 * <odoc>
 * <key>oPromise.race(anArray) : oPromise</key>
 * Returns an oPromise that will be resolved when any oPromise part of the anArray is fullfiled. If any of the oPromises
 * fails/rejects the returned oPromise will also be rejected/fail.
 * </odoc>
 */
oPromise.prototype.race = function(anArray) {
	if (this.state.get() != this.states.NEW || this.executing.get() == true) throw "oPromise is already executing.";
	
	var parent = this;

	this.then((res, rej) => {
		var shouldStop = false;
		var c = 0;
		
		try {
			while(!shouldStop) {
				for(var i in anArray) {
					if (anArray[i] != null) {
						if (anArray[i] instanceof oPromise) {
							if (!anArray[i].executing.get()) {
								switch(anArray[i].state.get()) {
								case anArray[i].states.NEW:
									shouldStop = false;				
									break;
								case anArray[i].states.PREFAILED:
									shouldStop = false;				
									break;
								case anArray[i].states.FAILED:
									shouldStop = true;
									rej(anArray[i].reason);
									return this;
								case anArray[i].states.FULFILLED:
									shouldStop = true;
									res(anArray[i].value);
									return this;
								}
							} else {
								shouldStop = false;
							}
						} else {
							shoudStop = true;
							res(anArray[i]);
							return this;
						}
					}
				}
			}
		} catch(e) {
			rej(e);
		}
		res();
		return this;
	});

	return this;    
};

oPromise.prototype.reject = function(aReason) {
	this.reason = aReason;
	this.state.set(this.states.PREFAILED);

	return this;
};

oPromise.prototype.resolve = function(aValue) {
	//if (this.state == this.states.FULFILLED) this.state = this.states.NEW;
	this.state.setIf(this.states.FULFILLED, this.states.NEW)
	this.value = (!isJavaObject(aValue) && isUnDef(aValue)) ? null : aValue;
	return this;
};

oPromise.prototype.cancel = function(aReason) {
	if (this.state.get() == this.states.FULFILLED || this.state.get() == this.states.FAILED) return false

	this.reason = isDef(aReason) ? aReason : "cancelled"
	this.state.set(this.states.PREFAILED)

	var cancelled = false

	try {
		if (isDef(this.__f)) cancelled = this.__f.cancel(true)
	} catch(e) {}

	try {
		if (isDef(this.__thread) && this.__thread.isAlive()) { this.__thread.interrupt(); cancelled = true }
	} catch(e) {}

	this.__exec()

	return cancelled
}

oPromise.prototype.__exec = function() {
	var thisOP = this;

        do {
                try {
                        var __pl = __getThreadPool(this.vThreads)
                        thisOP.__pool = __pl
                        this.__f = __pl.submit(new java.lang.Runnable({
                                run: () => {
                                        //var ignore = false;
                                        //syncFn(() => { if (thisOP.executing.get()) ignore = true; else thisOP.executing.set(true); }, thisOP.executing.get());
                                        if (!thisOP.executing.setIf(false, true)) return
                                        //if (ignore) return;

                                        thisOP.__thread = java.lang.Thread.currentThread()

                                        try {
                                                while (!thisOP.executors.isEmpty()) {
                                                        var f = thisOP.executors.poll();
                                                        // Exec
                                                        if (thisOP.state.get() != thisOP.states.PREFAILED &&
                                                                thisOP.state.get() != thisOP.states.FAILED &&
                                                                f != null && isDef(f) && f.type == "exec" && isDef(f.func) && isFunction(f.func)) {
                                                                var res;
                                                                try {
                                                                        var checkResult = $atomic(true, "boolean");
                                                                        if (isDef(thisOP.value)) {
                                                                                res = f.func(thisOP.value);
                                                                        } else {
                                                                                res = f.func(function (v) { checkResult.set(false); thisOP.resolve(v); },
                                                                                                                function (r) { checkResult.set(false); thisOP.reject(r); });
                                                                        }

                                                                        if (checkResult.get() &&
                                                                                (isJavaObject(res) || isDef(res)) &&
                                                                                res != null &&
                                                                                (thisOP.state.get() == thisOP.states.NEW || thisOP.state.get() == thisOP.states.FULFILLED)) {
                                                                                res = thisOP.resolve(res);
                                                                        }
                                                                } catch (e) {
                                                                        thisOP.reject(e);
                                                                }
                                                        }
                                                        // Reject
                                                        if (thisOP.state.get() == thisOP.states.PREFAILED || thisOP.state.get() == thisOP.states.FAILED) {
                                                                while (f != null && isDef(f) && f.type != "reject" && isDef(f.func) && isFunction(f.func)) {
                                                                        f = thisOP.executors.poll();
                                                                }

                                                                if (f != null && isDef(f) && isDef(f.func) && isFunction(f.func)) {
                                                                        try {
                                                                                f.func(thisOP.reason);
                                                                                thisOP.state.set(thisOP.states.FULFILLED);
                                                                        } catch (e) {
                                                                                thisOP.state.set(thisOP.states.FAILED);
                                                                                throw e;
                                                                        }
                                                                } else {
                                                                        if (isUnDef(f) || f == null) thisOP.state.set(thisOP.states.FAILED);
                                                                }
                                                        }
                                                }
                                        } catch(ee) {
                                                throw ee;
                                        } finally {
                                                //syncFn(() => { thisOP.executing.set(false); }, thisOP.executing.get());
                                                thisOP.executing.set(false)
                                                thisOP.__thread = __

                                                if (thisOP.executors.isEmpty()) {
                                                        thisOP.state.setIf(thisOP.states.NEW, thisOP.states.FULFILLED);
                                                        thisOP.state.setIf(thisOP.states.PREFAILED, thisOP.states.FAILED);
                                                }
                                        }

                                        /*if (thisOP.state == thisOP.states.PREFAILED && thisOP.executors.isEmpty()) {
                                                thisOP.state = thisOP.states.FAILED;
                                        }*/
                                }
                        }));
                } catch(e) {
                        if (String(e).indexOf("RejectedExecutionException") < 0) throw e;
                }
                // Try again if null
        } while(isUnDef(this.__f) || this.__f == null);

};

/**
 * <odoc>
 * <key>joniRegExp(pattern, options) : Object</key>
 * Compiles an Oniguruma (Ruby syntax) pattern once. Options are ignoreCase, dotAll and extended
 * (booleans, default false). Methods: test(input), match(input), matchAll(input),
 * replace(input, replacement), replaceAll(input, replacement), split(input, limit).
 * Matches contain text, index, end (UTF-16 offsets), captures and groups. Replacement strings
 * use JavaScript dollar tokens; callbacks receive match, captures, offset, input and named groups.
 * Inputs must be strings without unpaired surrogates. See docs/joni.md for details.
 * </odoc>
 */
const joniRegExp = (pattern, options) => {
  var compiled = af.joniJava(pattern, options)
  var substitute = (template, m, input) => {
    return template.replace(/\$([$&`']|[0-9]{1,2}|<[^>]*>)/g, (token, key) => {
      if (key == "$") return "$"
      if (key == "&") return m.text
      if (key == "`") return input.slice(0, m.index)
      if (key == "'") return input.slice(m.end)
      if (key.charAt(0) == "<") {
        if (Object.keys(m.groups).length == 0) return token
        var name = key.slice(1, -1)
        return Object.prototype.hasOwnProperty.call(m.groups, name) && isDef(m.groups[name]) ? m.groups[name] : ""
      }
      var n = Number(key)
      if (n > 0 && n <= m.captures.length) return isDef(m.captures[n - 1]) ? m.captures[n - 1] : ""
      if (key.length == 2 && Number(key.charAt(0)) > 0 && Number(key.charAt(0)) <= m.captures.length) {
        var capture = m.captures[Number(key.charAt(0)) - 1]
        return (isDef(capture) ? capture : "") + key.charAt(1)
      }
      return token
    })
  }
  var replace = (input, replacement, all) => {
    if (!isString(replacement) && !isFunction(replacement)) throw new TypeError("replacement must be a string or function")
    var matches
    if (all) matches = compiled.matchAll(input)
    else {
      var first = compiled.match(input)
      matches = first === null ? [] : [first]
    }
    var out = [], last = 0
    matches.forEach(m => {
      out.push(input.slice(last, m.index))
      if (isFunction(replacement)) {
        var args = [m.text].concat(m.captures, [m.index, input])
        if (Object.keys(m.groups).length > 0) args.push(m.groups)
        out.push(String(replacement.apply(undefined, args)))
      } else out.push(substitute(replacement, m, input))
      last = m.end
    })
    out.push(input.slice(last))
    return out.join("")
  }
  return {
    test: input => compiled.test(input),
    match: input => compiled.match(input),
    matchAll: input => compiled.matchAll(input),
    replace: (input, replacement) => replace(input, replacement, false),
    replaceAll: (input, replacement) => replace(input, replacement, true),
    split: (input, limit) => compiled.split(input, limit)
  }
}

const javaRegExp = (text) => {
	var s = java.lang.String(text);
	var calcMods = (mods) => {
		if (isUnDef(mods)) return 0;
		if (isNumber(mods)) return mods;

		var v = 0;

		if (mods.indexOf("i") >= 0) v += java.util.regex.Pattern.CASE_INSENSITIVE;
		if (mods.indexOf("m") >= 0) v += java.util.regex.Pattern.MULTILINE;

		return v;
	};

	var addPC = (regexp, mods) => {
		if (isUnDef(global.__javaRegExp)) {
			global.__javaRegExp = {};
		}

		var id = regexp + String(mods);
		global.__javaRegExp[id] = java.util.regex.Pattern.compile(regexp, calcMods(mods));
		return id;
	};

	var removePC = (regexp, mods) => {
		if (isUnDef(global.__javaRegExp)) return;
		var id = regexp + String(mods);
		delete global.__javaRegExp[id];
		return id;
	};

	var getPC = (regexp, mods) => {
		if (isUnDef(global.__javaRegExp)) {
			return java.util.regex.Pattern.compile(regexp, calcMods(mods));
		} else {
			var id = regexp + String(mods);
			if (isDef(global.__javaRegExp[id])) {
				return global.__javaRegExp[id];
			} else {
				return java.util.regex.Pattern.compile(regexp, calcMods(mods));
			}
		}
	};

	return {
		/**
		 * <odoc>
		 * <key>javaRegExp(text).match(regExp, mods) : Array</key>
		 * Mimics, using Java, the javascript match function. Supported mods are "g", "m" and "i" or the java integer composed 
		 * mods. Returns the corresponding array.
		 * </odoc>
		 */
		match: (regexp, mods) => {
			var m = getPC(regexp, mods).matcher(s);
			var r = [];
			if (isDef(mods) && mods.indexOf("g") >= 0) {
				while(m.find()) { r.push(String(m.group())); }
			} else {
				m.find();
				r.push(String(m.group()));
			}
			return r;
		},
		/**
		 * <odoc>
		 * <key>javaRegExp(text).matchAll(regExp, mods) : Array</key>
		 * Mimics, using Java, the javascript match function with the "g" modifier. Supported mods are "m" and "i" or the java integer composed 
		 * mods. Returns the corresponding array.
		 * </odoc>
		 */
		matchAll: (regexp, mods) => {
			var m = getPC(regexp, mods).matcher(s);
			var r = [];
			while(m.find()) { r.push(String(m.group())); }
			return r;
		},
		/**
		 * <odoc>
		 * <key>javaRegExp(text).match(regExp, mods) : Array</key>
		 * Mimics, using Java, the javascript match function. Supported mods are "g", "m" and "i" or the java integer composed 
		 * mods. Returns the corresponding array.
		 * </odoc>
		 */
		replace: (regexp, replaceStr, mods) => {
			var m = getPC(regexp, mods).matcher(s);
			if (isDef(mods) && mods.indexOf("g") >= 0) {
				return String(m.replaceAll(replaceStr));
			} else {
				return String(m.replaceFirst(replaceStr));
			}     
		},
		/**
		 * <odoc>
		 * <key>javaRegExp(text).replaceAll(regExp, mods) : Array</key>
		 * Mimics, using Java, the javascript replace function with the "g" modifier. Supported mods are "m" and "i" or the java integer composed 
		 * mods. Returns the corresponding array.
		 * </odoc>
		 */
		replaceAll: (regexp, replaceStr, mods) => {
			var m = getPC(regexp, mods).matcher(s);
			return String(m.replaceAll(replaceStr));
		},
		/**
		 * <odoc>
		 * <key>javaRegExp().preCompile(regExp, mods)</key>
		 * Pre-compiles the regExp with the corresponding mods to be used by match, matchAll, replace, replaceAll, split and test until removePreCompiled
		 * is invoked for the same combination of regExp and mods.
		 * </odoc>
		 */
		preCompile: (regexp, mods) => {
			return addPC(regexp, mods);
		},
		/**
		 * <odoc>
		 * <key>javaRegExp().removePreCompiled(regExp, mods)</key>
		 * Removes a previously added pre compiled combination of regExp and mods.
		 * </odoc>
		 */
		removePreCompiled: (regexp, mods) => {
			return removePC(regexp, mods);
		},
		/**
		 * <odoc>
		 * <key>javaRegExp(text).split(regExp, mods) : Array</key>
		 * Returns an array of the result of spliting text using the provided regExp and mods. Supported mods are "g", "m" and "i" or the java integer composed 
		 * mods.
		 * </odoc>
		 */
		split: (regexp, mods) => {
			var ar = getPC(regexp, mods).split(s);
			var res = [];
			for(var ii = 0; ii < ar.length; ii++) {
				res.push(String(ar[ii]));
			}
			return res;
		},
		/**
		 * <odoc>
		 * <key>javaRegExp(text).test(regExp, mods) : boolean</key>
		 * Mimics, using Java, the javascript RegExp test function. Supported mods are "g", "m" and "i" or the java integer composed 
		 * mods. Returns the corresponding boolean value.
		 * </odoc>
		 */
		test: (regexp, mods) => {
			var m = getPC(regexp, mods).matcher(s);
			return m.find();
		}
	};
};

/**
 * <odoc>
 * <key>includeOPack(aOPackName, aMinVersion)</key>
 * Ensures that aOPackName is installed. Optionally you can provide a minimal opack version. If the opack is not installed,
 * can't be installed or cannot be updated to a version bigger or equal to aMinVersion an exception will be thrown.
 * </odoc>
 */
const includeOPack = function(aOPackName, aMinVersion) {
	_$(aOPackName).isString("The opack name needs to be a string").$_("Please provide an opack name.");
	if (isDef(aMinVersion) && !(isNumber(aMinVersion) || isString(aMinVersion))) throw "Please provide a number or string version.";

	if (aOPackName.toLowerCase() == "openaf") {
		if (isDef(aMinVersion)) {
			if (ow.loadFormat().compareVersion(getVersion(), aMinVersion) < 0) throw("The OpenAF version is " + getVersion() + ". It needs to be updated to " + aMinVersion)
		}
		return true;
	}
	if (io.fileExists(aOPackName) && io.fileInfo(aOPackName).isDirectory) {
		// Check if it already exists
		if (isDef(getOPackPath(aOPackName))) {
			var version = $from(getOPackLocalDB()).equals("name", aOPackName).at(0).version
			// Check version
			if (isDef(aMinVersion) && ow.loadFormat().compareVersion(version, aMinVersion) < 0) {
				oPack("add2db " + aOPackName)
			}
		} else {
			// add it if it's on the same directory
			oPack("add2db " + aOPackName)
		}
	}
	if (isUnDef(getOPackPath(aOPackName))) {
		oPack("install " + aOPackName + " -deps");
		if (isUnDef(getOPackPath(aOPackName))) throw "Couldn't install opack '" + aOPackName + "'.";
	}
	if (isDef(aMinVersion)) {
		var version = $path(getOPackLocalDB(), "to_array(*)[?name==`" + aOPackName + "`] | [0].version");
		if (ow.loadFormat().compareVersion(version, aMinVersion) < 0) {
			oPack("update " + aOPackName);
			version = $path(getOPackLocalDB(), "to_array(*)[?name==`" + aOPackName + "`] | [0].version");
			if (ow.loadFormat().compareVersion(version, aMinVersion) < 0) throw "Couldn't update opack " + aOPackName + " from version " + version + " to >=" + aMinVersion
		}
	}    
	return true;
};

/**
 * <odoc format="markdown">
 * <key>$atomic(aInitValue, aType) : Object</key>
 * <![CDATA[
 * Creates an atomic object of `aType` (defaults to long) to be get/set atomically on a multithreading script initialized with `aInitValue`.
 * `aType` can be "int", "long" and "boolean". Each with different methods:
 *
 * - `int.dec`: Decrement an integer
 * - `int.inc`: Increment an integer
 * - `int.get`: Get the current integer
 * - `int.getSet(n)`: Get and Set the current integer
 * - `int.getAdd(n)`: Get and Add to the current integer
 * - `int.setIf(t, n)`: Set the current integer to n if current value is t
 * - `int.set`: Set the current integer
 *
 * - `long.dec`: Decrement an long
 * - `long.inc`: Increment an long
 * - `long.get`: Get the current long
 * - `long.getSet(n)`: Get and Set the current long
 * - `long.getAdd(n)`: Get and Add to the current long
 * - `long.setIf(t, n)`: Set the current long to n if current value is t
 * - `long.set`: Set the current long
 *
 * - `boolean.get`: Get the current boolean
 * - `boolean.set`: Set the current boolean
 * - `boolean.getSet`: Get and Set the current boolean
 * - `boolean.setIf(t, n)`: Set the current boolean to n if current value is t
 * ]]>
 * </odoc>
 */
 const $atomic = function(aInit, aType) {
	aInit = _$(aInit).default(0);
	aType = _$(aType).isString().oneOf([ "int", "long", "boolean" ]).default("long");

	var _fNum = function(obj) { this.v = obj; };
	_fNum.prototype.getObj        = function()  { return this.v; };
	_fNum.prototype.dec           = function()  { return this.v.decrementAndGet(); };
	_fNum.prototype.inc           = function()  { return this.v.incrementAndGet(); };
	_fNum.prototype.get           = function()  { return this.v.get(); };
	_fNum.prototype.getSet        = function(n) { return this.v.getAndSet(n); };
	_fNum.prototype.getAdd        = function(n) { return this.v.getAndAdd(n); };
	_fNum.prototype.set           = function(n) { return this.v.set(n); };
	_fNum.prototype.setIf         = function(t, n) { return this.v.compareAndSet(t, n); }

	var _fBol = function() { this.v = new java.util.concurrent.atomic.AtomicBoolean(aInit); };
	_fBol.prototype.getObj        = function()  { return this.v; };
	_fBol.prototype.get           = function()  { return this.v.get(); };
	_fBol.prototype.getSet        = function(n) { return this.v.getAndSet(n); };
	_fBol.prototype.set           = function(n) { return this.v.set(n); };
	_fBol.prototype.setIf         = function(t, n) { return this.v.compareAndSet(t, n) };

	switch(aType) {
	case "boolean": return new _fBol();
	case "int"    : return new _fNum(new java.util.concurrent.atomic.AtomicInteger(aInit));
	case "long"   : return new _fNum(new java.util.concurrent.atomic.AtomicLong(aInit));
	}
};

var __clogErr = $atomic(), __clogWarn = $atomic(), __clogInfo = $atomic();

/**
 * <odoc>
 * <key>$throwIfUnDef(aFunc) : Function</key>
 * Returns a function that tries to execute aFunc and throws and exception if the result if undefined otherwise returns the result. Usefull with $retry
 * when waiting for a "defined" result.
 * </odoc>
 */
const $throwIfUnDef = function(aFunc) {
	return function() {
		var r = aFunc();
		if (isUnDef(r)) 
		   throw "undefined";
		else 
		   return r;
	}
};

/**
 * <odoc>
 * <key>$retry(aFunction, aNumOfTriesOrFunction) : Object</key>
 * Tries to execute aFunction and return the corresponding returned result. If aNumOfTriesOrFunction is a number (defaults to 1)
 * and aFunction throws an exception it will repeat aFunction until it doesn't throw an exception or for the number of aNumOfTriesOrFunc.
 * If aNumOfTriesOrFunction is a function it will be called whenever aFunction throws an exception with the corresponding exception
 * as argument and it will retry until aNumOfTriesOrFunction returns false.
 * </odoc>
 */
const $retry = function(aFunc, aNumTries) {
	var aFn;
	aNumTries = _$(aNumTries).default(1);

	if (isNumber(aNumTries)) {
		aFn = () => { aNumTries--; return (aNumTries > 0); };
	}

	if (isFunction(aNumTries)) {
		aFn = aNumTries;
	}

	if (isUnDef(aFn)) throw "Can't determine how to retry.";

	var error, res;

	do {
		try {
			res = aFunc();
			error = __;
			return res;
		} catch(e) {
			error = e;
		}
	} while(aFn(error));

	return error;
};

var __flock = {};
const $flock = function(aLockFile, aTimeout, aWaitPerCall) {
	aTimeout     = _$(aTimeout, "aTimeout").isNumber().default(60000); 
	aWaitPerCall = _$(aWaitPerCall, "aWaitPerCall").isNumber().default(2500);

	if (isUnDef(__flock[aLockFile])) {
		$lock("__flock::" + aLockFile).lock();
		if (isUnDef(__flock[aLockFile])) {
			__flock[aLockFile] = { i: $atomic(0) };
			var t = now();
			$retry(() => { __flock[aLockFile].f = io.randomAccessFile(aLockFile, "rw") }, () => {
				if (now() - t > aTimeout) {
					return false;
				} else {	
					sleep(aWaitPerCall, true);
				}
				return true;
			});
			if (!isJavaObject(__flock[aLockFile].f) || isNull(__flock[aLockFile].f)) throw "Can't access '" + aLockFile + "'";
			
			__flock[aLockFile].c = __flock[aLockFile].f.getChannel();
		}
		$lock("__flock::" + aLockFile).unlock();
	}
	var r = {
		getObject: () => __flock[aLockFile].f,
		/**
		 * <odoc format="markdown">
		 * <key>$flock.lock()</key>
		 * <![CDATA[
		 * Given `aLockFile` will use the file to filesystem lock until unlock is called.
		 *
		 * ```javascript
		 * $flock(aLockFile).lock()
		 * ```
		 * ]]>
		 * </odoc>
		 */
				getMainObject: () => __flock[aLockFile],
		lock : () => {
			try {
				if (isUnDef(__flock[aLockFile].l)) __flock[aLockFile].l = __flock[aLockFile].c.lock();
								__flock[aLockFile].i.inc();
				return true;
			} catch(e) {
				r.destroy();
				return false;
			}
		},
		/**
		 * <odoc format="markdown">
		 * <key>$flock.unlock()</key>
		 * <![CDATA[
		 * Given `aLockFile` will unlock freeing any previous calls to lock.
		 *
		 * ```javascript
		 * $flock(aLockFile).unlock()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		unlock: () => {
			if (isDef(__flock[aLockFile].i)) {
						   if (__flock[aLockFile].i.get() > 0) __flock[aLockFile].i.dec();
						   if (__flock[aLockFile].i.get() <= 0) {
							 if (isDef(__flock[aLockFile]) && isDef(__flock[aLockFile].l) && !isNull(__flock[aLockFile].l)) {
				// warning on some newer JVMs: https://github.com/mozilla/rhino/issues/462
				__flock[aLockFile].l.release();
							 }
						   }
			   return __flock[aLockFile].i.get();
						}
		},
		/**
		 * <odoc format="markdown">
		 * <key>$flock.isLocalLocked() : Boolean</key>
		 * <![CDATA[
		 * Given `aLockFile` will return true if locked in the current OpenAF instance otherwise false (see also isLocked).
		 *
		 * ```javascript
		 * $flock(aLockFile).isLocalLocked()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		isLocalLocked: () => {
			if (isDef(__flock[aLockFile]) && isDef(__flock[aLockFile].l) && !isNull(__flock[aLockFile].l) && __flock[aLockFile].l.isValid()) {
				return true;
			} else {
				return false;
			}
		},
		/**
		 * <odoc format="markdown">
		 * <key>$flock.isLocked() : Boolean</key>
		 * <![CDATA[
		 * Given `aLockFile` will return true if locked in the current OpenAF instance or on the filesystem (by using `$flock.tryLock`) otherwise false (see also isLocalLocked).
		 *
		 * ```javascript
		 * $flock(aLockFile).isLocked()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		isLocked: () => {
			return !r.tryLock(() => {});
		},
		/**
		 * <odoc format="markdown">
		 * <key>$flock.destroy()</key>
		 * <![CDATA[
		 * Given `aLockFile` will destroy the provided lock entry.
		 *
		 * ```javascript
		 * $flock(aLockFile).destroy()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		destroy: () => {
			if (r.isLocalLocked()) r.unlock();
			//if (isDef(__flock[aLockFile].l)) __flock[aLockFile].l.close();
			try {
				if (isJavaObject(__flock[aLockFile].f)) __flock[aLockFile].f.close();
				if (isJavaObject(__flock[aLockFile].c)) __flock[aLockFile].c.close();
			} catch(e) {
			}
			$lock("__flock::" + aLockFile).lock();
			delete __flock[aLockFile];
			$lock("__flock::" + aLockFile).unlock();
			$lock("__flock::" + aLockFile).destroy();
		},
		/**
		 * <odoc format="markdown">
		 * <key>$flock.tryLock(aFunction) : Boolean</key>
		 * <![CDATA[
		 * Given `aLockFile` only execute `aFunction` if it's unlocked. If it
		 * executed `aFunction` it will return true otherwise false.
		 *
		 * ```javascript
		 * $flock(aLockFile).tryLock(() => { ... })
		 * ```
		 * ]]>
		 * </odoc>
		 */
		tryLock: f => {
			if (r.isLocalLocked()) return false;
			try {
				__flock[aLockFile].l = __flock[aLockFile].c.tryLock();
				if (isNull(__flock[aLockFile].l)) return false;
				try {
					f();
					return true;
				} finally {
					r.unlock();
				}
			} catch(e) {
				r.destroy();
			}
			return false;
		}
	};

	return r;
};

var __lock = {};
const $lock = function(aName) {
	if (isUnDef(__lock[aName])) {
		sync(() => {
			__lock[aName] = new java.util.concurrent.locks.ReentrantLock();
		}, __lock);
	}

	return {
		getObject: () => __lock[aName],
		/**
		 * <odoc format="markdown">
		 * <key>$lock.lock()</key>
		 * <![CDATA[
		 * Given `aLockName` will lock until unlock is called.
		 *
		 * ```javascript
		 * $lock(aLockName).lock()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		lock     : () => __lock[aName].lockInterruptibly(),
		/**
		 * <odoc format="markdown">
		 * <key>$lock.unlock()</key>
		 * <![CDATA[
		 * Given `aLockName` will unlock freeing any previous calls to lock.
		 *
		 * ```javascript
		 * $lock(aLockName).unlock()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		unlock   : () => __lock[aName].unlock(),
		/**
		 * <odoc format="markdown">
		 * <key>$lock.isLocked() : Boolean</key>
		 * <![CDATA[
		 * Given `aLockName` will return true if locked otherwise false.
		 *
		 * ```javascript
		 * $lock(aLockName).isLocked()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		isLocked : () => __lock[aName].isLocked(),
		/**
		 * <odoc format="markdown">
		 * <key>$lock.destroy()</key>
		 * <![CDATA[
		 * Given `aLockName` will destroy the provided lock entry.
		 *
		 * ```javascript
		 * $lock(aLockName).destroy()
		 * ```
		 * ]]>
		 * </odoc>
		 */
		destroy  : () => {
			sync(() => {
				delete __lock[aName];
			}, __lock);
		},
		/**
		 * <odoc format="markdown">
		 * <key>$lock.tryLock(aFunction, aTimeoutMS) : Boolean</key>
		 * <![CDATA[
		 * Given `aLockName` only execute `aFunction` when it's able to lock or after `aTimeoutMS`. If it
		 * executed `aFunction` it will return true otherwise false.
		 *
		 * ```javascript
		 * $lock(aLockName).tryLock(() => { ... })
		 * ```
		 * ]]>
		 * </odoc>
		 */
		tryLock  : (f, t) => {
			_$(f, "function").isFunction().$_();
			t = _$(t, "timeout").isNumber().default(__);

			if (isDef(t)) {
				if (__lock[aName].tryLock(t, java.util.concurrent.TimeUnit.MILLISECONDS)) {
					try {
						f();
					} catch(e) {
						throw e;
					} finally {
						__lock[aName].unlock();
					}
					return true;
				} else {
					return false;
				}
			} else {
				if (__lock[aName].tryLock()) {
					try {
						f();
					} catch(e) {
						throw e;
					} finally {
						__lock[aName].unlock();
					}
					return true;
				} else {
					return false;
				}
			}
		}
	}
}

/**
 * <odoc>
 * <key>$await(aName) : Object</key>
 * Wrapper around the Java wait/notify mechanism. For the provided name will returen an object with the following 
 * functions wait (will block until a notify is invoked), notify (will notify and unblock one of the wait invocations), 
 * notifyAll (will notify and unblock all wait invocations) and destroy existing references to aName.
 * </odoc>
 */
const $await = function(aName) {
	if (isUnDef(global.__await)) global.__await = {};
	if (isUnDef(global.__await[aName])) global.__await[aName] = new java.lang.Object();

	var _f = function(n) { this.n = n; };
	_f.prototype.wait = function(aTimeout) {
		syncFn(() => {
			if (isDef(aTimeout)) 
				global.__await[this.n].wait(aTimeout); 
			else
				global.__await[this.n].wait();
		}, global.__await[this.n]);
	};
	_f.prototype.notify = function() {
		syncFn(() => {
			global.__await[this.n].notify();
		}, global.__await[this.n]);
	};
	_f.prototype.notifyAll = function() {
		syncFn(() => {
			global.__await[this.n].notifyAll()
		}, global.__await[this.n])
	}
	_f.prototype.destroy = function() {
		this.notifyAll();
		delete global.__await[this.n];
	};

	return new _f(aName);
};

/**
 * <odoc>
 * <key>$doA2B(aAFunction, aBFunction, numberOfDoPromises, defaultTimeout, aErrorFunction, useVirtualThreads)</key>
 * Will call aAFunction with a function as argument that should be used to "send" values to aBFunction. aBFunction will be call asynchronously in individual
 * $do up to the numberOfDoPromises limit. The defaultTimeout it 2500ms. If aErrorFunction is defined it will received any exceptions thrown from aBFunction with the corresponding arguments array.
 * If useVirtualThreads is true it will use virtual threads to execute aBFunction. If useVirtualThreads is false (default) it will use the thread pool.
 * Use virtual threads if you want to execute aBFunction without blocking the current thread (IO bound operations / high concurrency).
 * </odoc>
 */
const $doA2B = function(aAFn, aBFn, noc, defaultTimeout, aErrorFunction, useVirtualThreads) {
	var recs = $atomic(), srecs = $atomic(), trecs = $atomic()
	var noc  = _$(noc).isNumber().default(getNumberOfCores())
	var id   = md5(aAFn.toString() + aBFn.toString()) + (Math.random()*100000000000000000)
	defaultTimeout = _$(defaultTimeout).isNumber().default(2500)

	var B = function(aObj) {
		var cc = recs.inc()
		srecs.inc()
		while(cc > noc) { $await(id).wait(defaultTimeout); cc = recs.get(); }
		if (useVirtualThreads) {
			$doV(() => {
				aBFn(aObj)
				//aBFn.apply(this, arguments)
				recs.dec()
				trecs.inc()
				$await(id).notify()
			}).catch((e) => {
				recs.dec()
				trecs.inc()
				$await(id).notify()
				aErrorFunction(e, aObj)
				//aErrorFunction(e, arguments)
			});
		} else {
			$do(() => {
				aBFn(aObj)
				//aBFn.apply(this, arguments)
				recs.dec()
				trecs.inc()
				$await(id).notify()
			}).catch((e) => {
				recs.dec()
				trecs.inc()
				$await(id).notify()
				aErrorFunction(e, aObj)
				//aErrorFunction(e, arguments)
			});
		}

		$await(id).notify()
	}
 
	aAFn(B)
	$await(id).notify()

	do { $await(id).wait(defaultTimeout); } while(recs.get() > 0 && srecs.get() != trecs.get())
	$await(id).destroy()
};

/**
 * <odoc>
 * <key>$do(aFunction, aRejFunction) : oPromise</key>
 * Instantiates and returns a oPromise. If you provide aFunction, this aFunction will be executed async in a thread and oPromise
 * object will be immediatelly returned. Optionally this aFunction can receive a resolve and reject functions for to you use inside
 * aFunction to provide a result with resolve(aResult) or an exception with reject(aReason). If you don't call theses functions the
 * returned value will be used for resolve or any exception thrown will be use for reject. You can use the "then" method to add more
 * aFunction that will execute once the previous as executed successfully (in a stack fashion). The return/resolve value from the
 * previous function will be passed as the value for the second. You can use the "catch" method to add aFunction that will receive
 * a string or exception for any exception thrown with the reject functions. You can also provide aRejFunction to work as a "catch"
 * method as previously described before. The returned oPromise also exposes a cancel method to interrupt the corresponding running
 * thread (similar to the Threads plugin capabilities) and reject the promise chain.
 * </odoc>
 */
const $do = function(aFunction, aRejFunction) {
	return new oPromise(aFunction, aRejFunction);
};

/**
 * <odoc>
 * <key>$doV(aFunction, aRejFunction) : oPromise</key>
 * Equivalent to $do but using virtual threads (if available) to execute the aFunction. This will allow the aFunction to be executed
 * without blocking the current thread. If aFunction is not provided it will return a new oPromise that will be resolved
 * when the first executor is added to it. If aRejFunction is provided it will be used as a "catch" method for the oPromise. The
 * returned oPromise also exposes a cancel method to interrupt the corresponding running thread (similar to the Threads plugin
 * capabilities) and reject the promise chain.
 * </odoc>
 */
const $doV = function(aFunction, aRejFunction) {
	return new oPromise(aFunction, aRejFunction, true)
}

/**
 * <odoc>
 * <key>$doAll(anArray) : oPromise</key>
 * Returns an oPromise that will be resolved when all oPromise part of the anArray are fullfiled. If any of the oPromises
 * fails/rejects the returned oPromise will also be rejected/fail.
 * </odoc>
 */
const $doAll = function(anArray) {
	return new oPromise().all(anArray);
};

/**
 * <odoc>
 * <key>$doFirst(anArray) : oPromise</key>
 * Returns an oPromise that will be resolved when any oPromise part of the anArray is fullfiled. If any of the oPromises
 * fails/rejects the returned oPromise will also be rejected/fail.
 * </odoc>
 */
const $doFirst = function(anArray) {
	return new oPromise().race(anArray);
};

/**
 * <odoc>
 * <key>$doWait(aPromise, aWaitTimeout) : oPromise</key>
 * Blocks until aPromise is fullfilled or rejected. Optionally you can specify aWaitTimeout, in milliseconds, as an
 * overall deadline for the wait: once it elapses $doWait returns even if aPromise hasn't settled yet (the caller
 * is then responsible for checking aPromise's state and, if still pending, cancelling it to reclaim the thread
 * pool slot).
 * Returns aPromise.
 * </odoc>
 */
const $doWait = function(aPromise, aWaitTimeout) {
	_$(aPromise, "aPromise").check(v => { return v instanceof oPromise }).$_()

	var __sfn = aP => { try { return aP.state.get() } catch(e) { sleep(25); return __ } }
	var __efn = aP => { try { return aP.executing.get() } catch(e) { sleep(25); return __ } }
	var __ffn = aP => { try { return aP.__f.get() } catch(e) { sleep(25); return __ } }
	// Bounded variant: a plain aP.__f.get() blocks indefinitely if the underlying task never completes,
	// which would make aWaitTimeout a no-op. get(timeout, unit) lets the caller's elapsed-time check re-run.
	var __ffnT = (aP, aMs) => {
		try {
			if (isUnDef(aP.__f)) { sleep(25); return __ }
			return aP.__f.get(Math.max(1, aMs), java.util.concurrent.TimeUnit.MILLISECONDS)
		} catch(e) { return __ }
	}

	if (isDef(aWaitTimeout)) {
		var init = now();
		while(__sfn(aPromise) != aPromise.states.FULFILLED &&
				__sfn(aPromise) != aPromise.states.FAILED &&
				(__efn(aPromise) || !aPromise.executors.isEmpty()) &&
				((now() - init) < aWaitTimeout)) {
			__ffnT(aPromise, aWaitTimeout - (now() - init))
		}
		while(((now() - init) < aWaitTimeout) && (__efn(aPromise) || !aPromise.executors.isEmpty())) {
			__ffnT(aPromise, aWaitTimeout - (now() - init))
		}
	} else {
		while(__sfn(aPromise) != aPromise.states.FULFILLED && 
			  __sfn(aPromise) != aPromise.states.FAILED &&
			  (isUnDef(aPromise.__f) || __efn(aPromise) || !aPromise.executors.isEmpty())) {
			__ffn(aPromise)
		}
		while((isUnDef(aPromise.__f) || __efn(aPromise) || !aPromise.executors.isEmpty())) {
			__ffn(aPromise)
		}
	}

	return aPromise;
}

const $sh = function(aString, aIn) {
	var __sh = function(aCmd, aIn) {
		this.q = [];
		this.wd = __;
		this.fcb = __;
		this.t = __;
		this.dw = __;
		this.ecb = __
		ow.loadFormat();
		if (ow.format.isWindows()) this.encoding = "cp850"; else this.encoding = __;
		if (isDef(aCmd)) this.q.push({ cmd: aCmd, in: aIn });
	};

	/**
	 * <odoc>
	 * <key>$sh.useEncoding(aEncoding) : $sh</key>
	 * Forces the aEncoding to be used.
	 * </odoc>
	 */
	__sh.prototype.useEncoding = function(aEncoding) {
		this.encoding = aEncoding;
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.dontWait(aBooleanValue) : $sh</key>
	 * If aBooleanValue = true the execution won't wait for output (default: false).
	 * </odoc>
	 */
	__sh.prototype.dontWait = function(aFlag) {
		_$(aFlag, "dontWait flag").isBoolean().$_();
		this.dw = aFlag;
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.envs(aMap, includeExisting) : $sh</key>
	 * Uses aMap of strings as the environment variables map. If includeExisting = true it will include the current environment variables also,
	 * with values explicitly provided in aMap taking precedence.
	 * </odoc>
	 */
	__sh.prototype.envs = function(aMap, includeExisting) {
		aMap = _$(aMap, "envs map").isMap().default({});
		if (includeExisting) aMap = merge(getEnvs(), aMap)
		this.envs = aMap;
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.sh(aCmd, aIn) : $sh</key>
	 * When executing aCmd (with .exec) sets additional aCmds (with the optional corresponding aIn) to use.
	 * </odoc>
	 */
	__sh.prototype.sh = function(aCmd, aIn) {
		if (isDef(aCmd)) this.q.push({ cmd: aCmd, in: aIn });
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.pwd(aPwd) : $sh</key>
	 * When executing aCmd (with .exec) use aPwd as the current working directory.
	 * </odoc>
	 */
	__sh.prototype.pwd = function(aPwd) {
		this.wd = aPwd;
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.cb(aCallbackFunc) : $sh</key>
	 * When executing aCmd (with .get) use aCallbackFunc function.
	 * </odoc>
	 */
	__sh.prototype.cb = function(aCallback) {
		this.fcb = () => { return aCallback; };
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.exitcb(aFunction) : $sh</key>
	 * When executing aCmd if aFunction is provided it will be called to determine if the execution should continue or not. If aFunction returns "destroy"
	 * the execution will try to be destroyed. If aFunction returns "force" the execution will be forced to stop. 
	 * </odoc>
	 */
	__sh.prototype.exitcb = function(aExitCallback) {
		this.ecb = () => { return aExitCallback }
		return this
	}

	/**
	 * <odoc>
	 * <key>$sh.prefix(aPrefix, aTemplate) : $sh</key>
	 * When executing aCmd (with .get) it will use ow.format.streamSHPrefix with aPrefix and optionally aTemplate.
	 * </odoc>
	 */
	__sh.prototype.prefix = function(aPrefix, aTemplate) {
		aPrefix = _$(aPrefix, "prefix").isString().default("sh")
		var parent = this
		var aFn = (s, isE) => {
			if (isE) parent._fcbE += s+"\n"; else parent._fcbO += s+"\n"
		}
		this.fcb = () => { return ow.format.streamSHPrefix(aPrefix, this.encoding, __, aTemplate, aFn) }
		return this
	};

	/**
	 * <odoc>
	 * <key>$sh.timeout(aTimeout) : $sh</key>
	 * When executing aCmd (with .exec) uses aTimeout.
	 * </odoc>
	 */
	__sh.prototype.timeout = function(aTimeout) {
		this.t = aTimeout;
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.mkdir(aDir) : $sh</key>
	 * Immediately creates aDir before executing aCmd (with .exec).
	 * </odoc>
	 */
	__sh.prototype.mkdir = function(aDir) {
		io.mkdir(aDir);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.mv(aSource, aTarget) : $sh</key>
	 * Immediately moves aSource to aTarget before executing aCmd (with .exec).
	 * </odoc>
	 */
	__sh.prototype.mv = function(aSource, aTarget) {
		io.mv(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.cp(aSource, aTarget) : $sh</key>
	 * Immediately copies aSource to aTarget before executing aCmd (with .exec).
	 * </odoc>
	 */
	__sh.prototype.cp = function(aSource, aTarget) {
		io.cp(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.rename(aSource, aTarget) : $sh</key>
	 * Immediately renames aSource to aTarget before executing aCmd (with .exec).
	 * </odoc>
	 */
	__sh.prototype.rename = function(aSource, aTarget) {
		io.rename(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.rm(aFilePath) : $sh</key>
	 * Immediately removes aFilePath before executing aCmd (with .exec).
	 * </odoc>
	 */
	__sh.prototype.rm = function(aFilePath) {
		io.rm(aFilePath);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$sh.get(aIdx) : Object</key>
	 * Immediately copies the result of executing aCmd string or array (and any other commands in queue added using sh).
	 * If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * </odoc>
	 */
	__sh.prototype.get = function(aIdx) {
		var res = [];
		for(var ii in this.q) {
			if (isDef(this.q[ii].cmd)) {
				this._fcbE = ""
				this._fcbO = ""
				var _res = merge(sh(this.q[ii].cmd, this.q[ii].in, this.t, false, this.wd, true, (isDef(this.fcb) ? this.fcb() : __), this.encoding, this.dw, this.envs, (isDef(this.ecb) ? this.ecb() : __)), this.q[ii]);
				if (isDef(this.fcb)) {
					_res.stdout = this._fcbO.slice(0,-1)
					_res.stderr = this._fcbE.slice(0,-1)
				}
				res.push(_res);
				if (isDef(this.fe)) {
					var rfe = this.fe(_res);
					if (isDef(rfe) && rfe == false) {
						if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
					}
				}
			}
		}

		if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
	};
	
	/**
	 * <odoc>
	 * <key>$sh.getJson(aIdx) : Object</key>
	 * Immediately copies the result of executing aCmd string or array (and any other commands in queue added using sh) trying to parse it as json (will ingore non json content).
	 * If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * </odoc>
	 */
	__sh.prototype.getJson = function(aIdx) {
		var res = this.get(aIdx);

		if (isArray(res)) {
			for(var ii in res) {
				res[ii].stdout = jsonParse(res[ii].stdout, __, __, true)
				res[ii].stderr = jsonParse(res[ii].stderr, __, __, true)
			}
		} else {
			res.stdout = jsonParse(res.stdout, __, __, true)
			res.stderr = jsonParse(res.stderr, __, __, true)
		}

		return res;
	};

	/**
	 * <odoc>
	 * <key>$sh.getJsSlon(aIdx) : Object</key>
	 * Immediately copies the result of executing aCmd string or array (and any other commands in queue added using sh) trying to parse it as json or slon.
	 * If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * </odoc>
	 */
	__sh.prototype.getJsSlon = function(aIdx) {
		var res = this.get(aIdx)

		if (isArray(res)) {
			for(var ii in res) {
				res[ii].stdout = af.fromJSSLON(res[ii].stdout)
				res[ii].stderr = af.fromJSSLON(res[ii].stderr)
			}
		} else {
			res.stdout = af.fromJSSLON(res.stdout)
			res.stderr = af.fromJSSLON(res.stderr)
		}

		return res
	}

	/**
	 * <odoc>
	 * <key>$sh.getYaml(aIdx) : Object</key>
	 * Immediately copies the result of executing aCmd string or array (and any other commands in queue added using sh) trying to parse it as yaml.
	 * If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * </odoc>
	 */
	__sh.prototype.getYaml = function(aIdx) {
		var res = this.get(aIdx)

		if (isArray(res)) {
			for(var ii in res) {
				res[ii].stdout = af.fromYAML(res[ii].stdout)
				res[ii].stderr = af.fromYAML(res[ii].stderr)
			}
		} else {
			res.stdout = af.fromYAML(res.stdout)
			res.stderr = af.fromYAML(res.stderr)
		}

		return res
	}

	/**
	 * <odoc>
	 * <key>$sh.exec(aIdx) : Object</key>
	 * Immediately copies the result of executing aCmd string or array (and any other commands in queue added using sh).
	 * If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * </odoc>
	 */
	__sh.prototype.exec = function(aIdx) {
		var res = [];
		for(var ii in this.q) {
			if (isDef(this.q[ii].cmd)) {
				var _res = merge(sh(this.q[ii].cmd, this.q[ii].in, this.t, true, this.wd, true, (isDef(this.fcb) ? this.fcb() : __), this.encoding, this.dw, this.envs, (isDef(this.ecb) ? this.ecb() : __)), this.q[ii])
				res.push(_res);
				if (isDef(this.fe)) {
					var rfe = this.fe(_res);
					if (isDef(rfe) && rfe == false) {
						if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
					}
				}
			}
		}

		if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
	};

	/**
	 * <odoc>
	 * <key>$sh.exit(aFunc) : $sh</key>
	 * Sets aFunc function to execute after the execution of aCmd (with .exec).
	 * </odoc>
	 */
	__sh.prototype.exit = function(aFunc) {
		this.fe = aFunc;
		return this;
	};

	return new __sh(aString, aIn);
};

const $ssh = function(aMap) {
	/**
	 * <odoc>
	 * <key>$ssh.$ssh(aMap) : $ssh</key>
	 * Builds an object to allow access through ssh. aMap should be a ssh string with the format: ssh://user:pass@host:port/identificationKey?timeout=1234&amp;compression=true or
	 * a map with the keys: host, port, login, pass, id (file key) / key (string representation), compress and timeout. See "help SSH.SSH" for more info.
	 * </odoc>
	 */
	var __ssh = function(aMap) {
		this.q = [];
		this.fcb = __;
		this.t = __;
		this.ppty = __;

		plugin("SSH");
		aMap = _$(aMap).$_("Please provide a ssh map or an URL");
		this.map = aMap;
		this.ssh = this.__connect(aMap);
	};

	__ssh.prototype.__getssh = function() {
		if (isUnDef(this.ssh)) this.ssh = this.__connect(this.map);
		return this.ssh;
	};

	__ssh.prototype.__getsftp = function() {
		if (isUnDef(this.sftp)) this.sftp = this.__connect(this.map);
		return this.sftp;
	};

	__ssh.prototype.__connect = function(aMap) {
		var s;

		if (isMap(aMap)) {
			aMap.port = _$(aMap.port).isNumber().default(22);
			aMap.compress = _$(aMap.compress).isBoolean().default(false);
			if (isDef(aMap.url)) aMap.host = aMap.url;
		}
		if (!(aMap instanceof SSH)) {
			if (isString(aMap.key)) {
				this.__f = io.createTempFile("__oaf_ssh_", ".oaf");
				io.writeFileString(this.__f, aMap.key);
				aMap.id = this.__f;
			}
			s = new SSH((isString(aMap) ? aMap : aMap.host), aMap.port, aMap.login, aMap.pass, aMap.id, aMap.compress, aMap.timeout);
		} else {
			s = aMap;
		}
		return s;
	};

	/**
	 * <odoc>
	 * <key>$ssh.sh(aCmd, aIn) : $ssh</key>
	 * Sets aCmd to be executed with an optional aIn (stdin) on the remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.sh = function(aCmd, aIn) {
		if (isDef(aCmd)) this.q.push({ cmd: aCmd, in: aIn });
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.pwd(aPwd) : $ssh</key>
	 * Sets aPwd directory for getting and sending files to a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.pwd = function(aPwd) {
		this.__getsftp.cd(aPwd);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.timeout(aTimeout) : $ssh</key>
	 * Sets aTimeout in ms for the ssh/sftp connection to a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.timeout = function(aTimeout) {
		this.t = aTimeout;
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.cb(aCallback) : $ssh</key>
	 * Sets aCallback function to execute during the execution of commands on a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.cb = function(aCallback) {
		this.fcb = () => { return aCallback; };
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.prefix(aPrefix, aTemplate) : $ssh</key>
	 * When executing aCmd (with .get) it will use ow.format.streamSHPrefix with aPrefix and optionally aTemplate.
	 * </odoc>
	 */
	__ssh.prototype.prefix = function(aPrefix, aTemplate) {
		aPrefix = _$(aPrefix, "prefix").isString().default("sh");
		ow.loadFormat();
		this.fcb = () => { return ow.format.streamSHPrefix(aPrefix, this.encoding, "\n", aTemplate) };
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.mkdir(aDirectory) : $ssh</key>
	 * Creates aDirectory via SFTP on a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.mkdir = function(aDir) {
		this.__getsftp().mkdir(aDir);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.getFile(aSource, aTarget) : $ssh</key>
	 * Gets aSource filepath and stores it locally on aTarget from a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.getFile = function(aSource, aTarget) {
		this.__getsftp().sftpGet(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.putFile(aSource, aTarget) : $ssh</key>
	 * Puts aSource local filepath and stores it remotely in aTarget on a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.putFile = function(aSource, aTarget) {
		this.__getsftp().sftpPut(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.rename(aSource, aTarget) : $ssh</key>
	 * Renames aSource filepath to aTarget filepath on a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.rename = function(aSource, aTarget) {
		this.__getsftp().rename(aSource, aTarget);
		return this;
	};
	
		/**
	 * <odoc>
	 * <key>$ssh.listFiles(aRemotePath) : Array</key>
	 * Returns an array of maps with the listing of aRemotePath provided.
	 * </odoc>
	 */
	__ssh.prototype.listFiles = function(aPath) {
		var lst = this.__getsftp().listFiles(aPath);
		this.close();
		return (isDef(lst) ? lst.files : []);
	};

	/**
	 * <odoc>
	 * <key>$ssh.rm(aFilePath) : $ssh</key>
	 * Remove aFilePath from a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.rm = function(aFilePath) {
		this.__getsftp().rm(aFilePath);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.rmdir(aFilePath) : $ssh</key>
	 * Removes a directory from a remote host defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.rmdir = function(aFilePath) {
		this.__getsftp().rmdir(aFilePath);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.pty(aFlag) : $ssh</key>
	 * Sets the flag to use or not a pty term allocation on the ssh connection to a remote host defined by aMap (host, port, login, pass, id, key, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.pty = function(aFlag) {
		this.ppty = aFlag;
		return this;
	};

	/**
	 * <odoc<
	 * <key>$ssh.key(aKeyString) : $ssh</key>
	 * Sets the key aKeyString to be used in replacement to id.
	 * </odoc>
	 */
	__ssh.prototype.key = function(aKey) {
		this.key = aKey;
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.close() : $ssh</key>
	 * Closes a remote host connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.close = function() {
		if (isDef(this.ssh)) this.ssh.close();
		if (isDef(this.sftp)) this.sftp.close();
		if (isDef(this.__f)) io.rm(this.__f);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.tunnelLocal(aLocalPort, aRemoteHost, aRemotePort) : $ssh</key>
	 * Creates a local tunnel mapping aLocalPort to aRemoteHost:aRemotePort using the ssh connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.tunnelLocal = function(aLocalPort, aRemoteHost, aRemotePort) {
		this.__getssh().tunnelLocal(aLocalPort, aRemoteHost, aRemotePort);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.tunnelLocalBind(aLocalInterface, aLocalPort, aRemoteHost, aRemotePort) : $ssh</key>
	 * Creates a local tunnel mapping aLocalInterface:aLocalPort to aRemoteHost:aRemotePort using the ssh connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.tunnelLocalBind = function(aLocalInterface, aLocalPort, aRemoteHost, aRemotePort) {
		this.__getssh().tunnelLocalBind(aLocalInterface, aLocalPort, aRemoteHost, aRemotePort);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.tunnelRemote(aRemotePort, aLocalAddress aLocalPort) : $ssh</key>
	 * Creates a remote tunnel mapping aRemotePort to aLocalAddress:aLocalPort using the ssh connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.tunnelRemote = function(aRemotePort, aLocalAddress, aLocalPort) {
		this.__getssh().tunnelRemote(aRemotePort, aLocalAddress, aLocalPort);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.tunnelRemoteBind(aRemoteInterface, aRemotePort, aLocalAddress aLocalPort) : $ssh</key>
	 * Creates a remote tunnel mapping aRemoteInterface:aRemotePort to aLocalAddress:aLocalPort using the ssh connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.tunnelRemoteBind = function(aRemoteInterface, aRemotePort, aLocalAddress, aLocalPort) {
		this.__getssh().tunnelRemoteBind(aRemoteInterface, aRemotePort, aLocalAddress, aLocalPort);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ssh.delTunnelLocal(aLocalInterface, aLocalPort) : $ssh</key>
	 * Deletes a local tunnel mapping aLocalInterface:aLocalPort
	 * </odoc>
	 */
	__ssh.prototype.delTunnelLocal = function(aLocalInterface, aLocalPort) {
		this.__getssh().delTunnelLocal(aLocalInterface, aLocalPort)
		return this
	}

	/**
	 * <odoc>
	 * <key>$ssh.delTunnelRemote(aRemoteInterface, aRemotePort) : $ssh</key>
	 * Deletes a remote tunnel mapping aRemoteInterface:aRemotePort
	 * </odoc>
	 */
	__ssh.prototype.delTunnelRemote = function(aRemoteInterface, aRemotePort) {
		this.__getssh().delTunnelRemote(aRemoteInterface, aRemotePort)
		return this
	}

	/**
	 * <odoc>
	 * <key>$ssh.get(aIdx) : Object</key>
	 * Executes a list of commands previously set on a remote host connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * IO is not inherit. If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * </odoc>
	 */
	__ssh.prototype.get = function(aIdx) {
		var res = [];
		if (isDef(this.t)) this.__getssh().setTimeout(this.t);
		for(var ii in this.q) {
			if (isDef(this.q[ii].cmd)) {
				var _res = merge(this.__getssh().exec(this.q[ii].cmd, this.q[ii].in, false, this.ppty, true, (isDef(this.fcb) ? this.fcb() : __)), this.q[ii]);
				res.push(_res);
				if (isDef(this.fe)) {
					var rfe = this.fe(_res, this);
					if (isDef(rfe) && rfe == false) {
						if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
					}
				}
			}
		}

		this.close();
		if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
	};
	
	/**
	 * <odoc>
	 * <key>$ssh.getJson(aIdx) : Object</key>
	 * Executes a list of commands previously set on a remote host connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * IO is not inherit. If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * The stdout and stderr will be pre-parsed from json to objects.
	 * </odoc>
	 */
	__ssh.prototype.getJson = function(aIdx) {
		var res = this.get(aIdx);

		if (isArray(res)) {
			for(var ii in res) {
				res[ii].stdout = jsonParse(res[ii].stdout);
				res[ii].stderr = jsonParse(res[ii].stderr);
			}
		} else {
			res.stdout = jsonParse(res.stdout);
			res.stderr = jsonParse(res.stderr);
		}

		return res;
	};

	/**
	 * <odoc>
	 * <key>$ssh.exec(aIdx) : Array</key>
	 * Executes a list of commands previously set on a remote host connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * IO is inherit. If aIdx is provided it will return the map entry for the corresponding command on the array otherwise it will return the array.
	 * </odoc>
	 */
	__ssh.prototype.exec = function(aIdx) {
		var res = [];
		if (isDef(this.t)) this.__getssh().setTimeout(this.t);
		for(var ii in this.q) {
			if (isDef(this.q[ii].cmd)) {
				var _res = merge(this.__getssh().exec(this.q[ii].cmd, this.q[ii].in, true, this.ppty, true, (isDef(this.fcb) ? this.fcb() : __)), this.q[ii]);
				res.push(_res);
				if (isDef(this.fe)) {
					var rfe = this.fe(_res, this);
					if (isDef(rfe) && rfe == false) {
						if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
					}
				}
			}
		}

		this.close();
		if (isNumber(aIdx) && isDef(res[aIdx])) return res[aIdx]; else return res;
	};

	/**
	 * <odoc>
	 * <key>$ssh.exit(aFunc) : $ssh</key>
	 * Sets a callback aFunc to execute upon a command execution s a remote host connection defined by aMap (host, port, login, pass, id, compress and timeout).
	 * </odoc>
	 */
	__ssh.prototype.exit = function(aFunc) {
		this.fe = aFunc;
		return this;
	};

	return new __ssh(aMap);
};

/**
 * <odoc>
 * <key>$ftp.$ftp(aMap) : $ftp</key>
 * Builds an object to allow access through ftp/ftps. aMap should be a ftp/ftps string with the format:
 * ftp://user:pass@host:port/?timeout=1234&amp;passive=true&amp;binary=true or
 * ftps://user:pass@host:port/?timeout=1234&amp;passive=true&amp;binary=true&amp;implicit=false&amp;protocol=TLS or
 * a map with the keys: host, port, login, pass, secure, implicit, protocol, passive, binary and timeout.
 * See "help FTP.FTP" for more info.
 * </odoc>
 */
const $ftp = function(aMap) {
	var __ftp = function(aMap) {
		plugin("FTP");
		aMap = _$(aMap).$_("Please provide a ftp/ftps map or an URL");
		this.map = aMap;
		this.ftp = this.__connect(aMap);
	};

	__ftp.prototype.__getftp = function() {
		if (isUnDef(this.ftp)) this.ftp = this.__connect(this.map);
		return this.ftp;
	};

	__ftp.prototype.__connect = function(aMap) {
		var f;

		if (isMap(aMap)) {
			aMap.secure = _$(aMap.secure).isBoolean().default(false);
			aMap.implicit = _$(aMap.implicit).isBoolean().default(false);
			aMap.port = _$(aMap.port).isNumber().default((aMap.secure && aMap.implicit ? 990 : 21));
			aMap.protocol = _$(aMap.protocol).isString().default("TLS");
			aMap.passive = _$(aMap.passive).isBoolean().default(true);
			aMap.binary = _$(aMap.binary).isBoolean().default(true);
			if (isDef(aMap.url)) aMap.host = aMap.url;
		}

		if (!(aMap instanceof FTP)) {
			f = new FTP((isString(aMap) ? aMap : aMap.host), aMap.port, aMap.login, aMap.pass, aMap.secure, aMap.implicit, aMap.protocol, aMap.passive, aMap.binary, aMap.timeout);
		} else {
			f = aMap;
		}

		return f;
	};

	/**
	 * <odoc>
	 * <key>$ftp.cd(aPath) : $ftp</key>
	 * Changes the current remote working directory.
	 * </odoc>
	 */
	__ftp.prototype.cd = function(aPath) {
		this.__getftp().cd(aPath);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.pwd() : String</key>
	 * Returns the current remote working directory.
	 * </odoc>
	 */
	__ftp.prototype.pwd = function() {
		var res = this.__getftp().pwd();
		this.close();
		return res;
	};

	/**
	 * <odoc>
	 * <key>$ftp.timeout(aTimeout) : $ftp</key>
	 * Sets aTimeout in ms for the ftp/ftps connection to a remote host defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.timeout = function(aTimeout) {
		this.__getftp().setTimeout(aTimeout);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.passive(isPassive) : $ftp</key>
	 * Sets the passive mode for the ftp/ftps connection.
	 * </odoc>
	 */
	__ftp.prototype.passive = function(isPassive) {
		this.__getftp().setPassiveMode(isPassive);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.binary(isBinary) : $ftp</key>
	 * Sets the file transfer mode between binary and ascii.
	 * </odoc>
	 */
	__ftp.prototype.binary = function(isBinary) {
		this.__getftp().setBinaryMode(isBinary);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.mkdir(aDirectory) : $ftp</key>
	 * Creates aDirectory via FTP/FTPS on a remote host defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.mkdir = function(aDir) {
		this.__getftp().mkdir(aDir);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.getFile(aSource, aTarget) : $ftp</key>
	 * Gets aSource filepath and stores it locally on aTarget from a remote host defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.getFile = function(aSource, aTarget) {
		this.__getftp().ftpGet(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.putFile(aSource, aTarget) : $ftp</key>
	 * Puts aSource local filepath or Java stream and stores it remotely in aTarget on a remote host defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.putFile = function(aSource, aTarget) {
		this.__getftp().ftpPut(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.rename(aSource, aTarget) : $ftp</key>
	 * Renames aSource filepath to aTarget filepath on a remote host defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.rename = function(aSource, aTarget) {
		this.__getftp().rename(aSource, aTarget);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.listFiles(aRemotePath) : Array</key>
	 * Returns an array of maps with the listing of aRemotePath provided.
	 * </odoc>
	 */
	__ftp.prototype.listFiles = function(aPath) {
		var lst = this.__getftp().listFiles(aPath);
		this.close();
		return (isDef(lst) ? lst.files : []);
	};

	/**
	 * <odoc>
	 * <key>$ftp.rm(aFilePath) : $ftp</key>
	 * Remove aFilePath from a remote host defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.rm = function(aFilePath) {
		this.__getftp().rm(aFilePath);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.rmdir(aFilePath) : $ftp</key>
	 * Removes a directory from a remote host defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.rmdir = function(aFilePath) {
		this.__getftp().rmdir(aFilePath);
		return this;
	};

	/**
	 * <odoc>
	 * <key>$ftp.close() : $ftp</key>
	 * Closes a remote host connection defined by aMap.
	 * </odoc>
	 */
	__ftp.prototype.close = function() {
		if (isDef(this.ftp)) this.ftp.close();
		return this;
	};

	return new __ftp(aMap);
};

/**
 * <odoc format="markdown">
 * <key>$csv(aMap) : $csv</key>
 * <![CDATA[
 * Provides a shortcut to access CSV functionality. Optionally you can provide options through `aMap`.
 *
 * Examples:
 *
 * ```javascript
 * $csv().fromInArray(anArray)
 * $csv().fromInFile("test.csv").toOutArray()
 * $csv().fromInFile("test.csv").toOutFn(m => print( af.toSLON(m) ))
 * $csv().fromInString( $csv().fromInArray( io.listFiles(".").files ) ).toOutArray()
 * ```
 * ]]>
 * </odoc>
 */
const $csv = function(aMap) {
	var _s = {
		quoteMode: "MINIMAL", withHeader: true
	}
	aMap = _$(aMap, "aMap").isMap().default({})
	_s = merge(_s, aMap)

	var _to, _from
	var csv = new CSV()

	var _r = {
		fromInFn: fn => {
			var wasUnDef = false
			if (isUnDef(_to)) {
				_to = af.newOutputStream()
				wasUnDef = true
			}
			csv.setStreamFormat(_s)
			csv.toStream(_to, function() { 
				var res = fn() 
				if (isMap(res)) {
					Object.keys(res).forEach(k => {
						switch(descType(res[k])) {
						case "undefined":
							res[k] = null
							break
						case "date" :
							res[k] = res[k].toISOString()
							break
						case "map"  :
						case "array":
							res[k] = stringify(res, __, "")
						}
					})
					return res
				}
			})
			_to.close()
			return (wasUnDef ? _to.toString() : true)
		},
		fromInArray: (ar, fn) => {
			ar = _$(ar, "array").isArray().default([])
			var ari = ar.length
			fn = _$(fn, "fn").isFunction().default(() => (ari >= 0 ? clone(ar[ar.length - ari--]) : __))

			if (ari <= 0) return ""
			
			_s.withHeaders = Object.keys(ar[0])
			csv.setStreamFormat(_s)
			return _r.fromInFn(fn)
		},
		fromInString: s => {
			_from = af.fromString2InputStream(s)
			return _r
		},
		toOutStream: aS => {
			_to = aS
			return _r
		},
		toOutFile: (aF, append) => {
			append = _$(append, "append").isBoolean().default(false)
			_to = io.writeFileStream(aF, append)
			if (append) _r.setHeader(false)
			return _r
		},
		fromInFile: aF => {
			_from = io.readFileStream(aF)
			return _r
		},
		fromInStream: aS => {
			_from = aS
			return _r 
		},
		toOutFn: fn => {
			if (isUnDef(_s.withHeader)) _r.setHeader(true)
			if (!isJavaObject(_from)) throw "Require 'fromStream'"

			csv.setStreamFormat(_s)
			csv.fromStream(_from, function(m) { fn(m) })
			_from.close()
			
			return true
		},
		toOutArray: () => {
			var ar = []

			_r.toOutFn(m => {
				ar.push(m)
			})			

			return ar
		},
		setFormat: aF => {
			aF = _$(aF, "format").oneOf(["default", "excel", "informix_unload_csv", "informix_unload", "mysql", "rfc4180", "oracle", "postgresql_csv", "postgresql_text", "tdf"]).$_()
			_s.format = aF.toUpperCase()
			return _r
		},
		setHeader: aH => {
			aH = _$(aH, "header").isBoolean().default(true)
			_s.withHeader = aH
			return _r
		},
		withHeaders: aHs => {
			aHs = _$(aHs, "headers").isArray().$_()
			_s.withHeaders = aHs
			return _r
		},
		setQuoteMode: aM => {
			aM = _$(aM, "quoteMode").oneOf(["all", "all_non_null", "minimal", "non_numeric", "none"]).$_()
			_s.quoteMode = aM.toUpperCase()
			return _r
		},
		withDelimiter: aD => {
			aD = _$(aD, "delimiter").isString().default(",")
			_s.withDelimiter = aD
			return _r
		},
		withEscape: aE => {
			aE = _$(aE, "escape").isString().default("\"")
			_s.withEscape = aE
			return _r
		},
		withNull: aN => {
			aN = _$(aN, "null").isString().default("_NA")
			_s.withNullString = aN
			return _r
		},
		getSettings: () => {
			return _s
		},
		setSettings: s => {
			_s = s
			return _r
		}
	}

	return _r
}

/**
 * <odoc>
 * <key>$set(aKey, aValue)</key>
 * Sets aValue with aKey so it can be retrieved with $get later.
 * </odoc>
 */
const $set = function(aK, aV) {
	_$(aK, "aK").isString().$_();
	_$(aV, "aV").$_();

	if ($ch().list().indexOf("oaf::global") < 0) {
		$ch("oaf::global").create();
	}

	$ch("oaf::global").set({ k: aK }, { k: aK, v: aV });
}

/**
 * <odoc>
 * <key>$get(aKey) : Object</key>
 * Returns a value previously set with $set with aKey.
 * </odoc>
 */
const $get = function(aK) {
	_$(aK, "aK").isString().$_();

	if ($ch().list().indexOf("oaf::global") < 0) {
		$ch("oaf::global").create();
	}

	var res = $ch("oaf::global").get({ k: aK });
	
	if (isDef(res) && isDef(res.v)) return res.v; else return __;
}

/**
 * <odoc>
 * <key>$unset(aKey)</key>
 * Unset a previously set value with aKey.
 * </odoc>
 */
const $unset = function(aK) {
	_$(aK, "aK").isString().$_();

	if ($ch().list().indexOf("oaf::global") < 0) {
		$ch("oaf::global").create();
	}

	$ch("oaf::global").unset({ k: aK });
}

// Ignore unsupported preferences so existing output remains usable.
function __defaultTableFormat() {
	var format = (__colorFormat.table || {}).format
	if (isString(format)) {
		format = format.toLowerCase()
		if (["table", "stable", "ctable", "btable", "bstable"].indexOf(format) >= 0) return format
	}
	return __
}

/**
 * <odoc format="markdown">
 * <key>$output(aObj, args, aFunc, shouldReturn) : String</key>
 * <![CDATA[
 * Formats and prints `aObj` using the options in `args` (defaults to `{}`). Also available as `$o`.
 * Set `shouldReturn` to `true` to return formatted output instead of printing it.
 *
 * ## Format selection
 *
 * Use `args.__format` (or `args.__FORMAT`) to select a format. The lowercase option takes precedence.
 * Without an explicit format, `global.__format` is used when defined. Otherwise, maps and arrays use
 * `__colorFormat.table.format` when it is `table`, `stable`, `ctable`, `btable` or `bstable`;
 * all other cases default to `human`.
 *
 * | Formats | Output |
 * | --- | --- |
 * | `json`, `prettyjson`, `cjson` | Compact, indented or colored JSON. |
 * | `gb64json` | Compact JSON encoded with gzip and Base64. |
 * | `slon`, `cslon` | SLON or colored SLON. |
 * | `ndjson` | One JSON value per array element. With `shouldReturn`, returns an array of strings. Use an array as input. |
 * | `xml`, `yaml`, `cyaml`, `toon` | XML, YAML, colored YAML or TOON. |
 * | `kyaml`, `ckyaml`, `lkyaml`, `clkyaml` | KYAML and its colored (`c`), single-line flow (`l`) variants. |
 * | `table`, `stable`, `ctable` | Table, wrapped table with row separators, or colored wrapped table. Maps become single-row arrays. |
 * | `btable`, `bstable` | Unicode borderless tables; `bstable` always separates records with light rules. |
 * | `tree`, `ctree`, `cntree`, `atree` | Tree output; colored (`c`), shortened keys (`n`), or colored without tables for arrays (`a`). |
 * | `mtree`, `mntree`, `btree`, `bntree` | Uncolored trees; monochrome (`m`) or plain (`b`), with shortened-key variants (`n`). |
 * | `map` | Map-style output using `printMap`. |
 * | `html`, `jsmap` | A complete HTML document from `ow.template.html.parseMap`. |
 * | `text` | JavaScript string conversion using `String`. |
 * | `md` | Render Markdown text for the terminal, or generate Markdown from maps and arrays (see below). |
 * | `csv` | CSV from an array of maps; a single map becomes a one-row array. |
 * | `human` | Call `aFunc` with the transformed value, or use the default tree/string output. |
 *
 * ## Options
 *
 * These options also accept uppercase names (for example, `__PATH`); lowercase takes precedence.
 * Transformations run before formatting, in the order `__path`, `__from`, `__sql`.
 *
 * | Option | Purpose |
 * | --- | --- |
 * | `__path` | Select data with `$path(aObj, expression)`. |
 * | `__from` | Query data with `$from` using an nLinq expression parsed by `af.fromNLinq`. |
 * | `__sql` | Query data with `$sql`. |
 * | `__csv` | CSV configuration as a JSON or SLON string, passed to `$csv`. |
 * | `__pause` | Page printed text with `ow.format.string.pauseString`. Ignored when returning output. |
 * | `__width` | Positive integer wrapping width for `btable` and `bstable`; defaults to the available terminal width. |
 * | `__rowsep` | Enable light rules between records in `btable` (default `false`). `bstable` always enables them. |
 * | `__key` | Storage key for the `key` format (default `"res"`). |
 *
 * ## Markdown output
 *
 * For maps and arrays, `args.mdformat` accepts `structured` (default), `json` or `yaml`.
 * `structured` produces field/value tables for flat maps, column tables for arrays of flat maps,
 * lists for arrays of scalar values, and headings for nested data. Nested string sections use code fences.
 * `json` and `yaml` produce fenced code blocks. These map/array modes return or print Markdown source.
 * String input is rendered by `ow.format.withMD` for terminal display.
 *
 * ## Storing results
 *
 * The `res` format stores the transformed value with `$set("res", value)`; `key` uses `args.__key`.
 * A format named `set_NAME` stores it with `$set("NAME", value)`.
 * The `args` format writes to `args._list`, `args._map` or `args.result` according to the value type.
 * The `pm` format merges the same fields into `__pm`.
 *
 * Storage formats do not return formatted data. With `shouldReturn` omitted or false, they print a blank line.
 * The return value depends on the format: usually a string, an array of strings for `ndjson`, or undefined.
 * `human` does not forward the return value from `aFunc`, including the default formatter.
 * A custom `aFunc` is responsible for its own printing.
 *
 * ## Examples
 *
 * ```javascript
 * var rows = [{ name: "alpha", count: 2 }, { name: "beta", count: 5 }];
 * $output(rows, { __format: "btable", __width: 80, __rowsep: true });
 *
 * // Capture formatted text without printing.
 * var json = $output(rows, { __format: "prettyjson" }, __, true);
 *
 * // Select part of an object before formatting.
 * $output({ items: rows }, { __path: "items", __format: "yaml" });
 *
 * // Generate Markdown source from structured data.
 * var markdown = $output(rows, { __format: "md" }, __, true);
 * var fenced = $output(rows, { __format: "md", mdformat: "json" }, __, true);
 *
 * // Render Markdown text in the terminal.
 * $output("# Results\n\n**Complete**", { __format: "md" });
 * ```
 * ]]>
 * </odoc>
 */
const $output = function(aObj, args, aFunc, shouldReturn) {
	args = _$(args).default({})
	ow.loadFormat()

	var fnP = _s => {
		if (shouldReturn)
			return _s
		else {
			if (isUnDef(_s)) {
				print("")
			} else {
				if (pause) ow.format.string.pauseString(_s); else print(_s)
			}
		}
	}

	aFunc = _$(aFunc, "aFunction").isFunction().default((obj) => {
		if (isArray(obj) || isMap(obj))
			fnP(printTreeOrS(obj, __, { noansi: !__conAnsi }))
		else
			fnP(isString(obj) ? obj : stringify(obj))
	});

	var format = (isDef(global.__format) ? global.__format : ((isArray(aObj) || isMap(aObj)) ? __defaultTableFormat() || "human" : "human"))
	var path = __, csv = __, from = __, key = "res", sql = __, pause = false

	if (isDef(args.__FORMAT) && !isNull(args.__FORMAT)) format = String(args.__FORMAT).toLowerCase()
	if (isDef(args.__format) && !isNull(args.__format)) format = String(args.__format).toLowerCase()

	if (isDef(args.__PATH) && !isNull(args.__PATH)) path = String(args.__PATH)
	if (isDef(args.__path) && !isNull(args.__path)) path = String(args.__path)

	if (isDef(args.__FROM) && !isNull(args.__FROM)) from = String(args.__FROM)
	if (isDef(args.__from) && !isNull(args.__from)) from = String(args.__from)

	if (isDef(args.__SQL) && !isNull(args.__SQL)) sql = String(args.__SQL)
	if (isDef(args.__sql) && !isNull(args.__sql)) sql = String(args.__sql)

	if (isDef(args.__CSV) && !isNull(args.__CSV)) csv = args.__CSV.trim().startsWith("{") ? jsonParse(args.__CSV, true) : af.fromSLON(args.__CSV)
	if (isDef(args.__csv) && !isNull(args.__csv)) csv = args.__csv.trim().startsWith("{") ? jsonParse(args.__csv, true) : af.fromSLON(args.__csv)

	if (isDef(args.__KEY) && !isNull(args.__KEY)) key = String(args.__KEY)
	if (isDef(args.__key) && !isNull(args.__key)) key = String(args.__key)

	if (isDef(args.__PAUSE) && !isNull(args.__PAUSE)) pause = toBoolean(args.__PAUSE)
	if (isDef(args.__pause) && !isNull(args.__pause)) pause = toBoolean(args.__pause)

	var res = isDef(path) ? $path(aObj, path) : aObj
	res = isDef(from) ? $from(res).query(af.fromNLinq(from)) : res
	res = isDef(sql) ? $sql(res, sql) : res
	switch (format) {
		case "json":
			return fnP(stringify(res, __, ""))
		case "prettyjson":
			return fnP(stringify(res))
		case "cjson":
			__ansiColorFlag = true
			__conConsole = true
			return fnP(colorify(res))
		case "gb64json":
			var text = stringify(res, __, "")
            if (!shouldReturn && !pause) {
                __streamCodec.encodeText(text, java.lang.System.out, true)
                print("")
                return
            }
            var input = __streamCodec.textInput(text)
            return __streamCodec.use([input], () => fnP(__streamCodec.encodeToString(input, true)))
		case "slon":
			return fnP(ow.format.toSLON(res))
		case "cslon":
			__ansiColorFlag = true
			__conConsole = true
			return fnP(ow.format.toCSLON(res))
		case "ndjson":
			if (isArray(res)) return res.map(line => fnP(stringify(line, __, "")))
		case "xml":
			return fnP(af.fromObj2XML(res, true))
		case "yaml":
			return fnP(af.toYAML(res, __, true))
		case "kyaml":
			return fnP(af.toKYAML(res, __, true))
		case "ckyaml":
			__ansiColorFlag = true
			__conConsole = true
			return fnP(af.toKYAML(res, __, true, true))
		case "lkyaml":
			return fnP(af.toKYAML(res, __, true, __, false))
		case "clkyaml":
			return fnP(af.toKYAML(res, __, true, true, false))
		case "cyaml":
			__ansiColorFlag = true
			__conConsole = true
			return fnP(af.toYAML(res, __, true, true))
		case "toon":
			return fnP(af.toTOON(res))
		case "table":
			if (isMap(res)) res = [res]
			if (isArray(res)) return fnP(printTable(res, __, __, __conAnsi, (__conAnsi || isDef(this.__codepage) ? "utf" : __)))
			break
		case "stable":
			if (isMap(res)) res = [res]
			if (isArray(res)) return fnP(printTable(res, (__conAnsi ? isDef(__con) && __con.getTerminal().getWidth() : __), true, __conAnsi, (__conAnsi || isDef(this.__codepage) ? "utf" : __), __, true, true, true))
			break
	        case "bstable":
		case "btable":
			var tableWidth = isDef(args.__width) ? args.__width : args.__WIDTH
			// bstable always uses row separators (without changing the caller's args)
			var tableRowSep = format == "bstable" ? true : (isDef(args.__rowsep) ? args.__rowsep : args.__ROWSEP)
			if (isDef(tableWidth)) {
				if ((!isNumber(tableWidth) && !isString(tableWidth)) || String(tableWidth).trim() == "" ||
					!Number.isSafeInteger(Number(tableWidth)) || Number(tableWidth) <= 0) {
					throw new Error("btable __width must be a positive integer")
				}
				tableWidth = Number(tableWidth)
			} else if (isDef(__con) && __con != "") {
				var terminalWidth = __con.getTerminal().getWidth()
				if (terminalWidth > 0) tableWidth = terminalWidth
			}
			if (isMap(res)) res = [res]
			if (isArray(res)) return fnP(printTable(res, tableWidth, true, __conAnsi, "borderless", __, true, toBoolean(tableRowSep) === true, true))
			break
		case "ctable":
			__ansiColorFlag = true
			__conConsole = true
			if (isMap(res)) res = [res]
			if (isArray(res)) return fnP(printTable(res, (__conAnsi ? isDef(__con) && __con.getTerminal().getWidth() : __), true, __conAnsi, (__conAnsi || isDef(this.__codepage) ? "utf" : __), __, true, false, true))
			break
		case "tree":
			return fnP(printTreeOrS(res, __, { noansi: !__conAnsi, mono: false, color: false }))
		case "ctree":
			__ansiColorFlag = true
			__conConsole = true
			return fnP(printTreeOrS(res, __, { noansi: !__conAnsi, mono: false, color: true }))
		case "cntree":
			__ansiColorFlag = true
			__conConsole = true
			return fnP(printTreeOrS(res, __, { fullKeySize: false, noansi: !__conAnsi, mono: false, color: true }))
		case "atree":
			__ansiColorFlag = true
			__conConsole = true
			return fnP(printTreeOrS(res, __, { noansi: !__conAnsi, mono: false, color: true, tableArrays: false }))
		case "mtree":
			//__ansiColorFlag = true
			//__conConsole = true
			return fnP(printTreeOrS(res, __, { noansi: true, mono: true, color: false, curved: false }))
		case "mntree":
			return fnP(printTreeOrS(res, __, { fullKeySize: false, noansi: true, mono: true, color: false, curved: false }))
		case "btree":
			return fnP(printTreeOrS(res, __, { noansi: true, mono: false, color: false }))
	  	case "bntree":
			return fnP(printTreeOrS(res, __, { fullKeySize: false, noansi: true, mono: false, color: false }))
		case "res":
			if (isDef(res)) $set("res", res)
			break
		case "key":
			if (isDef(res)) $set(key, res)
			break
		case "args":
			if (isArray(res))
				args._list = res
			else
				if (isMap(res))
					args._map = res
				else
					args.result = res
			break
		case "jsmap":
		case "html":
			var _res = ow.loadTemplate().html.parseMap(res, true)
			return fnP("<html><meta charset=\"utf-8\"><style>" + _res.css + "</style><body" + (__flags.MD_DARKMODE == "true" ? " class=\"njsmap_dark\"" : "") + ">" + _res.out + "</body></html>")
		case "text":
			return fnP(String(res))
		case "md":
			var mdcode = v => {
				var source = String(v).replace(/\r\n/g, "\n")
				var fence = "```"
				while (source.indexOf(fence) >= 0) fence += "`"
				return fence + "\n" + source + (/\n$/.test(source) ? "" : "\n") + fence
			}
			if (isMap(res) || isArray(res)) {
				var mdformat = _$(args.mdformat, "mdformat").isString().default("structured").toLowerCase()
				if ([ "structured", "json", "yaml" ].indexOf(mdformat) < 0) throw "mdformat must be one of: structured, json, yaml"

				if (mdformat == "json" || mdformat == "yaml") {
					var mdsource = mdformat == "json" ? stringify(res, __, "  ") : af.toYAML(res)
					return fnP("```" + mdformat + "\n" + mdsource.replace(/\n$/, "") + "\n```")
				}

				var mdescape = v => String(v).replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>")
				var mdvalue = v => isNull(v) ? "null" : isUnDef(v) ? "undefined" : mdescape(v)
				var mdhasOnlyValues = v => isMap(v) && Object.keys(v).every(k => !isMap(v[k]) && !isArray(v[k]))
				var mdhasOnlyValuesArray = v => isArray(v) && v.every(i => !isMap(i) && !isArray(i))
				var mdisTable = v => isArray(v) && v.length > 0 && v.every(mdhasOnlyValues)
				var mdheading = (level, title) => "#".repeat(level) + " " + String(title).replace(/\r?\n/g, " ")
				var mdmapTable = v => {
					var lines = [ "| Field | Value |", "| --- | --- |" ]
					Object.keys(v).forEach(k => lines.push("| " + mdescape(k) + " | " + mdvalue(v[k]) + " |"))
					return lines.join("\n")
				}
				var mdarrayTable = v => {
					var fields = []
					v.forEach(row => Object.keys(row).forEach(k => { if (fields.indexOf(k) < 0) fields.push(k) }))
					var lines = [ "| " + fields.map(mdescape).join(" | ") + " |", "| " + fields.map(k => "---").join(" | ") + " |" ]
					v.forEach(row => lines.push("| " + fields.map(k => mdvalue(row[k])).join(" | ") + " |"))
					return lines.join("\n")
				}
				var mdrender = (value, level, title) => {
					var lines = []
					if (isDef(title)) lines.push(mdheading(level, title), "")

					if (mdhasOnlyValues(value)) return lines.concat([ mdmapTable(value), "" ])
					if (mdhasOnlyValuesArray(value)) return lines.concat(value.map(v => "- " + mdvalue(v))).concat([ "" ])
					if (mdisTable(value)) return lines.concat([ mdarrayTable(value), "" ])

					if (isMap(value)) {
						Object.keys(value).forEach(k => { lines = lines.concat(mdrender(value[k], level + 1, k)) })
					} else if (isArray(value)) {
						value.forEach((v, i) => { lines = lines.concat(mdrender(v, level + 1, "Item " + (i + 1))) })
					} else {
						lines.push(isString(value) ? mdcode(value) : mdvalue(value), "")
					}
					return lines
				}

				return fnP(mdrender(res, 0).join("\n").replace(/\n+$/, "") + "\n")
			}
			__ansiColorFlag = true
			__conConsole = true
			return fnP(ow.format.withMD(String(res)))
		case "pm":
			var _p;
			if (isArray(res)) _p = {
				_list: res
			}
			if (isMap(res)) _p = {
				_map: res
			}
			if (isUnDef(_p)) _p = {
				result: res
			}
			__pm = merge(__pm, _p)
			break;
		case "csv":
			if (isMap(res)) res = [res]
			if (isArray(res)) {
				return fnP($csv(csv).fromInArray(res))
			}
			break
		case "map":
			return fnP(printMap(res, __, (__conAnsi || isDef(this.__codepage) ? "utf" : __), __conAnsi))
		default:
			if (format.startsWith("set_")) {
				$set(format.substring(4), res)
			} else {
				aFunc(res)
			}
	}
	return fnP(__)
}
const $o = $output

/**
 * <odoc>
 * <key>$err(exception, rethrow, returnStr, code)</key>
 * Prints the exception stack trace and the code where it was thrown. If rethrow is true it will throw the exception again. If returnStr is true it will return the string instead of printing it.
 * </odoc>
 */
const $err = function(exception, rethrow, returnStr, code) {
	// Cache the file name and line number, providing sensible defaults.
	var file = exception.fileName || ""
	var lineNum = parseInt(exception.lineNumber, 10)
	var str = isUnDef(exception.name) ? [ ansiColor("UNDERLINE,BOLD", String(exception)) ] : [ ansiColor("UNDERLINE,BOLD", `${exception.name} @${file}:${exception.lineNumber}`) ]

	if (exception.message !== undefined) {
		str.push(["\n", ansiColor("", exception.message)].join(""))
	}

	var isNavErr = (__flags.OAF_ERRSTACK && typeof exception === 'object' && exception !== null && "lineNumber" in exception)

	// If we need to print the error stack, cache the split stack lines.
	let stackLines
	if (__flags.OAF_ERRSTACK && isNavErr && exception.stack !== undefined) {
		stackLines = exception.stack.split("\n")
		// Color the entire stack at once.
		let coloredStack = stackLines.map(line => ansiColor("FAINT,ITALIC", line)).join("\n")
		str.push(["\n", coloredStack].join(""))
	}

	if (!returnStr) {
		printnl(ow.loadFormat().withSideLine(str.join(""), __, "red"))
		str = []
	}

	if (__flags.OAF_ERRSTACK && isNavErr) {
		// If no file name exists, try to extract it from the cached stack lines
		if (!file && stackLines && stackLines.length > 0 && code === undefined) {
			var matchLine = stackLines.find(r => /at [^:]+:/.test(r))
			if (matchLine) {
				file = matchLine.trim().split(" ")[1].split(":")[0]
			}
		}
		// Avoid reading file more than once by checking the cached file variable.
		if (file && io.fileExists(file)) {
			code = io.readFileString(file)
		}

		// If lineNum = 0 try to extract it from the cached stack lines
		if (code !== undefined && lineNum === 0 && stackLines && stackLines.length > 0) {
			if (stackLines[0].indexOf(":") > 0) {
				var ar = stackLines[0].match(/at [^:]+:(\d+)/);
				lineNum = parseInt(ar[1], 10)
			}
		} 

		if (code !== undefined && !isNaN(lineNum) && isFinite(lineNum)) {
			var lcode = code.split(/[\r\n]/)
			var start = Math.max(0, lineNum - 3)
			var end = Math.min(lcode.length, lineNum + 3)
			str.push(ansiColor("FAINT", "   v\n"))
			var numWidth = Math.max(String(start).length, String(end).length)
			var lnFormat = "%" + numWidth + "d"

			for (var i = start; i < end; i++) {
				var lineStr = $ft(lnFormat, i + 1) + ": " + lcode[i]
				if (i === lineNum - 1) {
					str.push([ansiColor("RED,BOLD,UNDERLINE", ["> ", lineStr].join("")), "\n"].join(""))
				} else {
					str.push(["  ", ansiColor("RED,FAINT", lineStr), "\n"].join(""))
				}
			}
		}
		if (isJavaException(exception)) {
			str.push("\n")
			var jStack = getJavaStackTrace(exception)
				.map(r => ansiColor("FAINT,ITALIC", `  at ${r.className}.${r.methodName}(${r.fileName}:${r.lineNumber})`))
				.join("\n")
			str.push(["\n", jStack].join(""))
		}
	}
	
	str = str.join("")
	if (returnStr) {
		return str
	} else {
		print(str)
	}
	
	if (rethrow) throw exception
}

Float32Array.from = function(arr) {
	var _r = new Float32Array(arr.length)
	for(var i = 0; i < arr.length; i++) {
		_r[i] = arr[i]
	}
	return _r
}
Float32Array.prototype.slice = function(start,end) {
	start = start || 0
	end = end || this.length
	var _r = new Float32Array(end - start)
	for(var i = start; i < end; i++) {
		_r[i - start] = this[i]
	}
	return _r
}
Float32Array.prototype.forEach = function(fn) {
	for(var i = 0; i < this.length; i++) {
		fn(this[i], i, this)
	}
}

var __OpenAFUserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)";
const __setUserAgent = function(aNewAgent) {
	__OpenAFUserAgent = _$(aNewAgent).isString().default(__OpenAFUserAgent);
	java.lang.System.setProperty("http.agent", __OpenAFUserAgent);
}

var console = { log: log, warn: logWarn, error: logErr };

// Startup
// -------

//$do(() => { __initializeCon(); });
//__initializeCon();

// Set logging to ERROR 
/*{
	// Issue 34
	if (java.lang.System.getProperty("java.util.logging.config.file") == null) {
		java.lang.System.setProperty("java.util.logging.config.file", "");
	}

	if (__noSLF4JErrorOnly) {
		try {
			var i = Packages.org.slf4j.LoggerFactory.getLogger(Packages.ch.qos.logback.classic.Logger.ROOT_LOGGER_NAME).getLoggerContext().getLoggerList().iterator();
			while (i.hasNext()) {
				Packages.org.slf4j.LoggerFactory.getLogger(i.next().getName()).setLevel(Packages.ch.qos.logback.classic.Level.ERROR);
			}
		} catch (e) {}
	}
};*/

// Set user agent
//{
	__setUserAgent();
//}

// Set network DNS TTL
//(function() {
	java.security.Security.setProperty("networkaddress.cache.ttl", 60);
//})();

// Set __pm
var __pm = __pmIn;
__pmOut = __pm;

__flags = merge(__flags, getEnvsDef("OAF_FLAGS", __, __, true))

if (isDef(__flags.NET_IGNORE_SSL_DOMAINS)) {
  var _a = __flags.NET_IGNORE_SSL_DOMAINS
  if (isArray(_a)) {
    ow.loadJava().setIgnoreSSLDomains(_a)
    printErr("WARNING: TLS/SSL certificate validation is disabled for network connections matching these domains: " + af.toSLON(_a))
  }
}

// Set color theme (before the profile is read)
if (isString(__flags.COLOR_THEME) && __flags.COLOR_THEME.length > 0) {
	try {
		setColorFormat(__flags.COLOR_THEME)
	} catch(e) {
		printErr("WARNING: unable to set color theme '" + __flags.COLOR_THEME + "': " + e)
	}
}

// -------------------------------------
// Profile support (must be always last)

var OPENAFPROFILE;
if (isUnDef(OPENAFPROFILE)) OPENAFPROFILE = ".openaf_profile";

(function() {
	// Archive training must not execute user or embedded startup profiles.
	if (java.lang.Boolean.getBoolean("openaf.cds.training") || java.lang.Boolean.getBoolean("openaf.test.worker")) return
	var prof = "";
	try {
		var fprof = __gHDir() + "/" + OPENAFPROFILE;
		if (io.fileExists(fprof)) {
			loadCompiled(fprof);
		}
	} catch(e) {
		if (e.message.indexOf("java.io.FileNotFoundException") < 0 &&
			e.message.indexOf("java.nio.file.NoSuchFileException") < 0) throw e;
	}

	try {
		if (af.getClass("openaf.OAFRepack").getResourceAsStream("/" + OPENAFPROFILE) != null) {
			var fprof = getOpenAFJar() + "::" + OPENAFPROFILE;
			prof = io.readFileString(fprof);
			af.compile(prof);
		}
	} catch(e) {
		if (e.message.indexOf("java.io.FileNotFoundException") < 0 &&
			e.message.indexOf("java.nio.file.NoSuchFileException") < 0 &&
			e.message.indexOf("java.io.IOException") < 0 &&
			e.message.indexOf("java.lang.NullPointerException: entry") < 0) throw e;
	}
})();

// Set HTTPD server
Packages.openaf.plugins.HTTPServer.DEFAULT_HTTP_SERVER = __flags.HTTPD_DEFAULT_IMPL

// OAF Code Integrity for script files
var __scriptfile
if (isString(__scriptfile)) {
	__codeVerify(io.readFileString(__scriptfile), __scriptfile)
}

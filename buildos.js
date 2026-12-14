// Build OpenAF
//
try {
plugin("ZIP");
ow.loadFormat()

var params = processExpr();

var OPENAF_BUILD_HOME = (isUndefined(params.withDir)) ? "." : params.withDir;
var OPENAF_JSON = (isDef(params.withJSON)) ? params.withJSON : undefined;
var OPENAF_DIST = (isDef(params.withDist)) ? params.withDist : undefined;
var OPENAF_LIB = OPENAF_BUILD_HOME + "/lib";
var OPENAF_SRC = OPENAF_BUILD_HOME + "/src";
var OPENAF_BIN = OPENAF_BUILD_HOME + "/bin";
var OPENAF_JS = OPENAF_BUILD_HOME + "/js";
var JAVAC = "javac";

function runBuildCommand(command, label) {
	// The bootstrap JAR may predate concurrent stdout/stderr draining in af.sh.
	// Merge the pipes before reading so verbose compiler failures cannot deadlock it.
	var commandArguments = new java.util.ArrayList()
	command.forEach(function(part) { commandArguments.add(String(part)) })
	var process = new java.lang.ProcessBuilder(commandArguments).redirectErrorStream(true).start()
	var output, status
	try {
		process.getOutputStream().close()
		output = af.fromBytes2String(process.getInputStream().readAllBytes())
		status = process.waitFor()
	} finally {
		if (process.isAlive()) process.destroyForcibly()
		process.getInputStream().close()
	}
	if (status != 0) throw new Error(label + " failed (exit " + status + "): " + output)
	if (output.length > 0) log(label + ": " + output)
}
var smallClassPath = "";

var EXTERNAL = false;
if (isDefined(params.external)) EXTERNAL = true;

log("Building params:");
log("   BUILD_HOME = " + OPENAF_BUILD_HOME);
log("   JSON       = " + OPENAF_JSON);
log("   DIST       = " + OPENAF_DIST);
log("   LIB        = " + OPENAF_LIB);
log("   SRC        = " + OPENAF_SRC);
log("   BIN        = " + OPENAF_BIN);
log("   JS         = " + OPENAF_JS);
log("   JAVAC      = " + JAVAC);
log("   EXTERNAL   = " + EXTERNAL);

var INTERNAL_LICENSE = "See license info in openaf.jar/LICENSE and openaf.jar/LICENSES.txt";
var EXTERNAL_LICENSE = "See license info in openaf.jar/LICENSE and openaf.jar/LICENSES.txt";

function buildDeps() {
	// Check javascript dependencies
	var l = io.listFilenames(OPENAF_BUILD_HOME + "/js");
	var ss = {};

	function u(anArr) {
		var ar = [];
		for(var ii in anArr) {
			if (ar.indexOf(anArr[ii]) < 0) ar.push(anArr[ii]);
		}

		return ar;
	}

	for (var i in l) {
		if (l[i].match(/\.js$/))
			ss[l[i]] = u(io.readFileString(l[i]).match(/plugin\([^\)]+\)/g));
	};

	return ss;
}

function buildClasspath() {
	var classpath = "";

	var listfiles = io.listFiles(OPENAF_LIB);

	if (isUndefined(listfiles)) {
		logErr("Didn't found the OPENAF_LIB. Please configure it.");
		throw new Error("OPENAF_LIB is unavailable: " + OPENAF_LIB)
	}

	for (var i in $from( listfiles.files ).sort("filename").select() ) {
		if (!listfiles.files[i].filename.match(/\.jar$/)) continue;
		if (listfiles.files[i].filename.match("af.jar")) continue;
		log("Including " + listfiles.files[i].filename);
		classpath += listfiles.files[i].filepath;
		smallClassPath += " " + listfiles.files[i].filename + "";
		if (i < (listfiles.files.length - 1)) classpath += PATHSEPARATOR;
	}

	var tmp = smallClassPath + " compiledJS.jar";
	for (var i = 0; i <= Math.floor(smallClassPath.length / 70); i++) {
		tmp = tmp.substr(0, i * 70) + "\n " + tmp.substr(i * 70, tmp.length);
	}
	smallClassPath = tmp;

	return classpath;
}

function listFiles(aPath, aFilter, aExcludeFilter) {
	var listfiles = io.listFiles(aPath);
	var arrayFiles = [];

	for (i in listfiles.files) {
		if (listfiles.files[i].isDirectory) {
			arrayFiles = arrayFiles.concat(listFiles(listfiles.files[i].filepath, aFilter, aExcludeFilter));
		} else {
			if (listfiles.files[i].filename.match(aFilter)) {
				if (!(isDefined(aExcludeFilter) && (listfiles.files[i].filepath.replace(/\\/g, "/").match(new RegExp(aExcludeFilter)) != null)))
					arrayFiles.push(listfiles.files[i].filepath);
			}
		}
	}

	return arrayFiles;
}

function buildSource() {
	var sourcePath = "";

	log("Finding sources...");
	var excludeFilter;
	excludeFilter = "plugins/Wedo";
	var arrayList = listFiles(OPENAF_SRC, new RegExp(".+\.java$"), excludeFilter);
	log("Found #" + arrayList.length + " java sources.");
	sourcePath = arrayList

	return sourcePath;
}

// MAIN
// ----
log("Init build");
var os = java.lang.System.getProperty("os.name") + "";
var PATHSEPARATOR = (os.match(/Windows/)) ? ";" : ":";

// Get Java version and determine if we need the unsafe memory access flag
var javaVersion = Number(java.lang.System.getProperty("java.version").split(".")[0]);
var javaUnsafeFlag = (javaVersion < 23) ? "--sun-misc-unsafe-memory-access=allow " : "";
log("Java version detected: " + javaVersion + " (unsafe flag: " + (javaUnsafeFlag !== "" ? "enabled" : "disabled") + ")");

var dateFormat = new java.text.SimpleDateFormat("yyyyMMdd");
var release = (isDef(params.withVersion)) ? params.withVersion : dateFormat.format(new java.util.Date());

log("Building release " + release);
var classpath = buildClasspath();

log("Changing AFCmdOS for release = " + release);
var javaAFCmd = io.readFileString(OPENAF_SRC + "/openaf/AFCmdBase.java");
javaAFCmd = javaAFCmd.replace(/public static String VERSION = "([0-9]+)";/m, "public static String VERSION = \"" + release + "\";");

if (EXTERNAL)
	javaAFCmd = javaAFCmd.replace(/public static String LICENSE = "([^\"]+)";/m, "public static String LICENSE = \"" + EXTERNAL_LICENSE + "\";");
else
	javaAFCmd = javaAFCmd.replace(/public static String LICENSE = "([^\"]+)";/m, "public static String LICENSE = \"" + INTERNAL_LICENSE + "\";");

if (isDef(OPENAF_DIST))
	javaAFCmd = javaAFCmd.replace(/public static String DISTRIBUTION = "([^\"]+)";/m, "public static String DISTRIBUTION = \"" + OPENAF_DIST + "\";");

io.writeFileString(OPENAF_SRC + "/openaf/AFCmdBase.java", javaAFCmd);

log("Changing openaf.js variables according with release");
var jsOpenAF = io.readFileString(OPENAF_BUILD_HOME + "/js/openaf.js");
if (EXTERNAL)
	jsOpenAF = jsOpenAF.replace(/var noHomeComms = ([a-z]+);/m, "var noHomeComms = true;");
else
	jsOpenAF = jsOpenAF.replace(/var noHomeComms = ([a-z]+);/m, "var noHomeComms = false;");

io.writeFileString(OPENAF_BUILD_HOME + "/js/openaf.js", jsOpenAF);

io.rm(OPENAF_BIN);
io.mkdir(OPENAF_BIN);
var cmd = [JAVAC, "-cp", classpath, "-encoding", "UTF-8", "-source", "21", "-target", "21", "-Xlint:deprecation", "-d", OPENAF_BIN].concat(buildSource())
log("Compiling...");
runBuildCommand(cmd, "Java compilation")
runBuildCommand([JAVAC, "-source", "21", "-target", "21", "-d", OPENAF_BIN, OPENAF_SRC + "/openaf/Launcher.java"], "Launcher compilation")
;["openaf/AFCmdOS.class", "openaf/Launcher.class", "openaf/CompileJS2Java.class"].forEach(function(name) {
	if (!io.fileExists(OPENAF_BIN + "/" + name)) throw new Error("Missing compiled class: " + name)
})

var tempJar = new ZIP(io.readFileBytes(OPENAF_BUILD_HOME + "/jar-in-jar-loader.zip"));
var binFiles = listFiles(OPENAF_BIN, new RegExp("\.class$"));
log("#" + binFiles.length + " binary files identified.");
binFiles = binFiles.concat(classpath.split(PATHSEPARATOR));
//var transformPathBin = (os.match(/Windows/)) ? OPENAF_BIN.replace(/\//g, "\\") : OPENAF_BIN;
//var transformPathLib = (os.match(/Windows/)) ? OPENAF_LIB.replace(/\//g, "\\") : OPENAF_LIB;
var transformPathBin = OPENAF_BIN;
var transformPathLib = OPENAF_LIB;
for (var i in binFiles) {
	tempJar.putFile(binFiles[i].replace(transformPathLib, "").replace(transformPathBin, "").replace(/\\/g, "/").replace(/^\//, ""), io.readFileBytes(binFiles[i]));
}

log("Adding extra files...");

var packjson = io.readFile(OPENAF_BUILD_HOME + "/.package.json");
packjson.version = release + "";
//tempJar.putFile("log4j.properties", io.readFileBytes(OPENAF_BUILD_HOME + "/log4j.properties"));
tempJar.putFile("versionsAndDeps.json", io.readFileBytes(OPENAF_BUILD_HOME + "/versionsAndDeps.json"));
tempJar.putFile("LICENSE", io.readFileBytes(OPENAF_BUILD_HOME + "/LICENSE"));
tempJar.putFile("LICENSES.txt", io.readFileBytes(OPENAF_BUILD_HOME + "/LICENSES.txt"));
/*if (isUnDef(OPENAF_JSON)) {
	tempJar.putFile("openaf.json", io.readFileBytes(OPENAF_BUILD_HOME + "/openaf.json"));
        log("Added " + OPENAF_BUILD_HOME + "/openaf.json...");
} else {
	tempJar.putFile("openaf.json", io.readFileBytes(OPENAF_JSON));
        log("Added " + OPENAF_JSON + "...");
}*/
tempJar.putFile(".package.json", af.fromString2Bytes(beautifier(packjson)));

log("Adding css files...");
var cssList = listFilesRecursive(OPENAF_BUILD_HOME + "/css");
for (i in cssList) {
	var file = cssList[i];
	if (file.isFile) {
		tempJar.putFile(file.filepath.replace(OPENAF_BUILD_HOME, "").replace(/\\/g, "/").replace(/^\//, ""), io.readFileBytes(OPENAF_BUILD_HOME + "" + file.filepath.replace(OPENAF_BUILD_HOME, "")));
	}
};

log("Adding fonts files...");
var fontsList = listFilesRecursive(OPENAF_BUILD_HOME + "/fonts");
for (i in fontsList) {
	var file = fontsList[i];
	if (file.isFile) {
		tempJar.putFile(file.filepath.replace(OPENAF_BUILD_HOME, "").replace(/\\/g, "/").replace(/^\//, ""), io.readFileBytes(OPENAF_BUILD_HOME + "" + file.filepath.replace(OPENAF_BUILD_HOME, "")));
	}
}

log("Adding hbs files...");
var hbsList = listFilesRecursive(OPENAF_BUILD_HOME + "/hbs");
for (i in hbsList) {
	var file = hbsList[i];
	if (file.isFile) {
		tempJar.putFile(file.filepath.replace(OPENAF_BUILD_HOME, "").replace(/\\/g, "/").replace(/^\//, ""), io.readFileBytes(OPENAF_BUILD_HOME + "" + file.filepath.replace(OPENAF_BUILD_HOME, "")));
	}
}

var jsList = io.listFiles(OPENAF_BUILD_HOME + "/js").files;
var origjssha = {
	files: []
};
var destjssha = {
	files: []
};
try {
	origjssha = io.readFile(OPENAF_BUILD_HOME + "/buildSHA.json");
} catch (e) {}

io.mkdir(OPENAF_BUILD_HOME + "/jsmin");
// jslib/ must start empty: compileJS2Java below always (re)writes classes 0..N-1 for a script's
// current function count, but addCompiledClasses() zips in every file matching the script's name
// prefix. If a script's function count ever decreases between builds, higher-numbered classes from
// the previous build survive as dead weight and get bundled into openaf.jar anyway.
io.rm(OPENAF_BUILD_HOME + "/jslib")
io.mkdir(OPENAF_BUILD_HOME + "/jslib");

var zipJSlib = new ZIP();
var validationForCompile = (filename) => { return (filename != "synaptic.js" && filename != "nlinqParse.js" && filename != "sqlParse.js" && filename != "slonParse.js" && filename != "materialize.js" && filename != "materialize2.js" && filename != "handlebars.js" && filename != "chart.js" && filename != "jquery.js" && filename != "highlight.js" && filename != "brainjs.js"); };
var validationForRequireCompile = (filename) => { return (filename == "regression.js" || filename == "handlebars.js" || filename == "showdown.js" || filename == "synaptic.js" || filename == "nlinqParse.js" || filename == "sqlParse.js" || filename == "slonParse.js"); };

var ojson = (isDef(OPENAF_JSON) ? OPENAF_JSON : OPENAF_BUILD_HOME + "/openaf.json");
if (io.fileExists(ojson)) {
	log("Loading " + ojson + "...")
	var txt = io.readFileString(ojson)
	var s = io.readFileString(OPENAF_BUILD_HOME + "/js/openaf.js")
	
	s = s.replace(/(\/\/ BEGIN_SET__OPENAF\n)(.+\n)+(\/\/ END_SET__OPENAF\n)/m, "$1" + txt + "\n$3")
	log("Rewriting " + OPENAF_BUILD_HOME + "/js/openaf.jar...")
	io.writeFileString(OPENAF_BUILD_HOME + "/js/openaf.js", s)
}

var compileJS2Java = (classfile, script, path) => {
	var tmpFile = io.createTempFile("build_", ".js");
	try {
		io.writeFileString(tmpFile, script)
		runBuildCommand([ow.format.getJavaHome() + "/bin/java", "-classpath", OPENAF_BIN + PATHSEPARATOR + OPENAF_LIB + "/js.jar", "openaf.CompileJS2Java", classfile, tmpFile, path], classfile)
		if (!io.fileExists(path + "/" + classfile + ".class")) throw new Error("Missing compiled script: " + classfile)
	} finally {
		io.rm(tmpFile)
	}
}

var addCompiledClasses = (baseName) => {
	var listfiles = io.listFiles(OPENAF_BUILD_HOME + "/jslib")
	if (isUndefined(listfiles) || isUndefined(listfiles.files)) return
	for (var i in listfiles.files) {
		var f = listfiles.files[i]
		if (f.isDirectory) continue
		if (f.filename.indexOf(baseName) != 0) continue
		if (!f.filename.match(/\.class$/)) continue
		zipJSlib.putFile(f.filename, io.readFileBytes(f.filepath))
	}
}

var compileErrors = new java.util.concurrent.ConcurrentLinkedQueue()
//for(i in jsList) {
parallel4Array(jsList, function (i) {
try {	
	var file = i;
	if (file.isFile) {
		//if (file.filename == 'ow.waf.js' || file.filename == 'ow.portal.js') return i;
		log("Adding " + file.filename);
		// oafp is already minified. Keep its original resource and avoid the local oafp.js cache name.
		if (file.filename == "oafp.js") {
			var bundledClass = "openaf_bundled_oafp_js"
			var bytes = io.readFileBytes(OPENAF_JS + "/oafp.js")
			var code = af.fromBytes2String(bytes, "UTF-8").replace(/^#![^\n]*\n/, "//\n")
			compileJS2Java(bundledClass, code, OPENAF_BUILD_HOME + "/jslib")
			sync(function() {
				tempJar.putFile("js/oafp.js", bytes)
				addCompiledClasses(bundledClass)
			}, tempJar)
			return i
		}

		if (file.filename !== 'example.js' &&
			file.filename !== 'underscore.js' &&
			file.filename !== 'materialize.js' &&
			file.filename !== 'materialize2.js' &&
			file.filename !== 'showdown.js' &&
			file.filename !== 'stream.js' &&
			file.filename !== 'js-yaml.js' &&
			file.filename !== 'highlight.js' &&
			file.filename !== 'ajv.js' &&
			file.filename !== 'fusejs.js' &&
			file.filename !== 'handlebars.js' &&
			file.filename !== 'lodash.js' &&
			file.filename !== 'nlinq.js' &&
			file.filename !== 'sqlParse.js' &&
			file.filename !== 'nlinqParse.js' &&
			file.filename !== 'slonParse.js' &&
			file.filename !== 'brainjs.js' &&
			file.filename !== 'chart.js' &&
 			file.filename !== 'jquery.js') {

			var doIt = true;
			var origF = $from(origjssha.files).equals("file", file.filename).select();
			if (origF.length > 0) {
				if (sha1(io.readFileStream(OPENAF_BUILD_HOME + "/js/" + file.filename)) == origF[0].orig &&
					sha1(io.readFileStream(OPENAF_BUILD_HOME + "/jsmin/" + file.filename)) == origF[0].dest) {
					destjssha.files.push(origF[0]);
					doIt = false;
				}
			}

		if (doIt) {
			log("-> Compiling " + file.filename);
			var compilerCommand = [ow.format.getJavaHome() + "/bin/java"]
			if (javaUnsafeFlag.trim().length > 0) compilerCommand.push(javaUnsafeFlag.trim())
			runBuildCommand(compilerCommand.concat(["-jar", OPENAF_BUILD_HOME + "/compiler.jar", "--language_out", "ECMASCRIPT_2019", "--env", "CUSTOM", "--strict_mode_input", "false", "--rewrite_polyfills", "false", "--js", OPENAF_BUILD_HOME + "/js/" + file.filename, "--js_output_file", OPENAF_BUILD_HOME + "/jsmin/" + file.filename]), file.filename + " minification")
			log("<- Compiled  " + file.filename);
			destjssha.files.push({
				file: file.filename,
				orig: sha1(io.readFileStream(OPENAF_BUILD_HOME + "/js/" + file.filename)),
				dest: sha1(io.readFileStream(OPENAF_BUILD_HOME + "/jsmin/" + file.filename))
			});

		}			try {
				log("Compiling from minimized " + file.filename + "...");
			  if (validationForCompile(file.filename))
			    //af.compileToClasses(file.filename.replace(/\./g, "_"), io.readFileString(OPENAF_BUILD_HOME + "/jsmin/" + file.filename), OPENAF_BUILD_HOME + "/jslib");
				compileJS2Java(file.filename.replace(/\./g, "_"), io.readFileString(OPENAF_BUILD_HOME + "/jsmin/" + file.filename), OPENAF_BUILD_HOME + "/jslib");
			  if (validationForRequireCompile(file.filename))
			    //af.compileToClasses(file.filename.replace(/\./g, "_"), "var __" + file.filename.replace(/\./g, "_") + " = function(require, exports, module) {" + io.readFileString(OPENAF_BUILD_HOME + "/jsmin/" + file.filename) + "}", OPENAF_BUILD_HOME + "/jslib");
				compileJS2Java(file.filename.replace(/\./g, "_"), "var __" + file.filename.replace(/\./g, "_") + " = function(require, exports, module) {" + io.readFileString(OPENAF_BUILD_HOME + "/jsmin/" + file.filename) + "}", OPENAF_BUILD_HOME + "/jslib");
			} catch(e) {
				throw new Error("Error while compiling to java classes ('" + file.filename + "'): " + e)
			}
			sync(function () {
				tempJar.putFile("js/" + file.filename, io.readFileBytes(OPENAF_BUILD_HOME + "/jsmin/" + file.filename));
				if (validationForCompile(file.filename) || validationForRequireCompile(file.filename)) addCompiledClasses(file.filename.replace(/\./g, "_"))
			}, tempJar);
		} else {
			try {
				log("Compiling from source " + file.filename + "...");
				if (validationForCompile(file.filename))
				  //af.compileToClasses(file.filename.replace(/\./g, "_"), io.readFileString(OPENAF_BUILD_HOME + "/js/" + file.filename), OPENAF_BUILD_HOME + "/jslib");
				  compileJS2Java(file.filename.replace(/\./g, "_"), io.readFileString(OPENAF_BUILD_HOME + "/js/" + file.filename), OPENAF_BUILD_HOME + "/jslib")
				if (validationForRequireCompile(file.filename))
				  //af.compileToClasses(file.filename.replace(/\./g, "_"), "var __" + file.filename.replace(/\./g, "_") + " = function(require, exports, module) {" + io.readFileString(OPENAF_BUILD_HOME + "/js/" + file.filename) + "}", OPENAF_BUILD_HOME + "/jslib");			 
				  compileJS2Java(file.filename.replace(/\./g, "_"), "var __" + file.filename.replace(/\./g, "_") + " = function(require, exports, module) {" + io.readFileString(OPENAF_BUILD_HOME + "/js/" + file.filename) + "}", OPENAF_BUILD_HOME + "/jslib")
			  } catch(e) {
				  throw new Error("Error while compiling to java classes ('" + file.filename + "'): " + e)
			  }   
			sync(function () {
				tempJar.putFile("js/" + file.filename, io.readFileBytes(OPENAF_BUILD_HOME + "/js/" + file.filename));
				if (validationForCompile(file.filename) || validationForRequireCompile(file.filename)) addCompiledClasses(file.filename.replace(/\./g, "_"))
			}, tempJar);
		}
	}
	return i;
} catch(e) {
	compileErrors.add(i.filename + ": " + e)
}
return true;
});
if (!compileErrors.isEmpty()) throw new Error("JavaScript compilation failed: " + compileErrors.toString())

tempJar.putFile("compiledJS.jar", zipJSlib.generate({"compressionLevel": 9}));
zipJSlib.close();

try {
	io.writeFile(OPENAF_BUILD_HOME + "/buildSHA.json", destjssha);
} catch (e) {
	sprintErr(e);
}

// Build Manifest
log("Adding manifest");
var manifest = "Manifest-Version: 1.0\n";
manifest += "Rsrc-Class-Path: ./" + smallClassPath + "\n";
manifest += "Class-Path: .\n";
//manifest += "Rsrc-Main-Class: openaf._AFCmdOS\n";
manifest += "Rsrc-Main-Class: openaf.Launcher\n";
manifest += "Main-Class: org.eclipse.jdt.internal.jarinjarloader.JarRsrcLoader\n";
tempJar.putFile("META-INF/MANIFEST.MF", af.fromString2Bytes(manifest));
tempJar.putFile("META-INF/services/javax.script.ScriptEngineFactory", af.fromString2Bytes("openaf.OAFEngineFactory"));

// Build ODoc
try {
	log("Building ODoc documentation");
	var helpFiles = {
		"odoc": OPENAF_BUILD_HOME + "/js/odoc.js",
		"ow.test": OPENAF_BUILD_HOME + "/js/owrap.test.js",
		"ow.desktop": OPENAF_BUILD_HOME + "/js/owrap.desktop.js",
		"ow.screen": OPENAF_BUILD_HOME + "/js/owrap.screen.js",
		"ow.format": OPENAF_BUILD_HOME + "/js/owrap.format.js",
		"ow.template": OPENAF_BUILD_HOME + "/js/owrap.template.js",
		"ow.java": OPENAF_BUILD_HOME + "/js/owrap.java.js",
		"ow.net": OPENAF_BUILD_HOME + "/js/owrap.net.js",
		"ow.server": OPENAF_BUILD_HOME + "/js/owrap.server.js",
		"ow.obj": OPENAF_BUILD_HOME + "/js/owrap.obj.js",
		"ow.ai": OPENAF_BUILD_HOME + "/js/owrap.ai.js",
		"ow.ch": OPENAF_BUILD_HOME + "/js/owrap.ch.js",
		"ow.oJob": OPENAF_BUILD_HOME + "/js/owrap.oJob.js",
		"ow.sec": OPENAF_BUILD_HOME + "/js/owrap.sec.js",
		"ow.metrics": OPENAF_BUILD_HOME + "/js/owrap.metrics.js",
        "ow.instrumentation": OPENAF_BUILD_HOME + "/js/owrap.instrumentation.js",
		"ow.python": OPENAF_BUILD_HOME + "/js/owrap.python.js",
		"ow.debug": OPENAF_BUILD_HOME + "/js/owrap.debug.js",
		"ow.obook": OPENAF_BUILD_HOME + "/js/owrap.oBook.js",
		"afbase": OPENAF_BUILD_HOME + "/src/openaf/AFBase.java",
		"io": OPENAF_BUILD_HOME + "/src/openaf/IOBase.java",
		"iocore": OPENAF_BUILD_HOME + "/src/openaf/core/IO.java",
		"csv": OPENAF_BUILD_HOME + "/src/openaf/core/CSV.java",
		"db": OPENAF_BUILD_HOME + "/src/openaf/core/DB.java",
		"console": OPENAF_BUILD_HOME + "/src/openaf/plugins/Console.java",
		"threads": OPENAF_BUILD_HOME + "/src/openaf/plugins/Threads.java",
		"email": OPENAF_BUILD_HOME + "/src/openaf/plugins/Email.java",
		"http": OPENAF_BUILD_HOME + "/src/openaf/plugins/HTTP.java",
		"httpd": OPENAF_BUILD_HOME + "/src/openaf/plugins/HTTPServer.java",
		"jmx": OPENAF_BUILD_HOME + "/src/openaf/plugins/JMX.java",
		"jmxserver": OPENAF_BUILD_HOME + "/src/openaf/plugins/JMXServer.java",
		"ssh": OPENAF_BUILD_HOME + "/src/openaf/plugins/SSH.java",
		"snmp": OPENAF_BUILD_HOME + "/src/openaf/plugins/SNMP.java",
		"snmpd": OPENAF_BUILD_HOME + "/src/openaf/plugins/SNMPServer.java",
		"xml": OPENAF_BUILD_HOME + "/src/openaf/plugins/XML.java",
		//"xls": OPENAF_BUILD_HOME + "/src/openaf/plugins/XLS.java",
		//"svn": OPENAF_BUILD_HOME + "/src/openaf/plugins/SVN.java",
		//"git": OPENAF_BUILD_HOME + "/src/openaf/plugins/GIT.java",
		//"smb": OPENAF_BUILD_HOME + "/src/openaf/plugins/SMB.java",
		"zip": OPENAF_BUILD_HOME + "/src/openaf/plugins/ZIP.java",
		//"ignite": OPENAF_BUILD_HOME + "/src/openaf/plugins/Ignite.java",
		"bsdiff": OPENAF_BUILD_HOME + "/src/openaf/plugins/BSDiff.java",
		"scope": OPENAF_BUILD_HOME + "/js/openaf.js",
		"scopesigil": OPENAF_BUILD_HOME + "/js/openafsigil.js",
		"index": OPENAF_BUILD_HOME + "/js/example.js"
	};

	// Use the checkout's parser so the bootstrap version cannot omit newer oDoc entries.
	af.load(OPENAF_BUILD_HOME + "/js/odoc.js")
	var helpGen = new ODocsGen(helpFiles)
	// Keep lazy reporter documentation in the existing ow.test help subject.
	helpGen.odoc["ow.test"].addAll(helpGen.genODoc(OPENAF_BUILD_HOME + "/js/owrap.test.report.js").getAll())
	var helpDocs = helpGen.getODoc()
	new ODocs(OPENAF_BUILD_HOME + "/", helpDocs).save()
	log("Generating oDoc for Web");
	io.mkdir(OPENAF_BUILD_HOME + "/odocweb");
	new ODocs(OPENAF_BUILD_HOME + "/odocweb", helpDocs).saveWeb()
	tempJar.putFile(".odoc.db", io.readFileBytes(OPENAF_BUILD_HOME + "/.odoc.db"));
} catch (e) {
	throw new Error("Could not build ODoc documentation: " + e)
}

if (isUnDef(OPENAF_JSON)) {
	tempJar.putFile("openaf.json", io.readFileBytes(OPENAF_BUILD_HOME + "/openaf.json"));
        log("Added " + OPENAF_BUILD_HOME + "/openaf.json...");
} else {
	tempJar.putFile("openaf.json", io.readFileBytes(OPENAF_JSON));
        log("Added " + OPENAF_JSON + "...");
}

tempJar.putFile("ojob.json", io.readFileBytes(OPENAF_BUILD_HOME + "/ojob.json"))
log("Added " + OPENAF_BUILD_HOME + "/ojob.json")

//Build deps
log("Building dependencies");
io.writeFileString(OPENAF_BUILD_HOME + "/dependencies.json", stringify(buildDeps()));

log("Creating the openaf.jar in " + OPENAF_BUILD_HOME);
var jarTarget = new java.io.File(OPENAF_BUILD_HOME + "/openaf.jar").getCanonicalFile().toPath()
var jarCandidate = jarTarget.resolveSibling(".openaf-build-" + genUUID() + ".jar")
try {
	tempJar.generate2File(String(jarCandidate), { compressionLevel: 9 }, true)
	tempJar.close()
	var builtJar = new java.util.jar.JarFile(jarCandidate.toFile())
	try {
		;["openaf/AFCmdOS.class", "openaf/Launcher.class", "compiledJS.jar", "META-INF/MANIFEST.MF"].forEach(function(name) {
			if (isNull(builtJar.getEntry(name))) throw new Error("Missing JAR entry: " + name)
		})
	} finally {
		builtJar.close()
	}
	if (java.nio.file.Files.exists(jarTarget) && java.nio.file.Files.getFileStore(jarTarget).supportsFileAttributeView("posix")) {
		java.nio.file.Files.setPosixFilePermissions(jarCandidate, java.nio.file.Files.getPosixFilePermissions(jarTarget))
	}
	// The candidate is on the same filesystem; a failed atomic replacement leaves the old JAR intact.
	java.nio.file.Files.move(jarCandidate, jarTarget, java.nio.file.StandardCopyOption.ATOMIC_MOVE, java.nio.file.StandardCopyOption.REPLACE_EXISTING)
} finally {
	java.nio.file.Files.deleteIfExists(jarCandidate)
}

log("Done build");
} catch (e) {
	logErr("Build failed: " + e)
	exit(1)
}

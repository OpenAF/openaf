// OPack cli
// Copyright 2025 Nuno Aguiar

// ****
// DATA
// ****

// Verbs to be used
var verbs = {
  "lock": {help:"Generate opack.lock.json from opack.sources.json",optionshelp:[]},
  "lock-update": {help:"Refresh the reviewed archive graph",optionshelp:[]},
  "outdated": {help:"Compare configured archives with opack.lock.json",optionshelp:[]},
  "verify-lock": {help:"Verify the locked graph and archive hashes",optionshelp:["-offline"]},
  "frozen": {help:"Install the exact locked graph",optionshelp:["-offline"]},
	"info": {
		"help"        : "Provides information about the current package.",
		"optionshelp" : [ "If no option is provided will look for the package in the current directory.",
		                  "If an URL is provided will look for the package in the repository.",
		                  "Else it will try to access the directory specified." ]
	},
	"search": {
		"help"        : "Searches for a keyword on the repository.",
		"optionshelp" : [ "Searches the keyword passed as an option." ]
	},
	"install": {
		"help"        : "Install a package",
		"optionshelp" : [ "Provide the path or URL to the package directory or opack file.",
		                  "'-d'       : Installation directory for package.",
		                  "'-force'   : Force installation",
		                  "'-repo'    : Use an alternatively repository for dependencies",
		                  "'-deps'    : Automatically try to install dependencies",
		                  "'-useunzip': Accepted for compatibility; uses safe internal streaming",
						  "'-noverify': Don't run hash verification on the end",
						  "'-cred'    : Provide authentication credentials (e.g. user:pass)",
		                  "'-arg'     : Pass an argument to the pre/post install scripts"]
	},
	"erase": {
		"help"        : "Deletes a package",
		"optionshelp" : [ "Remove a registered package by name or installation path",
		                  "Delete only registered files and empty package directories",
		                  "'-force': Force operation even with package dependencies",
		                  "'-arg'  : Pass an argument to the pre/post erase scripts"]
	},
	"update": {
		"help"		  : "Updates a package",
		"optionshelp" : [ "Keep unlisted files. Remove registered files absent from the new version.",
				"'-all'       : Tries to update all packages locally installed",
				"'-cred'      : Provide authentication credentials (e.g. user:pass)",
				"'-noerase'   : Skip erase hooks and initial deletion, still remove obsolete files",
			  "'-erasefolder': Remove the old folder only if empty before installation"]
	},
	"exec": {
		"help"		  : "Executes code from an installed package",
		"optionshelp" : [ "Loads the main script of a local installed package." ]
	},
	"list": {
		"help"        : "List installed packages",
		"optionshelp" : []
	},
	"pack": {
		"help"        : "Generates a opack file from a packaging directory",
		"optionshelp" : [ "Regenerates the package metadata before creating the opack file.",
		                  "'--exclude a,b': Exclude top-level files or directories named a or b while generating the file list.",
		                  "'--includeSCM' : Include source control directories such as .git and .svn.",
		                  "If you previously ran genpack with --exclude, provide the same --exclude options to pack." ]
	},
	"genpack": {
		"help"        : "Generates a package.json for packaging.",
		"optionshelp" : [ "'--exclude a,b': Exclude top-level files or directories named a or b while generating the file list.",
		                  "'--includeSCM' : Include source control directories such as .git and .svn." ]
	},
	"add2db": {
		"help"        : "Add an already installed package to the local OpenPack database",
		"optionshelp" : []
 	},
 	"remove4db": {
 		"help"        : "Remove a package entry from the local OpenPack database",
 		"optionshelp" : ["Provide the path to the entry to remove.",
		                  "'-i'       : Remove package entries interactively.",]
	},
	"script": {
		"help"        : "Creates a shell script, on the current path, to execute a opack (--script)"
	},
	"daemon": {
		"help"        : "Creates a shell script, on the current path, to execute an opack as a daemon (--daemon)"
	},
	"ojob"  : {
		"help"        : "Creates a shell script, on the current path, to execute an opack as a ojob (--ojob)"
	},	 
 	"add2remotedb": {},
	"remove2remotedb": {},
	"help" : {}
};

plugin("ZIP");
plugin("HTTP");
ow.loadFormat();
ow.loadObj();

var localDB;
var remoteDB;
var verb;
var arg;
var __remoteUser;
var __remotePass;
var __remoteCredentialScope

// *********
// FUNCTIONS
// *********

// ----------------------------------------------------------
// HELP
// ----------------------------------------------------------

// Provide a help screen
function showHelp() {
	print("Usage: opack [verb] [package/path] [options]\n")
	print("Install, update and erase process independent packages even after a failure.")
	print("The summary includes completed operations. Exit status is 0 on success and 1 if any operation failed.")
	print("Each verb requires a package, except update -all, which succeeds with an empty database.")
	print("In OpenAF, oPack() throws an Error with verb, stats and failures (package and reason).\n")

	var maxVerb = 0;
	for (let i in verbs) {
		if (i.length > maxVerb) maxVerb = i.length;
	}

    print("Verbs:\n");
	for(let i in verbs) {
		var verb = verbs[i];

		if (!isUnDef(verb["help"])) {
			print("   " + i + repeat(maxVerb - i.length + 1, ' ') + " - " + verb.help );
			for(let j in verb.optionshelp) {
				print(repeat(maxVerb, ' ') + "          " + verb.optionshelp[j]);
			}
		}
	}

	print("");
	print("(version " + af.getVersion() + ", " + Packages.openaf.AFCmdBase.LICENSE +")");
}

// Own the archive snapshot for a package operation, including update's nested install.
function withPackageArchives(action, inherited) {
	if (isDef(inherited)) return action(inherited)
	var archives = Object.create(null)
	try {
		return action(archives)
	} finally {
		Object.keys(archives).forEach(url => removePackageStaging(archives[url].root))
	}
}

function removePackageStaging(root) {
	try { io.rm(root) } catch(e) { logErr("Cannot remove package staging directory: " + e) }
}

function isRemoteOPack(url) {
	return /^https?:\/\//i.test(url) && /\.(opack|jar)$/i.test(url.split(/[?#]/, 1)[0])
}

// Stream a remote archive into private numbered files before interpreting the manifest.
function getHTTPOPack(url, archives, required, snapshot) {
	if (isDef(archives[url])) return archives[url]
	log("Retrieving " + opackDiagnostic(url))
	var root, input, zip
	try {
		// Give ZIP entries no control over temporary paths.
		root = String(java.nio.file.Files.createTempDirectory("openaf-opack-stage-"))
		var files = Object.create(null), paths = Object.create(null), index = 0
		input = snapshot ? io.readFileStream(snapshot) : execHTTPWithCred(url.replace(/ /g, "%20"), "GET", "", {}, true, __, true)
		zip = Packages.openaf.core.ArchiveLimits.opackZip(input)
		try {
			var entry
			while ((entry = zip.getNextEntry()) != null) {
				var name = String(entry.getName())
				var normalized = resolvePackagePath(root, name)
				if (name.split("/").indexOf("..") >= 0) throw "Unsafe package path: " + name
				if (paths[normalized]) throw "Duplicate archive entry: " + name
				paths[normalized] = true
				if (entry.isDirectory()) continue

				var target = root + "/entry-" + (++index)
				if (name == PACKAGEJSON || name == PACKAGEYAML) zip.limitPackageManifest()
				java.nio.file.Files.copy(zip, java.nio.file.Paths.get(target))
				files[name] = target
			}
			zip.finish()
		} finally {
			zip.close()
		}

		// Select the manifest after the whole response has passed the archive limits.
		var manifest
		if (isDef(files[PACKAGEJSON])) {
			try { manifest = fromJsonYaml(io.readFileString(files[PACKAGEJSON]).replace(/\n/g, "")) } catch(e) {}
		}
		if (!isMap(manifest) && isDef(files[PACKAGEYAML])) manifest = fromJsonYaml(io.readFileString(files[PACKAGEYAML]))
		if (!isMap(manifest) || !isString(manifest.name) || manifest.name.length == 0 ||
			/[\/\\:]/.test(manifest.name) || manifest.name == "." || manifest.name == "..") {
			throw "Missing or invalid package manifest"
		}
		if (isUnDef(manifest.files)) manifest.files = Object.keys(files)
		if (!isArray(manifest.files) || manifest.files.some(file => !isString(file))) throw "Invalid package file list"
		manifest.__filelocation = "opackurl"
		archives[url] = { root: root, files: files, manifest: manifest }
		return archives[url]
	} catch(e) {
		if (isUnDef(zip) && isDef(input)) {
			try { input.close() } catch(closeError) {}
		}
		if (isDef(root)) removePackageStaging(root)
		var reason = opackDiagnostic("Can't retrieve " + url + " (" + String(e) + ")")
		if (required) throw reason
		logErr(reason)
	}
}

// ----------------------------------------------------------
// OPENPACK REMOTE DB
// ----------------------------------------------------------

// OpenPack get packages
function getRemoteDB() {
	if (!isUnDef(remoteDB)) return remoteDB

	remoteDB = getOPackRemoteDB()

	return remoteDB
}

// Add a package to a remote DB
function addRemoteDB(aPackage, aDB) {
  var packages = {};

  plugin("ZIP");

  var zip = new ZIP();
  try {
  	//zip.loadFile(aDB);

  	packages = fromJsonYaml(af.fromBytes2String(zip.streamGetFile(aDB, OPACKCENTRALJSON)));
  } catch(e) {
  }

  delete aPackage["__filelocation"];
  delete aPackage["filesHash"];
  packages[aPackage.name] = aPackage;

  try {
  	zip.streamPutFile(aDB, OPACKCENTRALJSON, af.fromString2Bytes(stringify(packages)));
  } catch(e) {
  	logErr(e.message);
  }
}

// Delete a package from a remote DB
function removeRemoteDB(aPackage, aDB) {
  var packages = {};

  plugin("ZIP");

  var zip = new ZIP();
  try {
  	//zip.loadFile(aDB);

  	packages = fromJsonYaml(af.fromBytes2String(zip.streamGetFile(aDB, OPACKCENTRALJSON)));
  } catch(e) {
  }

  delete packages[aPackage];

  try {
  	zip.streamPutFile(aDB, OPACKCENTRALJSON, af.fromString2Bytes(stringify(packages)));
	//io.writeFileBytes(aDB, zip.generate({"compressionLevel":9}));
  } catch(e) {
  	logErr(e.message);
  }
  //zip.close();
}

// ----------------------------------------------------------
// OPENPACK LOCAL DB
// ----------------------------------------------------------

// OpenPack local register add
function addLocalDB(aPackage, aTarget, failOnError) {
	var fileDB = getOpenAFPath() + "/" + PACKAGESJSON_DB;
	var homeDB = __gHDir() + "/" + PACKAGESJSON_USERDB;
	var homeDBCheck = io.fileExists(homeDB);
	var fileDBCheck = io.fileExists(fileDB);
	var includeInFileDB = true;

	try {
		if (fileDBCheck && io.fileInfo(fileDB).permissions.indexOf("w") < 0) {
			includeInFileDB = false;
			//if (homeDBCheck) {
				logWarn("'" + fileDB + "' is not accessible. Reverting to per-user oPack db.");
			//} else {
			//	throw fileDB + " is not accessible. Please check permissions.";
			//}
		}
		if (homeDBCheck && io.fileInfo(homeDB).permissions.indexOf("w") < 0) {
			throw homeDB + " is not accessible. Please check permissions.";
		}
	} catch(e) {
		if (String(e).indexOf("NoSuchFileException") < 0) {
			throw e;
		}
	}

	try {
		var fi = String(java.io.File(aTarget).getCanonicalPath())
		aTarget = fi.replace(/\/$/, "")
		var cop = getOpenAFPath().replace(/\/$/, "")
		//aTarget = String((new java.io.File(aTarget)).getCanonicalPath())
		if (aTarget.length > cop.length &&
		    aTarget.substring(0, cop.length) == cop &&
			aTarget[cop.length] == "/") {
			aTarget = "$DIR" + aTarget.substring(cop.length)
		}
	} catch(e) {
		if (failOnError) throw e
		logErr(e.message);
	}

	var packages = {};
	var zip = new ZIP();

	try {
		packages = fromJsonYaml(af.fromBytes2String(zip.streamGetFile(fileDB, PACKAGESJSON)));
	} catch(e) {
		if (e.message.indexOf("FileNotFoundException") < 0 &&
		    e.message.indexOf("NoSuchFileException") < 0) {
			if (failOnError) throw e
			logErr(e.message)
		}
	}
	if (homeDBCheck) {
		try {
			var p = fromJsonYaml(af.fromBytes2String(zip.streamGetFile(homeDB, PACKAGESJSON)))
			for (var pi in p) {
				if (pi.startsWith("$DIR")) delete p[pi]
			}
			packages = merge(p, packages)
		} catch(e) {
			if (e.message.indexOf("FileNotFoundException") < 0 &&
		        e.message.indexOf("NoSuchFileException") < 0) {
				if (failOnError) throw e
				logErr(e.message)
			}
		}
	}

	// No OpenAF on packages from files
	for(var pi in packages) { if (packages[pi].name == "OpenAF") delete packages[pi] }

	if (!isUnDef(packages)) {
		// Retire the absolute alias when saving an installation-relative entry
		if (aTarget.startsWith("$DIR/")) delete packages[fi]
		packages[aTarget] = aPackage;
	} else {
		packages = {};
		packages[aTarget] = aPackage;
	}

	try {
		if (includeInFileDB)
			zip.streamPutFile(fileDB, PACKAGESJSON, af.fromString2Bytes(stringify(packages)));
		else {
			// No OpenAF on homeDB
			for(var pi in packages) { 
				if (packages[pi].name == "OpenAF") delete packages[pi] 
				if (pi.startsWith("$DIR")) delete packages[pi]
			}
			zip.streamPutFile(homeDB, PACKAGESJSON, af.fromString2Bytes(stringify(packages)));
		}
	} catch (e) {
		if (failOnError) throw e
		logErr(e.message);
		return;
	}
	//zip.close();

	if (aPackage.name.toUpperCase() != 'OPENAF')
		log("Package " + aPackage.name + " added to local OpenPack DB");
}

// OpenPack local register get version
function getPackVersion(packageName, packag) {
	if (packageName.toUpperCase() == "OPENAF") return String(getVersion())
	
	//var packages = getLocalDB(true);
	if (isUnDef(packag)) {
		var packageFound = findLocalDBByName(packageName);

		if (!isUnDef(packageFound)) {
			return String(packageFound.version)
		} else {
			return;
		}
	} else {
		return String(packag.version)
	}
}

// OpenPack get packages
function getLocalDB(shouldRefresh) {
	if (shouldRefresh == false)
		if (!isUnDef(localDB)) return localDB;

	localDB = getOPackLocalDB();
	if (compare(localDB, {})) checkOpenAFinDB();

	return localDB;
}

// OpenPack find a package by target
function findLocalDBByTarget(aTarget) {
	var packag = getLocalDB()[aTarget]
	if (isDef(packag)) packag.__target = aTarget
	return packag
}

// OpenPack find a package by name
function findLocalDBByName(aName) {
	var packages = getLocalDB(true)

	if(isUnDef(aName) || aName.length <= 0) return;
	// Keep the selected manifest and path together, matching the runtime name index
	var res
	for (var target in packages) {
		var packag = packages[target]
		var exact = ow.format.string.separatorsToUnix(target) == ow.format.string.separatorsToUnix(aName)
		if (exact || packag.name.toUpperCase() == aName.toUpperCase()) {
			res = packag
			res.__target = target
			if (exact) break
		}
	}
	return res
}

// OpenPack find a package target by name
function findLocalDBTargetByName(aName) {
	var packages = getLocalDB();

	if(isUnDef(aName) || aName.length <= 0) return;
	var res;

	for(var target in packages) {
		var packag = packages[target];
		if (packag.name.toUpperCase() == aName.toUpperCase())  {
			res = target;
		}
	}

	return res;
}

// dependencies
function verifyDeps(packag) {
	//var packages = getOPackLocalDB();
	var results = {};

	if (isMap(packag.dependencies)) {
		log("Checking dependencies for " + packag.name + "...")
		for(let dep in packag.dependencies) {
			var version = packag.dependencies[dep]
	
			var compareTo = findLocalDBByName(dep)
			var ldep = dep.toLowerCase()
			results[ldep] = false
			if (!isUnDef(compareTo)) {
				results[ldep] = ow.format.checkVersionSpec(compareTo.version, version)
			}
		}
	}

	return results
}

// OpenPack local register remove
function removeLocalDB(aPackage, aTarget, failOnError) {
	var fileDB = getOpenAFPath() + "/" + PACKAGESJSON_DB;
	var homeDB = __gHDir() + "/" + PACKAGESJSON_USERDB;
	var homeDBCheck = io.fileExists(homeDB);
	var includeInFileDB = true;

	if (isMap(aPackage) && isDef(aPackage.name) && aPackage.name == "OpenAF") return

	if (io.fileInfo(fileDB).permissions.indexOf("w") < 0) {
		if (homeDBCheck) {
			if (io.fileInfo(homeDB).permissions.indexOf("w") < 0) {
				throw "Can't access '" + fileDB + "' neither '" + homeDB + "'.";
			}		
			includeInFileDB = false;
		} else {
			throw fileDB + " is not accessible. Please check permissions.";
		}
	}

	var fi = String(java.io.File(aTarget).getCanonicalPath())
	aTarget = fi.replace(/\/$/, "")
	var cop = getOpenAFPath().replace(/\/$/, "")

	if (aTarget.length > cop.length &&
		aTarget.substring(0, cop.length) == cop && aTarget[cop.length] == "/") {
		aTarget = "$DIR" + aTarget.substring(cop.length)
	}
	var packages = {}, packagesLocal = {};
	var zip = new ZIP();
	try {
		if (includeInFileDB) {
			packages = fromJsonYaml(af.fromBytes2String(zip.streamGetFile(fileDB, PACKAGESJSON)))
			// No OpenAF on db
			for(var pi in packages) { if (packages[pi].name == "OpenAF") delete packages[pi] }
		}
		if (homeDBCheck) {
			packagesLocal = fromJsonYaml(af.fromBytes2String(zip.streamGetFile(homeDB, PACKAGESJSON)))
			// No OpenAF on homeDB
			for(var pi in packagesLocal) { 
				if (packagesLocal[pi].name == "OpenAF") delete packagesLocal[pi] 
				if (pi.startsWith("$DIR")) delete packagesLocal[pi]
			}
		}
	} catch(e) {
		if (failOnError) throw e
		logErr(e.message);
	}

	if (isDef(packages) || isDef(packagesLocal)) {
		var removed = false;
		if (includeInFileDB) {
			try {
				if (isDef(packages)) {
					// Delete both spellings so a stale registration cannot reappear
					for (let key of [aTarget, fi]) {
						if (isDef(packages[key])) {
							delete packages[key]
							removed = true
						}
					}
				}
				if (removed) zip.streamPutFile(fileDB, PACKAGESJSON, af.fromString2Bytes(stringify(packages)));
			} catch (e) {
				if (failOnError) throw e
				logErr(e.message);
				return;
			}
		} 
		if (homeDBCheck) {
			try {
				if (isDef(packagesLocal)) {
					if (isDef(packagesLocal[fi])) {
						delete packagesLocal[fi]
						removed = true
					}
				}
				for (var pi in packagesLocal) {
					if (packagesLocal[pi].name == "OpenAF") delete packagesLocal[pi]
					if (pi.startsWith("$DIR")) delete packagesLocal[pi]
				}
				
				if (removed) zip.streamPutFile(homeDB, PACKAGESJSON, af.fromString2Bytes(stringify(packagesLocal)));
			} catch (e) {
				if (failOnError) throw e
				logErr(e.message);
				return;
			}
		}

		if (!removed) {
			if (failOnError) throw "Package can't be removed from oPack database."
			logWarn("Package can't be removed from oPack database.")
		} else
			log("Package " + aPackage.name + " removed from local OpenPack DB");
	}
	//zip.close();	
}

// Check OpenAF in local DB
function checkOpenAFinDB() {
	// deprecated
	/*var packag = getPackage("OpenAF")

	if (isUnDef(packag) || isUnDef(packag.name)) return;

	addLocalDB(packag, "OpenAF");*/
}

// ----------------------------------------------------------
// FILESYSTEM UTILITIES
// ----------------------------------------------------------

// Read local files recursively
function listFiles(startPath, relPath, excludingList) {
	var files = [];
	if (isUnDef(excludingList)) excludingList = [];

	if (isUnDef(relPath)) relPath = "";
	startPath = startPath.replace(/\\+/g, "/");
	relPath = relPath.replace(/\\+/g, "/");

	var list = io.listFiles(startPath + "/" + relPath);
	for(let i in list.files) {
		var file = list.files[i];
		if (excludingList.indexOf(file.filename) >= 0) continue;

		if(file.isFile) {
			files.push(relPath + file.filename.replace(/\\+/g, "/"));
		} else {
			//files.push(relPath + file.filename);
			files = files.concat(listFiles(startPath, file.filepath.replace(/\\/g, "/").replace(new RegExp(startPath + "[\\\\/]*", ""), "") + "/"));
		}
	}

	return files.sort()
}

function generateHash(aObject, expectedHash) {
    if (isString(expectedHash) && /^(sha256:)?[a-f0-9]{64}$/i.test(expectedHash)) {
        if (isString(aObject)) {
            var input = io.readFileStream(aObject)
            try { return String(sha256(input)) } finally { input.close() }
        }
        return String(sha256(aObject))
    }
	var res = "";

	if (isString(aObject)) {
		if (io.isBinaryFile(aObject)) {
			var rfs = io.readFileStream(aObject);
			res = String(sha1(rfs));
			rfs.close();
		} else {	
			var rfs = io.readFileStream(aObject);
			var digest = Packages.org.apache.commons.codec.digest.DigestUtils.getDigest(Packages.org.apache.commons.codec.digest.MessageDigestAlgorithms.SHA_1);
			ioStreamReadBytes(rfs, (bs) => {
				var nbs = [];
				for(var ibs in bs) {
					if (bs[ibs] != 13) nbs.push(bs[ibs]);
				}
				digest.update(nbs);
			});
			res = String(Packages.org.apache.commons.codec.binary.Hex.encodeHexString(digest.digest()));
		}		
	}

	if (isByteArray(aObject)) {
		if (isBinaryArray(aObject)) {
			return sha1(aObject);
		} else {
			var nbs = [];
			for(var ibs in aObject) {
				if (aObject[ibs] != 13) nbs.push(aObject[ibs]);
			}
			return sha1(nbs);
		}
	}

	if (res == "") throw "Object type for generateHash couldn't be determined.";

	return res;
}

// Read local files an generate hash
function listFilesWithHash(startPath, excludingList) {
	var filesHash = {};

	var files = listFiles(startPath, undefined, excludingList);
    var c = 0, cmax = 0;
	
	var _ul = ow.format.string.updateLine(lognl)
	for (let i in files) {
		c++;
		try {
			var str = "Checking (" + ow.format.round((c * 100) / files.length) + "%) " + ow.format.addNumberSeparator(c) + " files"
			_ul.line(str)
			//lognl(str);
			if (str.length > cmax) cmax = str.length;
			if (files[i] != PACKAGEJSON && files[i] != PACKAGEYAML) {
				filesHash[files[i]] = generateHash(startPath + "/" + files[i]);
			}
		} catch (e) {
		}
	}
	if (c > 0) {
		//lognl(repeat(cmax, " ") + "\r");
		_ul.end()
		log("All files checked.");
	}

	return filesHash;
}

// Verify a list of hash
function verifyHashList(startPath, filesHash, localPaths, archive) {
	// Remote inspection uses the same files that supplied the parsed manifest.
	if (isDef(archive)) {
		var hashes = Object.create(null)
		Object.keys(filesHash || {}).forEach(file => {
			if (isUnDef(archive.files[file])) return
			try {
				verifyPackageHash(file, archive.files[file], filesHash[file])
				hashes[file] = true
			} catch(e) { hashes[file] = false }
		})
		return hashes
	}
	var results = {};
	var location = "local";
	var http;
	var zip = new ZIP();

	if (startPath.match(/^http/)) {
		location = "http";
	}

	if (location == "local" && startPath.match(/\.(opack|jar)$/i)) {
		location = "opack";
	}

	if (location == "http") {
	    http = execHTTPWithCred(startPath.replace(/ /g, "%20") + "/" + file.replace(/ /g, "%20"));
	}
	
	var c = 0;
	var _ul = ow.format.string.updateLine(lognl)
	for(let file in filesHash) {
		c++;
		
		_ul.line("Verifying (" + ow.format.round((c * 100) / Object.keys(filesHash).length) + "%) " + ow.format.addNumberSeparator(c) + " files");
		results[file] = false;
		var hash;

		switch(location) {
		case "local": 
			hash = generateHash(isDef(localPaths) && Object.prototype.hasOwnProperty.call(localPaths, file) ? localPaths[file] : startPath + "/" + file, filesHash[file])
			break;
		case "http":
			hash = generateHash(http, filesHash[file])
			break;
		case "opack":
			hash = generateHash(zip.streamGetFile(startPath, file), filesHash[file])
			break
		}

		//if (location == 'local') ;
		if (isString(filesHash[file]) && String(hash).toLowerCase() == filesHash[file].replace(/^sha256:/i, "").toLowerCase())
			results[file] = true;
	}
	_ul.end()
	//if (c > 0) print("");

	zip.close();

	return results;
}

// Materialize one private snapshot; never fetch again after its integrity check.
function stagePackageFiles(packag, pack, root, nohash, sources, archive) {
	var targets = Object.create(null), seen = Object.create(null)
	packag.files.forEach(file => {
		var relative = packag.__filelocation == "local" ? localPackageRelativePath(pack, file) : String(file)
		var target = resolvePackagePath(root, relative)
		if (Object.prototype.hasOwnProperty.call(seen, target)) throw "Duplicate package target: " + file
		seen[target] = true
		if (isDef(archive) && file != PACKAGEJSON && file != PACKAGEYAML) {
			if (isUnDef(archive.files[file])) throw "Missing archive entry: " + file
			targets[file] = archive.files[file]
		} else {
			targets[file] = target
		}
	})
	var copied = pForEach(packag.files, function(file) {
		try {
			var target = targets[file]
			mkdir(String(new java.io.File(target).getParent()))
			if (file == PACKAGEJSON || file == PACKAGEYAML) {
				// The trusted parsed description governs this install, not a second fetched copy.
				var description = clone(packag)
				delete description.__filelocation
				delete description.__target
				if (file == PACKAGEJSON) io.writeFileJSON(target, description)
				else io.writeFileYAML(target, description)
			} else {
				switch (packag.__filelocation) {
				case "local": copyFile(sources[file], target); break
				case "url":
					ioStreamCopy(io.writeFileStream(target), execHTTPWithCred(pack.replace(/ /g, "%20") + "/" + file.replace(/ /g, "%20"), "GET", "", {}, true, undefined, true))
					break
				case "opackurl": break // Payload already streamed into staging.
				case "opacklocal":
					var zip = new ZIP()
					try {
						var input = zip.streamGetFileStream(pack, file)
						if (isNull(input) || isUnDef(input)) throw "Missing archive entry: " + file
						ioStreamCopy(io.writeFileStream(target), input)
					} finally { zip.close() }
					break
				default: throw "Unknown package source"
				}
			}
			if (!io.fileExists(target) || !io.fileInfo(target).isFile) throw "Missing staged file: " + file
			return 1
		} catch(e) { return opackDiagnostic("Cannot stage " + file + ": " + e) }
	})
	if (!isArray(copied) || copied.length != packag.files.length) throw "Package staging failed"
	var failures = copied.filter(result => result !== 1)
	if (failures.length) throw failures[0] || "Package staging failed"
	if (!nohash) packag.files.forEach(file => {
		if (file == PACKAGEJSON || file == PACKAGEYAML) return
		if (!isMap(packag.filesHash) || !Object.prototype.hasOwnProperty.call(packag.filesHash, file)) throw "Missing package hash: " + file
		verifyPackageHash(file, targets[file], packag.filesHash[file])
	})
	return targets
}

// Verify staged bytes using the manifest's SHA-256 or legacy SHA-1 format.
function verifyPackageHash(file, path, expected) {
	var actual, input
	if (!isString(expected)) throw "Invalid package hash: " + file
	if (/^(sha256:)?[a-f0-9]{64}$/i.test(expected)) {
		input = io.readFileStream(path)
		try { actual = String(sha256(input)) } finally { input.close() }
		expected = expected.replace(/^sha256:/i, "")
	} else if (/^[a-f0-9]{40}$/i.test(expected)) {
		// Legacy text hashes normalize CRLF. Bare CR changes code semantics and is unsafe.
		if (!io.isBinaryFile(path)) {
			var cr = false
			input = io.readFileStream(path)
			try {
				ioStreamReadBytes(input, bs => {
					for (var i = 0; i < bs.length; i++) {
						if (cr && bs[i] != 10) throw "Unverifiable bare CR in " + file
						cr = bs[i] == 13
					}
				})
				if (cr) throw "Unverifiable bare CR in " + file
			} finally { input.close() }
		}
		actual = generateHash(path)
	} else throw "Unsupported package hash: " + file
	if (String(actual).toLowerCase() != expected.toLowerCase()) throw "Package hash mismatch: " + file
}

// Backup only affected files; unrelated content in custom installation directories is retained.
function packageFileTransaction(targets, obsolete, root) {
	var backups = [], known = Object.create(null)
	Object.keys(targets).map(file => targets[file]).concat(obsolete).forEach(path => {
		if (Object.prototype.hasOwnProperty.call(known, path)) return
		known[path] = true
		var backup = { target: path }
		if (io.fileExists(path)) {
			if (!io.fileInfo(path).isFile) throw "Package target is not a regular file: " + path
			backup.source = root + "/" + backups.length
			java.nio.file.Files.copy(java.nio.file.Paths.get(path), java.nio.file.Paths.get(backup.source), java.nio.file.StandardCopyOption.COPY_ATTRIBUTES)
		}
		backups.push(backup)
	})
	return {
		rollback: function() {
			var failures = []
			backups.forEach(backup => {
				try {
					checkPackageFile(backup.target)
					if (isDef(backup.source)) {
						mkdir(String(new java.io.File(backup.target).getParent()))
						java.nio.file.Files.copy(java.nio.file.Paths.get(backup.source), java.nio.file.Paths.get(backup.target), java.nio.file.StandardCopyOption.REPLACE_EXISTING, java.nio.file.StandardCopyOption.COPY_ATTRIBUTES)
					} else deletePackageFile(backup.target)
				} catch(e) { failures.push(String(e)) }
			})
			if (failures.length > 0) throw "Package rollback failed: " + failures.join("; ")
		}
	}
}

// Copy files from source to target
function copyFile(source, target) {
	mkdir(target.replace(/\/[^\/]+$/, "\/"));
	try {
		java.nio.file.Files.copy(java.nio.file.Paths.get(source), java.nio.file.Paths.get(target), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
	} catch(e) {
		if (!(e.message.match(/DirectoryNotEmptyException/))) throw e;
	}
}

function resolvePackagePath(root, relativePath) {
	root = String(root)
	relativePath = String(relativePath)
	if (relativePath.length == 0 || relativePath == "." || relativePath == ".." || relativePath.indexOf("\\") >= 0 ||
		relativePath.startsWith("/") || /^[A-Za-z]:/.test(relativePath)) {
		throw "Unsafe package path: " + relativePath
	}

	var rootFile = (new java.io.File(root)).getCanonicalFile()
	var targetFile = (new java.io.File(rootFile, relativePath)).getCanonicalFile()
	if (targetFile.equals(rootFile) || !targetFile.toPath().startsWith(rootFile.toPath())) {
		throw "Unsafe package path: " + relativePath
	}
	return String(targetFile.getPath())
}

function localPackageRelativePath(pack, file) {
	var prefix = String(pack).replace(/\\/g, "/").replace(/\/$/, "") + "/"
	var normalized = String(file).replace(/\\/g, "/")
	return normalized.startsWith(prefix) ? normalized.substring(prefix.length) : normalized
}

// Only operate on ordinary files at their original paths, including after hooks
function checkPackageFile(path) {
	var file = new java.io.File(path)
	if (String(file.getCanonicalPath()) != path || java.nio.file.Files.isSymbolicLink(file.toPath()) ||
		(file.exists() && !file.isFile())) throw "Invalid package file destination: " + path
}

function packageDestination(root, file) {
	var path = resolvePackagePath(root, file)
	var expected = new java.io.File(root, file).toPath().normalize()
	if (!expected.equals(java.nio.file.Paths.get(path)) || String(file).split("/").includes("..")) {
		throw "Unsafe package destination: " + file
	}
	checkPackageFile(path)
	return path
}

// Validate every registered file before allowing any deletion
function registeredPackagePaths(packag) {
	if (String(new java.io.File(packag.__target).getCanonicalPath()) != packag.__target) throw "Package directory changed: " + packag.__target
	if (!isArray(packag.files) || packag.files.some(file => !isString(file))) {
		throw "Invalid registered file list for " + packag.name
	}
	return packag.files.map(file => packageDestination(packag.__target, file))
}

function deletePackageFile(path) {
	checkPackageFile(path)
	java.nio.file.Files.deleteIfExists(java.nio.file.Paths.get(path))
}

// Prune only ancestors of tracked files. A nonempty directory belongs to its remaining contents.
function prunePackageDirectories(root, paths, removeRoot) {
	var dirs = Object.create(null)
	paths.forEach(path => {
		var parent = new java.io.File(path).getParentFile()
		while (parent != null && String(parent.getPath()) != root) {
			dirs[String(parent.getPath())] = true
			parent = parent.getParentFile()
		}
	})
	if (removeRoot) dirs[root] = true
	Object.keys(dirs).sort((a, b) => b.length - a.length).forEach(path => {
		var dir = new java.io.File(path)
		if (!dir.isDirectory() || String(dir.getCanonicalPath()) != path) return
		try { java.nio.file.Files.deleteIfExists(dir.toPath()) }
		catch(e) {
			if (!(e.javaException instanceof java.nio.file.DirectoryNotEmptyException)) throw e
		}
	})
}

// Make directory
function mkdir(aNewDirectory) {
	return io.mkdir(aNewDirectory)
}

// Sort packages by dependencies (topological sort) 
function sortPackagesByDeps(packages, isErase) {
	// Early return for simple cases
	if (isUnDef(packages) || packages.length <= 1) return packages
	
	var packsLst = isErase ? getLocalDB() : getRemoteDB()
	if (isUnDef(packsLst) || Object.keys(packsLst).length == 0) return packages

	log("Sorting packages by dependencies...")

	// Map package names to their full definitions
	var packMap = {}
	var packageNames = []
	for (var i in packages) {
		var pack = findCaseInsensitive(packsLst, packages[i])
		if (pack) {
			packMap[pack.name] = pack
			packageNames.push(pack.name)
		} else {
			packageNames.push(packages[i])  // Keep original if not found
		}
	}

	// Check if there are any inter-dependencies among the packages
	var hasInterDependencies = false
	for (var name in packMap) {
		if (isMap(packMap[name].dependencies)) {
			for (var dep in packMap[name].dependencies) {
				// Case insensitive check if dependency exists in packageNames
				if (packageNames.some(pkg => pkg.toLowerCase() === dep.toLowerCase())) {
					hasInterDependencies = true
					break
				}
			}
			if (hasInterDependencies) break
		}
	}

	// If no inter-dependencies, return original array
	if (!hasInterDependencies) {
		return packages
	}

	// Build dependency graph for topological sort
	var deps = {}
	for (var name in packMap) {
		deps[name] = {}
		for (var dep in packMap[name].dependencies) {
			if (isDef(findCaseInsensitive(packMap, dep))) deps[name][dep] = true
		}
	}

	var keys = Object.keys(deps)
	var sortedKeys = []

	while (keys.length > 0) {
		var foundNodeWithNoDeps = false
		for (var i = 0; i < keys.length; i++) {
			var key = keys[i]
			if (isUnDef(deps[key]) || Object.keys(deps[key]).length === 0) {
				if (isErase) sortedKeys.unshift(key); else sortedKeys.push(key)
				delete deps[key]
				var keyLower = key.toLowerCase()
				for (var j in deps) {
					for (var depKey in deps[j]) {
						if (depKey.toLowerCase() === keyLower) {
							delete deps[j][depKey]
						}
					}
				}
				keys.splice(i, 1)
				foundNodeWithNoDeps = true
				break
			}
		}
		
		// If no node with no dependencies is found, handle circular dependency
		if (!foundNodeWithNoDeps) {
			//sortedKeys = sortedKeys.concat(isErase ? keys.reverse() : keys)
			sortedKeys = sortedKeys.concat(isErase ? keys : keys.reverse())
			break
		}
	}

	// Map sorted keys back to original package entries
	var result = []
	for (var i in sortedKeys) {
		for (var j in packages) {
			var pack = findCaseInsensitive(packsLst, packages[j])
			if (pack && pack.name === sortedKeys[i]) {
				result.push(packages[j])
				break
			}
		}
	}
	
	// Add any packages that weren't in the sortedKeys
	for (var i in packages) {
		if (!result.includes(packages[i])) {
			if (isErase) result.unshift(packages[i]); else result.push(packages[i])
		}
	}

	log("Sorted: " + result.map(opackDiagnostic).join(", "))
	return result
}

// ----------------------------------------------------------
// SCRIPT UTILITIES
// ----------------------------------------------------------

function setOPackCredentials(cred) {
	if (cred.indexOf(":") > 0) {
		var nextCred = cred.split(/:/)
		if (__remoteUser != nextCred[0] || __remotePass != nextCred[1]) {
			__remoteCredentialScope = undefined
		}
		[__remoteUser, __remotePass] = nextCred
	}
}

// Credentials are scoped to a scheme, host, effective port and package directory.
function opackCredentialScope(aURL) {
	if (new java.net.URI(String(aURL)).getRawUserInfo() != null) throw "Invalid package HTTP URL"
	// Use the same canonical, encoded representation as the HTTP backend.
	var url = new Packages.okhttp3.Request.Builder().url(String(aURL)).build().url()
	var host = String(url.host())
	if (host.indexOf(":") >= 0) host = "[" + host + "]"
	var path = String(url.encodedPath())
	path = path.substring(0, path.lastIndexOf("/") + 1)
	return String(url.scheme()) + "://" + host + ":" + url.port() + path
}

// Get credentials. Never retain an authenticated client between requests.
function execHTTPWithCred(aURL, aRequestType, aIn, aRequestMap, isBytes, aTimeout, returnStream) {
	var scope = opackCredentialScope(aURL)
	var http = new ow.obj.http()
	var res, handedOff = false

	// Streaming callers only need the error status. Do not buffer an error body.
	if (returnStream) http.setThrowExceptions(false)
	try {
		try {
			res = http.exec(aURL, aRequestType, aIn, aRequestMap, isBytes, aTimeout, returnStream)
		} catch(e) {
			if (http.responseCode() != 401) throw e
		}
		if (http.responseCode() == 401) {
			http.close()
			var user, pass, si
			// Explicit -cred values bind once, to the first challenged protection space.
			if (isDef(__remoteUser) && isDef(__remotePass)) {
				if (isUnDef(__remoteCredentialScope)) __remoteCredentialScope = scope
				if (__remoteCredentialScope == scope) {
					user = __remoteUser
					pass = __remotePass
				}
			}
			try {
				try { $sec(__, "opack").get("opack::") } catch(e1) { $sec(__, "opack").set("opack::", {}) }
				// Legacy keys omit the scheme and cannot safely identify a protection space.
				si = $sec(__, "opack").get("opack::" + scope)
			} catch(ee) {}
			if (isMap(si) && (isUnDef(user) || isUnDef(pass))) {
				user = si.u
				pass = si.p
			}
			if (isUnDef(user) || isUnDef(pass)) {
				user = ask("Enter authentication user: ")
				pass = ask("Enter authentication password: ", String.fromCharCode(0))
			}
			// Challenge authentication only; preemptive headers survive same-origin redirects.
			http.login(Packages.openaf.AFCmdBase.afc.dIP(user), Packages.openaf.AFCmdBase.afc.dIP(pass), false, aURL)
			var authenticator = http.client.authenticator()
			http.client = http.client.newBuilder().authenticator({
				authenticate: function(route, response) {
					if (opackCredentialScope(String(response.request().url())) != scope) return null
					return authenticator.authenticate(route, response)
				}
			}).addNetworkInterceptor({
				intercept: function(chain) {
					var request = chain.request()
					if (opackCredentialScope(String(request.url())) != scope) {
						request = request.newBuilder().removeHeader("Authorization").build()
					}
					return chain.proceed(request)
				}
			}).build()
			res = http.exec(aURL, aRequestType, aIn, aRequestMap, isBytes, aTimeout, returnStream)
			if (http.responseCode() == 200) {
				try { $sec(__, "opack").set("opack::" + scope, { u: user, p: pass }) } catch(e) {}
			}
		}
		if (returnStream && http.responseCode() >= 400) {
			throw "IOException Server returned HTTP response code: " + http.responseCode() + " for URL: " + aURL
		}
		handedOff = returnStream
		return returnStream ? res : res.responseBytes
	} finally {
		if (!handedOff) http.close()
	}
}

// Find OpenAF she-bang
function getOpenAFSB() {
	var os = String(java.lang.System.getProperty("os.name"));
	var currentClassPath = getOpenAFJar();
  //var currentClassPath = java.lang.management.ManagementFactory.getRuntimeMXBean().getClassPath() + "";

  var openafsb;
  if (os.match(/Windows/)) {
  	openafsb = currentClassPath.replace(/openaf\.jar/, "openaf.bat");
  } else {
  	openafsb = currentClassPath.replace(/openaf\.jar/, "openaf-sb");
  }

  try {
    io.readFileString(openafsb);
  } catch (e) {
    logErr("Can't access " + openafsb);
    return null;
  }

  if (os.match(/Windows/)) {
  	return openafsb + " -s -i script -f ";
  } else {
  	return openafsb;
  }
}

// Find OpenAF jar
/*function getOpenAFJar() {
  return String(ow.format.getClasspath());
}*/

// Find OpenAF
function getOpenAF() {
  var os = ow.format.getOS();
  var currentClassPath = getOpenAFJar();

  var openaf;
  if (os.match(/Windows/)) {
  	openaf = currentClassPath.replace(/openaf\.jar/, "openaf.bat");
  } else {
  	openaf = currentClassPath.replace(/openaf\.jar/, "openaf");
  }

  try {
    io.readFileString(openaf);
  } catch (e) {
    logErr("Can't access " + openaf);
    return null;
  }

  if (os.match(/Windows/)) {
  	return openaf + " -s -i script -f ";
  } else {
  	return openaf;
  }
}

// Fix she-bang
function fixSheBang(aFile) {
    var fileArray = io.readFileAsArray(aFile);
   	if (fileArray[0].match(/^\#\!/)) {
    	fileArray[0] = "#!/usr/bin/env " + getOpenAFSB();
   	}
   	io.writeFileAsArray(aFile, fileArray);

   	// Fix execution permissions also
	try {
		af.sh("chmod u+rx " + aFile);
	} catch (e) {}
}

// Run a script
function runScript(aScript, aEnvsMap) {
	aEnvsMap = _$(aEnvsMap).isMap().default({})
	aEnvsMap = merge({
		OAF_PATH   : getOpenAFPath(),
		JAVA_HOME  : ow.format.getJavaHome(),
		OAF_HOME   : __gHDir(),
		OAF_VERSION: getVersion(),
		OAF_DIST   : getDistribution(),
		OJOB_HOME  : __flags.OJOB_LOCALPATH
	}, aEnvsMap)
	if (isString(aScript)) {
		try {
			var s = newFn("args=" + stringify(aEnvsMap,__,"") + ";" + aScript)
			s();
			return true
		} catch(e) {
			logErr(e);
			return false
		}
	} else if (isArray(aScript)) {
		Object.keys(aEnvsMap).forEach(k => aEnvsMap[k] = String(aEnvsMap[k]))
		var inError = false
		aScript.forEach(s => {
			if (inError) return
			var _r = $sh(s).envs(aEnvsMap, true).exec()
			if (isArray(_r) && _r.length > 0 && _r[0].exitcode != 0) inError = true
		})
		return !inError
	}
}

// Find case insensitive
function findCaseInsensitive(aObject, aKey) {
	if (isUnDef(aKey)) return __
	for(i in aObject) {
		if (aObject[i].name.toUpperCase() == aKey.toUpperCase())
			return aObject[i]
	}

	return __
}

function fromJsonYaml(aString) {
	try {
		return af.fromJson(aString);
	} catch(e) {
		return af.fromYAML(aString);
	}
}

// ----------------------------------------------------------
// VERB FUNCTIONS
// ----------------------------------------------------------


function getPackage(packPath, archives, required) {
	var packag = {};

	if (isUnDef(packPath)) return packag;

	// determine if HTTP or local
	if (packPath.match(/^http/i)) {
		if (isRemoteOPack(packPath)) {
			// Metadata-only callers own a short-lived snapshot.
			if (isUnDef(archives)) return withPackageArchives(scope => getPackage(packPath, scope, required))
			var archive = getHTTPOPack(packPath, archives, required)
			return isDef(archive) ? clone(archive.manifest) : __
		} else {
			// URL identified
			try {
				var http, output;
				try {
					http = execHTTPWithCred(packPath.replace(/ /g, "%20") + "/" + PACKAGEJSON, "GET", "", {}, true);
					// There should be no \n usually associated with package.json scripts
					output = af.fromBytes2String(http).replace(/\n/g, "");
					retry = false;
				} catch(e) {
					try {
						http = execHTTPWithCred(packPath.replace(/ /g, "%20") + "/" + PACKAGEYAML, "GET", "", {}, true);
						output = af.fromBytes2String(http);
						retry = false;
					} catch(e1) {
						if (required) throw e1
						logErr(opackDiagnostic("Error while retrieving remote package: " + e1))
					}
				}
				packag = fromJsonYaml(output);
				if (isUnDef(packag)) throw(packPath + "/" + PACKAGESJSON);
				packag.__filelocation = "url";
			} catch(e) {
				var reason = opackDiagnostic("Didn't find a package on '" + packPath + "' (" + e + ")")
				if (required) throw reason
				logErr(reason)
				return;					
			}
 		}
	} else {
		if (packPath.match(/\.(opack)|(jar)$/i)) {
			// Local OPack
			try {
				var opack = new ZIP();
				//opack.loadFile(packPath);
				try {
					packag = fromJsonYaml(af.fromBytes2String(opack.streamGetFile(packPath, PACKAGEJSON)) + "");
				} catch(e) {
					packag = fromJsonYaml(af.fromBytes2String(opack.streamGetFile(packPath, PACKAGEYAML)) + "");
				}
				if (isUnDef(packag.files)) {
					packag.files = [];
					var listOfFiles = opack.list();
					for(let i in listOfFiles) {
						packag.files.push(i);
					}
				}
				packag.__filelocation = "opacklocal";
				//opack.close();
			} catch(e) {
				if (required) throw e
				printErr(e.message);
				return;
			}
		} else {
			// File identified
			try {
				try {
					packag = io.readFileJSON(packPath + "/" + PACKAGEJSON);
				} catch(e) {
					packag = io.readFileYAML(packPath + "/" + PACKAGEYAML);
				}
				packag.__filelocation = "local";
				packag.__target = String((new java.io.File(packPath)).getCanonicalPath());

				if (isUnDef(packag.files)) {
					packag.files = listFiles(packPath);
				}
			} catch(e) {
				return packag;
			}
		}
	}

	return packag;
}

// INFO
function __opack_info(args) {
	return withPackageArchives(archives => opackInfo(args, archives))
}

function opackInfo(args, archives) {
	if(isUnDef(args[0]) || args[0] == "") return;

	var packag = getPackage(args[0], archives)
	if (isUnDef(packag) && isRemoteOPack(args[0])) return
	var remote = false;

	if (isUnDef(packag) || isUnDef(packag["name"])) {
		packag = findLocalDBByName(args[0]);

		if (isUnDef(packag) || isUnDef(packag["name"])) {
			var packs = getRemoteDB();
			var packFound = findCaseInsensitive(packs, args[0]);
			if (isUnDef(packFound)) {
				logErr("No entry for '" + args[0] + "' on remote OPack database(s).");
				logErr(`Package ${args[0]} not found.`)
				return;
			} else {
				var _p
				switch(packFound.repository.type) {
				case "path":
					if (isUnDef(packFound.repository.path)) {
						logErr("No repository.path defined for '" + args[0] + "' on remote OPack database(s).")
						return
					}
					_p = packFound.repository.path
					packag = getPackage(_p, archives)
					break
				case "http":
				default    :
					if (isUnDef(packFound.repository.url)) {
						logErr("No repository.url defined for '" + args[0] + "' on remote OPack database(s).")
						return
					}
					_p = packFound.repository.url
					packag = getPackage(_p, archives)

					// to be deprecated
					if (isUnDef(packag) && !(isUnDef(packFound.repository.backupurl))) {
						packag = getPackage(packFound.repository.backupurl, archives)
					}
				}

			if (isUnDef(packag) || isUnDef(packag.name)) return
			args[0] = _p
				packag.__filelocation = "remote";
			}
		} else {
			args[0] = findLocalDBTargetByName(args[0]);
			packag.__filelocation = "local";
		}
	} else {
		packag.__filelocation = "local";
	}

	if (packag.__filelocation.match(/local$/)) remote = false; else remote = true;

	var iinfo = {};
	var repoValue = ""
	switch(packag.repository.type) {
	case "path":
		repoValue = packag.repository.path
		break
	case "http":
	default    :
		repoValue = packag.repository.url
		break
	}
	iinfo = {
		"Installed in": args[0],
		"Name"        : packag.name,
		"Version"     : packag.version,
		"Description" : packag.description,
		"Author"      : packag.author,
		"Repository"  : "[" + packag.repository.type + "] " + repoValue,
	};
	print( printMap(iinfo) );

	var depsResults, ideps = [];
	if(!remote) depsResults = verifyDeps(packag);

	if (isMap(packag.dependencies)) {
		for(let i in packag.dependencies) {
			var depend = packag.dependencies[i];
	
			if (!remote) {
				ideps.push({ package: i, status: ((depsResults[i]) ? "OK" : "FAILED DEPENDENCY") });
			} else {
				ideps.push({ package: i });
			}
		}
	}

	print(ansiColor("bold", "Depends on:") + "\n");
	print( printTable(ideps) );

	var hashResults, iFiles = [];
	if (!remote) hashResults = verifyHashList(args[0], packag.filesHash, __, archives[args[0]])
	//print(ansiColor("bold", "FILES       :") + "\n");
	for(let i in packag.files) {
		var file = packag.files[i];
		var canGo = true;

		if (file == PACKAGEJSON || file == PACKAGEYAML) canGo = false;
		if (isUnDef(file) || file == null) canGo = false;

		if (canGo) {
			if (!remote) {
				var status;
				if (isUnDef(hashResults[file])) {
					status = "not installed";
				} else {
					status = (hashResults[file]) ? "OK" : "CHANGED!";
				}
				
				iFiles.push({ file: file.replace(new RegExp("^" + args[0].replace(/\./g, "\\."), "") + "/", "").replace(/^\/*/, ""), status: status });
				//print("\t" + file.replace(new RegExp("^" + args[0].replace(/\./g, "\\."), "") + "/", "").replace(/^\/*/, "") + " [" + status + "]");
			} else {
				iFiles.push({ file: file.replace(new RegExp("^" + args[0].replace(/\./g, "\\."), "") + "/", "").replace(/^\/*/, "") });
				//print("\t" + file.replace(new RegExp("^" + args[0].replace(/\./g, "\\."), "") + "/", "").replace(/^\/*/, ""));
			}
		}
	}

	ansiStart(); print( "\n\n" + ansiColor("bold", "Files:") + "\n"); ansiStop();
	print( printTable(iFiles) );
}

// LIST
function __opack_list(args) {
	var packages = getLocalDB(true);

	var usea = __conStatus || __initializeCon(); 

	//var packsIds = Object.keys(sortIds).sort(), ar = [];
	var ar = [];
	var packsIds = $from(packages)
	               .attach("iname", r => r.name.toLowerCase())
				   .attach("key", r => ow.format.string.separatorsToUnix(r._key))
				   .sort("iname")
				   .distinct("_key")

	for (var packageId in packsIds) {
		//packag = packages[packsIds[packageId]];
		var packag = packsIds[packageId];
		if (packag == 'OpenPackDB') continue;
		if (packages[packag].key == 'OpenAF') continue;
		if (!usea) {
			ansiStart();
			print(ansiColor("bold", "[" + packages[packag].name + "]") + " (version " + ansiColor("green", packages[packag].version) + "):" + " " + ansiColor("cyan", packages[packag].key.replace(new RegExp("^" + getOpenAFPath()), "(openaf)/")) + "");
			ansiStop();
		} else {
			ar.push({
				name   : packages[packag].name,
				version: packages[packag].version,
				path   : packages[packag].key.replace(new RegExp("^" + getOpenAFPath()), "[openaf]/")
			});
		}
	}
	if (ar.length > 0) {
		var _argsparams = processExpr(" ", __, args.join(" "))
		if (isUnDef(_argsparams.__format)) _argsparams.__format = "ctable"
		$o(ar, _argsparams)
	} else {
		print("No packages found.")
	}
	
}

// Keep authentication information in source URLs out of logs and errors.
function opackDiagnostic(value) {
	return String(value).replace(/(https?:\/\/)(?:[^\s/@]+@)?([^\s?#'")]+)(?:[?#][^\s)]*)?/gi, "$1$2")
}

function newOPackBatch() {
	return { failures: [], failedNames: new Set(), resolving: new Set() }
}

// Count one failed operation and retain its original request for the caller.
function recordOPackFailure(stats, batch, item, error) {
	var reason = opackDiagnostic(error)
	if (item.name) batch.failedNames.add(String(item.name).toLowerCase())
	if (item.requested) batch.failedNames.add(String(item.requested).toLowerCase())
	batch.failures.push({ package: item.requested ? opackDiagnostic(item.requested) : null, reason: reason })
	stats.failed++
	logErr(reason)
}

// Finish each package's cleanup before recording its outcome and starting the next.
function processOPackBatch(packages, stats, batch, action, isErase, allowEmpty) {
	if (packages.length == 0 && !allowEmpty) packages = [null]
	// A catalog read can fail while independent local archives are still usable.
	try { packages = sortPackagesByDeps(packages, isErase) }
	catch(e) { logWarn(opackDiagnostic("Cannot sort packages by dependency: " + e)) }

	packages.forEach(pack => {
		var item = { name: pack, requested: pack }
		try {
			if (!pack) throw "A package argument is required"
			action(pack, item)
		} catch(e) {
			recordOPackFailure(stats, batch, item, e)
		}
	})
}

// Check version given package and force parameters
function checkVersion(packag, force, installed) {
	if (isUnDef(packag)) return -1
	var installedVersion = getPackVersion(packag.name, installed)

	if (isUnDef(installedVersion)) return -1
	if (force) return 1
	var _c = ow.format.compareVersion(installedVersion, packag.version)
	if (_c > 0) {
		log("Installed version is newer " + installedVersion);
		return 0
	}
	if (_c == 0) {
		log(packag.name + ", version " + installedVersion + ", already installed in '" + findLocalDBTargetByName(packag.name) + "'.")
		return 0
	}
	return 1
}

// INSTALL
function install(args, beforeCommit, forceVersion, inheritedArchives, batch, requested, updatePack) {
	batch = batch || newOPackBatch()
    checkOpenAFinDB();

    // Find other options
    var foundOutput = false;
    var force = false;
    var foundRepo = false;
	  var foundArg = false;
	  var foundCred = false;
    var justCopy = false;
    var nohash = false;
    var deps = false;
    var forceOutput = false;
    var _output;
	var options = []
	var packages = [] // found packages

    for(let i in args) {
		options.push(args[i])

		// -d output folder
    	if (foundOutput) {
    		_output = args[i];
    		foundOutput = false;
    		forceOutput = true
			continue
    	}

		// -repo repository
    	if (foundRepo) {
    		if (__opackCentral.indexOf(args[i]) < 0) __opackCentral.unshift(args[i]);
    		foundRepo = false
			continue
    	}

		// -arg argument
    	if (foundArg) {
    		arg = args[i];
    		foundArg = false
			continue
		}
		
		// -cred user:pass
		if (foundCred) {
			var cred = args[i];
			setOPackCredentials(cred)
			foundCred = false
			continue
		}

    	if (args[i] == "-d")        { foundOutput = true; continue }
    	if (args[i] == "-force")    { force = true; continue }
    	if (args[i] == "-repo")     { foundRepo = true; continue }
    	if (args[i] == "-deps")     { deps = true; continue }
    	if (args[i] == "-arg")      { foundArg = true; continue }
    	if (args[i] == "-justcopy") { justCopy = true; continue }
    	if (args[i] == "-noverify") { nohash = true; continue }
		if (args[i] == "-useunzip") { continue }
		if (args[i] == "-cred")     { foundCred = true; continue }

		options.pop()
		packages.push(args[i])
    }

	var _stats = { installed: 0, updated: 0, failed: 0, notNeeded: 0 }

	// Resolve and stage each package independently
	processOPackBatch(packages, _stats, batch, (pack, item) => withPackageArchives(archives => {
		if (requested) item.requested = requested
		if (pack.toUpperCase() == "OPENAF") throw "Can't install OpenAF. To update execute 'openaf --update'."
		var _msg = "Getting package '" + opackDiagnostic(pack) + "'..."
		log(ansiColor("FAINT",repeat(_msg.length, "-")))
		log(_msg)
		var packag = batch.frozen ? clone(archives[pack].manifest) : getPackage(pack, archives, true)
		if (isUnDef(packag)) throw "Cannot read package manifest"

		// Verify remote repositories
		if (isUnDef(packag.name) && packag.__filelocation != "opackurl") {
			log("Checking remote OPack database(s)...");
			var packs = getRemoteDB();
			var packFound = findCaseInsensitive(packs, pack);
			if (isUnDef(packFound)) {
				throw "No entry for '" + pack + "' on remote OPack database(s)."
			} else {
				switch(packFound.repository.type) {
				case "path":
					if (isUnDef(packFound.repository.path)) {
						throw "Missing repository.path for '" + pack + "' on remote OPack database(s)."
					}
					pack = packFound.repository.path
					packag = getPackage(pack, archives, true)
					break
				case "http":
				default    :
					if (isUnDef(packFound.repository.url)) {
						throw "Missing repository.url for '" + pack + "' on remote OPack database(s)."
					}
					pack = packFound.repository.url
					packag = getPackage(pack, archives, true)
				}
			}
		}

		if (isUnDef(packag) || isUnDef(packag.name)) {
			throw "Missing package name in manifest"
		}
		item.name = packag.name
		if (item.name.toUpperCase() == "OPENAF") throw "Can't install OpenAF. To update execute 'openaf --update'."

		var output
		// If no output folder is defined
		if (isUnDef(_output) && !forceOutput) {
			// and if OpenAF folder is writable
			if (io.fileInfo(getOpenAFPath()).permissions.indexOf("w") >= 0) {
				output = getOpenAFPath() + packag.name
			} else {
				// else use user home
				output = __gHDir() + "/.openaf-opack-" + packag.name
			}
		} else {
			output = _output
		}
		log("Install folder: " + opackDiagnostic(output))

		// Bind cleanup to this destination, never to another installation of the same name
		var outputPath = String(new java.io.File(output).getCanonicalPath())
		var origPack = updatePack
		if (!justCopy && isUnDef(origPack)) origPack = findLocalDBByTarget(outputPath)
		if (isDef(origPack)) {
			if (isDef(updatePack) && origPack.__target != outputPath) throw "Package directory changed: " + outputPath
			if (origPack.name.toUpperCase() != packag.name.toUpperCase()) throw "Package name mismatch at " + outputPath
			origPack.__target = outputPath
		}
		var oldPaths = isDef(origPack) ? registeredPackagePaths(origPack) : []

		// Verify version
		if (justCopy || checkVersion(packag, force || forceVersion, origPack)) {
			log((justCopy ? "COPYING" : "INSTALLING") + " -- " + packag.name + " version " + packag.version);
		} else {
			log("No need to install/update " + opackDiagnostic(pack));
			_stats.notNeeded++
			return;
		}

		// Verify deps
		var depsResults = verifyDeps(packag);
		if (!force && !justCopy && isMap(packag.dependencies)) {
			for(let i in packag.dependencies) {
				var depend = packag.dependencies[i];

				if (!(depsResults[i.toLowerCase()])) {
					var unmet = "Unmet dependency on '" + i + "', version " + depend + "."
					if (batch.frozen) throw unmet
					if (batch.resolving.has(i.toLowerCase())) throw unmet + " Circular dependency."
					if (batch.failedNames.has(i.toLowerCase())) throw unmet + " Its earlier operation failed."
					if (i.toUpperCase() == "OPENAF") throw unmet + " Please update OpenAF."

					log("Checking remote OPack database(s)...");
					var packs = getRemoteDB();
					var packFound = findCaseInsensitive(packs, i);
					if (isUnDef(packFound)) {
						throw unmet + " No entry in remote OPack databases."
					}

					if (!deps) {
						logFlush()
						var choice
						try { choice = askChoose("Do you want to try to install '" + i + "': ", ["yes", "no"]) }
						catch(e) { throw unmet + " Could not request dependency installation." }
						if (choice != 0) throw unmet + " Dependency installation declined."
					}

					var newArgs = clone(options)
					switch(packFound.repository.type) {
					case "path":
						if (isUnDef(packFound.repository.path)) {
							throw unmet + " Missing repository.path for '" + i + "' on remote OPack database(s)."
						}
						newArgs.push(packFound.repository.path)
						break
					case "http":
					default    :
						if (isUnDef(packFound.repository.url)) {
							throw unmet + " Missing repository.url for '" + i + "' on remote OPack database(s)."
						}
						newArgs.push(packFound.repository.url)
					}

					// Check the installed version again after attempting the dependency
					var _otherStats
					batch.resolving.add(packag.name.toLowerCase())
					try { _otherStats = install(newArgs, __, __, __, batch, i) }
					finally { batch.resolving.delete(packag.name.toLowerCase()) }

					_stats.installed += _otherStats.installed
					_stats.updated += _otherStats.updated
					_stats.failed += _otherStats.failed
					_stats.notNeeded += _otherStats.notNeeded
					if (!verifyDeps(packag)[i.toLowerCase()]) throw unmet
				}
			}
		}

		// Validate the full target list before staging any files
		var packageTargets = Object.create(null), packageSources = Object.create(null)
		packag.files.forEach(file => {
			var relative = packag.__filelocation == "local" ? localPackageRelativePath(pack, file) : String(file)
			packageTargets[file] = packageDestination(outputPath, relative)
			if (packag.__filelocation == "local") packageSources[file] = resolvePackagePath(pack, relative)
		})
		if (isMap(packag.filesHash)) Object.keys(packag.filesHash).forEach(file => {
			if (!Object.prototype.hasOwnProperty.call(packageTargets, file)) resolvePackagePath(outputPath, file)
		})

        var archive = archives[pack], stagingRoot, transaction, updateErased = false
        try {
            stagingRoot = isDef(archive) ? archive.root : String(java.nio.file.Files.createTempDirectory("openaf-opack-stage-"))
            var payloadRoot = stagingRoot + "/payload", backupRoot = stagingRoot + "/backup"
            mkdir(payloadRoot)
            mkdir(backupRoot)
            var staged = stagePackageFiles(packag, pack, payloadRoot, nohash, packageSources, archive)
            var finalPaths = new Set(packag.files.map(file => packageTargets[file]))
            var obsolete = oldPaths.filter(path => !finalPaths.has(path))
            transaction = packageFileTransaction(packageTargets, obsolete, backupRoot)
            // An update may erase its old installation only after this exact snapshot passed.
            if (isFunction(beforeCommit)) { updateErased = true; beforeCommit(origPack) }
            if (isDef(packag.scripts.preinstall) && !justCopy && !runScript(packag.scripts.preinstall, { OPACK_PATH: outputPath })) {
                throw "Error while executing preinstall script"
            }
            // Hooks may change directories/symlinks; revalidate before the first promotion write.
            packag.files.forEach(file => {
                var relative = packag.__filelocation == "local" ? localPackageRelativePath(pack, file) : String(file)
                if (packageDestination(outputPath, relative) != packageTargets[file]) throw "Package destination changed: " + file
            })
            obsolete.forEach(checkPackageFile)
            packag.files.forEach(file => {
                mkdir(String(new java.io.File(packageTargets[file]).getParent()))
                java.nio.file.Files.copy(java.nio.file.Paths.get(staged[file]), java.nio.file.Paths.get(packageTargets[file]), java.nio.file.StandardCopyOption.REPLACE_EXISTING)
            })
            obsolete.forEach(deletePackageFile)
            prunePackageDirectories(outputPath, obsolete, false)
            if (isDef(packag.scripts.postinstall) && !justCopy && !runScript(packag.scripts.postinstall, { OPACK_PATH: outputPath })) {
                throw "Error while executing postinstall script"
            }
            delete packag.__filelocation
            if (!justCopy) addLocalDB(packag, outputPath, true)
            log("Package " + packag.name + " installed.")
            _stats.installed++
        } catch(e) {
            if (isDef(transaction)) {
                try { transaction.rollback() } catch(rollbackError) { e = String(e) + ". " + rollbackError }
                if (updateErased && isDef(origPack) && !justCopy) {
                    try { addLocalDB(origPack, origPack.__target || outputPath, true) }
                    catch(dbError) { e = String(e) + ". Cannot restore package registration: " + dbError }
                }
            }
            throw e
        } finally {
            if (isDef(stagingRoot) && isUnDef(archive)) removePackageStaging(stagingRoot)
        }
	}, inheritedArchives))

	log(ansiColor("FAINT",repeat(4, "-")))

	return _stats
}

// EXEC
function __opack_exec(args) {
	if (!isUnDef(args[0]) && args[0].toUpperCase() == 'OPENAF') {
		logErr("Please use 'openaf' to execute OpenAF");
		return;
	}

	packag = findLocalDBByName(args[0]);
	var target;

	if (isUnDef(packag) || isUnDef(packag["name"])) {
		packag = getPackage(args[0]);
		if (packag.__filelocation != 'local') {
			if (packag.__filelocation == 'opacklocal') {
				logErr("Please use 'openaf-sb " + args[0] + "' instead.");
				return;
			} else {
				logErr(`Package '${args[0]}' not found (note: only installed or local packages can be executed)`)
				return;
			}
		}
		target = args[0];
	} else {
		target = findLocalDBTargetByName(args[0]);
	}

	if (isString(packag.main) && packag.main.length > 0)
		af.load(target + "/" + packag.main);
	else {
		if (isDef(packag.mainJob) && packag.mainJob.length > 0) {
			oJobRunFile(target + "/" + packag.mainJob);
		} else {
			logErr("Can't load package " + packag.name);
		}
	}
}

// SCRIPT
function __opack_script(args, isDaemon, isJob) {
	if (!isUnDef(args[0]) && args[0].toUpperCase() == 'OPENAF') {
		logErr("Please use 'openaf' to execute OpenAF");
		return;
	}

	packag = findLocalDBByName(args[0]);
	var target;

	if (isUnDef(packag) || isUnDef(packag["name"])) {
		packag = getPackage(args[0]);
		if (packag.__filelocation != 'local') {
			if (packag.__filelocation == 'opacklocal') {
				logErr("Please use 'openaf-sb " + args[0] + "' instead.");
				return;
			} else {
				logErr(`Package '${args[0]}' not found (note: only installed or local packages can be executed)`)
				return;
			}
		}
		target = args[0];
	} else {
		target = findLocalDBTargetByName(args[0]);
	}

	var DEFAULT_SH = "/bin/sh";
	var javaHome  = java.lang.System.getProperty("java.home") + "";
	var classPath = getOpenAFJar();
	var os        = java.lang.System.getProperty("os.name") + "";
	var curDir    = java.lang.System.getProperty("user.dir") + "";
	var windows   = (os.match(/Windows/)) ? 1 : 0;
	var javaargs = "";
	var params = splitBySeparator(__expr, " ");
	var inSameDir = false
	for(var i in params) {
		var param = splitBySeparator(params[i], "=");
		if (param.length == 2 && param[0] == "args") javaargs = param[1];
	}

	var jh = javaHome.replace(/\\/g, "/");
	if (jh.substring(0, getOpenAFPath().lastIndexOf("/")+1) == getOpenAFPath()) {
		inSameDir = true
		javaHome = (os.match(/Windows/) ? "%DIR%" : "$DIR") + "/" + jh.substring(getOpenAFPath().lastIndexOf("/")+1)
	}
	classPath = (os.match(/Windows/) ? "%DIR%" : "$DIR") + "/" + classPath.substring(getOpenAFJar().lastIndexOf("/") + 1)

	function generateUnixScript(options) {
		var s;
	  
		if (typeof shLocation === 'undefined') {
		  if (windows == 1) {
			// for cygwin
			shLocation = DEFAULT_SH; 
			javaHome = javaHome.replace(/\\/g, "/");
			javaHome = javaHome.replace(/(\w)\:/,"/cygdrive/$1").toLowerCase();
		  } else {
			try {
			  shLocation = sh("which sh", "", null, false);
			} catch (e) {
			  logErr("Couldn't determine path for sh, assuming " + DEFAULT_SH + ": " + e.message);
			  shLocation = DEFAULT_SH;
			}
		  }
	  
		  log("sh located in "+ shLocation);
		}
	  
		s = "#!" + shLocation + "\n";
		s += "CDIR=`pwd`\n"
		s += "cd `dirname $0`\n"
		s += "DIR=`pwd`\n"
		s += "cd $CDIR\n"
		s = s + "stty -icanon min 1 -echo 2>/dev/null\n";
		s = s + "#if [ -z \"${JAVA_HOME}\" ]; then \nJAVA_HOME=\"" + javaHome + "\"\n#fi\n";
		s = s + "OPENAF_DIR=\"" + classPath + "\"\n";
		s = s + "\n";
		s = s + "\"$JAVA_HOME\"/bin/java " + javaargs + " -jar $OPENAF_DIR " + options + "\n"
		s = s + "EXITCODE=$?\n";
		s = s + "stty icanon echo 2>/dev/null\n";
		s = s + "exit $EXITCODE\n";
		return s;
	}

	function generateWinScript(options) {
		var s;
  
		s = "@echo off\n\n";
		s = s + "set thispath=%~dp0\n"
		s = s + "set DIR=%thispath:~0,-1%\n"
		s = s + "rem if not %JAVA_HOME% == \"\" set JAVA_HOME=\"" + javaHome + "\"\n";
		s = s + "set JAVA_HOME=\"" + javaHome + "\"\n";
		s = s + "set OPENAF_DIR=\"" + classPath + "\"\n";
		s = s + "\n";
		s = s + "%JAVA_HOME%\\bin\\java " + javaargs + " -jar %OPENAF_DIR% " + options + "\n";
		return s;
	}

	loadLodash();
	var scriptCommand = (isDaemon) ? "--daemon " : "--script ";
	if (isString(packag.main) && packag.main.length > 0 && !isJob) {
		if (windows) {
			io.writeFileString(curDir + "/opack_" + _.camelCase(packag.name) + ".bat", generateWinScript(scriptCommand + target + "/" + packag.main + " -e \"%*\""));
			log("Created script in " + curDir + "/opack_" + _.camelCase(packag.name) + ".bat");
			
		} else {
			io.writeFileString(curDir + "/opack_" + _.camelCase(packag.name), generateUnixScript(scriptCommand + target + "/" + packag.main + " -e \"$*\""));
			sh("chmod u+x " + curDir + "/opack_" + _.camelCase(packag.name));
			log("Created script in " + curDir + "/opack_" + _.camelCase(packag.name));
		}
	} else {
		if (isDef(packag.mainJob) && packag.mainJob.length > 0) {
			if (windows) {
				io.writeFileString(curDir + "/opack_" + _.camelCase(packag.name) + ".bat", generateWinScript("--ojob -e \"" + target + "/" + packag.mainJob + " %*\""));
				log("Created script in " + curDir + "/opack_" + _.camelCase(packag.name) + ".bat");
			} else {
				io.writeFileString(curDir + "/opack_" + _.camelCase(packag.name), generateUnixScript("--ojob -e \"" + target + "/" + packag.mainJob + " $*\""));
				sh("chmod u+x " + curDir + "/opack_" + _.camelCase(packag.name));
				log("Created script in " + curDir + "/opack_" + _.camelCase(packag.name));
			}
		} else {
			logErr("Can't generate ojob script for package " + packag.name);
		}
	}
}

// UPDATE
function update(args, batch) {
	batch = batch || newOPackBatch()
	var force = false;
	var foundRepo = false;
	var foundArg = false;
	var foundCred = false;
	var all = false;
	var ferase = true;
	var derase = true;
	var _packages = [], installOptions = []

	for(let i in args) {
		if (foundRepo) {
			if (__opackCentral.indexOf(args[i]) < 0) __opackCentral.unshift(args[i]);
			foundRepo = false;
			continue
		}

		if (foundArg) {
			arg = args[i];
			foundArg = false;
			continue
		}

		if (foundCred) {
			var cred = args[i];
			setOPackCredentials(cred)
			foundCred = false;
			continue
		}

		if (args[i] == "-arg")         { foundArg = true; continue }
		if (args[i] == "-force")       { force = true; continue }
		if (args[i] == "-repo")        { foundRepo = true; continue }
		if (args[i] == "-all")         { all = true; continue }
		if (args[i] == "-noerase")     { ferase = false; continue }
		if (args[i] == "-cred")        { foundCred = true; continue }
		if (args[i] == "-erasefolder") { derase = false; continue }

		if (args[i] == "-deps") { installOptions.push(args[i]); continue }
		_packages.push(args[i])
	}

	var allTargets = Object.create(null)
	var _stats = { updated: 0, erasedToUpdate: 0, failed: 0, notNeeded: 0 }

	// Update all packages
	if (all) {
		try {
			var packages = getOPackLocalDB()
			for (let i in packages) {
				let name = packages[i].name
				if (name.toUpperCase() == "OPENAF") continue
				if (!allTargets[name]) {
					allTargets[name] = []
					if (!_packages.includes(name)) _packages.push(name)
				}
				allTargets[name].push(i)
			}
		} catch(e) {
			recordOPackFailure(_stats, batch, {}, e)
		}
	}

	// Update each package against the installation left by earlier operations
	var updateOne = (_pack, item, target) => withPackageArchives(archives => {
		// Check OpenAF
		if (_pack.toUpperCase() == 'OPENAF') {
			throw "Please use 'openaf --update' to update OpenAF"
		}

		// Check package
		var _msg = "Getting package '" + opackDiagnostic(_pack) + "'..."
		log(ansiColor("FAINT",repeat(_msg.length, "-")))
		log(_msg)
		var packag = getPackage(_pack, archives, true)
		if (isDef(packag) && packag.name) item.name = packag.name

		// Get original installation path for update
		var originalInstallPath
		var origPackForUpdate = isDef(target) ? findLocalDBByTarget(target) :
			findLocalDBByName(isDef(packag) && packag.__filelocation != "local" && packag.name ? packag.name : _pack)
		if (isUnDef(origPackForUpdate)) throw "Can't update since package is not installed."
		if (isDef(origPackForUpdate) && isDef(origPackForUpdate.__target)) {
			originalInstallPath = origPackForUpdate.__target
			log("Found existing installation at: " + originalInstallPath)
		}

		// Resolve named packages through the catalog before selecting the install source
		var updateSource = _pack, fromRepository = false
		if (!isUnDef(packag) &&
			(typeof packag.name == 'undefined' ||
			packag.__filelocation == 'local')) {
			packag = findCaseInsensitive(getRemoteDB(), _pack)
			fromRepository = true
		}

		// Verify version
		if (!isUnDef(packag) &&
			(typeof packag.name !== 'undefined')) {
			if (packag.name.toUpperCase() == "OPENAF") throw "Please use 'openaf --update' to update OpenAF"
			var _res = checkVersion(packag, force, origPackForUpdate)
			if (_res < 0) {
				throw "Can't update since package is not installed."
			}
			if (_res > 0) {
				if (fromRepository) {
					switch(packag.repository.type) {
					case "path":
						if (isUnDef(packag.repository.path)) {
							throw "Missing repository.path for '" + _pack + "' on remote OPack database(s)."
						}
						updateSource = packag.repository.path
						break
					case "http":
					default    :
						if (isUnDef(packag.repository.url)) {
							throw "Missing repository.url for '" + _pack + "' on remote OPack database(s)."
						}
						updateSource = packag.repository.url
					}
				}
				log("UPDATING -- " + packag.name + " version " + packag.version);
			} else {
				log("No need to update " + packag.name);
				_stats.notNeeded++
				return
			}
		} else if (!force) {
			throw "Cannot find package to update"
		}

        // Keep verification and erase hooks attached to the resolved update source
        var beforeInstallCommit
        if (ferase && isDef(packag) && isDef(packag.name)) beforeInstallCommit = function(oldPack) {
            if (isUnDef(oldPack)) return
            var eraseBatch = newOPackBatch()
            var erased = erase([oldPack.__target], derase, true, oldPack, eraseBatch)
            _stats.erasedToUpdate += erased.erased
            if (erased.failed > 0) throw "Cannot erase previous package for update: " + eraseBatch.failures[0].reason
        }
		var installArgs = [updateSource].concat(installOptions)
		if (isDef(originalInstallPath)) {
			installArgs.push("-d")
			installArgs.push(originalInstallPath)
		}
		var otherStats = install(installArgs, beforeInstallCommit, force && isDef(packag), archives, batch, _pack, origPackForUpdate)
		_stats.updated += otherStats.installed
		_stats.failed += otherStats.failed
		_stats.notNeeded += otherStats.notNeeded
	})

	// Sort names once, then update each registered destination independently
	processOPackBatch(_packages, _stats, batch, (name, item) => {
		if (!allTargets[name]) return updateOne(name, item)
		allTargets[name].forEach(target => {
			try { updateOne(name, item, target) }
			catch(e) { recordOPackFailure(_stats, batch, item, e) }
		})
	}, false, all)

	log(ansiColor("FAINT",repeat(4, "-")))

	return _stats
}

// ERASE
function erase(args, dontRemoveDir, isUpdate, snapshot, batch) {
	batch = batch || newOPackBatch()
	checkOpenAFinDB()

	var _packages = []
	var force = false, foundArg = false, foundCred = false
	for(var i in args) {
		if (foundArg) {
			arg = args[i];
			foundArg = false;
			continue
		}

		if (foundCred) {
			setOPackCredentials(args[i])
			foundCred = false
			continue
		}
		if (args[i] == "-cred")  { foundCred = true; continue }
		if (args[i] == "-arg")   { foundArg = true; continue }
		if (args[i] == "-force") { force = true; continue }

		_packages.push(args[i])
	}

	var _stats = { erased: 0, failed: 0 }

	// Resolve each target before running erase hooks
	processOPackBatch(_packages, _stats, batch, _pack => {
		if (_pack.toUpperCase() == "OPENAF") throw "Can't delete OpenAF."
		// Check package
		var _msg = "Getting package '" + opackDiagnostic(_pack) + "'..."
		log(ansiColor("FAINT",repeat(_msg.length, "-")))
		log(_msg)
		// Never infer ownership from a directory listing or a modified description
		var packag = snapshot || findLocalDBByTarget(String(new java.io.File(_pack).getCanonicalPath())) || findLocalDBByName(_pack)
		if (isUnDef(packag)) throw "Package '" + _pack + "' not found."
		if (packag.name.toUpperCase() == "OPENAF") throw "Can't delete OpenAF."
		var paths = registeredPackagePaths(packag)

		// Find deps
		if (!force && !isUpdate) {
			var packages = getLocalDB(true);
			for(var pack in packages) {
				if (isMap(packages[pack].dependencies) &&
					isDef(findCaseInsensitive(packages[pack].dependencies, packag.name))) {
					throw "'" + packages[pack].name + "' depends on '" + packag.name + "'. Please remove it first."
				}
			}
		}
	
		if (isMap(packag.scripts) && typeof packag.scripts.preerase !== 'undefined') {
			var _r = runScript(packag.scripts.preerase, { OPACK_PATH: packag.__target })
			if (!_r) {
				throw "Error while executing preerase script."
			}
		}
	
		// Remove only the validated files and empty ancestors
		log("Erasing files...")
		paths.forEach(deletePackageFile)
		prunePackageDirectories(packag.__target, paths, !dontRemoveDir)
		removeLocalDB(packag, packag.__target, true)
		log("Package " + packag.name + " erased.")

		if (isMap(packag.scripts) && typeof packag.scripts.posterase !== 'undefined') {
			var _r = runScript(packag.scripts.posterase, { OPACK_PATH: packag.__target })
			if (!_r) {
				throw "Error while executing posterase script."
			}
		}
		_stats.erased++
	}, true)

	log(ansiColor("FAINT",repeat(4, "-")))

	return _stats
}

function removeInteractiveFromDB(dbOverride) {
	var base = String(getOpenAFPath());
	if (!base.endsWith("/")) base += "/";
	var dbPath = _$(dbOverride, "db").isString().default(base + PACKAGESJSON_DB);

	if (!io.fileExists(dbPath)) {
		logErr("oPack database not found at " + dbPath);
		return;
	}

	var packages;
	try {
		var zip = new ZIP();
		var raw = af.fromBytes2String(zip.streamGetFile(dbPath, PACKAGESJSON));
		packages = af.fromJson(raw);
	} catch(e) {
		logErr("Failed to read oPack database at " + dbPath + ": " + e);
		return;
	}

	var entries = [];
	var addEntry = (key, pack) => {
		if (isUnDef(pack)) return;
		if (isDef(pack.name) && pack.name == "OpenAF") return;
		var label = isDef(pack.name) ? pack.name : key;
		if (isDef(pack.version)) label += " (" + pack.version + ")";
		var target = isDef(pack.__target) ? pack.__target : key;
		label += " | " + target;
		entries.push({ key: key, label: label, pack: pack });
	};

	var isArrayPackages = isArray(packages);
	if (isArrayPackages) {
		packages.forEach((pack, idx) => addEntry(idx, pack));
	} else {
		Object.keys(packages).sort().forEach(key => addEntry(key, packages[key]));
	}

	if (entries.length == 0) {
		log("No removable entries found in " + dbPath);
		return;
	}

	var options = entries.map(e => e.label);

	// Ensure console is initialized
	__initializeCon()
	
	var selectedLabels = askChooseMultiple(
		"Select oPacks to remove",
		options,
		Math.min(10, options.length),
		ansiColor("FAINT,ITALIC", "(use arrows to move, space to toggle, enter to confirm)")
	);

	if (!isArray(selectedLabels) || selectedLabels.length == 0) {
		log("No entries selected. Nothing will be removed.");
		return;
	}

	var selected = entries.filter(e => selectedLabels.indexOf(e.label) >= 0);
	selected.forEach(e => log("Marked for removal: " + e.label));

	var nowDate = new Date();
	var pad = n => String(n).padStart(2, "0");
	var timestamp = nowDate.getFullYear() +
	                pad(nowDate.getMonth() + 1) +
	                pad(nowDate.getDate()) +
	                pad(nowDate.getHours()) +
	                pad(nowDate.getMinutes()) +
	                pad(nowDate.getSeconds());
	var backupPath = dbPath + "." + timestamp + ".bak";
	log("Creating backup at " + backupPath + "...");
	io.cp(dbPath, backupPath);

	var removed = [];
	if (isArrayPackages) {
		var indexes = {};
		selected.forEach(e => indexes[String(e.key)] = true);
		packages = packages.filter((_, idx) => !indexes[String(idx)]);
		selected.forEach(e => removed.push(isDef(e.pack.name) ? e.pack.name : String(e.key)));
	} else {
		selected.forEach(e => {
			if (isDef(packages[e.key]) && isDef(packages[e.key].name))
				removed.push(packages[e.key].name);
			else
				removed.push(String(e.key));
			delete packages[e.key];
		});
	}

	var zip = new ZIP();
	try {
		zip.streamPutFile(dbPath, PACKAGESJSON, af.fromString2Bytes(stringify(packages, __, 2)));
	} catch(e) {
		logErr("Failed to write updated packages.json: " + e);
		log("Database left untouched. Restore from backup at " + backupPath);
		throw e;
	}

	log("Removed " + removed.length + " entr" + (removed.length == 1 ? "y" : "ies") + " from " + dbPath);
	removed.forEach(name => log(" - " + name));
}

// REMOVE LOCAL
function remove(args) {
    checkOpenAFinDB();
	args = isArray(args) ? args : [];
	var interactive = false;
	var dbOverride;
	var filteredArgs = [];
	var expectDBPath = false;

	for (var i = 0; i < args.length; i++) {
		var curr = args[i];

		if (expectDBPath) {
			dbOverride = curr;
			expectDBPath = false;
			continue;
		}

		if (curr == "-i") {
			interactive = true;
			continue;
		}

		if (curr == "-db") {
			expectDBPath = true;
			continue;
		}

		if (String(curr).indexOf("db=") == 0) {
			dbOverride = curr.substring(3);
			continue;
		}

		filteredArgs.push(curr);
	}

	if (interactive) {
		removeInteractiveFromDB(dbOverride);
		return;
	}

	var packag = findLocalDBByName(filteredArgs[0]);

	if (isDef(packag) && isUnDef(packag["name"])) {
		logErr(`Package '${filteredArgs[0]}' not found on the local OpenPack DB.`);
		return;
	} else {
		filteredArgs[0] = findLocalDBTargetByName(filteredArgs[0]);
		log("Removing from the local OpenPack DB: " + packag.name + "(" + packag.version + ")" + " [" + findLocalDBTargetByName(packag.name) + "]");
		removeLocalDB(packag, filteredArgs[0]);
	}
}

// REMOVE CENTRAL
function removeCentral(args) {
	var centralFile = _$(args[1], "centralFile").isString().default("opack.db")
	removeRemoteDB(args[0], centralFile)
}

// ADD CENTRAL
function addCentral(args) {
	var packag = getPackage(args[0]);
	var centralFile = _$(args[1], "centralFile").isString().default("opack.db")

	if (isUnDef(packag["name"])) {
		logErr(`Package '${args[0]}' not found`)
		return;
	} else {
		log("Adding to central");
		addRemoteDB(packag, centralFile)
	}
}

// ADD LOCAL
function add(args) {
	checkOpenAFinDB();
	var packag = getPackage(args[0]);

	if (isUnDef(packag["name"])) {
		logErr(`Package '${args[0]}' not found.`)
		return;
	} else {
		if (packag.__filelocation !== 'local') {
			logErr("Can't add non unpacked packs.");
			return;
		}

		delete packag["__filelocation"];
		log("Adding to the local OpenPack DB: " + packag.name + "(" + packag.version + ")" + " [" + args[0] + "]");
		addLocalDB(packag, args[0]);
	}
}

// SEARCH
function __opack_search(args) {
	var results = [];

    // Find other options
    var foundRepo = false;
    var showAll = false;

    for(let i in args) {
    	if (foundRepo) {
    		if (__opackCentral.indexOf(args[i]) < 0) __opackCentral.unshift(args[i]);
    		foundRepo = false;
    	}

    	if (args[i] == "-repo") foundRepo = true;
    }

    if (typeof args[0] == 'undefined' || args[0].trim() == "") showAll = true;

    var packs = getRemoteDB();
    var packsKeys = Object.keys(packs).sort();

	for(let packId in packsKeys) {
		var pack = packsKeys[packId];
		if (showAll) {
			results.push({"name": packs[pack].name, "version": packs[pack].version, "description": packs[pack].description});
		} else {
			if (packs[pack].name.match(new RegExp(args[0], "i")) ||
				packs[pack].description.match(new RegExp(args[0], "i"))) {
				results.push({"name": packs[pack].name, "version": packs[pack].version, "description": packs[pack].description});
			}
			for(let keyword in packs[pack].keywords) {
				if (keyword.match(new RegExp(args[0], "i"))) {
					results.push({"name": packs[pack].name, "version": packs[pack].version, "description": packs[pack].description});
				}
			}
		}
	}

	$from(results).sort("name").select((result) => {
		ansiStart(); 
		print(ansiColor("bold", "[" + result.name + "]") + " (version " + ansiColor("green", String(result.version)) + "):");
		print(result.description + "\n");
		ansiStop();
	});
}

// PACK
function pack(args) {
	genpack(args);

	var packag = {};
	try { packag = getPackage(args[0]) } catch(e) {};

	var zip = new ZIP();
	var packName = packag.name + "-" + packag.version + ".opack";
	io.rm(packName);
	
	var c = 0, cmax = 0;
	var _ul = ow.format.string.updateLine(lognl)

	for(let i in packag.files) {
		c++;
		file = packag.files[i];
		var str = "Packing (" + ow.format.round((c * 100) / packag.files.length) + "%) " + ow.format.addNumberSeparator(c) + " files";
		_ul.line(str)
		if (str.length > cmax) cmax = str.length;
		var rfs = io.readFileStream(args[0] + "/" + file);
		zip.streamPutFileStream(packName, file, rfs);
		rfs.close();
	}
	if (c > 0) {
		//lognl(repeat(cmax, " "));
		_ul.end()
		log("All files packed.");
	}

    log("Writing " + packName);
	//io.writeFileBytes(packName, zip.generate({"compressionLevel": 9}));

	//zip.close();
}

// GENPACK
function genpack(args) {
	var packag = {};
	// .openaf_precompiled holds classes compiled for one specific OpenAF distribution+version
	// (see js/openaf.js's __precompiledArtifact); shipping it inside an .opack would let a different
	// version silently load/purge someone else's precompiled cache instead of just recompiling.
	var excludeList = [ ".svn", ".git", ".openaf_precompiled" ]
	try { packag = getPackage(args[0]) } catch(e) {};

	for(let i in args) {
        if (args[i] == "--includeSCM") excludeList = [ ".openaf_precompiled" ]
	}
	for(let i in args) {
    	if (args[i] == "--exclude") {
			String(args[Number(i) + 1]).split(",").forEach(e => {
				log("Excluding '" + e + "'...");
				excludeList.push(e);
			});
		}
    }
	var packageNew = {};

	packageNew.author              = (typeof packag.author !== 'undefined')              ? packag.author              : "The author(s) name(s)";
	packageNew.scripts             = (typeof packag.scripts !== 'undefined')             ? packag.scripts             : { "preerase":"", "posterase":"", "preinstall":"", "postinstall":"" };
	if (typeof packag.scripts !== 'undefined') {
		packageNew.scripts.preerase    = (typeof packag.scripts.preerase !== 'undefined')    ? packag.scripts.preerase    : "";
		packageNew.scripts.posterase   = (typeof packag.scripts.posterase !== 'undefined')   ? packag.scripts.posterase   : "";
		packageNew.scripts.preinstall  = (typeof packag.scripts.preinstall !== 'undefined')  ? packag.scripts.preinstall  : "";
		packageNew.scripts.postinstall = (typeof packag.scripts.postinstall !== 'undefined') ? packag.scripts.postinstall : "";
	}
	packageNew.keywords            = (typeof packag.keywords !== 'undefined')            ? packag.keywords            : ['Keyword1', 'keyword2'];
	packageNew.bugs                = (typeof packag.bugs !== 'undefined')                ? packag.bugs                : {"url": "URL to track bugs"};
	packageNew.repository          = (typeof packag.repository !== 'undefined')          ? packag.repository          : {"type": "http", "url": "URL to main repository"};
	packageNew.description         = (typeof packag.description !== 'undefined')         ? packag.description         : "A nice description";
	packageNew.name                = (typeof packag.name !== 'undefined')                ? packag.name                : "A_nice_name";
	packageNew.main                = (isString(packag.main))                             ? packag.main                : "";
	packageNew.mainJob             = (typeof packag.mainJob !== 'undefined')             ? packag.mainJob             : "";
	packageNew.license             = (typeof packag.license !== 'undefined')             ? packag.license             : "The licence description";
	packageNew.version             = (typeof packag.version !== 'undefined')             ? packag.version             : "20010101";
	packageNew.dependencies        = (isMap(packag.dependencies))                        ? packag.dependencies        : {"packa": ">=20100101", "packb": "<20120101" };

	if (isDef(packag.odoc) && isObject(packag.odoc)) {
		for(let i in packag.odoc) {
			log("Generating help for key " + i + " from " + packag.odoc[i] + "...");
			saveHelp(args[0], packag.odoc[i]);
		}
		packageNew.odoc = packag.odoc;
	}

	packageNew.files = listFiles(args[0], undefined, excludeList);
	if (packageNew.files.indexOf(PACKAGEJSON) < 0 && packageNew.files.indexOf(PACKAGEYAML) < 0) {
		if (args.indexOf("-injson") < 0)
			packageNew.files.push(PACKAGEYAML);
		else
			packageNew.files.push(PACKAGEJSON);
	}
	packageNew.filesHash = Object(listFilesWithHash(args[0], excludeList));
	if ((args.indexOf("-injson") >= 0 || packageNew.files.indexOf(PACKAGEJSON) >= 0) && args.indexOf("-inyaml") < 0) {
	    log("Writing " + args[0] + "/" + PACKAGEJSON);
		io.writeFileString(args[0] + "/" + PACKAGEJSON, stringify(packageNew));			
	} else {
	    log("Writing " + args[0] + "/" + PACKAGEYAML);
		io.writeFileString(args[0] + "/" + PACKAGEYAML, af.toYAML(packageNew));	
	}
}

// ----------------------------------------------------------
// Resolve a reviewed archive catalog or replay its exact, dependency-first snapshot.
function opackLock(mode, specPath, lockPath, cache, offline, destination) {
  var Files = java.nio.file.Files, Paths = java.nio.file.Paths, Move = java.nio.file.StandardCopyOption
  var lockFile = Paths.get(lockPath || "opack.lock.json").toAbsolutePath().normalize()
  var base = lockFile.getParent(), dir = Paths.get(cache || __gHDir()+"/.openaf-opack-cache").toAbsolutePath()
  var generating = mode == "lock" || mode == "lock-update" || mode == "outdated"
  var stats = {hits:0,requests:0,bytes:0}
  Files.createDirectories(dir)

  // Serialize writers sharing a cache across threads and processes.
  var mutex = $lock("opack::" + dir.toRealPath()), channel, lease
  mutex.lock()
  try {
    channel = java.nio.channels.FileChannel.open(dir.resolve(".lock"),java.nio.file.StandardOpenOption.CREATE,java.nio.file.StandardOpenOption.WRITE)
    lease = channel.lock()
    if (mode == "lock" && Files.exists(lockFile)) throw "Lock exists. Use lock-update"
    var old = mode == "lock" ? __ : io.readFileJSON(String(lockFile))
    var platform = java.lang.System.getProperty("os.name") + "/" + java.lang.System.getProperty("os.arch")
    if (old && (old.version !== 1 || old.platform != platform || !isArray(old.packages))) throw "Incompatible lock"
    var spec = generating ? io.readFileJSON(specPath || "opack.sources.json") : old
    var graph = {version:1,platform:platform,root:spec.root,packages:[]}
    var pinned = Object.create(null), seen = Object.create(null), visiting = new Set()
    if (!generating) old.packages.forEach(p => {
      if (!/^[a-f0-9]{64}$/.test(p.sha256) || !isString(p.sha256) || pinned[p.name]) throw "Invalid lock entry"
      pinned[p.name] = p
    })

    // Hash and parse the same private snapshot. Publish cache entries by atomic rename.
    function snapshot(source, expected, archives) {
      if (!isString(source) || !/\.(opack|jar)$/i.test(source) || /[?#@]/.test(source)) throw "Expected an archive without credentials"
      var remote = isRemoteOPack(source)
      if (!remote && (Paths.get(source).isAbsolute() || !base.resolve(source).normalize().startsWith(base))) throw "Expected relative archive"
      var temp = Files.createTempFile(dir,"download-",".tmp")
      try {
        var hit = expected && Files.exists(dir.resolve(expected))
        if (hit) {
          Files.copy(dir.resolve(expected),temp,Move.REPLACE_EXISTING)
          stats.hits++
        } else {
          if (offline) throw "Missing offline archive"
          if (remote) {
            var stream = execHTTPWithCred(source,"GET","",{},true,__,true)
            try { Files.copy(stream,temp,Move.REPLACE_EXISTING) } finally { stream.close() }
            stats.requests++
            stats.bytes += Number(Files.size(temp))
          } else Files.copy(base.resolve(source),temp,Move.REPLACE_EXISTING)
        }
        var input = io.readFileStream(String(temp)), digest
        try { digest = String(sha256(input)) } finally { input.close() }
        if (expected && expected !== digest) throw "Locked archive digest mismatch"
        var archive = getHTTPOPack(source,archives,true,String(temp))
        var manifest = archive.manifest
        manifest.files.forEach(file => {
          if (file != PACKAGEJSON && file != PACKAGEYAML) verifyPackageHash(file,archive.files[file],(manifest.filesHash || {})[file])
        })
        if (!hit) Files.move(temp,dir.resolve(digest),Move.ATOMIC_MOVE,Move.REPLACE_EXISTING)
        return {manifest:manifest,sha256:digest}
      } finally { Files.deleteIfExists(temp) }
    }

    return withPackageArchives(archives => {
      // Validate every incoming constraint, even for an already visited dependency.
      function visit(name, constraint) {
        if (!isString(name) || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(name)) throw "Invalid package name"
        var key = name.toLowerCase()
        if (key == "openaf") {
          if (!constraint || !ow.format.checkVersionSpec(String(getVersion()),constraint)) throw "Incompatible OpenAF"
          return
        }
        if (visiting.has(key)) throw "Circular dependency: " + name
        if (!seen[key]) {
          visiting.add(key)
          var entry = pinned[name]
          if (!generating && !entry) throw "Missing lock entry: " + name
          var source = generating ? spec.sources[name] : entry.source
          var file = snapshot(source,entry && entry.sha256,archives), m = file.manifest
          if (m.name !== name || !isDef(m.version) || (isDef(m.dependencies) && !isMap(m.dependencies))) throw "Invalid manifest: " + name
          var deps = {}
          Object.keys(m.dependencies || {}).sort().forEach(dep => {
            if (!isString(m.dependencies[dep])) throw "Invalid dependency constraint"
            visit(dep,m.dependencies[dep])
            deps[dep] = m.dependencies[dep]
          })
          visiting.delete(key)
          seen[key] = {name:name,version:String(m.version),source:source,sha256:file.sha256,dependencies:deps}
          graph.packages.push(seen[key])
        }
        if (seen[key].name != name || (isDef(constraint) && !ow.format.checkVersionSpec(seen[key].version,constraint))) throw "Conflicting dependency: " + name
      }
      visit(spec.root)
      var changed = !compare(graph,old)
      if (!generating && changed) throw "Lock differs from resolved graph"
      if (mode == "outdated") return {changed:changed,resolved:graph}
      if (generating) {
        var tmp = Files.createTempFile(base,"opack-lock-",".json")
        try {
          io.writeFileJSON(String(tmp),graph)
          Files.move(tmp,lockFile,Move.ATOMIC_MOVE,Move.REPLACE_EXISTING)
        } finally { Files.deleteIfExists(tmp) }
      } else if (mode == "frozen") {
        // Only install after the entire graph and all payloads have been checked.
        var batch = newOPackBatch()
        batch.frozen = true
        graph.packages.forEach(p => {
          var args = [p.source]
          if (destination) args.push("-d",destination+"/"+p.name)
          var result = install(args,__,true,archives,batch)
          if (result.failed || result.installed != 1) throw "Frozen install failed: " + p.name
        })
      }
      return stats
    })
  } finally {
    try { if (lease) lease.release() } finally {
      try { if (channel) channel.close() } finally { mutex.unlock() }
    }
  }
}

// MAIN
// ----------------------------------------------------------

function runOPackCommand() {
	// Select one command and retain its invocation boundary throughout the batch.
	var programmatic = isDef(__opackParams)
	var params = processExpr(" ", __, __opackParams)
	verb = Object.keys(params)[0]
	if (!Object.prototype.hasOwnProperty.call(verbs, verb)) {
		if (!programmatic) showHelp()
		return
	}

	// Adapt the remaining OpenAF parameters to the existing verb argument format.
	delete params[verb]
	var args = []
	traverse(params, (key, value) => {
		if (isUnDef(value) || value == "") args.push(key)
		else args.push(key + "=" + stringify(value, __, ""))
	})
	var fnDone = () => log("Done.")

	switch(verb) {
		case 'lock': case 'lock-update': case 'outdated': case 'verify-lock': case 'frozen':
      try {
        if (args.some(arg => arg != "-offline")) throw "Unsupported lock argument"
        print(stringify(opackLock(verb,__,__,__,args.includes("-offline"))))
      } catch(e) {
        if (programmatic) throw e
        logErr(opackDiagnostic(e))
        exit(1)
      }
      break
    case 'info'           : __opack_info(args); break;
		case 'install':
		case 'erase':
		case 'update': {
			var batch = newOPackBatch()
			var command = {
				install: args => install(args, __, __, __, batch),
				update: args => update(args, batch),
				erase: args => erase(args, __, __, __, batch)
			}
			var stats = command[verb](args)
			log(af.toCSLON(stats, true))
			if (batch.failures.length) {
				logFlush()
				if (!programmatic) exit(1)
				var error = new Error("oPack " + verb + " failed: " + batch.failures.map(f =>
					(f.package ? f.package + ": " : "") + f.reason).join("; "))
				error.verb = verb
				error.stats = stats
				error.failures = batch.failures
				throw error
			}
			fnDone()
			break
		}
		case 'list'           : __opack_list(args); break;
		case 'genpack'        : genpack(args); fnDone(); break;
		case 'pack'           : pack(args); fnDone(); break;
		case 'add2db'         : add(args); fnDone(); break;
		case 'remove4db'      : remove(args); fnDone(); break;
		case 'add2remotedb'   : addCentral(args); fnDone(); break;
		case 'remove4remotedb': removeCentral(args); fnDone(); break;
		case 'script'         : __opack_script(args); break;
		case 'daemon'         : __opack_script(args, true); break;
		case 'ojob'           : __opack_script(args, false, true); break;
		case 'search'         : __opack_search(args); break;
		case 'exec'           : __opack_exec(args); break;
		case 'help'           : showHelp(); break;
	}
}

runOPackCommand()

// OpenWrap v2
// Copyright 2023 Nuno Aguiar
// Java
 
OpenWrap.java = function() {
	return ow.java;
};

/**
 * <odoc>
 * <key>ow.java.getDigestAlgs() : Array</key>
 * Retrieves the current JVM list of digest algorithms (and provider) to be used with ow.java.digestAsHex.
 * </odoc> 
 */
OpenWrap.java.prototype.getDigestAlgs = function() {
    var data = []
    var providers = af.fromJavaArray(java.security.Security.getProviders())

    for(var provider of providers) {
        var svcs = provider.getServices()
        for(var service of svcs) {
            if (String(service.getType()).toLowerCase() == "messagedigest") {
                data.push({ 
                    provider: String(provider.toString()), 
                    algorithm: String(service.getAlgorithm()) 
                })
            }
        }
    }
    
    return data
}

/**
 * <odoc>
 * <key>ow.java.digestAsHex(aAlg, aMessage) : String</key>
 * Given an avaiable JVM aAlg(orithm) (check with ow.java.getDigestAlgs) will return the corresponding aMessage
 *  (which can be a string, byte array, ByteBuffer, File or InputStream) digest in hexadecimal format.
 * </odoc>
 */
OpenWrap.java.prototype.digestAsHex = function(aAlg, aMsg) {
    _$(aAlg, "aAlg").isString().$_()
    return String(Packages.org.apache.commons.codec.digest.DigestUtils(aAlg).digestAsHex(aMsg)) 
}

/**
 * <odoc>
 * <key>ow.java.checkDigest(aDigestString, aMessage) : boolean</key>
 * Given aDigestString (e.g. [algorithm]:[digest]) and aMessage will verify the digest verifies returning true or false
 * </odoc>
 */
OpenWrap.java.prototype.checkDigest = function(aDigest, aMsg) {
    _$(aDigest, "aDigest").isString().$_()
    _$(aMsg, "aMsg").$_()

    var oafi = [ "md2", "md5", "sha1", "sha256", "sha384", "sha512" ]
    var alg = aDigest.substring(0, aDigest.indexOf(":")).toLowerCase()
    var msg = aDigest.substring(alg.length + 1)
    var lst = ow.java.getDigestAlgs()
    if (oafi.indexOf(alg) >= 0 || $from(lst).equals("algorithm", alg).any()) {
        switch(alg) {
        case "md2": return md2(aMsg) == msg
        case "md5": return md5(aMsg) == msg
        case "sha1": return sha1(aMsg) == msg
        case "sha256": return sha256(aMsg) == msg
        case "sha384": return sha384(aMsg) == msg
        case "sha512": return sha512(aMsg) == msg
        default:
            return ow.java.digestAsHex($from(lst).equals("algorithm", alg).at(0).algorithm, aMsg) == msg
        }
    } else {
        throw "'" + alg + "' not supported with this java version."
    }
}

OpenWrap.java.prototype.maven = function() {
    ow.loadObj();
    this.urls = [
        "https://repo1.maven.org/maven2",
        "https://repo.maven.apache.org/maven2"
    ];
};

OpenWrap.java.prototype.maven.prototype._translateArtifact = function(artifactId) {
    return artifactId.replace(/\./g, "/");
};

OpenWrap.java.prototype.maven.prototype._getURL = function() {
    return this.urls[Math.round(Math.random() * (this.urls.length - 1))];
};

/**
 * <odoc>
 * <key>ow.java.maven.search(aTerm) : Array</key>
 * Tries to search aTerm in maven.org and then fallsback to archetype-catalog.xml returning an array with groupId and artifactId.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.search = function(aTerm) {
    plugin("XML");
    ow.loadObj();

    var r = [];
    var res = ow.obj.rest.jsonGet("https://search.maven.org/solrsearch/select?" + ow.obj.rest.writeQuery({ q: aTerm, rows: 999, wt: "json" }));
    if (isDef(res.response.docs) && isArray(res.response.docs)) {
        for(var ii = 0; ii < res.response.docs.length; ii++) {
            r.push({
                groupId: res.response.docs[ii].g,
                artifactId: res.response.docs[ii].a
            });
        }
    }

    if (r.length > 0) return $from(r).sort("groupId").select();

    var xml = new XML(ow.obj.rest.get(this._getURL() + "/archetype-catalog.xml").response).toNativeXML();
    res = eval('xml.archetypes.archetype.(new RegExp(".*" + aTerm + ".*", "i").test(artifactId))');
    for(var ii = 0 ; ii < res.length(); ii++) {
        r.push({
            groupId: res.groupId[ii].toString(),
            artifactId: res.artifactId[ii].toString(),
            description: res.description[ii].toString()
        });
    }

    res = eval('xml.archetypes.archetype.(new RegExp(".*" + aTerm + ".*", "i").test(groupId))');
    for(var ii = 0 ; ii < res.length(); ii++) {
        r.push({
            groupId: res.groupId[ii].toString(),
            artifactId: res.artifactId[ii].toString(),
            description: res.description[ii].toString()
        });
    }

    if (r.length > 0) return $from(r).distinct();

    res = eval('xml.archetypes.archetype.(new RegExp(".*" + aTerm + ".*", "i").test(description))');
    for(var ii = 0 ; ii < res.length(); ii++) {
        r.push({
            groupId: res.groupId[ii].toString(),
            artifactId: res.artifactId[ii].toString(),
            description: res.description[ii].toString()
        });
    }
};

/**
 * <odoc>
 * <key>ow.java.maven.getLatestVersion(aURI) : String</key>
 * Get the latest version from the provide aURI for a Maven 2 repository.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getLatestVersion = function(aURI, onlyStable) {
    if (onlyStable) return this.getLatestStableVersion(aURI)

    plugin("XML");
    var xml = new XML(ow.obj.rest.get(this._getURL() + "/" + aURI + "/maven-metadata.xml").response);
    var x = xml.toNativeXML();

    var ver = x.versioning.latest.toString();
    if (isUnDef(ver) || ver == "") ver = x.version.toString();

    return ver;
};

/**
 * <odoc>
 * <key>ow.java.maven.getVersions(aURI) : Array</key>
 * Returns the array of all versions listed in the maven-metadata.xml of the provided aURI for a Maven 2 repository.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getVersions = function(aURI) {
    plugin("XML")
    var x = new XML(ow.obj.rest.get(this._getURL() + "/" + aURI + "/maven-metadata.xml").response).toNativeXML()
    var vs = x.versioning.versions.version, r = []
    for(var ii = 0; ii < vs.length(); ii++) r.push(String(vs[ii].toString()).trim())
    return r.filter(v => v.length > 0)
}

/**
 * <odoc>
 * <key>ow.java.maven.isStableVersion(aVersion) : boolean</key>
 * Returns false if aVersion looks like a pre-release (e.g. alpha, beta, milestone, rc, cr, preview, ea, snapshot, dev, nightly...)
 * and true otherwise (e.g. 1.2.3, 1.2.3.Final, 1.2.3-jre, 5.0.0.RELEASE, 1.0-GA).
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.isStableVersion = function(aVersion) {
    var v = String(aVersion).trim()
    if (v.length == 0) return false
    // Tokens such as alpha, alpha1, alpha-1, a1, beta2, b3, M1, RC1, CR2, pre, preview, ea, SNAPSHOT, dev, nightly...
    var _pre = /^(alpha|a|beta|b|m|milestone|rc|cr|pre|preview|ea|snapshot|dev|nightly|incubating|canary|next|draft|test)\d*$/i
    var tokens = v.split(/[\.\-_+~]/)
    for(var ii = 0; ii < tokens.length; ii++) {
        var t = tokens[ii]
        if (_pre.test(t)) return false
        // Glued qualifiers like 1.0b2, 2.0rc1, 3.0M1, 1.0alpha
        if (/^\d+(alpha|a|beta|b|m|rc|cr|pre|ea|dev)\d*$/i.test(t)) return false
    }
    return true
}

/**
 * <odoc>
 * <key>ow.java.maven.getLatestStableVersion(aURI) : String</key>
 * Get the highest stable version (excluding alpha, beta, milestones, release candidates, snapshots, etc...) from the provided
 * aURI for a Maven 2 repository. Returns undefined if no stable version is found.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getLatestStableVersion = function(aURI) {
    ow.loadFormat()
    var lst = this.getVersions(aURI).filter(v => this.isStableVersion(v))
    if (lst.length == 0) return __
    return lst.reduce((a, b) => (ow.format.compareVersion(b, a) > 0 ? b : a))
}

/**
 * <odoc format="markdown">
 * <key>ow.java.maven.getLicenseByVersion(artifactId, aFilenameTemplate, aVersion, aOutputDir)</key>
 * <![CDATA[
 * Given the `artifactId` (prefixed with the group id using ".") will try to update a LICENSES.txt on the provided `aOutputDir` based
 * on `aFilenameTemplate` (where version will translate to the latest version).
 *
 * Example:
 *
 * ```javascript
 * getLicenseByVersion("com.google.code.gson.gson", "gson-{{version}}.jar", "1.2.3", ".")
 * ```
 * ]]>
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getLicenseByVersion = function(artifactId, aFilenameTemplate, aVersion, aOutputDir) {
    var aURI = this._translateArtifact(artifactId);
    var version = _$(aVersion).default(this.getLatestVersion(aURI));
    var filename = templify(aFilenameTemplate.replace(/\.jar$/, ".pom"), {
        version: version
    });
    var ofilename = templify(aFilenameTemplate, {
        version: version
    });

    var m = $rest().get(this._getURL() + "/" + aURI + "/" + version + "/" + filename);
    var mo = af.fromXML2Obj(m);

    io.mkdir(aOutputDir);
    var lics = {};
    if (io.fileExists(aOutputDir + "/LICENSES.txt")) {
        lics = io.readFileYAML(aOutputDir + "/LICENSES.txt");
    }
    var licenseTxt = $rest().get(mo.project.licenses.license.url);

    lics[ofilename] = {
        name: mo.project.licenses.license.name,
        url: mo.project.licenses.license.url,
        version: version,
        "changed from original": false,
        comments: (isDef(mo.project.licenses.license.comments) && 
                   isString(mo.project.licenses.license.comments) ? mo.project.licenses.license.comments : ""),

        license: (isString(licenseTxt) ? licenseTxt.replace(/<[^\>]+\>/g, "").trim() : "")
    };
    io.writeFileYAML(aOutputDir + "/LICENSES.txt", lics);
};

/**
 * <odoc format="markdown">
 * <key>ow.java.maven.getFileVersion(artifactId, aFilenameTemplate, aVersion, aOutputDir)</key>
 * <![CDATA[
 * Given the `artifactId` (prefixed with the group id using ".") will try to download the specific version of the `aFilenameTemplate` (where
 * version will translate to the latest version) on the provided `aOutputDir`.
 *
 * Example:
 *
 * ```javascript
 * getFile("com.google.code.gson.gson", "gson-{{version}}.jar", "1.2.3", ".")
 * ```
 * ]]>
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getFileVersion = function(artifactId, aFilenameTemplate, aVersion, aOutputDir) {
    var aURI = this._translateArtifact(artifactId);
    var version = aVersion;
    var filename = templify(aFilenameTemplate, {
        version: version
    });

    var h, rstream, wstream
    try {
        h = new ow.obj.http(this._getURL() + "/" + aURI + "/" + version + "/" + filename, "GET", "", __, true, __, true)
        io.mkdir(aOutputDir)
        rstream = h.responseStream()
        wstream = io.writeFileStream(aOutputDir + "/" + filename)
        ioStreamCopy(wstream, rstream)
    } finally {
        try { if (isDef(wstream)) wstream.close(); } catch(e) {}
        try { if (isDef(rstream)) rstream.close(); } catch(e) {}
        try { if (isDef(h)) h.close(); } catch(e) {}
    }
};

OpenWrap.java.prototype.maven.prototype.getDependencies = function(artifactId, aVersion, aOutputDir, aScope, aList, props) {
    loadLodash();
    ow.loadObj();

    var aURI = this._translateArtifact(artifactId);
    var version = (isUnDef(aVersion) ? this.getLatestVersion(aURI) : aVersion);
    var filename = artifactId.substring(artifactId.lastIndexOf(".") + 1) + "-" + version + ".pom";
    var scope = _$(aScope).isString().default("");
    aList = _$(aList).default(new ow.obj.syncArray());
    props = _$(props).isMap().default({});

    var info = new ow.obj.syncArray(), x;
    try {
        var h = $rest({ throwExceptions: false }).get(this._getURL() + "/" + aURI + "/" + version + "/" + filename);
        if (isDef(h.error) && h.error.responseCode == 404) return _.uniqBy(info.toArray(), v => { return v.groupId + "." + v.artifactId; });;

        h = h.replace(/(.*\n)*.*<project( [^>]+)>/, "<project>");
        x = af.fromXML2Obj(h);
    
        if (isDef(x.project.dependencies) && isDef(x.project.dependencies.dependency)) {
            //for(var ii = 0; ii < x.project.dependencies.dependency.length; ii++) {
            parallel4Array(x.project.dependencies.dependency, v => {
                if (isUnDef(v.scope) || (v.scope == scope)) {
                    if (isUnDef(v.optional) || !v.optional) {
                        if (isDef(x.project.properties)) props = merge(props, x.project.properties);

                        var pversion = __;
                        if (isDef(v.version)) {
                            var pversion = String(v.version);
                            if (pversion == "${project.version}") pversion = String(x.project.parent.version);
                            if (isDef(pversion) && pversion.startsWith("${")) pversion = String(props[pversion.replace(/^\${(.+)}$/, "$1")]);
                            var pgroupId = String(v.groupId);
                            if (pgroupId == "${project.groupId}") pgroupId = String(x.project.parent.groupId);
                        }

                        if (isDef(pgroupId)) {
                            info.add({
                                groupId: pgroupId,
                                artifactId: String(v.artifactId),
                                version: (isDef(pversion) ? pversion : __),
                                scope: (isDef(v.scope) ? String(v.scope) : __)
                            });
                            
                            if (aList.indexOf(pgroupId + "." + v.artifactId) < 0) {
                                var rinfo = this.getDependencies(pgroupId + "." + v.artifactId, pversion, __, aScope, aList, props);
                                aList.add(pgroupId + "." + v.artifactId);
                                info.addAll(rinfo);
                            }
                        }
                    }
                }
            });
        }
    } catch(e) {
        if (String(e).indexOf("FileNotFoundException") < 0 &&
            String(e).indexOf("NoSuchFileException") < 0) throw e
    }

    return _.uniqBy(info.toArray(), v => { return v.groupId + "." + v.artifactId; });
};

/**
 * <odoc>
 * <key>ow.java.maven.processMavenFile(aFolder, shouldDeleteOld, aLogFunc)</key>
 * Processes a ".maven.yaml" or ".maven.json" on aFolder. Optionally you can specify that is should not delete old versions and/or
 * provide a specific log function (defaults to log). The ".maven.yaml/json" file is expected to contain an artifacts map with an array
 * of maps each with: group (maven artifact group), id (maven id), version (optionally if not the latest), output (optionally specify a different
 * output folder than aFolder), testFunc (optionally a test function to determine which files should be deleted).
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.processMavenFile = function(aDirectory, deleteOld, aLogFunc) {
    var arts;
    if (io.fileExists(aDirectory + "/.maven.yaml")) {
        arts = io.readFileYAML(aDirectory + "/.maven.yaml");
    } else {
        if (io.fileExists(aDirectory + "/.maven.json")) {
            arts = io.readFile(aDirectory + "/.maven.json");
        } else {
            throw "no .maven.yaml or .maven.json found at " + aDirectory;
        }
    }
    aLogFunc = _$(aLogFunc).isFunction().default(log);
    deleteOld = _$(deleteOld).isBoolean().default(true);

    if (isDef(arts) && isDef(arts.artifacts)) {
        var maven = new ow.java.maven();
        arts.artifacts.forEach((arts) => {
            var version, hasVersion = false;

            if (isDef(arts.version) && arts.version != "latest") {
                version = arts.version;
                hasVersion = true;
            } else {
                version = "{{version}}";
                hasVersion = false;
            }

            var testfunc;
            if (isDef(arts.testFunc)) {
                testfunc = newFn(arts.testFunc);
            }

            var outputDir = _$(arts.output).isString().default(aDirectory);
            var filenameTemplate = _$(arts.template).isString().default(arts.id + "-{{version}}.jar");
            if (hasVersion) {
                aLogFunc("Downloading " + arts.id + " version " + version + " jar file...");
                maven.getFileVersion(arts.group + "." + arts.id, filenameTemplate, version, outputDir);
                try { maven.getLicenseByVersion(arts.group + "." + arts.id, filenameTemplate, version, outputDir); } catch(e) {}
                if (deleteOld) maven.removeOldVersionsSpecific(arts.id, filenameTemplate, version, outputDir, testfunc);
            } else {
                aLogFunc("Downloading latest " + arts.id + " jar file...");
                maven.getFile(arts.group + "." + arts.id, filenameTemplate, outputDir);
                try { maven.getLicenseByVersion(arts.group + "." + arts.id, filenameTemplate, __, outputDir); } catch(e) {}
                if (deleteOld) maven.removeOldVersions(arts.id, filenameTemplate, outputDir, testfunc);
            }
        });
    }
};

/**
 * <odoc format="markdown">
 * <key>ow.java.maven.getFile(artifactId, aFilenameTemplate, aOutputDir)</key>
 * <![CDATA[
 * Given the `artifactId` (prefixed with the group id using ".") will try to download the latest version of the `aFilenameTemplate` (where
 * version will translate to the latest version) on the provided `aOutputDir`.
 *
 * Example:
 *
 * ```javascript
 * getFile("com.google.code.gson.gson", "gson-{{version}}.jar", ".")
 * ```
 * ]]>
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getFile = function(artifactId, aFilenameTemplate, aOutputDir) {
    var aURI = this._translateArtifact(artifactId);
    var version = this.getLatestVersion(aURI);
    return this.getFileVersion(artifactId, aFilenameTemplate, version, aOutputDir);
};

/**
 * <odoc>
 * <key>ow.java.maven.getLatestVersionString(artifactId, onlyStable) : String</key>
 * Given the artifactId (prefixed with the group id using ".") will try to determine the latest version and return
 * the corresponding string. If onlyStable = true pre-release versions (alpha, beta, rc, milestones, snapshots, etc...) are ignored.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getLatestVersionString = function(artifactId, onlyStable) {
    var aURI = this._translateArtifact(artifactId)
    var version = this.getLatestVersion(aURI, onlyStable)
    return version
}

/**
 * <odoc>
 * <key>ow.java.maven.getLatestVersionGA(aGroupId, aArtifactId, onlyStable) : String</key>
 * Same as getLatestVersionString but with separate aGroupId and aArtifactId (needed when the artifactId itself contains dots,
 * e.g. jakarta.xml.bind:jakarta.xml.bind-api). If onlyStable = true pre-release versions are ignored.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.getLatestVersionGA = function(aGroupId, aArtifactId, onlyStable) {
    _$(aGroupId, "aGroupId").isString().$_()
    _$(aArtifactId, "aArtifactId").isString().$_()
    return this.getLatestVersion(this._translateArtifact(aGroupId) + "/" + aArtifactId, onlyStable)
}

/**
 * <odoc>
 * <key>ow.java.maven.removeOldVersions(artifactId, aFilenameTemplate, aVersion, aOutputDir, aFunction)</key>
 * Given the artifactId (prefixed with the group id using ".") will try to delete from aOutputDir all versions that aren't the specific aVersion 
 * of the aFilenameTemplate (where version will translate to the specific version). Optionally you can provide aFunction that receives
 * the canonical filename of each potential version and will only delete it if the function returns true.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.removeOldVersionsSpecific = function(artifactId, aFilenameTemplate, aVersion, aOutputDir, aFunction) {
    var aURI = this._translateArtifact(artifactId);
    var version = aVersion;
    var filename = templify(aFilenameTemplate, {
        version: version
    });
    var filenameT = "^" + aFilenameTemplate.split(/\{\{\{?\s*version\s*\}\}\}?/)
        .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join(".*") + "$"

    if (isUnDef(aFunction)) {
        aFunction = function() { return true; };
    }

    $from(io.listFiles(aOutputDir).files)
    .equals("isFile", true)
    .notEquals("filename", filename)
    .match("filename", filenameT)
    .select((r) => {
        if (aFunction(r.canonicalPath)) io.rm(r.canonicalPath);
    });
};

/**
 * <odoc>
 * <key>ow.java.maven.removeOldVersions(artifactId, aFilenameTemplate, aOutputDir, aFunction)</key>
 * Given the artifactId (prefixed with the group id using ".") will try to delete from aOutputDir all versions that aren't the latest version 
 * of the aFilenameTemplate (where version will translate to the latest version). Optionally you can provide aFunction that receives
 * the canonical filename of each potential version and will only delete it if the function returns true.
 * </odoc>
 */
OpenWrap.java.prototype.maven.prototype.removeOldVersions = function(artifactId, aFilenameTemplate, aOutputDir, aFunction) {
    var aURI = this._translateArtifact(artifactId);
    return this.removeOldVersionsSpecific(artifactId, aFilenameTemplate, this.getLatestVersion(aURI), aOutputDir, aFunction);
};


/**
 * <odoc>
 * <key>ow.java.pidStartJFR(aPid, aDuration, aName, aMaxSize) : String</key>
 * Tries to attach to local JVM with aPid and start a Java Flight Recorder returning the output.
 * </odoc>
 */
OpenWrap.java.prototype.pidStartJFR = function(aPid, aDuration, aName, aMaxSize) {
    aDuration = _$(aDuration, "aDuration").isNumber().default(__)
    aName = _$(aName, "aName").isString().default(__)
    aMaxSize = _$(aMaxSize, "aMaxSize").isString().default(__)


    var params = []
    if (isDef(aDuration)) params.push("duration=" + aDuration + "s")
    if (isDef(aName)) params.push("name=" + aName)
    if (isDef(aMaxSize)) params.push("maxsize=" + aMaxSize)

    return ow.java.jcmd(aPid, "JFR.start " + params.join(" "))
}

/**
 * <odoc>
 * <key>ow.java.pidStopJFR(aPid, aName) : String</key>
 * Tries to attach to local JVM with aPid and stop a Java Flight Recorder returning the output.
 * </odoc>
 */
OpenWrap.java.prototype.pidStopJFR = function(aPid, aName) {
    aName = _$(aName, "aName").isString().default(__)



    var params = []
    if (isDef(aName)) params.push("name=" + aName)
    
    return ow.java.jcmd(aPid, "JFR.stop " + params.join(" "))
}

/**
 * <odoc>
 * <key>ow.java.pidDumpJFR(aPid, aName, aFile) : String</key>
 * Tries to attach to local JVM with aPid and dump a Java Flight Recorder returning the output.
 * </odoc>
 */
OpenWrap.java.prototype.pidDumpJFR = function(aPid, aName, aFile) {
    aName = _$(aName, "aName").isString().default(__)
    aFile = _$(aFile, "aFile").isString().default(__)



    var params = []
    if (isDef(aName)) params.push("name=" + aName)
    if (isDef(aFile)) params.push("filename=" + aFile)
    
    return ow.java.jcmd(aPid, "JFR.dump " + params.join(" "))
}

/**
 * <odoc>
 * <key>ow.java.pidCheckJFR(aPid) : String</key>
 * Tries to attach to local JVM with aPid and check the current Java Flight Recorder recording status.
 * </odoc>
 */
OpenWrap.java.prototype.pidCheckJFR = function(aPid) {

    return ow.java.jcmd(aPid, "JFR.check")
}

/**
 * <odoc>
 * <key>ow.java.parseJFR(aFile, aFnRec, includeDesc) : Array</key>
 * Given aFile (a Java Flight Recorder file) will parse it and call aFnRec for each event found, if defined. Optionally you can provide aFnRec
 * to receive each event as a map with the following fields: startTime, endTime, duration, name, thread and fields.
 * If includeDesc is true it will include a field (__desc_) for each field added with the description of the field.
 * </odoc>
 */
OpenWrap.java.prototype.parseJFR = function(aFile, aFnRec, includeDesc, options) {
    includeDesc = _$(includeDesc, "includeDesc").isBoolean().default(false)

    var options = options || {}, emitted = 0
    ;["maxEvents", "arrayLimit", "maxDepth"].forEach(k => {
      if (isDef(options[k]) && (!isFinite(Number(options[k])) || Number(options[k]) < 1 || Number(options[k]) % 1 !== 0)) throw new Error("Invalid JFR " + k)
    })
    // Check for Java >= 14
    ow.loadFormat()
    var jver = String(java.lang.System.getProperty("java.specification.version"))
    var major = Number(jver.indexOf("1.") === 0 ? jver.substring(2) : jver)
    if (major < 14) throw "Parsing Java Flight Recorder files is only available on Java 14 or later."

    // Instantiate the Java Flight Recorder file
    var jfr = new java.nio.file.Path.of(aFile)
    var jfrp = new Packages.jdk.jfr.consumer.RecordingFile(jfr)

    var events = [], shouldReturnData = false
  
    // Check if a function was provided
    // if not provide the default function to return the data in an array
    if (isUnDef(aFnRec)) {
      aFnRec = event => {
        events.push(event)
      }
      shouldReturnData = true
    }
  
    // Helper function for parsing the fields
    // Receives the event and the field
    var fnRec = (ev, f, depth) => {
      depth = depth || 0
      if (depth >= Number(options.maxDepth || 32)) return {truncated:true,reason:"maxDepth"}
      var value, t
      
      // Check if the field has a type name
      if (isDef(f.getTypeName)) {
        t = f.getTypeName()
      } else {
        t = f.getClass().getName()
      }
  
      // Switch the type and parse the value
      switch(String(t)) {
        case "boolean": value = Boolean(ev.getBoolean(f.getName())); break
        case "byte": value = ev.getByte(f.getName()); break
        case "char": value = String(ev.getChar(f.getName())); break
        case "double": value = Number(ev.getDouble(f.getName())); break
        case "float": value = Number(ev.getFloat(f.getName())); break
        case "int": value = Number(ev.getInt(f.getName())); break
        case "long": value = options.exactLongs ? String(ev.getLong(f.getName())) : Number(ev.getLong(f.getName())); break
        case "short": value = Number(ev.getShort(f.getName())); break
        case "java.lang.Long": value = Number(ev.getLong(f.getName())); break
        case "java.lang.Integer": value = Number(ev.getInt(f.getName())); break
        case "java.lang.Double": value = Number(ev.getDouble(f.getName())); break
        case "java.lang.Float": value = Number(ev.getFloat(f.getName())); break
        case "java.lang.Boolean": value = Boolean(ev.getBoolean(f.getName())); break
        case "java.lang.Byte": value = ev.getByte(f.getName()); break
        case "java.lang.Short": value = Number(ev.getShort(f.getName())); break
        case "java.lang.Character": value = String(ev.getChar(f.getName()));
        case "java.lang.String": value = String(ev.getString(f.getName())); break
        default: 
            var evf = ev.getValue(f.getName())
            // Check if the field is an array
            if (f.isArray()) {
              // Parse the array in parallel
              value = pForEach(af.fromJavaArray(evf).slice(0, Number(options.arrayLimit || 256)), ae => {
                // Parse the fields of the array
                return af.fromJavaArray(ae.getFields()).reduce((acc, field) => {
                  acc[field.getName()] = fnRec(ae, field, depth + 1)
                  if (includeDesc) acc["__desc_" + field.getName()] = field.getLabel() + (field.getDescription() == null ? "" : " - " + field.getDescription())
                  return acc
                }, {})
              })
            } else {
              if (!isNull(evf) && isDef(evf.getFields)) {
                // Parse the fields of the event
                value = af.fromJavaArray(evf.getFields()).reduce((acc, field) => {
                  acc[field.getName()] = fnRec(evf, field, depth + 1)
                  if (includeDesc) acc["__desc_" + field.getName()] = field.getLabel() + (field.getDescription() == null ? "" : " - " + field.getDescription())
                  return acc
                }, {})
              }
            }
        }
  
        return value
    }
  
    // Main loop
    try {
      // While there are more events
      while (jfrp.hasMoreEvents()) {
        // Read the next event
        var event = jfrp.readEvent()
        var eventName = String(event.getEventType().getName())
        if (isArray(options.events) && options.events.indexOf(eventName) < 0) continue
        var eventTime = Number(event.getStartTime().toEpochMilli())
        if (isDef(options.startTime) && eventTime < new Date(options.startTime).getTime()) continue
        if (isDef(options.endTime) && eventTime > new Date(options.endTime).getTime()) continue
        if (isDef(options.maxEvents) && emitted >= Number(options.maxEvents)) break
        var fields = {}
  
        // Parse the fields of the event
        af.fromJavaArray(event.getFields()).forEach(f => {
          try {
            /*return { name: f.getName(), typeName: f.getTypeName(), typeId: f.getTypeId(), label: f.getLabel(), description: f.getDescription(), contentType: f.getContentType(), isArray: f.isArray(), value: value }*/
            fields[f.getName()] = fnRec(event, f)
            if (includeDesc) fields["__desc_" + f.getName()] = f.getLabel() + (f.getDescription() == null ? "" : " - " + f.getDescription())
          } catch(e) {
            printErr("Error parsing field " + f.getName() + " of type " + f.getTypeName())
            throw e
          }
        })
  
        // Call the function with the event
        var keepReading = aFnRec({
            startTime: ow.format.fromISODate(String(event.getStartTime().toString())),
            endTime: ow.format.fromISODate(String(event.getEndTime().toString())),
            duration: String(event.getDuration()),
            name: String(event.getEventType().getName()),
            thread: isNull(event.getThread()) ? {} : {
              id: Number(event.getThread().getId()),
              javaName: String(event.getThread().getJavaName()),
              javaid: Number(event.getThread().getJavaThreadId()),
              osName: String(event.getThread().getOSName()),
              osid: Number(event.getThread().getOSThreadId()),
              virtual: isDef(event.getThread().isVirtual) ? Boolean(event.getThread().isVirtual()) : false,
              threadGroup: isNull(event.getThread().getThreadGroup()) ? "n/a" : String(event.getThread().getThreadGroup().getName())
            },
            fields: fields
        })
        emitted++
        if (keepReading === false) break
      }
    } finally {
      jfrp.close()
    }
  
    if (shouldReturnData) return events
}

/**
 * <odoc>
 * <key>ow.java.pidSystemProperties(aPid) : Map</key>
 * Tries to attach to local JVM with aPid and retrieve the system properties.
 * </odoc>
 */
OpenWrap.java.prototype.pidSystemProperties = function(aPid) {
    var vm = Packages.com.sun.tools.attach.VirtualMachine.attach(aPid)
    var props = vm.getSystemProperties()
    vm.detach()
    return af.fromJavaMap(props)
}

/**
 * <odoc>
 * <key>ow.java.pidThreadDump(aPid) : String</key>
 * Tries to attach to local JVM with aPid and execute a thread dump returning the output.
 * </odoc>
 */
OpenWrap.java.prototype.pidThreadDump = function(aPid) {
    return this.jcmd(aPid, "Thread.print -l")
}

/**
 * <odoc>
 * <key>ow.java.JMX(aURL, aUser, aPass, aProvider) : JMX</key>
 * Creates a JMX connection to the provided URL (similar to service:jmx:rmi:///jndi/rmi://1.2.3.4:1234/jmxrmi or a map with a host and a port).
 * Optionally, if necessary, aUser and aPass. To customize the JMX provider use aProvider.
 * </odoc>
 */
OpenWrap.java.prototype.JMX = function(aURL, aUser, aPass, aProvider) {
    if (isMap(aURL)) aURL = templify("service:jmx:rmi:///jndi/rmi://{{host}}:{{port}}/jmxrmi", { host: aURL.host, port: aURL.port })
    aURL      = _$(aURL, "aURL").isString().default(__)
    aUser     = _$(aUser, "aUser").isString().default(__)
    aPass     = _$(aPass, "aPass").isString().default(__)
    aProvider = _$(aProvider, "aProvider").isString().default(__)

    plugin("JMX")
    this._jmx = new JMX(aURL, aUser, aPass, aProvider)
}

/**
 * <odoc>
 * <key>ow.java.JMX.queryNames(aQuery) : Array</key>
 * Given aQuery (similar to 'java.lang:*') given a JMX domain it will query the JMX target and return a list of registered domain + name + type ready to be used
 * with ow.java.JMX.getObject. 
 * </odoc>
 */
OpenWrap.java.prototype.JMX.prototype.queryNames = function(aQuery) {
    aQuery = _$(aQuery, "aQuery").isString().default("java.lang:*")
    if (aQuery.indexOf(":") < 0) aQuery += ":*"

    var res = this._jmx.getJavaServerConnection().queryMBeans(new javax.management.ObjectName(aQuery), null)
    return af.fromJavaArray(res.toArray()).map(r => String(r.getObjectName()))
}

/**
 * <odoc>
 * <key>ow.java.JMX.getAll() : Map</key>
 * Will query the JMX target for all registered domains, query the registered objects for each domain and returns a combined map of the corresponding values.
 * </odoc>
 */
OpenWrap.java.prototype.JMX.prototype.getAll = function() {
    var data = {}

    this.getDomains().sort().forEach(d => {
        data[d] = {}
        this.queryNames(d).sort().forEach(obj => {
            data[d] = merge(data[d], this.getObjects(obj))
        })
    })

    return data
}

/**
 * <odoc>
 * <key>ow.java.JMX.getDomains() : Array</key>
 * Will query the JMX target for existing domains to be used with ow.java.JMX.queryNames a return the corresponding list.
 * </odoc>
 */
OpenWrap.java.prototype.JMX.prototype.getDomains = function() {
    //return af.fromJavaArray(this._jmx.getJavaServerConnection().getDomains()).map(d => String(d))
    return this._jmx.getJavaServerConnection().getDomains().map(d => String(d))
}

/**
 * <odoc>
 * <key>ow.java.JMX.getJavaStd() : Map</key>
 * Will query the JMX target for the "java.lang.*" objects and return the corresponding map. 
 * </odoc>
 */
OpenWrap.java.prototype.JMX.prototype.getJavaStd = function() {
    return this.getObjects()
}

/**
 * <odoc>
 * <key>ow.java.JMX.getObjects(aObjectName) : Map</key>
 * Given a JMX domain + name + type or JMX aQuery (similar to the provided to ow.java.JMX.queryNames) will retrieve all objects
 * from each domain, name and type. The returned map will be organized by a map "name" entry with sub-map for each "type".
 * </odoc>
 */
OpenWrap.java.prototype.JMX.prototype.getObjects = function(aObj) {
    var res = { }, errors = []
    this.queryNames(aObj).sort().forEach(obj => {
        var type, name
        obj.substring(obj.indexOf(":") + 1).split(",").forEach(r => {
            var ar = r.split("=")
            if (ar[0] == "type") type = ar[1]
            if (ar[0] == "name") name = ar[1]
        })
        if (isDef(type)) {
            if (isDef(name)) {
                if (isUnDef(res[type])) res[type] = {}
                try {
                    res[type][name] = this.getObject(obj)
                } catch(e) {
                    if (String(e).indexOf("java.lang.UnsupportedOperationException") < 0) errors.push({ obj: obj, error: e })
                }
            } else {
                try {
                    res[type] = this.getObject(obj)
                } catch(e) {
                    if (String(e).indexOf("java.lang.UnsupportedOperationException") < 0) errors.push({ obj: obj, error: e })
                }
            }
        }
    })
    if (errors.length > 0) res._errors = errors
    return res
}

/**
 * <odoc>
 * <key>ow.java.JMX.getObject(anObject) : Map</key>
 * Given a JMX anObject will find all the corresponding attributes, retrieve their corresponding values and returning in a map. If any errors
 * occurred a map entry "_errors" with an array of errors will be included in the returned map.
 * </odoc>
 */
OpenWrap.java.prototype.JMX.prototype.getObject = function(aObj) {
    var errors = []

    const _tt = (_o, p) => {
        if (p == "ObjectName") return
        if (!isJavaObject(_o)) {
            $$(data).set(p, _o)
            return
        }
        if (_o instanceof java.lang.String)  {
            $$(data).set(p, String(_o))
            return
        }
        if (_o instanceof java.lang.Number)  {
            $$(data).set(p, Number(_o))
            return
        }
        if (_o instanceof java.lang.Boolean) {
            $$(data).set(p, Boolean(_o))
            return
        }
        if (_o instanceof javax.management.openmbean.CompositeDataSupport) {
            var _cm = af.fromJavaArray(_o.getCompositeType().keySet().toArray())
            _cm.forEach(m => _tt(_o.get(m), p + "." + m) )
            return
        }
        if (_o instanceof javax.management.openmbean.TabularDataSupport) {
            var _cm = af.fromJavaArray(_o.keySet().toArray())
            $$(data).set(p, [])
            _cm.forEach((m1, i) => _tt(_o.get(af.fromJavaArray(m1)), p + "[" + i + "]" ) )
            return
        }
        if (isJavaObject(_o)) {
            if (String(_o.getClass()).startsWith("class [")) {
                $$(data).set(p, [])
                af.fromJavaArray(_o).forEach((m, i) => {
                    _tt(m, p + "[" + i + "]")
                })
                return
            }
        }
        $$(data).set(p, _o)
    }

    var obj = this._jmx.getObject(aObj)
    //var _map = af.fromJavaMap(obj.getAttributes())
    var _map = obj.getAttributes()
    if (isArray(_map.attributes)) {
        var data = {}
        _map.attributes.forEach(attr => {
            try {
                _tt(obj.get(String(attr.name)), String(attr.name))
            } catch(afe) {
                if (String(afe).indexOf("java.lang.UnsupportedOperationException") < 0) errors.push(attr.name + " | " + afe)
            }
        })
        if (errors.length > 0) data._errors = errors
        return data
    }
}

/**
 * <odoc>
 * <key>ow.java.IMAP(aServer, aUser, aPassword, isSSL, aPort, isReadOnly)</key>
 * Creates an instance to access aServer, using aUser and aPassword through a optional aPort and optionally using isSSL = true to use SSL.
 * If isReadOnly = true the folders will be open only as read-only.
 * </odoc>
 */
OpenWrap.java.prototype.IMAP = function(aServer, aUser, aPassword, isSSL, aPort, isReadOnly) {
    this.server = _$(aServer, "server").isString().$_();
    this.user   = _$(aUser, "user").isString().$_();
    this.pass   = _$(aPassword, "password").isString().$_();
    this.isSSL  = _$(isSSL, "isSSL").isBoolean().default(false);
    this.port   = _$(aPort, "port").isNumber().default(__);
    this.ro     = _$(isReadOnly, "isReadOnly").isBoolean().default(false);

    var props = new java.util.Properties();
    this.session = javax.mail.Session.getDefaultInstance(props, null);
    if (this.isSSL) {
        this.store = this.session.getStore("imaps");
    } else {
        this.store = this.session.getStore("imap");
    }

    if (isDef(this.port)) {
        this.store.connect(this.server, this.port, Packages.openaf.AFCmdBase.afc.dIP(this.user), Packages.openaf.AFCmdBase.afc.dIP(this.pass));
    } else {
        this.store.connect(this.server, Packages.openaf.AFCmdBase.afc.dIP(this.user), Packages.openaf.AFCmdBase.afc.dIP(this.pass));
    }

    this.folders = {};
};

OpenWrap.java.prototype.IMAP.prototype.__getFolder = function(aFolder) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");

    if (isDef(this.folders[aFolder]) && this.folders[aFolder].isOpen()) {
        return this.folders[aFolder];
    } else {
        this.folders[aFolder] = this.store.getFolder(aFolder);
        if (this.ro) {
            this.folders[aFolder].open(javax.mail.Folder.READ_ONLY);
        } else {
            this.folders[aFolder].open(javax.mail.Folder.READ_WRITE);
        }
        return this.folders[aFolder];
    }
};

/**
 * <odoc>
 * <key>ow.java.IMAP.close(aFolder)</key>
 * Tries to a close a previously aFolder (defaults to "Inbox") automatically open in other operations.
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.close = function(aFolder) {
    var _c = (aF) => {
        if (isDef(this.folders[aF])) {
            if (this.folders[aF].isOpen()) this.folders[aF].close()
            delete this.folders[aF]
        }
    };

    if (isDef(aFolder)) {
        _c(aFolder);
    } else {
        for(var ii in this.folders) {
            _c(ii);
        }
    }
};

/**
 * <odoc>
 * <key>ow.java.IMAP.getMessages(aFolder, aNumber) : Array</key>
 * Tries to retrieve an array of maps of message metadata from aFolder (defaults to Inbox) up to aNumber (defaults to 5) of messages.
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.getMessages = function(aFolder, aNumber) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");
    aNumber = _$(aNumber, "number").isNumber().default(5);

    var res = [];
    var end = Number(this.getMessageCount(aFolder));
    aNumber = Math.max(0, Math.floor(aNumber))
    var start = Math.max(1, end - aNumber + 1)

    for(var ii = end; ii >= start; ii--) {
        res.push(this.getMessage(aFolder, ii));
    }
    return res;
};

/**
 * <odoc>
 * <key>ow.java.IMAP.getSortedMessages(aFolder, aType, aTerm, aNumber) : Array</key>
 * For IMAP servers supporting the SORT operation will retrieve an array of maps of message metadata from aFolder (defaults to "Inbox") up to aNumber (defaults to 5)
 * of messages. The list will be filtered by aTerm for aType (e.g. FROM (default), ARRIVAL, CC, DATE, REVERSE, SIZE, SUBJECT, TO).
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.getSortedMessages = function(aFolder, aType, aTerm, aNumber) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");
    aNumber = _$(aNumber, "number").isNumber().default(5);
    aType   = _$(aType, "type").isString().default("from");
    aTerm   = _$(aTerm, "term").isString().default("");
    aNumber = Math.max(0, Math.floor(aNumber))
    if (aNumber == 0) return []
    var searchTerm = null

    switch(aType.toUpperCase()) {
    case "FROM": 
        aType = Packages.com.sun.mail.imap.SortTerm.FROM;
        searchTerm = new javax.mail.search.FromStringTerm(aTerm)
        break;
    case "ARRIVAL": aType = Packages.com.sun.mail.imap.SortTerm.ARRIVAL; break;
    case "CC": 
        aType = Packages.com.sun.mail.imap.SortTerm.CC; 
        searchTerm = new javax.mail.search.RecipientStringTerm(javax.mail.Message.RecipientType.CC, aTerm)
        break;
    case "DATE": aType = Packages.com.sun.mail.imap.SortTerm.DATE; break;
    case "REVERSE": aType = Packages.com.sun.mail.imap.SortTerm.REVERSE; break;
    case "SIZE": aType = Packages.com.sun.mail.imap.SortTerm.SIZE; break;
    case "SUBJECT": 
        aType = Packages.com.sun.mail.imap.SortTerm.SUBJECT; 
        searchTerm = new javax.mail.search.SubjectTerm(aTerm)
        break;
    case "TO": 
        aType = Packages.com.sun.mail.imap.SortTerm.TO; 
        searchTerm = new javax.mail.search.RecipientStringTerm(javax.mail.Message.RecipientType.TO, aTerm)
        break;
    default: throw "Unsupported IMAP sort type: " + aType
    }

    var fold = this.__getFolder(aFolder);
    var msgs = fold.getSortedMessages([aType], searchTerm)

    var res = []
    for(var ii = 0; ii < msgs.length && ii < aNumber; ii++) {
        res.push(this.__translateMsg(msgs[ii]));
    }
  
    return res;
};

/**
 * <odoc>
 * <key>ow.java.IMAP.getMessageCount(aFolder) : Number</key>
 * Retrieves the current message count for aFolder.
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.getMessageCount = function(aFolder) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");

    var fold = this.__getFolder(aFolder);
    return fold.getMessageCount();
};

/**
 * <odoc>
 * <key>ow.java.IMAP.getNewMessageCount(aFolder) : Number</key>
 * Retrieves the current new message count for aFolder.
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.getNewMessageCount = function(aFolder) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");

    var fold = this.__getFolder(aFolder);
    return fold.getNewMessageCount();
};

/**
 * <odoc>
 * <key>ow.java.IMAP.getMessageBodyPart(aFolder, aNum, aBodyPartId) : String</key>
 * Retrieves the body part identified as aBodyPartId (starts in 0) from the message aNum on aFolder.
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.getMessageBodyPart = function(aFolder, aNum, aBodyPartId) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");

    var fold = this.__getFolder(aFolder);
    var res = fold.getMessage(aNum);
    var res2 = res.getContent().getBodyPart(aBodyPartId);
    if (res2 != null && isDef(res2)) {
        var res3 = res2.getContent();
        if (isJavaObject(res3) && res3 instanceof java.lang.String) {
            res3 = String(res3);
        } 
        return res3;
    }
};

/**
 * <odoc>
 * <key>ow.java.IMAP.getMessage(aFolder, aNum) : Map</key>
 * Tries to retrieve a message metadata map based on aNum from aFolder.
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.getMessage = function(aFolder, aNum) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");

    var fold = this.__getFolder(aFolder);
    var res = fold.getMessage(aNum);

    return this.__translateMsg(res);
};

OpenWrap.java.prototype.IMAP.prototype.__translateMsg = function(res) {
    var msg = {};
    if (isDef(res)) {
        var content = res.getContent()
        msg = {
            num: res.getMessageNumber(),
            from: af.fromJavaArray(res.getFrom()),
            recipients: af.fromJavaArray(res.getAllRecipients()),
            replyTo: af.fromJavaArray(res.getReplyTo()),
            subject: String(res.getSubject()),
            receivedDate: res.getReceivedDate(),
            sentDate: res.getSentDate(),
            encoding: res.getEncoding(),
            size: res.getSizeLong(),
            bodyParts: content instanceof javax.mail.Multipart ? Number(content.getCount()) : 0,
            object: res
        };
    }
    return msg;
};

/**
 * <odoc>
 * <key>ow.java.IMAP.hasNewMessages(aFolder) : Boolean</key>
 * Tries to determine how many new messagse there are in aFolder (defailt to Inbox)
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.hasNewMessages = function(aFolder) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");

    var fold = this.__getFolder(aFolder);
    return fold.hasNewMessages();
};

/**
 * <odoc>
 * <key>ow.java.IMAP.getUnreadMessageCount(aFolder) : Boolean</key>
 * Tries to determine if there are new unread messages in aFolder (defailt to Inbox)
 * </odoc>
 */
OpenWrap.java.prototype.IMAP.prototype.getUnreadMessageCount = function(aFolder) {
    aFolder = _$(aFolder, "folder").isString().default("Inbox");

    var fold = this.__getFolder(aFolder);
    return fold.getUnreadMessageCount();
};

/**
 * <odoc>
 * <key>ow.java.cipher(anAlgorithm)</key>
 * Creates an ow.java.cipher to use anAlgorithm (defaults to RSA/ECB/OAEPWITHSHA-512ANDMGF1PADDING).
 * </odoc>
 */
OpenWrap.java.prototype.cipher = function(anAlgorithm, anSymAlgorithm, anSymSize) {
    this.alg = _$(anAlgorithm).isString().default("RSA/ECB/OAEPWITHSHA-512ANDMGF1PADDING");
    this.aalg = _$(anSymAlgorithm).isString().default("AES");
    this.aalgsize = _$(anSymSize).isNumber().default(128);
};

/**
 * <odoc>
 * <key>ow.java.cipher.symGenKey(aSize) : ArrayBytes</key>
 * Returns a generated symmetric key with aSize (defaults to aSize)
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.symGenKey = function(aSize) {
    aSize = _$(aSize).isNumber().default(this.aalgsize);
    var generator = javax.crypto.KeyGenerator.getInstance(this.aalg);
    generator.init(aSize);
    return generator.generateKey().getEncoded();
};

/**
 * <odoc>
 * <key>ow.java.cipher.symEncrypt(aMessage, aKey) : ArrayBytes</key>
 * Returns a symmetric encrypted aMessage using a previously generated aKey (using ow.java.cipher.symGenKey).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.symEncrypt = function(plainText, aKey) {
    _$(plainText).$_();
    _$(aKey).$_();

    if (isString(plainText)) plainText = af.fromString2Bytes(plainText);
    if (isString(aKey)) aKey = af.fromString2Bytes(aKey);

    var sks = new javax.crypto.spec.SecretKeySpec(aKey, 0, aKey.length, this.aalg);
    var cipher = javax.crypto.Cipher.getInstance(this.aalg);
    cipher.init(javax.crypto.Cipher.ENCRYPT_MODE, sks);
    return cipher.doFinal(plainText);
};

/**
 * <odoc>
 * <key>ow.java.cipher.symDecrypt(anEncryptedMessage, aKey) : ArrayBytes</key>
 * Returns the decrypted anEncryptedMessage using aKey (used to encrypt with symEncrypt)
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.symDecrypt = function(encryptedMsg, aKey) {
    var sks = new javax.crypto.spec.SecretKeySpec(aKey, 0, aKey.length, this.aalg);
    var cipher = javax.crypto.Cipher.getInstance(this.aalg);
    cipher.init(javax.crypto.Cipher.DECRYPT_MODE, sks);
    return cipher.doFinal(encryptedMsg);
};

/**
 * <odoc>
 * <key>ow.java.cipher.aSymEncrypt(aMessage, aPublicKey) : Map</key>
 * Given aMessage and previously generated aPublicKey will encrypt aMessage with a random symmetric key,
 * encrypt that symmetric key with aPublicKey and return a map with eSymKey (encrypted symmetric key) and eMessage (encrypted message)
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.aSymEncrypt = function(aMessage, aPublicKey) {
    _$(aMessage).$_("Please provide a message to encrypt.");
    _$(aPublicKey).$_("Please provide a public key.");

    var k = this.symGenKey();
    var msg = this.symEncrypt(aMessage, k);
    var ck = this.encrypt(k, aPublicKey);
    k = __;

    return {
        eSymKey : ck,
        eMessage: msg
    };
};

/**
 * <odoc>
 * <key>ow.java.cipher.prototype.aSymDecrypt(eMessage, eSymKey, privateKey) : ArrayBytes</key>
 * Given a previously encrypted eMessage with an encrypted symmetric key, will use the provided privateKey to decrypt
 * eSymKey and use it to decrypt eMessage returning the corresponding decrypted contents.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.aSymDecrypt = function(eMessage, eSymKey, privateKey) {
    _$(eMessage).$_("Please provide an encrypted message to decrypt.");
    _$(eSymKey).$_("Please provide an encrypted sym key.");
    _$(privateKey).$_("Please provide a private key.");

    var dk = this.decrypt(eSymKey, privateKey, __, true);
    var out = this.symDecrypt(eMessage, dk);
    dk = __;
    return out;
};

/**
 * <odoc>
 * <key>ow.java.cipher.encrypt(aString, aPublicKey) : ArrayBytes</key>
 * Given aPublicKey (from ow.java.cipher.readKey4File or genKeyPair) tries to RSA encrypt aString returning
 * the encrypted ArrayBytes.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.encrypt = function(plainText, publicKey) {
   _$(plainText).$_("Please provide a string to encrypt.");
   _$(publicKey).$_("Please provide a public key.");

   var cipher = javax.crypto.Cipher.getInstance(this.alg);
   cipher.init(javax.crypto.Cipher.ENCRYPT_MODE, publicKey);
   if (isString(plainText)) plainText = af.fromString2Bytes(plainText);
   var cipherText = cipher.doFinal(plainText);
   return cipherText;
};

/**
 * <odoc>
 * <key>ow.java.cipher.encryptStream(outputStream, aPublicKey) : Stream</key>
 * Given aPublicKey (from ow.java.cipher.readKey4File or genKeyPair) tries to RSA encrypt outputStream returning
 * an encrypted stream.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.encryptStream = function(oStream, publicKey) {
   if (oStream == null) throw "Please provide an output stream to encrypt.";
   _$(publicKey).$_("Please provide a public key.");
   var cipher = javax.crypto.Cipher.getInstance(this.alg);
   cipher.init(javax.crypto.Cipher.ENCRYPT_MODE, publicKey);
   return new javax.crypto.CipherOutputStream(oStream, cipher);
};

/**
 * <odoc>
 * <key>ow.java.cipher.encrypt2Text(aString, aPublicKey) : String</key>
 * Given aPublicKey (from ow.java.cipher.readKey4File or genKeyPair) tries to RSA encrypt aString to a base64 string
 * returning the encrypted string.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.encrypt2Text = function(plainText, publicKey) {
   _$(plainText).$_("Please provide a string to encrypt.");
   _$(publicKey).$_("Please provide a public key.");
   return af.fromBytes2String(af.toBase64Bytes(this.encrypt(plainText, publicKey)));
};

/**
 * <odoc>
 * <key>ow.java.cipher.decrypt4Text(aString, privateKey) : String</key>
 * Given aPrivateKey (from ow.java.cipher.readKey4File or genKeyPair) tries to RSA decrypt a base64 encrypted string
 * returning the decrypted string.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.decrypt4Text = function(cipherText, privateKey) {
   _$(cipherText).$_("Please provide a string to decrypt.");
   _$(privateKey).$_("Please provide a private key.");
   return this.decrypt(af.fromBase64(af.fromString2Bytes(cipherText)), privateKey);
};

/**
 * <odoc format="markdown">
 * <key>ow.java.cipher.saveKey2File(aFilename, aKey, isPrivate, anAlgorithm)</key>
 * Given a public or private aKey (from ow.java.cipher.readKey4File or genKeyPair) tries to save it to aFilename. If
 * the aKey is private isPrivate must be true, if public is must be false.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * For `ML-DSA-44`, `ML-DSA-65` or `ML-DSA-87`, write base64 PKCS#8 private or X.509 public keys.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.saveKey2File = function(filename, key, isPrivate, anAlgorithm) {
    _$(filename).isString().$_("Please provide a filename.");
    this.saveKey2Stream(new java.io.FileOutputStream(filename), key, isPrivate, anAlgorithm);
};

/**
 * <odoc format="markdown">
 * <key>ow.java.cipher.saveKey2String(aKey, isPrivate, anAlgorithm) : String</key>
 * Given a public or private aKey (from ow.java.cipher.readKey4File or genKeyPair) tries to return a string representation. If
 * the aKey is private isPrivate must be true, if public is must be false.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * For `ML-DSA-44`, `ML-DSA-65` or `ML-DSA-87`, write base64 PKCS#8 private or X.509 public keys.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.saveKey2String = function(key, isPrivate, anAlgorithm) {
    var os = af.fromString2OutputStream("");
    this.saveKey2Stream(os, key, isPrivate, anAlgorithm);
    return String(os.toString());
};

/**
 * <odoc format="markdown">
 * <key>ow.java.cipher.saveKey2Stream(aOutputStream, isPrivate, anAlgorithm) : String</key>
 * Given a public or private aKey (from ow.java.cipher.readKey4File or genKeyPair) tries to return output to aOutputStream. If
 * the aKey is private isPrivate must be true, if public is must be false.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * For `ML-DSA-44`, `ML-DSA-65` or `ML-DSA-87`, write base64 PKCS#8 private or X.509 public keys.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.saveKey2Stream = function(aOutputStream, key, isPrivate, anAlgorithm) {
    _$(key).$_("Please provide the key to save.");
    _$(isPrivate).isBoolean().$_("Please indicate if it's a private or public key.");
    anAlgorithm = _$(anAlgorithm).isString().default("RSA");
 
    // Store ML-DSA as portable PKCS#8 or SubjectPublicKeyInfo, without Java serialization.
    if (/^ML-DSA/i.test(anAlgorithm)) {
        try {
            Packages.openaf.oauth.MLDSA.forId(anAlgorithm).checkKey(key)
            if (!(isPrivate ? key instanceof java.security.PrivateKey : key instanceof java.security.PublicKey)) {
                throw new Error("Incorrect ML-DSA key type")
            }
            aOutputStream.write(java.util.Base64.getEncoder().encode(key.getEncoded()))
        } finally { aOutputStream.close() }
        return
    }

    var keyFactory = java.security.KeyFactory.getInstance(anAlgorithm);
    var spec;
    if (isPrivate) {
       spec = keyFactory.getKeySpec(key, af.getClass("java.security.spec." + anAlgorithm + "PrivateKeySpec"));
    } else {
       spec = keyFactory.getKeySpec(key, af.getClass("java.security.spec." + anAlgorithm + "PublicKeySpec"));
    }
    var modulus = spec.getModulus();
    var exponent = (isPrivate ? spec.getPrivateExponent() : spec.getPublicExponent() );
    var ostream = new java.io.ObjectOutputStream(new java.io.BufferedOutputStream(new Packages.org.apache.commons.codec.binary.Base64OutputStream(aOutputStream)));
    try {
       ostream.writeObject(modulus);
       ostream.writeObject(exponent);
    } catch(e) {
       sprintErr(e);
    } finally {
       ostream.close();
    }
 };

/**
 * <odoc format="markdown">
 * <key>ow.java.cipher.readKey4File(aFilename, isPrivate, anAlgorithm) : Key</key>
 * Given a key file previously saved with ow.java.cipher.saveKey2File returns the Key object to use with other functions.
 * If the aKey is private isPrivate must be true, if public is must be false.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * For `ML-DSA-44`, `ML-DSA-65` or `ML-DSA-87`, read an AKP JWK, PKCS#8 private key or X.509 public key (DER, PEM or base64).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.readKey4File = function(filename, isPrivate, anAlgorithm) {
   _$(filename).isString().$_("Please provide a filename.");

   return this.readKey4Stream(new java.io.FileInputStream(filename), isPrivate, anAlgorithm);
};

/**
 * <odoc format="markdown">
 * <key>ow.java.cipher.readKey4String(aString, isPrivate, anAlgorithm) : Key</key>
 * Given a key on aString previously saved with ow.java.cipher.saveKey2String returns the Key object to use with other functions.
 * If the aKey is private isPrivate must be true, if public is must be false.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * For `ML-DSA-44`, `ML-DSA-65` or `ML-DSA-87`, read an AKP JWK, PKCS#8 private key or X.509 public key (DER, PEM or base64).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.readKey4String = function(key, isPrivate, anAlgorithm) {
    var is = af.fromString2InputStream(key);
    return this.readKey4Stream(is, isPrivate, anAlgorithm);
};

/**
 * <odoc format="markdown">
 * <key>ow.java.cipher.readKey4Stream(aInputStream, isPrivate, anAlgorithm) : Key</key>
 * Given a key on aInputStream previously saved with ow.java.cipher.saveKey2Stream returns the Key object to use with other functions.
 * If the aKey is private isPrivate must be true, if public is must be false.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * For `ML-DSA-44`, `ML-DSA-65` or `ML-DSA-87`, read an AKP JWK, PKCS#8 private key or X.509 public key (DER, PEM or base64).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.readKey4Stream = function(istream, isPrivate, anAlgorithm) {
    _$(isPrivate).isBoolean().$_("Please indicate if it's a private or public key.");
    anAlgorithm = _$(anAlgorithm).isString().default("RSA");

    // Handle RFC 9964 JWK and standard DER, PEM or base64 before the legacy RSA path.
    if (/^ML-DSA/i.test(anAlgorithm)) {
        try {
            var alg = Packages.openaf.oauth.MLDSA.forId(anAlgorithm)
            var bytes = istream.readNBytes(16385)
            if (!bytes.length || bytes.length > 16384) throw new Error("Invalid ML-DSA key size")
            if (bytes[0] !== 48) {
                var text = af.fromBytes2String(bytes).trim()
                if (text.startsWith("{")) {
                    ow.loadServer()
                    var jwk = JSON.parse(text)
                    if (jwk.alg !== anAlgorithm) throw new Error("Mismatched ML-DSA algorithm")
                    var imported = ow.server.jwt.fromJWK(jwk, isPrivate)
                    return isPrivate ? imported.getPrivate() : imported
                }
                var label = isPrivate ? "PRIVATE KEY" : "PUBLIC KEY"
                var begin = "-----BEGIN " + label + "-----", end = "-----END " + label + "-----"
                if (text.startsWith(begin) && text.endsWith(end)) text = text.slice(begin.length, -end.length)
                bytes = java.util.Base64.getDecoder().decode(text.replace(/\s/g, ""))
            }
            var factory = java.security.KeyFactory.getInstance(anAlgorithm)
            var importedKey = isPrivate ? factory.generatePrivate(new java.security.spec.PKCS8EncodedKeySpec(bytes)) :
                factory.generatePublic(new java.security.spec.X509EncodedKeySpec(bytes))
            alg.checkKey(importedKey)
            return importedKey
        } finally { istream.close() }
    }

    var oistream = new java.io.ObjectInputStream(new java.io.BufferedInputStream(new Packages.org.apache.commons.codec.binary.Base64InputStream(istream)));
    var key;
    try {
       var modulus = oistream.readObject();
       var exponent = oistream.readObject();
       var keyFactory = java.security.KeyFactory.getInstance(anAlgorithm);
       if (!isPrivate) {
          key = keyFactory.generatePublic(new java.security.spec[anAlgorithm + "PublicKeySpec"](modulus, exponent));
       } else {
          key = keyFactory.generatePrivate(new java.security.spec[anAlgorithm + "PrivateKeySpec"](modulus, exponent));
       }
    } catch(e) {
       sprintErr(e);
    } finally {
       oistream.close();
    }
    return key;
};

/**
 * <odoc>
 * <key>ow.java.cipher.key2encode(aKey) : String</key>
 * Given aKey (from ow.java.cipher.readKey4File or genKeyPair) returns the base 64 corresponding encoded string.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.key2encode = function(key) {
   _$(key).$_("Please provide a key to encode.");

   return String(java.util.Base64.getEncoder().encodeToString(key.getEncoded()).toString());
};

/**
 * <odoc>
 * <key>ow.java.cipher.msg2encode(anEncryptedMessage) : String</key>
 * Given anEncryptedMessage returns the base 64 encoded string.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.msg2encode = function(msg) {
   _$(msg).$_("Please provide a message to encode.");
   return String(java.util.Base64.getEncoder().encodeToString(msg));
};
  
/**
 * <odoc>
 * <key>ow.java.cipher.decode2msg(aEncodedMessage) : String</key>
 * Given aEncodedMessage base 64 string returns the original message.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.decode2msg = function(msg) {
   _$(msg).$_("Please provide a message to decode.");
   return java.util.Base64.getDecoder().decode(af.fromString2Bytes(msg));
};
  
/**
 * <odoc>
 * <key>ow.java.cipher.decode2Key(aKey, isPrivate, anAlgorithm) : Key</key>
 * Given an encoded base 64 key (with ow.java.cipher.key2encode) returns the corresponding Key object.
 * If the aKey is private isPrivate must be true, if public is must be false.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.decode2key = function(key, isPrivate, anAlgorithm) {
   _$(key).$_("Please provide a key to decode.");
   _$(isPrivate).isBoolean().$_("Please indicate if it's a private or public key.");
   anAlgorithm = _$(anAlgorithm).isString().default("RSA");

   var k = java.util.Base64.getDecoder().decode(af.fromString2Bytes(key));
   var keyFactory = java.security.KeyFactory.getInstance(anAlgorithm);
   var keySpec;
   if (isPrivate) {
      keySpec = new java.security.spec.PKCS8EncodedKeySpec(k);
      return keyFactory.generatePrivate(keySpec);
   } else {
      keySpec = new java.security.spec.X509EncodedKeySpec(k);
      return keyFactory.generatePublic(keySpec);
   }
};
   
/**
 * <odoc>
 * <key>ow.java.cipher.decrypt(aEncryptedMessage, aPrivateKey, anAlgorithm) : ArrayBytes</key>
 * Given a previously encrypted message will return the corresponding decrypted message using aPrivateKey.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.decrypt = function(cipherText, privateKey, anAlgorithm, noConversion) {
   _$(cipherText).$_("Please provide an encrypted message to decrypt.");
   _$(privateKey).$_("Please provide a private key.");
   anAlgorithm = _$(anAlgorithm).isString().default(this.alg);

   var cipher = javax.crypto.Cipher.getInstance(anAlgorithm);
   cipher.init(javax.crypto.Cipher.DECRYPT_MODE, privateKey);
   var decryptedText = cipher.doFinal(cipherText);
   return (noConversion ? decryptedText : af.fromBytes2String(decryptedText));
};

// af.fromInputStream2String(t.decryptStream(af.fromBytes2InputStream(t.encrypt("ola", pub)), priv))
/**
 * <odoc>
 * <key>ow.java.cipher.decryptStream(aInputStream, aPrivateKey, anAlgorithm) : Stream</key>
 * Given a previously encrypted aInputStream will return the corresponding decrypted stream using aPrivateKey.
 * Optionally a key anAlgorithm can be provided (defaults to RSA).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.decryptStream = function(iStream, privateKey, anAlgorithm) {
   if (iStream == null) throw "Please provide an encrypted stream to decrypt.";
   _$(privateKey).$_("Please provide a private key.");  
   anAlgorithm = _$(anAlgorithm).isString().default(this.alg);

   var cipher = javax.crypto.Cipher.getInstance(anAlgorithm);
   cipher.init(javax.crypto.Cipher.DECRYPT_MODE, privateKey);
   return new javax.crypto.CipherInputStream(iStream, cipher);
};

/**
 * <odoc>
 * <key>ow.java.cipher.genKeyPair(aKeySize, aAlg) : Map</key>
 * Given aKeySize (e.g. 2048, 3072, 4096, 7680 and 15360) will return a map with publicKey and privateKey.
 * Optionally you can choose an anAlgorithm (defaults to RSA).
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.genKeyPair = function(size, alg) {
   alg  = _$(alg).default("RSA");
   size = _$(size).default(2048);
   var keyPairGen = java.security.KeyPairGenerator.getInstance(alg);
   keyPairGen.initialize(size);

   var keyPair = keyPairGen.generateKeyPair();
   return {
      publicKey: keyPair.getPublic(),
      privateKey: keyPair.getPrivate()
   };
};

/**
 * <odoc>
 * <key>ow.java.cipher.sign(aPrivateKey, aInputStream, inBytes) : Object</key>
 * Tries to sign the contents from aInputStream using aPrivateKey. Return the signature in an array of bytes or, if inBytes = true,
 * has a base 64 encoded string.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.sign = function(aPrivateKey, aInputStream, inBytes) {
    var dsa = java.security.Signature.getInstance("SHA256With" + aPrivateKey.getAlgorithm()); 
    dsa.initSign(aPrivateKey);
    ioStreamReadBytes(aInputStream, function(buf) {
        dsa.update(buf, 0, buf.length);
    });
    var res = dsa.sign();
    if (inBytes) {
        return res;
    } else {
        return this.msg2encode(res);
    }
};

/**
 * <odoc>
 * <key>ow.java.cipher.verify(signatureToVerify, aPublicKey, aInputStream, isBytes) : boolean</key>
 * Given aInputStream and aPublicKey will verify if the signatureToVerify is valid. Optionally isBytes = true 
 * the signatureToVerify is an array of bytes instead of base 64 encoded.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.verify = function(sigToVerify, aPublicKey, aInputStream, isBytes) {
    if (!isBytes) {
        sigToVerify = this.decode2msg(sigToVerify);
    }
    var sig = java.security.Signature.getInstance("SHA256With" + aPublicKey.getAlgorithm());
    sig.initVerify(aPublicKey);
    ioStreamReadBytes(aInputStream, function(buf) {
        sig.update(buf, 0, buf.length);
    });
    return sig.verify(sigToVerify);
};

/**
 * <odoc>
 * <key>ow.java.cipher.getCert4String(aString) : Java</key>
 * Given a X509 certificate string will return the corresponding Java certificate object.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.getCert4String = function(aString) {
    _$(aString).isString().$_()

    var cf = java.security.cert.CertificateFactory.getInstance("X509")
    var is = af.fromString2InputStream(aString)

    var cert = cf.generateCertificate(is)
    is.close()

    return cert
}

/**
 * <odoc>
 * <key>ow.java.cipher.getCert4File(aFile) : Java</key>
 * Given a X509 certificate aFile will return the corresponding Java certificate object.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.getCert4File = function(aFile) {
    _$(aFile).isString().$_()

    var cf = java.security.cert.CertificateFactory.getInstance("X509")
    var is = io.readFileStream(aFile)

    var cert = cf.generateCertificate(is)
    is.close()

    return cert
}

/**
 * <odoc>
 * <key>ow.java.cipher.encodeCert(aCert) : String</key>
 * Encodes aCert(ificate) into a base64 PEM representation.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.encodeCert = function(aCert) {
    _$(aCert, "aCert").$_()
    
    var beginTxt = "-----BEGIN CERTIFICATE KEY-----\n"
    var endTxt = "-----END CERTIFICATE KEY-----\n"
    
    var encoder = java.util.Base64.getMimeEncoder(64, java.lang.System.getProperty("line.separator").getBytes())
    return beginTxt + af.fromBytes2String(encoder.encode(aCert.getEncoded())) + "\n" + endTxt
}

/**
 * <odoc>
 * <key>ow.java.cipher.encodeKey(aKey, isPrivate) : String</key>
 * Encodes private (isPrivate = true) or public key into a base64 key representation.
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.encodeKey = function(aKey, isPrivate) {
    _$(aKey, "aKey").$_()
    isPrivate = _$(isPrivate, "isPrivate").isBoolean().default(false)

    var beginTxt = "-----BEGIN " + (isPrivate ? "PRIVATE" : "PUBLIC") + " KEY-----\n"
    var endTxt = "-----END " + (isPrivate ? "PRIVATE" : "PUBLIC") + " KEY-----\n"
    
    var encoder = java.util.Base64.getMimeEncoder(64, java.lang.System.getProperty("line.separator").getBytes())
    return beginTxt + af.fromBytes2String(encoder.encode(aKey.getEncoded())) + "\n" + endTxt
}

/**
 * <odoc>
 * <key>ow.java.cipher.decodeKey(aString, isPrivate, anAlgorithm) : JavaObject</key>
 * Decode aString base64 key representation (from encodeKey) into a public or private (isPrivate = true) key
 * optionally specifying anAlgorithm (defaults to RSA)
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.decodeKey = function(aString, isPrivate, anAlgorithm) {
    _$(isPrivate).isBoolean().$_("Please indicate if it's a private or public key.")
    anAlgorithm = _$(anAlgorithm).isString().default("RSA")

    var k = af.fromBase64(aString.split("\n").filter(r=>!r.startsWith("-----")).join(""))
    var keySpec, keyFactory = java.security.KeyFactory.getInstance(anAlgorithm)

    if (isPrivate) {
        keySpec = new java.security.spec.PKCS8EncodedKeySpec(k)
        return keyFactory.generatePrivate(keySpec)
    } else {
        keySpec = new java.security.spec.X509EncodedKeySpec(k)
        return keyFactory.generatePublic(keySpec)
    }
}

/**
 * <odoc>
 * <key>ow.java.cipher.genCert(aDn, aPublicKey, aPrivateKey, aValidity, aSigAlgName, aKeyStore, aPassword, aKeyStoreType) : JavaSignature</key>
 * Generates a certificate with aDn (defaults to "cn=openaf"), using aPublicKey and aPrivateKey, for aValidity date (defaults to a date 
 * one year from now). Optionally you can specify aSigAlgName (defaults to SHA256withRSA), a file based aKeyStore and the corresponding
 * aPassword (defaults to "changeit").
 * </odoc>
 */
OpenWrap.java.prototype.cipher.prototype.genCert = function(aDn, aPubKey, aPrivKey, aValidity, aSigAlgName, aKeyStore, aPassword, aKeyStoreType) {
    // Java 21+ does not support sun.security.x509.X509CertImpl
    if (__flags.JAVA_CERT_BC_PROVIDER || Number(String(java.lang.System.getProperty("java.version")).replace(/\..+$/, "")) >= 21) {
        return this.genCertBC(aDn, aPubKey, aPrivKey, aValidity, aSigAlgName, aKeyStore, aPassword, aKeyStoreType)
    }

    aDn = _$(aDn, "dn").regexp(/^cn\=/i).isString().default("cn=openaf");
    aSigAlgName = _$(aSigAlgName, "signature alg name").isString().default("SHA256withRSA");
    aKeyStoreType = _$(aKeyStoreType, "key store type").isString().default(java.security.KeyStore.getDefaultType());
    _$(aPubKey, "public key").$_();
    _$(aPrivKey, "private key").$_();
    aValidity = _$(aValidity, "validity").isDate().default(new Date(now() + (1000 * 60 * 60 * 24 * 365)));

    var info = new Packages.sun.security.x509.X509CertInfo();

    var from = new Date();
    var to = new Date(aValidity);
    
    var interval = new Packages.sun.security.x509.CertificateValidity(from, to);
    var serialNumber = new java.math.BigInteger(64, new java.security.SecureRandom());
    
    var owner = new Packages.sun.security.x509.X500Name(aDn);
    var sigAlgId = Packages.sun.security.x509.AlgorithmId.get(aSigAlgName);

    info.set(Packages.sun.security.x509.X509CertInfo.VALIDITY, interval);
    info.set(Packages.sun.security.x509.X509CertInfo.SERIAL_NUMBER, new Packages.sun.security.x509.CertificateSerialNumber(serialNumber));
    info.set(Packages.sun.security.x509.X509CertInfo.SUBJECT, owner);
    info.set(Packages.sun.security.x509.X509CertInfo.ISSUER, owner);
    info.set(Packages.sun.security.x509.X509CertInfo.KEY, new Packages.sun.security.x509.CertificateX509Key(aPubKey));
    info.set(Packages.sun.security.x509.X509CertInfo.VERSION, new Packages.sun.security.x509.CertificateVersion(Packages.sun.security.x509.CertificateVersion.V3));
    info.set(Packages.sun.security.x509.X509CertInfo.ALGORITHM_ID, new Packages.sun.security.x509.CertificateAlgorithmId(sigAlgId));

    var certificate = new Packages.sun.security.x509.X509CertImpl(info);
    certificate.sign(aPrivKey, aSigAlgName);

    sigAlgId = certificate.get(Packages.sun.security.x509.X509CertImpl.SIG_ALG);
    info.set(Packages.sun.security.x509.CertificateAlgorithmId.NAME + "." + Packages.sun.security.x509.CertificateAlgorithmId.ALGORITHM, sigAlgId);
    certificate = new Packages.sun.security.x509.X509CertImpl(info);
    certificate.sign(aPrivKey, aSigAlgName);

    if (isDef(aKeyStore)) {
        aPassword = _$(aPassword).isString().default("changeit");

        var ks = java.security.KeyStore.getInstance(aKeyStoreType);
        ks.load(null, null);    
        ks.setKeyEntry("main", aPrivKey, (new java.lang.String(aPassword)).toCharArray(), [ certificate ]);
        var fos = io.writeFileStream(aKeyStore);
        ks.store(fos, (new java.lang.String(aPassword)).toCharArray());
        fos.close();
    }

    return certificate;
};

// Equivalent to genCert but using BouncyCastle
OpenWrap.java.prototype.cipher.prototype.genCertBC = function(aDn, aPubKey, aPrivKey, aValidity, aSigAlgName, aKeyStore, aPassword, aKeyStoreType) {
    aDn = _$(aDn, "dn").regexp(/^cn\=/i).isString().default("cn=openaf")
    aSigAlgName = _$(aSigAlgName, "signature alg name").isString().default("SHA256withRSA")
    aKeyStoreType = _$(aKeyStoreType, "key store type").isString().default(java.security.KeyStore.getDefaultType())
    _$(aPubKey, "public key").$_()
    _$(aPrivKey, "private key").$_()
    aValidity = _$(aValidity, "validity").isDate().default(new Date(now() + (1000 * 60 * 60 * 24 * 365)))

    if (af.fromJavaArray(java.security.Security.getProviders()).map(r => String(r)).filter(r => r.startsWith("BC ")).length == 0) {
        var bcPath = getOPackPath("BouncyCastle")
        if (isDef(bcPath)) {
            loadExternalJars(bcPath)
        
            java.security.Security.addProvider(new Packages.org.bouncycastle.jce.provider.BouncyCastleProvider())
        } else {
            throw new Error("The BouncyCastle package is required for ow.java.cipher.genCertBC (specially in Java 21)")
        }
    }

    var dnName = new Packages.org.bouncycastle.asn1.x500.X500Name(aDn)
    var certSerialNum = new java.math.BigInteger(String(now()))

    var certBuilder = new Packages.org.bouncycastle.cert.jcajce.JcaX509v3CertificateBuilder(dnName, certSerialNum, new java.util.Date(), aValidity, dnName, aPubKey)
    var signer = new Packages.org.bouncycastle.operator.jcajce.JcaContentSignerBuilder(aSigAlgName).setProvider(Packages.org.bouncycastle.jce.provider.BouncyCastleProvider.PROVIDER_NAME).build(aPrivKey)
    var certHolder = certBuilder.build(signer)

    // Convert to java.security.cert.Certificate
    var cert = new Packages.org.bouncycastle.cert.jcajce.JcaX509CertificateConverter()
        .setProvider(Packages.org.bouncycastle.jce.provider.BouncyCastleProvider.PROVIDER_NAME)
        .getCertificate(certHolder)

    if (isDef(aKeyStore)) { 
        aPassword = _$(aPassword).isString().default("changeit")

        var ks = java.security.KeyStore.getInstance(aKeyStoreType)
        ks.load(null, null)
        ks.setKeyEntry("main", aPrivKey, (new java.lang.String(aPassword)).toCharArray(), [ cert ])
        var fos = io.writeFileStream(aKeyStore)
        ks.store(fos, (new java.lang.String(aPassword)).toCharArray())
        fos.close()

        //var protParam = new java.security.KeyStore.PasswordProtection((new String(aPassword)).toCharArray())
        //var privKeyEntry = new java.security.KeyStore.PrivateKeyEntry(aPrivKey, [ new Packages.org.bouncycastle.cert.jcajce.JcaX509CertificateConverter().getCertificate(certHolder) ])
        //aKeyStore.setEntry("main", privKeyEntry, protParam)
    }

    return cert
}

/**
 * <odoc>
 * <key>ow.java.getCMemory(shouldFormat, aReadFileFn, aFileExistsFn) : Map</key>
 * Returns a map with the current cgroup runtime max, total, used and free memory. If shouldFormat = true ow.format.toBytesAbbreviation will be used.
 * Optionally you can provide a aReadFileFn that should expect the full path on a linux cgroup root filesystem
 * and return a string with the corresponding contents.
 * </odoc>
 */
OpenWrap.java.prototype.getCMemory = function(shouldFormat, aReadFileFn, aFileExistsFn) {
    aReadFileFn   = _$(aReadFileFn, "aReadFileFn").isFunction().default(io.readFileString)
    aFileExistsFn = _$(aFileExistsFn, "aFileExistsFn").isFunction().default(io.fileExists)

    // CGroupsV1
    if (aFileExistsFn("/sys/fs/cgroup/memory")) {
        var vals = {
            m: Number(aReadFileFn("/sys/fs/cgroup/memory/memory.limit_in_bytes")),
            t: Number(aReadFileFn("/sys/fs/cgroup/memory/memory.max_usage_in_bytes")),
            f: -1,
            u: Number(aReadFileFn("/sys/fs/cgroup/memory/memory.usage_in_bytes"))
        };
        vals.f = vals.t - vals.u;

        if (shouldFormat) {
            ow.loadFormat();
            return {
                max: ow.format.toBytesAbbreviation(vals.m),
                total: ow.format.toBytesAbbreviation(vals.t),
                used: ow.format.toBytesAbbreviation(vals.u),
                free: ow.format.toBytesAbbreviation(vals.f)
            };
        } else {
            return {
                max: vals.m,
                total: vals.t,
                used: vals.u,
                free: vals.f
            };
        }
    }
    
    // CGroupsV2
    if (aFileExistsFn("/sys/fs/cgroup/memory.stat")) {
        var _fnR = aFile => {
            var data = {}
            io.readFileAsArray(aFile).forEach(r => {
                var _ar = r.split(" ")
                data[_ar[0]] = _ar[1]
            })
        }

        let limit = aReadFileFn("/sys/fs/cgroup/memory.max").trim()
        let usage = aReadFileFn("/sys/fs/cgroup/memory.current").trim()

        var memTotal

        aReadFileFn("/proc/meminfo")
        .split("\n")
        .filter(r => r.startsWith("MemTotal:"))
        .forEach(r => {
            var _ar = r.split(":")
            memTotal = ow.format.fromBytesAbbreviation( _ar[1].trim() )
        })

        if (limit == "max") limit = memTotal

        var vals = {
            m: memTotal,
            t: limit,
            u: usage,
            f: limit - usage
        }

        if (shouldFormat) {
            ow.loadFormat()
            return {
                max: ow.format.toBytesAbbreviation(vals.m),
                total: ow.format.toBytesAbbreviation(vals.t),
                used: ow.format.toBytesAbbreviation(vals.u),
                free: ow.format.toBytesAbbreviation(vals.f)
            };
        } else {
            return {
                max: vals.m,
                total: vals.t,
                used: vals.u,
                free: vals.f
            }
        }
    }
}

/**
 * <odoc>
 * <key>ow.java.getLinuxUptime(aReadFileFn) : Array</key>
 * Parses a Linux uptme info. Optionally you can provide a aReadFileFn that should expect the full path on a
 * linux /proc root filesystem and return a string with the corresponding contents.
 * </odoc>
 */
OpenWrap.java.prototype.getLinuxUptime = function(aReadFileFn) {
    aReadFileFn = _$(aReadFileFn, "aReadFileFn").isFunction().default(io.readFileString)

    var _ar = aReadFileFn("/proc/uptime").trim().split(" ")
    var val = {
        uptime: _ar[0],
        idle  : _ar[1]
    }

    // Calc perc 
    val["idle%"] = parseFloat(Number(val.idle / val.uptime)).toFixed(2)
    return val
}

/**
 * <odoc>
 * <key>ow.java.getCCPU(aReadFileFn) : Map</key>
 * Returns a map with the current cgroup cpu stats. Optionally you can provide a aReadFileFn that should expect the full path on a linux cgroup root filesystem
 * and return a string with the corresponding contents.
 * </odoc>
 */
OpenWrap.java.prototype.getCCPU = function(aReadFileFn) {
    aReadFileFn = _$(aReadFileFn, "aReadFileFn").isFunction().default(io.readFileString)
    
    if (io.fileExists("/sys/fs/cgroup/cpu")) {
        var vals = {
            usage: {
                allSystem: Number(aReadFileFn("/sys/fs/cgroup/cpu/cpuacct.usage_sys")),
                allUser: Number(aReadFileFn("/sys/fs/cgroup/cpu/cpuacct.usage_user")),
                perCpu: aReadFileFn("/sys/fs/cgroup/cpu/cpuacct.usage_percpu").trim().split(" ").map(r=>Number(r)),
                perCpuSystem: aReadFileFn("/sys/fs/cgroup/cpu/cpuacct.usage_percpu_sys").trim().split(" ").map(r=>Number(r)),
                perCpuUser: aReadFileFn("/sys/fs/cgroup/cpu/cpuacct.usage_percpu_user").trim().split(" ").map(r=>Number(r))
            },
            taskStats: af.fromYAML(aReadFileFn("/sys/fs/cgroup/cpu/cpuacct.stat").trim().replace(/^(\w+)/mg,"$1:")),
            throttling: af.fromYAML(aReadFileFn("/sys/fs/cgroup/cpu/cpu.stat").trim().replace(/^(\w+)/mg,"$1:")),
            quota: {
                quota: Number(aReadFileFn("/sys/fs/cgroup/cpu/cpu.cfs_quota_us")),
                period: Number(aReadFileFn("/sys/fs/cgroup/cpu/cpu.cfs_period_us")),
            }
        }

        // quota
        if (vals.quota.quota == -1) {
            vals.quota.limit = "unlimited"
        } else {
            vals.quota.limit = vals.quota.quota / vals.quota.period
        }

        // correct name in stat
        if (isDef(vals.taskStats.system)) {
            vals.taskStats.kernel = vals.taskStats.system
            delete vals.taskStats.system
        }

        // calculate perc
        var _p = n => parseFloat(Number(n)).toFixed(2)
        if (isDef(vals.taskStats)) {
            var _t = vals.taskStats.user + vals.taskStats.kernel
            vals.taskStats["user%"] = _p( (vals.taskStats.user * 100) / _t )
            vals.taskStats["kernel%"] = _p( (vals.taskStats.kernel * 100) / _t )
        }
        if (isArray(vals.usage.perCpu)) {
            vals.usage["perCpu%"] = vals.usage.perCpu.map(r => _p((r * 100) / vals.usage.allUser))
        }
        if (isArray(vals.usage.perCpuSystem)) {
            vals.usage["perCpuSystem%"] = vals.usage.perCpuSystem.map(r => _p((r * 100) / vals.usage.allUser))
        }
        if (isArray(vals.usage.perCpuUser)) {
            vals.usage["perCpuUser%"] = vals.usage.perCpuUser.map(r => _p((r * 100) / vals.usage.allUser))
        }

        return vals
    }
}

/**
 * <odoc>
 * <key>ow.java.getLinuxCPUInfo(aReadFileFn) : Array</key>
 * Parses a Linux CPU info. Optionally you can provide a aReadFileFn that should expect the full path on a
 * linux /proc root filesystem and return a string with the corresponding contents.
 * </odoc>
 */
OpenWrap.java.prototype.getLinuxCPUInfo = function(aReadFileFn) {
    aReadFileFn = _$(aReadFileFn, "aReadFileFn").isFunction().default(io.readFileString)

    var vals = af.fromYAML(aReadFileFn("/proc/cpuinfo").trim().replace(/^$/mg, "---"))
    if (isDef(vals.flags)) vals.flags = vals.flags.trim().split(" ")
    if (isDef(vals.bugs)) vals.bugs = vals.bugs.trim().split(" ")
    return vals
}

/**
 * <odoc>
 * <key>ow.java.getMemory(shouldFormat) : Map</key>
 * Returns a map with the current java runtime max, total, used and free heap memory. If shouldFormat = true ow.format.toBytesAbbreviation will be used.
 * </odoc>
 */
OpenWrap.java.prototype.getMemory = function(shouldFormat) {
	var vals = {
		m: Number(java.lang.Runtime.getRuntime().maxMemory()),
        t: Number(java.lang.Runtime.getRuntime().totalMemory()),
        f: Number(java.lang.Runtime.getRuntime().freeMemory())
	};
	vals.u = vals.t - vals.f;

	if (shouldFormat) {
        ow.loadFormat();
		return {
			max: ow.format.toBytesAbbreviation(vals.m),
			total: ow.format.toBytesAbbreviation(vals.t),
			used: ow.format.toBytesAbbreviation(vals.u),
			free: ow.format.toBytesAbbreviation(vals.f)
		};
	} else {
		return {
			max: vals.m,
			total: vals.t,
			used: vals.u,
			free: vals.f
		};
	}
};

/**
 * <odoc>
 * <key>ow.java.gc()</key>
 * Executes the Java runtime gargabe collector.
 * </odoc>
 */
OpenWrap.java.prototype.gc = function() {
    return java.lang.Runtime.getRuntime().gc();
};

/**
 * <odoc>
 * <key>ow.java.getSystemProperties() : Map</key>
 * Retrieves the current list of system properties.
 * </odoc>
 */
OpenWrap.java.prototype.getSystemProperties = function() {
    return af.fromJavaMap( java.lang.management.ManagementFactory.getRuntimeMXBean().getSystemProperties() );
};

/**
 * <odoc>
 * <key>ow.java.getClassPath() : String</key>
 * Retrieves the initial java classpath.
 * </odoc>
 */
OpenWrap.java.prototype.getClassPath = function() {
    return String(java.lang.management.ManagementFactory.getRuntimeMXBean().getClassPath());
}; 

/**
 * <odoc>
 * <key>ow.java.getInputArguments() : Array</key>
 * List of Java virtual machine input arguments
 * </odoc>
 */
OpenWrap.java.prototype.getInputArguments = function() {
    return af.fromJavaArray( java.lang.management.ManagementFactory.getRuntimeMXBean().getInputArguments() );
};

/**
 * <odoc>
 * <key>ow.java.getLibraryPath() : String</key>
 * Retrieves the initial OS library path.
 * </odoc>
 */
OpenWrap.java.prototype.getLibraryPath = function() {
    return String( java.lang.management.ManagementFactory.getRuntimeMXBean().getLibraryPath() );
}

/**
 * <odoc format="markdown">
 * <key>ow.java.ini() : Object</key>
 * <![CDATA[
 * Returns an object to handle Windows INI / Java properties kind of files. Available methods are:
 *
 * - `load(content)`: Given a INI/properties file content converts to an internal format
 * - `loadFile(aFile)`: Loads a file with load()
 * - `get()`: Returns a map of the internal format representation
 * - `put(aMap)`: Read `aMap` into the internal format representation (arrays not fully supported)
 * - `save()`: Returns a INI/properties string
 * - `saveFile(aFile)`: Saves a file using save()
 *
 * Examples:
 *
 * ```javascript
 * ow.java.ini().loadFile("/etc/os-release").get()
 * ow.java.ini().put(myMap).save()
 * ```
 * ]]>
 * </odoc>
 */
OpenWrap.java.prototype.ini = function() {
    var data = {}

    var _r = {
        readProperties: content => {
            var props = new java.util.Properties()
            props.load(af.fromString2InputStream(content))

            var r = {}
            for(var o of props) {
                o[1] = String(o[1])
                if (o[1].toLowerCase() == "true" || o[1].toLowerCase() == "false") o[1] = toBoolean(o[1]) 
                if (isNumber(o[1])) o[1] = Number(o[1])
                r[o[0]] = o[1] 
            }
            return r
        },
        load: content => {
            var t = content.split("\n")

            // remove comments and empty lines
            t = t.map(r => r.trim())
                 .filter(r => !r.startsWith(";") && !r.startsWith("#"))
                 .filter(r => r.length > 0)

            var path = "", buf = ""
            var plns = l => {
                if (isUnDef(l) || l.startsWith("[")) {
                    if (path == "") 
                        data = merge(data, _r.readProperties(buf))
                    else 
                        $$(data).set(path, merge($$(data).get(path), _r.readProperties(buf)))

                    buf = ""
                    if (isDef(l)) {
                        var sec = l.match(/^\[(.+)\]$/)

                        if (isArray(sec) && sec.length > 1) {
                            if (l.startsWith("[.")) 
                                path += sec[1]
                            else
                                path = sec[1]
                        }
                    }
                } else {
                    buf += l + "\n"
                }
            }
            
            t.forEach(plns)
            if (path == "") 
                data = merge(data, _r.readProperties(buf))
            else 
                $$(data).set(path, merge($$(data).get(path), _r.readProperties(buf)))
            return _r
        },
        loadFile: aFile => _r.load(io.readFileString(aFile)),
        get: () => { return data },
        put: m => {
            data = m
            return _r
        },
        save: () => {
            var s = "", ss = "", psec = ""
            var sections = {}
            
            // First pass: collect all sections and their properties
            traverse(data, (aK, aV, aP, aO) => {
                if (aP.startsWith(".")) aP = aP.substr(1)
                if (!isArray(aV) && !isMap(aV)) {
                    if (!sections[aP]) sections[aP] = []
                    sections[aP].push({ key: aK, value: aV })
                }
            })
            
            // Second pass: output sections in sorted order
            Object.keys(sections).sort().forEach(section => {
                if (s.length != 0) s += "\n"
                if (section.length > 0) s += "[" + section + "]\n"
                sections[section].forEach(prop => {
                    s += prop.key + "=" + prop.value + "\n"
                })
            })
            
            s += ss
            return s
        },
        saveFile: aFile => io.writeFileString(aFile, _r.save())
    }
    return _r
}

/**
 * <odoc>
 * <key>ow.java.getAddressType(aAddress) : Map</key>
 * Given aAddress tries to return a map with the following flags: isValidAddress, hostname, ipv4, ipv6 and privateAddress
 * </odoc>
 */
OpenWrap.java.prototype.getAddressType = function(aTxt) {
    ow.loadNet();
    return ow.net.getAddressType(aTxt);
    /*var res ={
        isValidAddress: true,
        hostname: true,
        ipv4: false,
        ipv6: false,
        privateAddress: false
    };
 
    try {
       if (aTxt.trim().match(/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/)) {
          res.ipv4 = true;
          res.hostname = false;

          var addr = java.net.InetAddress.getByName(aTxt);
          if (addr.isSiteLocalAddress() || addr.isLoopbackAddress()) {
             res.privateAddress = true;
          }
       }
 
       if (aTxt.trim().match(/(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))/)) {
          res.ipv6 = true;
          res.hostname = false;

          var addr = java.net.InetAddress.getByName(aTxt);
          if (addr.isSiteLocalAddress() || addr.isLoopbackAddress()) {
             res.privateAddress = true;
          }
       }
    } catch (e) {
       res.isValidAddress = false;
       res.hostname = false;
    }
 
    return res;*/
};

/**
 * <odoc>
 * <key>ow.java.getHost2IP(aHost) : String</key>
 * Tries to resolve aHost to an IP address using the default DNS.
 * </odoc>
 */
OpenWrap.java.prototype.getHost2IP = function(aName) {
    ow.loadNet();
    return ow.net.getHost2IP(aName);
    //return String(java.net.InetAddress.getByName(aName).getHostAddress());
};

/**
 * <odoc>
 * <key>ow.java.getIP2Host(aIP) : String</key>
 * Tries to reverse DNS aIP to a host address using the default DNS.
 * </odoc>
 */
OpenWrap.java.prototype.getIP2Host = function(aIP) {
    ow.loadNet();
    return ow.net.getIP2Host(aIP);
    //return String(java.net.InetAddress.getByName(aIP).getCanonicalHostName());
};

/**
 * <odoc>
 * <key>ow.java.getJarVersion(aJarFile) : Array</key>
 * Given aJarFile will return an array of JVM versions used in java classes contained.
 * </odoc>
 */
OpenWrap.java.prototype.getJarVersion = function(aJarFile) {
    var vers = [];

    plugin("ZIP");
    var zip = new ZIP();

    Object.keys( zip.list(aJarFile) ).forEach(r => {
        var v = ow.java.getClassVersion(aJarFile + "::" + r);
        if (vers.indexOf(v) < 0 && isDef(v)) {
            vers.push(v);
        }
    });

    return vers;
};

/**
 * <odoc>
 * <key>ow.java.getClassVersion(aClassBytes) : String</key>
 * Given the class array of bytes (aClassBytes), or a string from which the corresponding bytes will be read, tries to determine the minimum JVM version required to load the class.
 * </odoc>
 */
OpenWrap.java.prototype.getClassVersion = function(aClassBytes) {
    var ver;

    if (isString(aClassBytes)) aClassBytes = io.readFileBytes(aClassBytes);

    if (isUnDef(aClassBytes) || aClassBytes.length < 8 ||
        (aClassBytes[0] & 255) != 202 || (aClassBytes[1] & 255) != 254 ||
        (aClassBytes[2] & 255) != 186 || (aClassBytes[3] & 255) != 190) return __
    var major = ((aClassBytes[6] & 255) << 8) | (aClassBytes[7] & 255)
    switch(major) {
    case 45: ver = "1.1"; break;
    case 46: ver = "1.2"; break;
    case 47: ver = "1.3"; break;
    case 48: ver = "1.4"; break;
    case 49: ver = "5"; break;
    case 50: ver = "6"; break;
    case 51: ver = "7"; break;
    case 52: ver = "8"; break;
    case 53: ver = "9"; break;
    case 54: ver = "10"; break;
    case 55: ver = "11"; break;
    case 56: ver = "12"; break;
    case 57: ver = "13"; break;
    case 58: ver = "14"; break;
    default: if (major >= 59) ver = String(major - 44)
    }

    return ver;
};

/**
 * <odoc>
 * <key>ow.java.getWhoIs(aQuery, aInitServer) : Map</key>
 * Tries to perform a whois aQuery for a domain or an ip address. Optionally you can provide aInitServer (defaults to whois.iana.org)
 * </odoc>
 */
OpenWrap.java.prototype.getWhoIs = function(aQuery, server) {
    ow.loadNet();
    return ow.net.getWhoIs(aQuery, server);
    /*var ws = new Packages.org.apache.commons.net.whois.WhoisClient();
    server = _$(server).isString().default("whois.iana.org");

    ws.connect(server);
    var res = ws.query(aQuery);
    ws.disconnect();

    var result = {},
    prefix = "",
    suffix = "";
    end = false;

    String(res).split(/\r?\n/).forEach(v => {
        if (!v.match(/^\s*%/) && v.match(/^\s*[^:]+:\s+.+/)) {
            var capture = true,
            preend = false;
            var ar = v.match(/^\s*([^\:]+)\:\s*(.+)$/);
            var key = String(ar[1]),
            value = String(ar[2]);

            value = value.trim().replace(/\n+\s*$/, "");
            key = key.trim();

            if (key == "nserver" || key == "whois" || key == "status" || key == "created" || key == "changed" || key == "source") {
                prefix = "";
                suffix = "";
            }
            if (key == "domain") {
                prefix = "domain ";
                suffix = "";
            }
            if (key == "contact") {
                prefix = value + " ";
                suffix = "";
                capture = false;
            }
            if (key == "remarks") capture = false;
            if (key.indexOf(">>>") >= 0 && value.indexOf("<<<") >= 0) {*/
                //key = key.replace(/>>>\s*/, "");
                /*value = value.replace(/\s*<<</, "");
                preend = true;
            }

            if (capture && !end) {
                if (isDef(result[prefix + key + suffix])) value = result[prefix + key + suffix] + "\n" + value;
                    result[prefix + key + suffix] = value;
            }

            if (preend) end = true;
        }
    });

    if (isDef(result.whois) && result.whois != server) result = ow.java.getWhoIs(aQuery, result.whois);

    return result;*/
};

/**
 * <odoc>
 * <key>ow.java.getLocalJavaPIDs(aUserID, aTmpDir) : Array</key>
 * Will return an array with the pid and the path for hsperf (to use with ow.java.parseHSPerf) that are currently running (hotspot jvms only) in the current system. 
 * If aUserID is not provided the current user name will be used. Optionally you can provide aTmpDir to use a different temporary directory.
 * </odoc>
 */
OpenWrap.java.prototype.getLocalJavaPIDs = function(aUserID, aTmpDir) {
    ow.loadFormat()

    aUserID = _$(aUserID, "aUserID").isString().default(ow.format.getUserName())
    var td = (isString(aTmpDir) ? aTmpDir : ow.format.getTmpDir()) + "/hsperfdata_" + aUserID

    return $from(io.listFiles(td).files)
           .equals("isFile", true)
           .match("filename", "\\d+")
           .select(r => ({
             pid : r.filename,
             path: r.canonicalPath
           }))
}

/**
 * <odoc>
 * <key>ow.java.parseHSPerf(aByteArrayOrFile, retFlat, options) : Map</key>
 * Given aByteArray or a file path for a java (hotspot jvm) hsperf file (using ow.java.getLocalJavaPIDs or similar) will return the java performance information parsed into a map.
 * If retFlat = true the returned map will be a flat map with each java performance metric and correspondent exact string value. Nested output includes available derived calculations with the prefix "__".
 * Supports HotSpot perfdata 2.0 (Java 8+), with long scalars and UTF-8 strings. options.metadata=true returns {values, header, entries}; entries use original counter names.
 * options.strict=true throws descriptive parse errors, including unsupported counter types/shapes; otherwise unsupported counters are skipped and invalid or inaccessible buffers return 4. File and argument errors throw.
 * Header overflow reports counters that could not be stored. Derived timer values use the reported frequency; application time is an estimate.
 * </odoc>
 */
OpenWrap.java.prototype.parseHSPerf = function(aByteArray, retFlat, options) {
    if (isString(aByteArray)) aByteArray = io.readFileBytesRO(aByteArray)
    if (!isByteArray(aByteArray)) throw "aByteArray argument provided not a java byte array"
    retFlat = _$(retFlat, "retFlat").isBoolean().default(false)
    options = _$(options, "options").isMap().default({})
    var metadata = _$(options.metadata, "options.metadata").isBoolean().default(false)
    var strict = _$(options.strict, "options.strict").isBoolean().default(false)
    var res = {}, entries = {}, header
    var fail = function(field, offset) { throw new Error("Invalid HSPerf " + field + " at offset " + offset) }
    var buffer = java.nio.ByteBuffer.wrap(aByteArray)
    var size = aByteArray.length
    var intAt = function(offset) { return Number(buffer.getInt(offset)) }
    // BigInteger.toString avoids Rhino unboxing a Java long through a JS Number.
    var longAt = function(offset) {
        var bytes = java.util.Arrays.copyOfRange(aByteArray, offset, offset + 8)
        if (header.byteOrder == 1) {
            for (var i = 0; i < 4; i++) { var t = bytes[i]; bytes[i] = bytes[7-i]; bytes[7-i] = t }
        }
        return String(new java.math.BigInteger(bytes).toString())
    }
    var stringAt = function(offset, end, field) {
        var stop = offset
        while (stop < end && aByteArray[stop] != 0) stop++
        if (stop == end) fail(field + " terminator", offset)
        return String(new java.lang.String(aByteArray, offset, stop - offset, java.nio.charset.StandardCharsets.UTF_8))
    }
    try {
        if (size < 32) fail("header length", 0)
        if (intAt(0) != -889274176) fail("magic", 0)
        header = { magic: "0xcafec0c0", byteOrder: aByteArray[4] & 255,
            majorVersion: aByteArray[5] & 255, minorVersion: aByteArray[6] & 255,
            accessible: aByteArray[7] & 255, bufferSize: size }
        if (header.byteOrder > 1) fail("byte order", 4)
        if (header.majorVersion != 2 || header.minorVersion != 0) fail("version", 5)
        if (header.accessible != 1) fail("accessibility", 7)
        buffer.order(header.byteOrder == 1 ? java.nio.ByteOrder.LITTLE_ENDIAN : java.nio.ByteOrder.BIG_ENDIAN)
        header.used = intAt(8)
        header.overflow = intAt(12)
        header.modificationTimeStamp = longAt(16)
        header.entryOffset = intAt(24)
        header.numEntries = intAt(28)
        if (header.used < 32 || header.used > size) fail("used", 8)
        if (header.overflow < 0) fail("overflow", 12)
        if (header.entryOffset < 32 || header.entryOffset > header.used || header.entryOffset % 4) fail("entry offset", 24)
        if (header.numEntries < 0 || header.numEntries > (header.used - header.entryOffset) / 20) fail("entry count", 28)
        var start = header.entryOffset
        for (var n = 0; n < header.numEntries; n++) {
            if (start % 4 || start + 20 > header.used) fail("entry header", start)
            var len = intAt(start), nameOffset = intAt(start+4), vectorLength = intAt(start+8)
            var type = aByteArray[start+12] & 255, flags = aByteArray[start+13] & 255
            var units = aByteArray[start+14] & 255, variability = aByteArray[start+15] & 255
            var dataOffset = intAt(start+16)
            if (len < 20 || len % 4 || len > header.used - start) fail("entry length", start)
            if (nameOffset < 20 || nameOffset >= len) fail("name offset", start+4)
            if (dataOffset <= nameOffset || dataOffset >= len) fail("data offset", start+16)
            if (vectorLength < 0) fail("vector length", start+8)
            if (units < 1 || units > 6 || variability < 1 || variability > 3) fail("units or variability", start+14)
            var name = stringAt(start+nameOffset, start+dataOffset, "name")
            var value
            if (type == 74 && vectorLength == 0) {
                if (dataOffset + 8 > len || (start + dataOffset) % 8) fail("long payload", start+dataOffset)
                value = longAt(start+dataOffset)
            } else if (type == 66 && vectorLength > 0 && units == 5) {
                if (vectorLength > len-dataOffset) fail("string payload", start+dataOffset)
                value = stringAt(start+dataOffset, start+dataOffset+vectorLength, "string")
            } else if (strict) {
                fail("type or vector shape", start+12)
            } else {
                // Unknown counter types/shapes (e.g. from newer JVMs) are skipped instead of failing the whole buffer
                start += len
                continue
            }
            Object.defineProperty(res, name, { value: value, enumerable: true, configurable: true, writable: true })
            if (metadata) Object.defineProperty(entries, name, { enumerable: true, value: {
                type: String.fromCharCode(type), flags: flags, units: units, variability: variability,
                vectorLength: vectorLength, entryLength: len, entryOffset: start,
                nameOffset: nameOffset, dataOffset: dataOffset
            } })
            start += len
        }
    } catch(e) {
        if (strict) throw e
        return 4
    }

    if (!retFlat) {
        var res2 = {}
        Object.keys(res).forEach(k => {
            var nk = k.replace(/\.self$/, "_self")
            nk = nk.replace(/(\.)0*(\d+)(\.)?/g, "[$2]$3")
    
            if (nk.indexOf("[") > 0) {
                var cp = ""
                nk.split("[").forEach((k2, i) => {
                    if (i > 0) cp += "["
                    if (k2 != "") {
                        var obj = $$(res2).get(cp + k2)
                        if (isUnDef(obj)) $$(res2).set(cp + k2, [])
                    }
                    cp += k2
                })
            }
            $$(res2).set(nk, res[k])
        })

        var sun = res2.sun || {}, rt = sun.rt, gc = sun.gc
        var hrt = (sun.os || {}).hrt || {}
        var valid = v => isDef(v) && isFinite(Number(v))
        var scale = valid(hrt.frequency) && Number(hrt.frequency) > 0 ? 1000 / Number(hrt.frequency) : __
        if (isMap(rt)) {
            ["createVmBegin", "createVmEnd", "vmInitDone"].forEach(key => {
                if (valid(rt[key + "Time"]) && Number(rt[key + "Time"]) > 0) {
                    var date = new Date(Number(rt[key + "Time"]))
                    if (isFinite(date.getTime())) rt["__" + key + "Date"] = date
                }
            })
            if (isDef(scale) && valid(hrt.ticks)) rt.__totalRunningTime = Number(hrt.ticks) * scale
            else if (isDate(rt.__createVmBeginDate)) rt.__totalRunningTime = now() - rt.__createVmBeginDate.getTime()
        }
        var accTime = 0, hasTime = false
        if (isMap(gc)) {
            Object.keys(gc.collector || {}).forEach(key => {
                var c = gc.collector[key]
                if (!isMap(c) || isUnDef(scale)) return
                if (valid(c.time)) {
                    accTime += Number(c.time) * scale
                    hasTime = true
                    if (valid(c.invocations) && Number(c.invocations) > 0) c.__avgExecTime = Number(c.time) * scale / Number(c.invocations)
                }
                if (valid(c.lastEntryTime) && Number(c.lastEntryTime) > 0 && rt && isDate(rt.__createVmBeginDate)) {
                    c.__lastEntryDate = new Date(rt.__createVmBeginDate.getTime() + Number(c.lastEntryTime) * scale)
                    if (valid(c.lastExitTime) && Number(c.lastExitTime) >= Number(c.lastEntryTime)) {
                        c.__lastExitDate = new Date(rt.__createVmBeginDate.getTime() + Number(c.lastExitTime) * scale)
                        c.__lastExecTime = (Number(c.lastExitTime) - Number(c.lastEntryTime)) * scale
                    }
                }
            })
            Object.keys(gc.generation || {}).forEach(key => {
                var gen = gc.generation[key], used = 0, found = false
                Object.keys(gen.space || {}).forEach(k => {
                    if (valid(gen.space[k].used)) { used += Number(gen.space[k].used); found = true }
                })
                if (found) gen.__totalUsed = used
            })
            if (hasTime) gc.__collectorsAccTimeMs = accTime
        }
        // An estimate: collector times can overlap for concurrent collectors.
        if (hasTime && rt && valid(rt.__totalRunningTime) && rt.__totalRunningTime > 0)
            rt.__percAppTime = 100 - accTime / rt.__totalRunningTime * 100
        res = res2
    }
    return metadata ? { values: res, header: header, entries: entries } : res

}

/**
 * <odoc>
 * <key>ow.java.setIgnoreSSLDomains(aList, aPassword)</key>
 * Replaces the current Java SSL socket factory with a version with a custom trust manager that will "ignore" verification
 * of SSL certificates whose domains are part of aList (if no aList is provided defaults DANGEROUSLY to all). Optionally 
 * aPassword for the key store can be forced.\
 * WARNING: this should only be used in advanced setups where you know what are doing since it DISABLES IMPORTANT SECURITY
 * FEATURES.
 * </odoc>
 */
OpenWrap.java.prototype.setIgnoreSSLDomains = function(aList, aPassword) {
    aList = _$(aList, "list").isArray().default(__)

    if (isUnDef(aPassword) && !isNull(java.lang.System.getProperty("javax.net.ssl.trustStorePassword")))
        aPassword = String(java.lang.System.getProperty("javax.net.ssl.trustStorePassword"));

    aPassword = _$(aPassword, "password").isString().default("changeit");

    ow.loadFormat();
    var javaHome = ow.format.getJavaHome(), file;

    if (isNull(java.lang.System.getProperty("javax.net.ssl.trustStore"))) {
        file = "jssecacerts";
        if (!io.fileExists(file)) {
            var sep = String.fromCharCode(java.io.File.separatorChar);
            var dir = String(javaHome + sep + "lib" + sep + "security");
            file = dir + "/jssecacerts";
            if (!io.fileExists(file)) file = dir + "/cacerts";
        }
    } else {
        file = String(java.lang.System.getProperty("javax.net.ssl.trustStore"));
    }

    var tmf = javax.net.ssl.TrustManagerFactory.getInstance(javax.net.ssl.TrustManagerFactory.getDefaultAlgorithm());
    var ks = java.security.KeyStore.getInstance(java.security.KeyStore.getDefaultType());
    var trustStream = new java.io.FileInputStream(new java.io.File(file))
    try {
        ks.load(trustStream, (new java.lang.String(aPassword)).toCharArray())
    } finally {
        trustStream.close()
    }
    tmf.init(ks);
    var tmf0 = tmf.getTrustManagers()[0];
    var ctx = javax.net.ssl.SSLContext.getInstance("SSL");

    var trustManager = new JavaAdapter(javax.net.ssl.X509TrustManager, {
        checkClientTrusted: function(certs, authType) {
            //print("check client trusted");
            tmf0.checkClientTrusted(certs, authType);
        },
        checkServerTrusted: function(certs, authType) {
            var ignore = isUnDef(aList)
            if (!ignore && certs.length > 0) {
                var checks = [], hasDNS = false
                var sans = certs[0].getSubjectAlternativeNames()
                if (sans != null) {
                    af.fromJavaArray(sans.toArray()).forEach(san => {
                        var type = Number(san.get(0))
                        if (type == 2 || type == 7) {
                            checks.push({ name: String(san.get(1)).toLowerCase(), dns: type == 2 })
                            if (type == 2) hasDNS = true
                        }
                    })
                }
                if (!hasDNS) {
                    var dn = new javax.naming.ldap.LdapName(String(certs[0].getSubjectX500Principal().getName()))
                    af.fromJavaArray(dn.getRdns().toArray()).forEach(rdn => {
                        if (String(rdn.getType()).toLowerCase() == "cn")
                            checks.push({ name: String(rdn.getValue()).toLowerCase(), dns: true })
                    })
                }
                ignore = checks.some(check => aList.some(domain => {
                    domain = String(domain).toLowerCase().replace(/\.$/, "")
                    var name = check.name.replace(/\.$/, "")
                    // a leading dot (e.g. ".corp.local") keeps its previous meaning: any subdomain of it
                    var subOnly = domain.startsWith(".")
                    domain = domain.replace(/^\.+/, "")
                    return domain.length > 0 && ((!subOnly && name == domain) ||
                        (check.dns && name.endsWith("." + domain)))
                }))
            }

            try {
                tmf0.checkServerTrusted(certs, authType);
            } catch(e) {
                if (!ignore) throw e
            }
        },
        getAcceptedIssuers: function() {
            //print("accept issuer");
            return tmf0.getAcceptedIssuers();
        }
      })
    ctx.init(null, [trustManager], new java.security.SecureRandom())
      
    javax.net.ssl.SSLContext.setDefault(ctx);
    javax.net.ssl.HttpsURLConnection.setDefaultSSLSocketFactory(ctx.getSocketFactory());
    global.__httpSSLSocketFactory = ctx.getSocketFactory()
    global.__httpX509TrustManager = trustManager
};

OpenWrap.java.prototype.memComm = function(aFile, aSize) {
    _$(aFile, "file").isString().$_();

    this.file = aFile;
    this.fsize = _$(aSize).isNumber().default(4096);
    this.lck = __;

    this.setup();
};

OpenWrap.java.prototype.memComm.prototype.setup = function() {
    var f = new java.io.File(this.file);

    this.channel = java.nio.channels.FileChannel.open(f.toPath(), java.nio.file.StandardOpenOption.READ, java.nio.file.StandardOpenOption.WRITE, java.nio.file.StandardOpenOption.CREATE);
    
    var b = this.channel.map(java.nio.channels.FileChannel.MapMode.READ_WRITE, 0, this.fsize);
    this.charBuf = b.asCharBuffer();
};

OpenWrap.java.prototype.memComm.prototype.lock = function() {
    this.lck = this.channel.lock();
};

OpenWrap.java.prototype.memComm.prototype.unlock = function() {
    if (isDef(this.lck)) this.lck.release();
    this.lck = __;
}

OpenWrap.java.prototype.memComm.prototype.send = function(aMsg) {
    _$(aMsg, "msg").isString().$_();

    if (isDef(this.lck)) {
        if (!this.lck.isValid()) throw "Couldn't send, channel locked.";
    }
    this.charBuf.put((new java.lang.String(aMsg + "\u0000")).toCharArray());
};

OpenWrap.java.prototype.memComm.prototype.rewind = function() {
    this.charBuf.rewind();
};

OpenWrap.java.prototype.memComm.prototype.close = function() {
    this.channel.close();
};

OpenWrap.java.prototype.memComm.prototype.receive = function() {
    var c, s = "";
    do {
        c = this.charBuf.get();
        if (c != 0) s += String.fromCharCode(c);
    } while(c != 0);

    return s;
};

OpenWrap.java.prototype.jsonMemComm = function(aDir, aSize) {
    aSize = _$(aSize, "size").isNumber().default(4096);
    _$(aDir, "dir").isString().$_();

    io.mkdir(aDir);
    this.dir = aDir;
    this.idx = new ow.java.memComm(this.dir + "/index.mem", aSize);
};

OpenWrap.java.prototype.jsonMemComm.prototype.destroy = function() {
    this.idx.close();
    io.rm(this.dir + "/index.mem");
    io.rm(this.dir);
};

OpenWrap.java.prototype.jsonMemComm.prototype.send = function(aObj) {
    _$(aObj, "obj").isObject().$_();
    var t;
    
    this.idx.lock();
    try {
        this.idx.rewind()
        var index = jsonParse(this.idx.receive(), true);

        var s = stringify(aObj, __, "");
        t = nowNano();
        var n = t + ".mem";
        index[t] = n;
        var tmp = new ow.java.memComm(this.dir + "/" + n, s.length * 4);
        try {
            tmp.send(s)
        } finally {
            tmp.close()
        }
    
        this.idx.rewind();
        this.idx.send(stringify(index, __, ""));
    } finally {
        this.idx.unlock();
    }

    return t;
};

OpenWrap.java.prototype.jsonMemComm.prototype.receive = function() {
    var received = false, obj = []
    do {
        try {
            this.idx.lock();
            this.idx.rewind();
            var entries = jsonParse(this.idx.receive(), true);
            Object.keys(entries).forEach(r => {
                var file = this.dir + "/" + entries[r]
                var tmp = new ow.java.memComm(file, io.fileInfo(file).size)
                try {
                    obj.push({
                        t: r,
                        o: jsonParse(tmp.receive(), true)
                    })
                } finally {
                    tmp.close()
                }
                received = true;
                io.rm(file)
                delete entries[r];

                this.idx.rewind();
                this.idx.send(stringify(entries, __, ""));
            });
        } finally {
            this.idx.unlock();
        }
        if (!received) sleep(150, true);
    } while(!received);

    return obj;
}

// Convert diagnostic Java collections to plain JavaScript values.
OpenWrap.java.prototype.__diagMap = function(v) {
  if (v === null) return null
  if (v instanceof java.util.Map) {
    var r = {}, it = v.entrySet().iterator()
    while (it.hasNext()) { var e = it.next(); r[String(e.getKey())] = ow.java.__diagMap(e.getValue()) }
    return r
  }
  if (v instanceof java.util.List) { var a = []; for (var i = 0; i < v.size(); i++) a.push(ow.java.__diagMap(v.get(i))); return a }
  if (v instanceof java.lang.Boolean) return v.booleanValue()
  if (v instanceof java.lang.Number) return Number(v)
  return String(v)
}

/**
 * <odoc format="markdown">
 * <key>ow.java.parseHPROF(file, callback, options) : Map</key>
 * Streams HotSpot HPROF records through `callback`; return false to stop. Reads plain or gzip files in two passes.
 * Options: `values` (false), `arrayLimit` (32), `maxMetadata` (1000000), `maxMetadataBytes` (268435456 string bytes), `type`, `className`, `objectId`.
 * IDs and long field values are strings. Payload bytes are serialized sizes, not retained sizes.
 * </odoc>
 */
OpenWrap.java.prototype.parseHPROF = function(file, callback, options) {
  _$(file, "file").isString().$_()
  _$(callback, "callback").isFunction().$_()
  var o = options || {}
  var visitor = new JavaAdapter(Packages.openaf.HPROFReader.Visitor, { visit: function(record) {
    var r = ow.java.__diagMap(record)
    if (isDef(o.type) && r.type != o.type) return true
    if (isDef(o.className) && r.className != o.className && r.name != o.className) return true
    if (isDef(o.objectId) && r.id != o.objectId) return true
    return callback(r) !== false
  } })
  return this.__diagMap(new Packages.openaf.HPROFReader().read(file, visitor, o.values === true, isDef(o.arrayLimit) ? o.arrayLimit : 32, isDef(o.maxMetadata) ? o.maxMetadata : 1000000, isDef(o.maxMetadataBytes) ? o.maxMetadataBytes : 268435456))
}

/**
 * <odoc format="markdown">
 * <key>ow.java.hprofSummary(file, options) : Map</key>
 * Returns HPROF header, counts and a class histogram without retaining the object graph.
 * `maxMetadata` bounds name/class metadata. Summary payload bytes exclude object headers and alignment.
 * </odoc>
 */
OpenWrap.java.prototype.hprofSummary = function(file, options) {
  var o = options || {}
  return this.__diagMap(new Packages.openaf.HPROFReader().read(file, null, false, 0, isDef(o.maxMetadata) ? o.maxMetadata : 1000000, isDef(o.maxMetadataBytes) ? o.maxMetadataBytes : 268435456))
}

OpenWrap.java.prototype.__diagTarget = function(target) {
  if (target === "self") return "self"
  if (!/^[1-9][0-9]*$/.test(String(target))) throw new Error("Expected self or a positive PID")
  return String(target)
}

/**
 * <odoc format="markdown">
 * <key>ow.java.jcmd(aPid, aJCmd, options) : String</key>
 * Executes a target diagnostic command and returns text. Use `self` for the current JVM.
 * Options: `transport` (auto, attach, socket), `tmpDir`, `initialize` (true), `timeoutMs` (30000),
 * `maxOutputBytes` (16777216). Socket deadlines apply on Linux Java 16+; the Attach API may block.
 * Attach socket status errors throw. A timeout does not cancel target execution. No submitted command is retried.
 * </odoc>
 */
// Keep jcmd's historical string interface while making reduced Linux runtimes useful.
OpenWrap.java.prototype.jcmd = function(pid, command, options) {
  pid = this.__diagTarget(pid)
  if (options && options.isolated === true && pid !== "self") return this.__diagWorker(pid, command, options)
  if (options && options.transport === "nsenter") return this.__diagNamespaceCommand(pid, command, options)
  command = isDef(command) ? command : "help"
  if (!isString(command) || !command.length || command.indexOf("\u0000") >= 0) throw new Error("Invalid diagnostic command")
  var o = options || {}, vm, stream, output = new java.io.ByteArrayOutputStream(), submitted = false
  if (isDef(o.transport) && ["auto", "attach", "socket"].indexOf(o.transport) < 0) throw new Error("Invalid diagnostic transport")
  var limit = isDef(o.maxOutputBytes) ? Number(o.maxOutputBytes) : 16777216
  var timeout = isDef(o.timeoutMs) ? Number(o.timeoutMs) : 30000
  if (!isFinite(limit) || !isFinite(timeout) || !(limit > 0) || !(timeout > 0)) throw new Error("Invalid diagnostic limits")
  if (pid === "self") {
    var server = java.lang.management.ManagementFactory.getPlatformMBeanServer()
    var name = new javax.management.ObjectName("com.sun.management:type=DiagnosticCommand")
    var parts = command.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g), cmd = parts.shift()
    var info = server.getMBeanInfo(name).getOperations(), op
    for (var j = 0; j < info.length; j++) {
      var desc = info[j].getDescriptor().getFieldValue("dcmd.name")
      if (String(desc) === cmd) op = info[j].getName()
    }
    if (isUnDef(op)) throw new Error("Unsupported diagnostic command: " + cmd)
    var args = java.lang.reflect.Array.newInstance(java.lang.Class.forName("java.lang.String"), parts.length)
    for (var k = 0; k < parts.length; k++) args[k] = parts[k].replace(/^([\"\'])(.*)\1$/, "$2")
    return String(server.invoke(name, op, [args], ["[Ljava.lang.String;"]))
  }
  try {
    try { if (o.transport !== "socket") vm = Packages.com.sun.tools.attach.VirtualMachine.attach(pid) } catch (e) { if (o.transport === "attach") throw e }
    if (vm) {
      submitted = true
      stream = vm.executeJCmd(command)
      var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 8192), n
      while ((n = stream.read(buf)) >= 0) { if (output.size() + n > limit) throw new Error("Diagnostic output limit exceeded"); output.write(buf, 0, n) }
      return String(output.toString("UTF-8"))
    }
  } finally { if (stream) stream.close(); if (vm) vm.detach() }
  if (submitted) throw new Error("Diagnostic command outcome uncertain; not retried")
  if (String(java.lang.System.getProperty("os.name")) !== "Linux") throw new Error("JRE-only attach requires Linux HotSpot and Java 16+")
  var spec = String(java.lang.System.getProperty("java.specification.version"))
  var major = Number(spec.indexOf("1.") === 0 ? spec.substring(2) : spec)
  if (major < 16) throw new Error("External attach requires the Attach API on Java 8-15; use self diagnostics or a Java 16+ helper")
  var root = "/proc/" + pid, read = function(p) { return io.readFileString(p) }
  var status = read(root + "/status"), own = read("/proc/self/status")
  if (status.match(/^Uid:\s+(\d+)/m)[1] != own.match(/^Uid:\s+(\d+)/m)[1]) throw new Error("Target must have the same owner")
  var identity = read(root + "/stat")
  if (read(root + "/maps").indexOf("libjvm") < 0) throw new Error("Cannot verify HotSpot target")
  var namespaceMatch = status.match(/^NSpid:\s+(.+)$/m)
  var namespacePid = namespaceMatch ? namespaceMatch[1].trim().split(/\s+/).pop() : pid
  var tmp = o.tmpDir || "/tmp"
  if (!new java.io.File(tmp).isAbsolute()) throw new Error("tmpDir must be absolute")
  var targetTmp = namespacePid !== pid ? root + "/root" + tmp : tmp
  var socketPath = targetTmp + "/.java_pid" + namespacePid, trigger = targetTmp + "/.attach_pid" + namespacePid, created = false
  var socket
  try {
    // Resolve the socket API before signaling any process.
    var address = java.net.UnixDomainSocketAddress.of(socketPath)
    if (!io.fileExists(socketPath)) {
      if (o.initialize === false) throw new Error("Attach socket absent; initialization disabled")
      var caught = new java.math.BigInteger(status.match(/^SigCgt:\s+([0-9a-f]+)/mi)[1], 16)
      if (!caught.testBit(2)) throw new Error("Target does not catch SIGQUIT")
      created = new java.io.File(trigger).createNewFile()
      if (read(root + "/stat").replace(/^.*\) /, "").split(" ")[19] !== identity.replace(/^.*\) /, "").split(" ")[19]) throw new Error("Target identity changed")
      var proc = new java.lang.ProcessBuilder(["/bin/kill", "-QUIT", pid]).start()
      if (proc.waitFor() != 0) throw new Error("Cannot signal attach target")
      var until = now() + Math.min(timeout, 10000)
      while (!io.fileExists(socketPath) && now() < until) sleep(50, true)
      if (!io.fileExists(socketPath)) throw new Error("Attach socket did not appear; check attach configuration and tmpDir")
    }
    var owner = java.nio.file.Files.getOwner(java.nio.file.Paths.get(socketPath)).getName()
    if (String(owner) !== String(java.nio.file.Files.getOwner(java.nio.file.Paths.get(root)).getName())) throw new Error("Attach socket owner mismatch")
    socket = java.nio.channels.SocketChannel.open(java.net.StandardProtocolFamily.UNIX)
    socket.configureBlocking(false)
    var deadline = now() + timeout
    socket.connect(address)
    while (!socket.finishConnect()) { if (now() > deadline) throw new Error("Attach connect timeout"); sleep(10, true) }
    var b = java.nio.ByteBuffer.wrap(new java.lang.String("1\u0000jcmd\u0000" + command + "\u0000\u0000\u0000").getBytes("UTF-8"))
    while (b.hasRemaining()) { if (now() > deadline) throw new Error("Attach write timeout"); socket.write(b) }
    b = java.nio.ByteBuffer.allocate(8192)
    while (true) {
      var n = socket.read(b)
      if (n < 0) break
      if (n === 0) { if (now() > deadline) throw new Error("Attach response timeout; target operation may continue"); sleep(10, true); continue }
      if (output.size() + n > limit) throw new Error("Diagnostic output limit exceeded")
      output.write(b.array(), 0, n); b.clear(); deadline = now() + timeout
    }
    var text = String(output.toString("UTF-8")), newline = text.indexOf("\n")
    if (newline < 0 || text.substring(0, newline).trim() !== "0") throw new Error("Attach failed: " + text)
    return text.substring(newline + 1)
  } finally { if (socket) socket.close(); if (created) new java.io.File(trigger).delete() }
}

/**
 * <odoc format="markdown">
 * <key>ow.java.diagnosticCapabilities(target, options) : Map</key>
 * Reports helper runtime and target diagnostic help. Requires `self` or an explicit PID.
 * Java 8 supports self management; the Linux socket fallback requires Java 16+.
 * </odoc>
 */
OpenWrap.java.prototype.diagnosticCapabilities = function(target, options) {
  target = this.__diagTarget(target)
  var r = { target: target, helperJava: String(java.lang.System.getProperty("java.version")), commands: [], errors: [] }
  var spec = String(java.lang.System.getProperty("java.specification.version"))
  var major = Number(spec.indexOf("1.") === 0 ? spec.substring(2) : spec)
  r.transports = { attachAPI: false, unixSocket: major >= 16 && String(java.lang.System.getProperty("os.name")) === "Linux", selfManagement: target === "self" }
  try { java.lang.Class.forName("com.sun.tools.attach.VirtualMachine"); r.transports.attachAPI = true } catch(e) {}
  if (target === "self") {
    var server = java.lang.management.ManagementFactory.getPlatformMBeanServer()
    r.management = {}
    ;["java.lang:type=Memory", "com.sun.management:type=DiagnosticCommand", "com.sun.management:type=HotSpotDiagnostic"].forEach(n => r.management[n] = Boolean(server.isRegistered(new javax.management.ObjectName(n))))
  }
  try { r.help = this.jcmd(target, "help", options); r.commands = r.help.split("\n").map(s => s.trim()).filter(s => /^[A-Za-z]+\.[A-Za-z_]+$/.test(s)) } catch(e) { r.errors.push(String(e)) }
  return r
}

/**
 * <odoc format="markdown">
 * <key>ow.java.collectOOM(target, options) : Map</key>
 * Returns a lightweight timestamped snapshot with section sources and errors. Does not request GC or dumps.
 * Target must be `self` or a PID. Linux evidence includes proc status/limits and resolved cgroup memory files.
 * </odoc>
 */
OpenWrap.java.prototype.collectOOM = function(target, options) {
  target = this.__diagTarget(target)
  var r = { target: target, timestamp: new Date().toISOString(), sections: {}, errors: [] }
  var section = function(name, source, fn) { try { r.sections[name] = { source: source, data: fn() } } catch(e) { r.errors.push({ section: name, source: source, error: String(e) }) } }
  if (target === "self") {
    section("memory", "ManagementFactory", function() {
      var mf = java.lang.management.ManagementFactory, b = mf.getMemoryMXBean()
      var usage = u => ({ used: Number(u.getUsed()), committed: Number(u.getCommitted()), max: Number(u.getMax()), init: Number(u.getInit()) })
      var pools = [], gc = [], buffers = [], it = mf.getMemoryPoolMXBeans().iterator()
      while (it.hasNext()) { var p = it.next(); pools.push({ name: String(p.getName()), usage: usage(p.getUsage()) }) }
      it = mf.getGarbageCollectorMXBeans().iterator()
      while (it.hasNext()) { var g = it.next(); gc.push({ name: String(g.getName()), count: Number(g.getCollectionCount()), timeMs: Number(g.getCollectionTime()) }) }
      it = mf.getPlatformMXBeans(java.lang.Class.forName("java.lang.management.BufferPoolMXBean")).iterator()
      while (it.hasNext()) { var bpool = it.next(); buffers.push({ name: String(bpool.getName()), count: Number(bpool.getCount()), used: Number(bpool.getMemoryUsed()), capacity: Number(bpool.getTotalCapacity()) }) }
      return { heap: usage(b.getHeapMemoryUsage()), nonHeap: usage(b.getNonHeapMemoryUsage()), pools: pools, gc: gc, buffers: buffers, threads: Number(mf.getThreadMXBean().getThreadCount()), loadedClasses: Number(mf.getClassLoadingMXBean().getLoadedClassCount()) }
    })
  }
  ;["VM.version", "VM.flags", "GC.heap_info"].forEach(cmd => section(cmd, "diagnosticCommand", () => ow.java.jcmd(target, cmd, options)))
  var pid = target === "self" ? String(java.lang.management.ManagementFactory.getRuntimeMXBean().getName()).split("@")[0] : target
  if (String(java.lang.System.getProperty("os.name")) === "Linux") {
    section("identity", "proc start ticks and boot ID", function() {
      return {pid:pid, startTicks:io.readFileString("/proc/" + pid + "/stat").replace(/^.*\) /, "").split(" ")[19], bootId:io.readFileString("/proc/sys/kernel/random/boot_id").trim()}
    })
    ;["status", "limits", "stat"].forEach(name => section("proc." + name, "/proc/" + pid + "/" + name, () => io.readFileString("/proc/" + pid + "/" + name)))
    section("cgroup", "target proc cgroup/mountinfo", function() {
      var result = {}, groups = io.readFileString("/proc/" + pid + "/cgroup").trim().split("\n")
      var mounts = io.readFileString("/proc/" + pid + "/mountinfo").trim().split("\n")
      var unescape = s => s.replace(/\\([0-7]{3})/g, (_, n) => String.fromCharCode(parseInt(n, 8)))
      groups.forEach(line => {
        var g = line.split(":"), v2 = g[0] === "0" && g[1] === ""
        if (!v2 && g[1].split(",").indexOf("memory") < 0) return
        mounts.forEach(line => {
          var pair = line.split(" - "), m = pair[0].split(" "), fs = pair[1].split(" ")
          if (v2 ? fs[0] !== "cgroup2" : fs[0] !== "cgroup" || fs[2].split(",").indexOf("memory") < 0) return
          var root = unescape(m[3]), group = g.slice(2).join(":"), rel
          if (group === root) rel = ""
          else if (root === "/") rel = group
          else if (group.indexOf(root + "/") === 0) rel = group.substring(root.length)
          else return
          var base = "/proc/" + pid + "/root" + unescape(m[4]) + rel
          result.version = v2 ? 2 : 1; result.path = base
          var files = v2 ? ["memory.max", "memory.current", "memory.peak", "memory.events", "memory.stat", "cpu.max", "cpu.stat", "cpu.pressure", "memory.pressure"] : ["memory.limit_in_bytes", "memory.usage_in_bytes", "memory.max_usage_in_bytes", "memory.failcnt", "memory.stat"]
          files.forEach(f => { if (io.fileExists(base + "/" + f)) result[f] = io.readFileString(base + "/" + f).trim() })
        })
      })
      if (isUnDef(result.version)) throw new Error("Memory cgroup mount not resolved")
      return result
    })
    if (target !== "self") section("hsperf", "HotSpot perfdata", function() {
      var entries = ow.java.getLocalJavaPIDs()
      var found = entries.filter(e => String(e.pid) === pid)
      if (!found.length) throw new Error("Target perfdata unavailable")
      return ow.java.parseHSPerf(found[0].path, true, { strict: true })
    })
  }
  return r
}

/**
 * <odoc format="markdown">
 * <key>ow.java.classHistogram(target, options) : Map</key>
 * Captures a histogram. Defaults to live objects and may trigger GC/pause; `live:false` includes unreachable objects.
 * </odoc>
 */
OpenWrap.java.prototype.classHistogram = function(target, options) {
  var o = options || {}, raw = this.jcmd(target, "GC.class_histogram" + (o.live === false ? " -all" : ""), o), rows = []
  raw.split("\n").forEach(line => { var m = line.match(/^\s*(\d+):\s+(\d+)\s+(\d+)\s+(.+)$/); if (m) rows.push({ rank: Number(m[1]), count: Number(m[2]), bytes: Number(m[3]), className: m[4] }) })
  return { target: target, live: o.live !== false, raw: raw, histogram: rows }
}

/**
 * <odoc format="markdown">
 * <key>ow.java.threadDump(target, options) : String</key>
 * Returns a platform-thread dump. `file` requests a virtual-thread-capable JSON file on supporting JVMs.
 * </odoc>
 */
OpenWrap.java.prototype.threadDump = function(target, options) {
  var o = options || {}
  if (isDef(o.file)) return this.jcmd(target, "Thread.dump_to_file -format=json " + this.__diagQuote(o.file), o)
  if (target === "self") {
    var threads = java.lang.management.ManagementFactory.getThreadMXBean().dumpAllThreads(true, true), out = []
    for (var i = 0; i < threads.length; i++) {
      var t = threads[i]
      out.push('"' + t.getThreadName() + '" id=' + t.getThreadId() + ' ' + t.getThreadState())
      var stack = t.getStackTrace()
      for (var j = 0; j < stack.length; j++) out.push("    at " + stack[j])
      if (t.getLockInfo() !== null) out.push("    waiting on " + t.getLockInfo())
      var locks = t.getLockedSynchronizers()
      for (var j = 0; j < locks.length; j++) out.push("    owns " + locks[j])
      var monitors = t.getLockedMonitors()
      for (var j = 0; j < monitors.length; j++) out.push("    monitor " + monitors[j])
      out.push("")
    }
    return out.join("\n")
  }
  return this.jcmd(target, "Thread.print -l", o)
}
OpenWrap.java.prototype.__diagQuote = function(s) {
  if (!isString(s) || /[\u0000\r\n"\\]/.test(s)) throw new Error("Invalid diagnostic file path")
  return '"' + s + '"'
}

/**
 * <odoc format="markdown">
 * <key>ow.java.heapDump(target, file, options) : Map</key>
 * Explicitly writes a heap dump in the target filesystem. Defaults to live objects; may pause and collect.
 * `live:false` includes unreachable objects. `gzip` requests target-supported compression.
 * Existing files are never overwritten. Use an absolute unique path.
 * </odoc>
 */
OpenWrap.java.prototype.heapDump = function(target, file, options) {
  target = this.__diagTarget(target)
  var o = options || {}, quoted = this.__diagQuote(file)
  if (!new java.io.File(file).isAbsolute()) throw new Error("Heap dump path must be absolute")
  if (target === "self" && !o.gzip) {
    var server = java.lang.management.ManagementFactory.getPlatformMBeanServer()
    server.invoke(new javax.management.ObjectName("com.sun.management:type=HotSpotDiagnostic"), "dumpHeap", [file, java.lang.Boolean.valueOf(o.live !== false)], ["java.lang.String", "boolean"])
    return { target: target, file: file, live: o.live !== false }
  }
  var help = this.jcmd(target, "help GC.heap_dump", o)
  if (o.gzip && help.indexOf("-gz") < 0) throw new Error("Target does not support compressed heap dumps")
  return { target: target, file: file, live: o.live !== false, raw: this.jcmd(target, "GC.heap_dump " + (o.live === false ? "-all " : "") + (o.gzip ? "-gz=1 " : "") + quoted, o) }
}

/**
 * <odoc format="markdown">
 * <key>ow.java.nativeMemory(target, options) : Map</key>
 * Returns a native-memory summary. NMT generally needs startup enablement; this method does not enable it.
 * </odoc>
 */
OpenWrap.java.prototype.nativeMemory = function(target, options) {
  var raw = this.jcmd(target, "VM.native_memory summary", options)
  return { target: target, enabled: !/not enabled/i.test(raw), raw: raw }
}

/**
 * <odoc format="markdown">
 * <key>ow.java.diagnosticResult(target, command, options) : Map</key>
 * Collects diagnostic text with timing and an explicit uncertain outcome on failure.
 * Does not retry. A timeout never guarantees cancellation in the target JVM.
 * </odoc>
 */
OpenWrap.java.prototype.diagnosticResult = function(target, command, options) {
  var start = now(), r = {target:String(target), command:command, timestamp:new Date().toISOString(), status:"error"}
  try { r.text = this.jcmd(target, command, options); r.status = "ok" }
  catch(e) { r.error = String(e); r.outcome = "unknown" }
  r.durationMs = now() - start
  return r
}

/**
 * <odoc format="markdown">
 * <key>ow.java.__diagNamespaceCommand(target, command, options) : String</key>
 * Explicit nsenter transport. nsenterHelper is an argument array naming an already installed
 * modern OpenAF launcher and java-diagnostic-helper.js inside the target mount namespace.
 * Uses existing caller privileges and target UID/GID. Never retries submitted commands.
 * </odoc>
 */
OpenWrap.java.prototype.__diagNamespaceCommand = function(target, command, options) {
  if (target === "self" || String(java.lang.System.getProperty("os.name")) !== "Linux") throw new Error("nsenter requires an external Linux PID")
  var o = options || {}, helper = o.nsenterHelper
  if (!isArray(helper) || !helper.length || helper.some(v => !isString(v) || /[\u0000\r\n]/.test(v))) throw new Error("nsenterHelper argument array is required")
  var root = "/proc/" + target, status = io.readFileString(root + "/status"), identity = io.readFileString(root + "/stat")
  var ns = status.match(/^NSpid:\s+(.+)$/m), uid = status.match(/^Uid:\s+(\d+)/m), gid = status.match(/^Gid:\s+(\d+)/m)
  if (!ns || !uid || !gid) throw new Error("Cannot resolve target namespace identity")
  var pid = ns[1].trim().split(/\s+/).pop(), timeout = Number(o.timeoutMs || 30000), limit = Number(o.maxOutputBytes || 16777216)
  if (!isFinite(timeout) || timeout <= 0 || !isFinite(limit) || limit <= 0) throw new Error("Invalid diagnostic limits")
  var executable = o.nsenterPath || "/usr/bin/nsenter"
  if (!new java.io.File(executable).isAbsolute()) throw new Error("nsenterPath must be absolute")
  var args = [executable, "--target", String(target), "--mount", "--pid", "--setuid", uid[1], "--setgid", gid[1], "--"].concat(helper)
  var output = io.createTempFile("java-diag-", ".out"), error = io.createTempFile("java-diag-", ".err"), process
  try {
    var commandArgs = new java.util.ArrayList()
    args.forEach(v => commandArgs.add(new java.lang.String(String(v))))
    var builder = new java.lang.ProcessBuilder(commandArgs)
    builder.redirectOutput(new java.io.File(output)); builder.redirectError(new java.io.File(error))
    builder.environment().put("OPENAF_DIAGNOSTIC_REQUEST", stringify({target:pid,command:command,options:{transport:"auto",timeoutMs:timeout,maxOutputBytes:limit,initialize:o.initialize,tmpDir:o.tmpDir}}))
    if (io.readFileString(root + "/stat").replace(/^.*\) /, "").split(" ")[19] !== identity.replace(/^.*\) /, "").split(" ")[19]) throw new Error("Target identity changed")
    process = builder.start()
    var deadline = now() + timeout
    while (process.isAlive()) {
      if (now() >= deadline || new java.io.File(output).length() + new java.io.File(error).length() > limit) {
        process.destroyForcibly()
        throw new Error("Namespace helper deadline/output limit exceeded; target outcome unknown")
      }
      sleep(20, true)
    }
    if (new java.io.File(output).length() + new java.io.File(error).length() > limit) throw new Error("Namespace helper output limit exceeded")
    if (process.exitValue() !== 0) throw new Error("Namespace helper failed: " + io.readFileString(error).substring(0, 4096))
    var result = jsonParse(io.readFileString(output))
    if (result.status !== "ok") throw new Error("Namespace diagnostic failed: " + result.error)
    return result.text
  } finally {
    if (process && process.isAlive()) process.destroyForcibly()
    io.rm(output); io.rm(error)
  }
}

// Bound Attach API waits in a child JVM. Killing the child cannot cancel target execution.
OpenWrap.java.prototype.__diagWorker = function(target, command, options) {
  var o = options || {}, timeout = Number(o.timeoutMs || 30000), limit = Number(o.maxOutputBytes || 16777216)
  if (!isFinite(timeout) || timeout <= 0 || !isFinite(limit) || limit <= 0) throw new Error("Invalid diagnostic limits")
  var output = io.createTempFile("java-worker-", ".out"), error = io.createTempFile("java-worker-", ".err"), child
  var childOptions = Object.assign({}, o); childOptions.isolated = false
  var script = 'ow.loadJava(); var r=jsonParse(getEnv("OPENAF_DIAGNOSTIC_REQUEST")); try { print(stringify({status:"ok",text:ow.java.jcmd(r.target,r.command,r.options)})) } catch(e) { print(stringify({status:"error",error:String(e)})) }'
  var executable = String(java.lang.System.getProperty("java.home")) + "/bin/java"
  var args = [executable]
  if (Number(String(java.lang.System.getProperty("java.specification.version")).split(".")[0]) >= 9) args.push("--add-exports=jdk.attach/sun.tools.attach=ALL-UNNAMED")
  args = args.concat(["-jar", getOpenAFPath() + "/openaf.jar", "-c", script])
  if (isArray(o.workerCommand)) args = o.workerCommand.concat(["-c", script])
  try {
    var commandArgs = new java.util.ArrayList()
    args.forEach(v => commandArgs.add(new java.lang.String(String(v))))
    var builder = new java.lang.ProcessBuilder(commandArgs)
    builder.redirectOutput(new java.io.File(output)); builder.redirectError(new java.io.File(error))
    builder.environment().put("OPENAF_DIAGNOSTIC_REQUEST", stringify({target:String(target),command:command,options:childOptions}))
    child = builder.start()
    var deadline = now() + timeout
    while (child.isAlive()) {
      if (now() >= deadline || new java.io.File(output).length() + new java.io.File(error).length() > limit) {
        child.destroyForcibly()
        throw new Error("Diagnostic worker deadline/output limit exceeded; target operation may continue")
      }
      sleep(20, true)
    }
    if (new java.io.File(output).length() + new java.io.File(error).length() > limit) throw new Error("Diagnostic worker output limit exceeded")
    if (child.exitValue() !== 0) throw new Error("Diagnostic worker failed: " + io.readFileString(error).substring(0,4096))
    var result = jsonParse(io.readFileString(output))
    if (result.status !== "ok") throw new Error(result.error)
    return result.text
  } finally {
    if (child && child.isAlive()) child.destroyForcibly()
    io.rm(output); io.rm(error)
  }
}

// Validate graph query options before crossing the Java API boundary.
OpenWrap.java.prototype.__hprofLimit = function(value, fallback, max, name) {
  var n = isUnDef(value) ? fallback : Number(value)
  if (!isFinite(n) || n < 1 || n > max || Math.floor(n) !== n) throw new Error("Invalid " + name)
  return n
}

/**
 * <odoc format="markdown">
 * <key>ow.java.hprofIndex(file, directory, options) : Map</key>
 * Builds a new disk-backed H2 object/reference index and a decompressed heap copy. Refuses an existing directory.
 * Options: `maxDumpBytes` (1 TiB), `maxMetadata` (1000000), `maxMetadataBytes` (256 MiB).
 * An interrupted build remains incomplete and cannot be queried. Indexes contain the heap's sensitive data.
 * </odoc>
 */
OpenWrap.java.prototype.hprofIndex = function(file, directory, options) {
  var o = options || {}
  return this.__diagMap(Packages.openaf.HPROFIndex.build(String(file), String(directory),
    this.__hprofLimit(o.maxDumpBytes, 1099511627776, 9007199254740991, "maxDumpBytes"),
    this.__hprofLimit(o.maxMetadata, 1000000, 2147483647, "maxMetadata"),
    this.__hprofLimit(o.maxMetadataBytes, 268435456, 9007199254740991, "maxMetadataBytes")))
}

// Close database and heap handles even when a query or conversion fails.
OpenWrap.java.prototype.__hprofQuery = function(directory, fn) {
  var index = new Packages.openaf.HPROFIndex(String(directory))
  try { return this.__diagMap(fn(index)) } finally { index.close() }
}

/**
 * <odoc format="markdown">
 * <key>ow.java.hprofObject(directory, objectId, options) : Map</key>
 * Inspects an indexed object, its declared fields and a bounded array/String sample.
 * Options: `arrayOffset` (0), `arrayLimit` (32, max 100000), `stringLimit` (4096, max 1000000),
 * `utf16ByteOrder` (`little` or `big`, only needed when StringUTF16 byte order is absent in the dump).
 * </odoc>
 */
OpenWrap.java.prototype.hprofObject = function(directory, objectId, options) {
  var o = options || {}, offset = isUnDef(o.arrayOffset) ? 0 : Number(o.arrayOffset), self = this
  if (!isFinite(offset) || offset < 0 || Math.floor(offset) !== offset || offset > 9007199254740991) throw new Error("Invalid arrayOffset")
  return this.__hprofQuery(directory, function(index) {
    return index.object(String(objectId), offset, self.__hprofLimit(o.arrayLimit, 32, 100000, "arrayLimit"),
      self.__hprofLimit(o.stringLimit, 4096, 1000000, "stringLimit"), isUnDef(o.utf16ByteOrder) ? null : String(o.utf16ByteOrder))
  })
}

/**
 * <odoc format="markdown">
 * <key>ow.java.hprofFind(directory, options) : Map</key>
 * Searches indexed objects with pagination. Options: exact `className`, `stringContains`, `afterId`,
 * `limit` (50, max 10000), `maxScanned` (100000), `stringLimit` (4096), `utf16ByteOrder`.
 * String matching examines a bounded prefix. Partial/undecodable strings are reported separately.
 * </odoc>
 */
OpenWrap.java.prototype.hprofFind = function(directory, options) {
  var o = options || {}, self = this
  return this.__hprofQuery(directory, function(index) {
    return index.find(isUnDef(o.className) ? null : String(o.className), isUnDef(o.stringContains) ? null : String(o.stringContains),
      isUnDef(o.afterId) ? null : String(o.afterId), self.__hprofLimit(o.limit, 50, 10000, "limit"),
      self.__hprofLimit(o.maxScanned, 100000, 10000000, "maxScanned"), self.__hprofLimit(o.stringLimit, 4096, 1000000, "stringLimit"),
      isUnDef(o.utf16ByteOrder) ? null : String(o.utf16ByteOrder))
  })
}

/**
 * <odoc format="markdown">
 * <key>ow.java.hprofReferences(directory, objectId, options) : Map</key>
 * Lists references with `direction` (`incoming`, default, or `outgoing`), `offset` (0), `limit` (50)
 * and `includeWeak` (false). Weak, soft and phantom Reference.referent edges are excluded by default.
 * </odoc>
 */
OpenWrap.java.prototype.hprofReferences = function(directory, objectId, options) {
  var o = options || {}, direction = o.direction || "incoming", offset = isUnDef(o.offset) ? 0 : Number(o.offset), self = this
  if (["incoming", "outgoing"].indexOf(direction) < 0) throw new Error("Invalid reference direction")
  if (!isFinite(offset) || offset < 0 || Math.floor(offset) !== offset || offset > 9007199254740991) throw new Error("Invalid offset")
  return this.__hprofQuery(directory, function(index) {
    return index.references(String(objectId), direction === "incoming", offset, self.__hprofLimit(o.limit, 50, 10000, "limit"), o.includeWeak === true)
  })
}

/**
 * <odoc format="markdown">
 * <key>ow.java.hprofPath(directory, objectId, options) : Map</key>
 * Finds one shortest path from an HPROF GC root using a disk-backed reverse BFS. Excludes Reference.referent
 * by default. Options: `maxDepth` (64), `maxVisited` (100000), `maxEdges` (1000000), `timeoutMs` (30000),
 * `includeWeak` (false). Returns `found`, `path`, `truncated` and `limitReached`; no retained-size/dominator claim.
 * </odoc>
 */
OpenWrap.java.prototype.hprofPath = function(directory, objectId, options) {
  var o = options || {}, self = this
  return this.__hprofQuery(directory, function(index) {
    return index.path(String(objectId), self.__hprofLimit(o.maxDepth, 64, 10000, "maxDepth"),
      self.__hprofLimit(o.maxVisited, 100000, 10000000, "maxVisited"), self.__hprofLimit(o.maxEdges, 1000000, 9007199254740991, "maxEdges"),
      self.__hprofLimit(o.timeoutMs, 30000, 86400000, "timeoutMs"), o.includeWeak === true)
  })
}

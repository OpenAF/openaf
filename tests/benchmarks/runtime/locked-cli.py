"""Install two real archives offline, concurrently, in an isolated runtime."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZipFile

with tempfile.TemporaryDirectory() as work:
    root = Path(work)
    home = root / "home"
    home.mkdir()
    runtime = root / "runtime"
    runtime.mkdir()
    jar = shutil.copy2(sys.argv[1], runtime / "openaf.jar")
    env = {**os.environ, "OAF_HOME": str(home), "OAF_OPACKS": str(root)}
    (home / ".openaf_profile").write_text("noHomeComms = true\n__opackCentral = []\n")

    def start(command):
        return subprocess.Popen(["java", "-XX:TieredStopAtLevel=1", f"-Duser.home={home}",
                                 "-jar", jar, "--opack", "-e", command],
                                cwd=root, env=env, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)

    def check(process, success=True):
        output = process.communicate(timeout=180)[0]
        assert (process.returncode == 0) == success, output

    sources = {}
    for name, deps in [("Leaf", {}), ("Tree", {"Leaf": ">=1"})]:
        sources[name] = name + ".opack"
        body = name.encode()
        manifest = {"name": name, "version": "1", "dependencies": deps, "scripts": {},
                    "files": [".package.json", "value"],
                    "filesHash": {"value": hashlib.sha256(body).hexdigest()}}
        with ZipFile(root / sources[name], "w") as archive:
            archive.writestr(".package.json", json.dumps(manifest))
            archive.writestr("value", body)

    (root / "opack.sources.json").write_text(json.dumps({"root": "Tree", "sources": sources}))
    check(start("lock"))
    lock = json.loads((root / "opack.lock.json").read_text())
    assert [p["name"] for p in lock["packages"]] == ["Leaf", "Tree"]
    for path in sources.values():
        (root / path).unlink()
    for process in [start("frozen -offline"), start("frozen -offline")]:
        check(process)
    for name in sources:
        assert (runtime / name / "value").read_text() == name
    digest = lock["packages"][0]["sha256"]
    next(home.rglob(digest)).write_bytes(b"corrupt")
    check(start("verify-lock -offline"), False)
    print("locked CLI checks passed")

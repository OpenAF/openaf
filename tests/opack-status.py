"""Verify CLI and oPack() batch results against an isolated, rebuilt OpenAF JAR."""

import argparse
import hashlib
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import tempfile
from zipfile import ZipFile


def exercise(jar, root):
    runtime, home, catalog = (root / name for name in ("runtime", "home", "catalog"))
    for directory in (runtime, home, catalog):
        directory.mkdir()
    jar = shutil.copy2(jar, runtime / "openaf.jar")
    (home / ".openaf_profile").write_text("noHomeComms = true\n__opackCentral = []\n")
    env = {**os.environ, "OAF_HOME": str(home), "OAF_OPACKS": str(catalog),
           "OAF_FLAGS": '{"ANSICOLOR_ASK":false}'}
    manifests = {}

    def package(name, version, *, fails=False, dependencies=None, jars=()):
        archive = catalog / (name + ".opack")
        payload = f'print("{name} version {version}")'.encode()
        manifest = {
            "name": name, "version": version,
            "repository": {"type": "path", "path": str(archive)},
            "dependencies": dependencies or {}, "main": "main.js",
            "scripts": {"postinstall": 'throw new Error("hook failed")'} if fails else {},
            "files": [".package.json", "main.js"],
            "filesHash": {"main.js": hashlib.sha256(payload).hexdigest()},
        }
        for jar_name in jars:
            manifest["files"].append(jar_name)
            manifest["filesHash"][jar_name] = hashlib.sha256(jar_name.encode()).hexdigest()
        with ZipFile(archive, "w") as out:
            for jar_name in jars:
                out.writestr(jar_name, jar_name)
            out.writestr(".package.json", json.dumps(manifest))
            out.writestr("main.js", payload)
        manifests[name] = manifest
        with ZipFile(catalog / "opack.db", "w") as out:
            out.writestr("packages.json", json.dumps(manifests))

    def java(args, status=0):
        result = subprocess.run(
            ["java", f"-Duser.home={home}", "--enable-native-access=ALL-UNNAMED",
             "-jar", jar, *args], cwd=root, env=env, stdin=subprocess.DEVNULL,
            capture_output=True, text=True, timeout=60,
        )
        output = result.stdout + result.stderr
        assert result.returncode == status, (args, status, result.returncode, output)
        return output

    def cli(command, status=0, *, reason=None, **counts):
        output = java(["--opack", "-e", command], status)
        if counts:
            summaries = re.findall(r"\(((?:\w+: \d+(?:, )?)+)\)", output)
            assert summaries, (command, output)
            summary = dict(re.findall(r"(\w+): (\d+)", summaries[-1]))
            assert all(summary.get(k) == str(v) for k, v in counts.items()), (command, output)
        if reason:
            assert reason in output, (command, output)
        return output

    def installed(*versions):
        for name, version in zip(("FixtureA", "FixtureB", "FixtureC"), versions):
            path = runtime / name
            assert json.loads((path / ".package.json").read_text())["version"] == version
            assert (path / "main.js").read_text() == f'print("{name} version {version}")'

    # Missing arguments and empty update-all have distinct outcomes.
    help_text = cli("help")
    assert "Exit status is 0" in help_text and "verb, stats and failures" in help_text
    for verb in ("install", "update", "erase"):
        cli(verb, 1, reason="package argument", failed=1)
        output = cli(verb + " -cred example:private-marker", 1, reason="package argument", failed=1)
        assert "private-marker" not in output
    cli("update -all", updated=0, notNeeded=0, failed=0)

    # Protected packages and package exceptions must preserve successes on either side.
    for name in ("FixtureA", "FixtureB", "FixtureC"):
        package(name, "1")
    cli("update OpenAF", 1, updated=0, failed=1)
    cli("update FixtureA", 1, updated=0, failed=1, reason="not installed")
    cli("install OpenAF FixtureA", 1, installed=1, failed=1)
    cli("install FixtureA FixtureB FixtureC", installed=2, notNeeded=1, failed=0)
    installed("1", "1", "1")
    cli("update FixtureA", updated=0, notNeeded=1, failed=0)
    for name in ("FixtureA", "FixtureB", "FixtureC"):
        package(name, "2", fails=(name == "FixtureB"))
    cli("update FixtureA FixtureB FixtureC", 1, updated=2, failed=1, reason="postinstall")
    installed("2", "1", "2")
    assert "FixtureB version 1" in cli("exec FixtureB")

    # The catalog orders prerequisites first, even with an external OpenAF dependency.
    package("FixtureA", "3")
    package("FixtureC", "3", dependencies={"fixtureb": ">=2", "OpenAF": ">=1"})
    cli("update FixtureA FixtureC FixtureB", 1, updated=1, failed=2,
        reason="Unmet dependency on 'fixtureb', version >=2")
    installed("3", "1", "2")

    # Inspect the actual JS Error and issue another command in the same interpreter.
    script = root / "caller.js"
    script.write_text("""
function assert(ok, message) { if (!ok) throw new Error(message) }
function failure(command) {
  try { oPack(command) } catch (e) {
    assert(e instanceof Error && e.verb == command.split(" ")[0], "Unexpected error: " + e)
    assert(e.message && e.stats.failed == e.failures.length, "Missing batch results")
    return e
  }
  throw new Error("Expected failure for " + command)
}
try {
  var originalRepo = __opackCentral
  var mixed = failure("update FixtureA FixtureB FixtureC -cred example:private-marker")
  assert(mixed.stats.notNeeded == 1 && mixed.stats.updated == 0 && mixed.stats.failed == 2, "Wrong counters")
  assert(mixed.failures[0].package == "FixtureB" && /postinstall/.test(mixed.failures[0].reason), "Missing hook error")
  assert(mixed.failures[1].package == "FixtureC" && /fixtureb/.test(mixed.failures[1].reason), "Missing dependency")
  assert(!/private-marker/.test(stringify(mixed.failures) + mixed.message), "Credentials in error")
  var url = failure("install http://fixture-user:private-marker@127.0.0.1/test.opack?token=query-marker")
  assert(!/fixture-user|private-marker|query-marker/.test(stringify(url.failures) + url.message), "Credentials in URL error")
  for (let verb of ["install", "update", "erase"]) {
    var missing = failure(verb)
    assert(missing.failures[0].package === null && missing.failures[0].reason, "Missing argument fields")
  }
  assert(isUnDef(__opackParams) && isUnDef(global.__remotePass) && __opackCentral === originalRepo, "Command state leaked")
  assert(oPack("install FixtureA") === undefined, "Expected undefined on success")
  print("Batch caller passed")
} catch (e) { printErr(String(e)); exit(1) }
""")
    output = java(["-f", str(script)])
    assert "Batch caller passed" in output and "private-marker" not in output and "query-marker" not in output, output

    # An unavailable prompt and a failed automatic dependency both skip the parent.
    package("Parent", "1", dependencies={"FixtureB": ">=2"})
    cli("install Parent", 1, failed=1, reason="Could not request dependency installation")
    cli("install Parent -deps", 1, failed=2, reason="Unmet dependency")
    assert not (runtime / "Parent" / ".package.json").exists()
    package("CycleA", "1", dependencies={"CycleB": ">=1"})
    package("CycleB", "1", dependencies={"CycleA": ">=1"})
    cli("install CycleA -deps", 1, failed=2, reason="Circular dependency")
    cli("erase FixtureA OpenAF FixtureC", 1, erased=2, failed=1)
    assert not (runtime / "FixtureA").exists() and not (runtime / "FixtureC").exists()
    cli("erase FixtureB", erased=1, failed=0)
    cli("erase FixtureB", 1, erased=0, failed=1)
    cli("update -all", updated=0, failed=0)
    # Exercise the actual on-disk database, including two aliases and a separate installation.
    def registrations():
        with ZipFile(runtime / ".opack.db") as db:
            return json.loads(db.read("packages.json"))

    def write_registrations(entries):
        with ZipFile(runtime / ".opack.db", "w") as db:
            db.writestr("packages.json", json.dumps(entries))

    target = runtime / "Cleanup"
    other = root / "second"
    old = ("lib/tool-1.jar", "lib/retired/unused.jar")
    package("Cleanup", "1", jars=old)
    cli("install Cleanup", installed=1)
    other.mkdir()
    (other / "lib").mkdir()
    (other / old[0]).write_text("private")
    cli(f"install Cleanup -justcopy -d {other}", installed=1)
    assert str(other) not in registrations()
    entries = registrations()
    key = "$DIR/Cleanup"
    entries[str(target)] = dict(entries[key], version="0", files=["private.jar"])
    write_registrations(entries)

    # A changed disk description cannot claim additional files or hide removed dependencies.
    keep = ["private.jar", "lib/tool-0.jar", "lib/data/nested/user.ini",
            ".openaf_precompiled/keep.jar", "lib/retired/data/nested/user.ini"]
    for path in keep:
        (target / path).parent.mkdir(parents=True, exist_ok=True)
        (target / path).write_text("keep")
    (target / ".package.json").write_text(json.dumps(dict(entries[key], files=keep)))
    package("Cleanup", "2", jars=["lib/tool-2.jar"])
    cli("update Cleanup -erasefolder", updated=1, failed=0)
    assert all(not (target / path).exists() for path in old)
    assert all((target / path).read_text() == "keep" for path in keep)
    assert (target / "lib/tool-2.jar").exists()
    assert str(target) not in registrations() and registrations()[key]["version"] == "2"

    # Copy-only and fresh destinations cannot inherit the first installation's removal list.
    (other / "lib/tool-2.jar").write_text("private")
    package("Cleanup", "3", jars=["lib/tool-3.jar"])
    cli(f"install Cleanup -justcopy -d {target}", installed=1)
    assert (target / "lib/tool-2.jar").exists() and registrations()[key]["version"] == "2"
    cli(f"install Cleanup -force -d {other}", installed=1)
    assert (other / "lib/tool-2.jar").read_text() == "private"
    cli("update -all -noerase", updated=1, notNeeded=1, erasedToUpdate=0, failed=0)
    assert not (target / "lib/tool-2.jar").exists()
    assert (other / "lib/tool-2.jar").read_text() == "private"
    package("Cleanup", "4", jars=["lib/tool-4.jar"])
    cli("update -all", updated=2, failed=0)
    for folder in (target, other):
        assert (folder / "lib/tool-4.jar").exists() and not (folder / "lib/tool-3.jar").exists()

    # Missing ownership metadata and redirecting links fail before any deletion.
    entries = registrations()
    broken = dict(entries[key])
    del broken["files"]
    write_registrations({key: broken})
    cli("update Cleanup -force", 1, failed=1, reason="Invalid registered file list")
    assert (target / "lib/tool-4.jar").exists()
    write_registrations(entries)
    link = target / "lib/tool-4.jar"
    link.unlink()
    link.symlink_to(target / "private.jar")
    cli(f"erase {target}", 1, failed=1)
    assert (target / "private.jar").read_text() == "keep" and link.is_symlink()
    link.unlink()

    # Uninstall removes stale aliases without touching nested leftovers or another target.
    entries[str(target)] = dict(entries[key], version="0", files=keep)
    write_registrations(entries)
    cli(f"erase {target}", erased=1, failed=0)
    assert key not in registrations() and str(target) not in registrations()
    assert all((target / path).read_text() == "keep" for path in keep)
    cli("erase Cleanup", erased=1, failed=0)
    assert (other / "lib/tool-2.jar").read_text() == "private"
    cli("update -all", updated=0, failed=0)
    print("oPack shell statuses, batch results, dependency checks and rollback PASS")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("jar", type=Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="openaf-opack-status-") as directory:
        exercise(args.jar.resolve(), Path(directory).resolve())

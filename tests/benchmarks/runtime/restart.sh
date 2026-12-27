#!/bin/sh
# Run from the checkout root. Terminate only the child JVM after writing its marker.
set -eu
dir=$(mktemp -d)
export OAF_DURABLE_TEST_DIR="$dir"
cat > "$dir/check.js" <<'JS'
ow.loadOJob()
var dir = String(java.lang.System.getenv("OAF_DURABLE_TEST_DIR"))
var workflow = {jobs:[
  {name:"once",exec:"if (io.fileExists(args.dir+'/once')) throw 'duplicate'; io.writeFileString(args.dir+'/once','ok')"},
  {name:"again",deps:["once"],exec:"if (args.attempt == 1) { io.writeFileString(args.dir+'/key',args.idempotencyKey); java.lang.Runtime.getRuntime().halt(42) } if (args.idempotencyKey != io.readFileString(args.dir+'/key')) throw 'changed key'",
    typeArgs:{durable:{idempotent:true,interrupted:"retry"}}}
],todo:["again"]}
var result = ow.oJob.runDurable(workflow,{file:dir+"/jobs.db",id:"restart",leaseMs:200,
  args:{dir:dir},resume:io.fileExists(dir+"/key")})
if (result.completed != 2 || result.reused != 1) throw "recovery failed"
print("restart passed")
JS
status=0
java -jar openaf.jar -f "$dir/check.js" || status=$?
test "$status" -eq 42
sleep 1
java -jar openaf.jar -f "$dir/check.js" | grep 'restart passed'

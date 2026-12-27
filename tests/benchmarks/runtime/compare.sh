#!/bin/sh
# Use two disposable runtime directories containing openaf.jar and matching js/.
set -eu
bench=$(cd "$(dirname "$0")" && pwd)
original=$(cd "$1" && pwd)
candidate=$(cd "$2" && pwd)
mkdir -p "$3"
out=$(cd "$3" && pwd)
run_case() {
  name=$1
  limit=$2
  for variant in original candidate; do
    if test "$variant" = original; then cd "$original"; else cd "$candidate"; fi
    log="$out/$name-$variant"
    java -Xmx2g "-DmaxN=$limit" -jar openaf.jar -f "$bench/$name.js" >"$log" 2>&1
    grep '^{"' "$log" > "$log.jsonl"
    if grep -q '^│' "$log"; then tail -20 "$log"; exit 1; fi
  done
}
run_case ai 0
run_case pack 0
run_case parallel 100000
run_case channel 10000
run_case jobs 0

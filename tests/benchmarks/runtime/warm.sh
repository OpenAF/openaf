#!/bin/sh
# Separate cold-JIT variability from repeated queue delivery.
set -eu
bench=$(cd "$(dirname "$0")" && pwd)
original=$(cd "$1" && pwd)
candidate=$(cd "$2" && pwd)
mkdir -p "$3"
out=$(cd "$3" && pwd)
for variant in candidate original; do
  if test "$variant" = original; then cd "$original"; else cd "$candidate"; fi
  log="$out/warm-channel-$variant"
  java -Xmx2g -DmaxN=1000 -Dwarmup=5 -Druns=10 -jar openaf.jar -f "$bench/channel.js" >"$log" 2>&1
  grep '^{"' "$log" > "$log.jsonl"
  test "$(wc -l < "$log.jsonl")" -eq 30
done

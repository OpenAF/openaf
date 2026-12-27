#!/bin/sh
# Alternate JVM launch order for small default-path comparisons.
set -eu
bench=$(cd "$(dirname "$0")" && pwd)
original=$(cd "$1" && pwd)
candidate=$(cd "$2" && pwd)
mkdir -p "$3"
out=$(cd "$3" && pwd)
for order in 'candidate original' 'original candidate' 'candidate original'; do
  for variant in $order; do
    if test "$variant" = original; then cd "$original"; else cd "$candidate"; fi
    for name in channel pack; do
      log="$out/short-$name-$variant"
      java -Xmx2g -Dlegacy=true -DmaxN=1000 -jar openaf.jar -f "$bench/$name.js" >"$log" 2>&1
      grep '^{"' "$log" >> "$log.jsonl"
      if grep -q '^│' "$log"; then tail -20 "$log"; exit 1; fi
    done
  done
done

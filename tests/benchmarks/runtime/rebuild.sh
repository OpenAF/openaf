#!/bin/sh
# Run in a disposable, already built checkout. Update only the listed JS modules.
set -eu
work=$(mktemp -d)
for module in "$@"; do
  name=$(printf '%s' "$module" | tr . _)
  mkdir -p "$work/js"
  java -jar compiler.jar --language_out ECMASCRIPT_2019 --env CUSTOM --strict_mode_input false --rewrite_polyfills false --js "js/$module" --js_output_file "$work/js/$module"
  java -classpath bin:lib/js.jar openaf.CompileJS2Java "$name" "$work/js/$module" "$work"
  zip -q -d openaf.jar "${name}*.class" "js/$module"
done
target="$PWD/openaf.jar"
(cd "$work" && zip -qr "$target" .)

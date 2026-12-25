#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
test -s openaf.jar
work=$(mktemp -d)
backend="oaf-dpop-$$"
edge="$backend-edge"
cleanup() {
  if [ "$?" != 0 ]; then
    docker logs "$backend" || true
    docker logs "$edge" || true
  fi
  docker rm -f "$edge" "$backend" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

# Share only loopback, without publishing any ports.
mkdir "$work/tls" "$work/data"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=public.test \
  -addext subjectAltName=DNS:public.test -keyout "$work/tls/key.pem" -out "$work/tls/cert.pem" 2>/dev/null
docker run -d --name "$backend" --network none -v "$PWD/openaf.jar:/openaf.jar:ro" \
  -v "$PWD/tests:/tests:ro" -w /tests -v "$work/data:/work" -v "$work/tls/cert.pem:/cert.pem:ro" \
  -e OPENAF_REQUIRE_MLDSA=true \
  eclipse-temurin:25-jre-alpine@sha256:3c0a9084927a221ccd1d007fcaf614465672c0af37aaa834c5184483afe56d61 java -jar /openaf.jar -f mldsa-proxy/backend.js >/dev/null

wait_for_file() {
  for attempt in {1..300}; do
    if [ -f "$work/data/$1" ]; then return; fi
    sleep 0.1
  done
  echo "Timed out waiting for $1" >&2
  exit 1
}

# Check the negotiated protocol and the replica that actually decided the request.
request() {
  local name=$1 replica=$2 code=$3 expected=nwu
  if [ "$replica" = b ]; then expected=nwu2; fi
  docker run --rm --network "container:$backend" -v "$work/data:/work:ro" -v "$work/tls/cert.pem:/cert.pem:ro" \
    curlimages/curl:8.10.1@sha256:d9b4541e214bcd85196d6e92e2753ac6d0ea699f0af5741f8c6cccbfcf00ef4b -sS --max-time 8 --retry 4 --retry-connrefused --retry-delay 1 \
    --cacert /cert.pem --resolve public.test:8443:127.0.0.1 "--http$version" \
    -H "@/work/$name$i" -H "X-Test-Replica: $replica" -D - -o /dev/null \
    https://public.test:8443/reports | tr -d '\r' > "$work/response"
  grep -q "^HTTP/$version $code" "$work/response"
  if [ "$code" != 400 ]; then grep -iq "^x-replica: $expected$" "$work/response"; fi
}

i=0
for proxy in nginx envoy; do
  args=(--name "$edge" --network "container:$backend" -v "$work/tls:/tls:ro")
  if [ "$proxy" = nginx ]; then
    docker run -d "${args[@]}" -v "$PWD/tests/mldsa-proxy/nginx.conf:/etc/nginx/nginx.conf:ro" nginx:stable-alpine@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3 >/dev/null
  else
    docker run -d "${args[@]}" --user 0:0 --entrypoint envoy -v "$PWD/tests/mldsa-proxy/envoy.yaml:/config.yaml:ro" \
      envoyproxy/envoy:v1.36.4@sha256:08acc53db6f4ac46e77e36b203c5254b4a2549869314bb54cf97aab81baa4566 -c /config.yaml --concurrency 1 --log-level warning >/dev/null
  fi
  for version in 1.1 2; do
    wait_for_file "start$i"
    request challenge a 401
    grep -qi use_dpop_nonce "$work/response"
    awk 'tolower($1)=="dpop-nonce:" {print $2}' "$work/response" > "$work/nonce"
    test -s "$work/nonce"
    mv "$work/nonce" "$work/data/nonce$i"
    wait_for_file "ready$i"
    if [ "$version" = 1.1 ]; then
      test -f "$work/data/framing$i"
      echo "$proxy HTTP/1.1 incomplete headers PASS (0 of 4 reached Java)"
    fi
    cp "$work/data/proof$i" "$work/data/duplicate$i"
    echo "dPoP: second" >> "$work/data/duplicate$i"
    request duplicate a 400
    request proof a 200
    request proof b 401
    grep -qi invalid_dpop_proof "$work/response"
    request fresh b 200
    request wrong b 401
    grep -qi invalid_dpop_proof "$work/response"
    echo "$proxy HTTP/$version PASS"
    i=$((i + 1))
  done
  docker rm -f "$edge" >/dev/null
done

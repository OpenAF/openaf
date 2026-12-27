# OpenAF runtime experiments

[Median comparisons](tables.md) · [Raw samples](samples.json) · [Flow diagrams](flows.md) · [Usage](../../../docs/runtime-options.md) · [Lockfile guide](../../../docs/opacks.md#archive-lockfiles)

![Selected comparisons](medians.svg)

## Scope and reproducibility

This is an exploratory local run on Darwin 27 ARM64 (T6020, 10 cores reported by OpenAF),
Homebrew OpenJDK 27.0.1.0.3. All benchmark JVMs used `-Xmx2g` and default GC.
The suite used the JVM defaults. Background builds, suites and other JVMs overlapped.
The host load varied substantially. These timings describe observed runs, with
no statistical claim or guarantee. Compare connection counts, allocation, verified
deliveries and reuse before interpreting wall time. No live inference was used.

Use the same harness files from this directory for all revisions. For each revision
run `ojob build.yaml` in a disposable checkout, wait for the repack, and run the
following from the checkout root. The recorded baseline used the full build.
Candidate runs updated the preceding repacked JAR using the repository Closure
compiler and openaf.CompileJS2Java. See rebuild.sh. For example, run
`sh tests/benchmarks/runtime/rebuild.sh openaf.js owrap.ch.js` after copying
those files from phase 2 into a built baseline checkout. The script updates
the runtime classes and bundled scripts only. It does not regenerate reference
docs, the original nested JAR or a release distribution.

```sh
cd tests && java -jar ../openaf.jar --ojob -e autoTestAll.yaml
cd ..
B=tests/benchmarks/runtime
java -Xmx2g -jar openaf.jar -f "$B/parallel.js"
java -Xmx2g -DmaxN=10000 -jar openaf.jar -f "$B/channel.js"
java -Xmx2g -Dbounded=true -jar openaf.jar -f "$B/channel.js"
java -Xmx2g -jar openaf.jar -f "$B/ai.js"
java -Xmx2g -jar openaf.jar -f "$B/pack.js"
java -Xmx2g -jar openaf.jar -f "$B/jobs.js"
java -Xmx2g -Dlegacy=true -jar openaf.jar -f "$B/jobs.js"
java -Xmx2g -Dlegacy=true -jar openaf.jar -f "$B/ai.js"
java -jar openaf.jar -f "$B/controls.js"
java -jar openaf.jar -f "$B/subscribers.js"
java -jar openaf.jar -f "$B/durable.js"
sh "$B/restart.sh"
python3 "$B/locked-cli.py" openaf.jar
python3 "$B/report.py"
```

All timed datasets are deterministic. No PRNG is used to generate them. Each
case warms up once. Parallel has three measured calls, oPack three installs and
other cases two measurements. Warm JVM and cache state carry between cases.
Check stdout and stderr for assertions even on exit code zero. Keep the JSON
objects printed per measured run. report.py reads the saved groups in samples.json.

| Group suffix | Runtime SHA | Changed modules |
|---|---|---|
| 0 | 2ab2cb822cb7ed77c9feb3c0a5ba77d9ce19d59b | upstream t8 |
| 1 | f860ca15ebdcd80d8b6882197bcedea123d58e48 | openaf.js |
| 2 | b2162e8fcc57e6f4415a8a4f653a50e2ab8ffc0b | openaf.js and owrap.ch.js |
| 3 | 74bcbe129de6920c2ad1bf4b8f24347803230031 | owrap.ai.js and owrap.obj.js |
| 4 | 5e3f4c06e93042b17b587d3daafaa8c0182210a4 | opack.js |
| 5 | 530c6281c4be92386aafb262501a577a565110a0 | owrap.oJob.js |
| 5b | 75f7d0d4bf18df87ee16f6a8bb900720e5477bc8 | owrap.oJob.js with pending records |

* p0 and p1 use four legacy workers. The CPU and uneven cases use integer arithmetic.
  I/O calls File.exists on the local JAR per item. Heap is the sum of pool peaks,
  which can occur at different times. Allocated bytes are JVM-wide thread allocation
  deltas from JDK 27. The 1M baseline was stopped during warmup after 100K CPU
  calls allocated about 12 GB each. Its 1M comparisons are unavailable.
* c1 and c2 use the default promise chain. cb2 and cb5 enable the queue with
  maxPending equal to the case size. Fast, slow and failing subscribers process
  one key. Slow sleeps 1 ms every hundredth event and fail throws at that interval.
  Peak pending is published minus callbacks entered. Percentiles use publish-to-callback
  latency. The original 100K warmup had only 2,140 callbacks at the 60 s drain
  deadline. No matching 100K or 1M baseline was obtained.
* a2 and a3b compare 128 loopback GETs per run with 1, 4, 8 and 32 workers.
  Count distinct client TCP ports, including reused connections. A separate refusal
  fixture tests 429, 503, tool guards, interruption, a timeout, queue saturation,
  circuit opening, separate pools and early stream close. It does not measure
  provider generation speed.
* k3 and k4 use two local archives, real extraction, checks and promotion,
  with isolated registration. Cold uses a fresh cache, warm and offline hit both
  entries. HTTP requests and downloaded bytes are zero by construction. The
  unlocked path uses local ZIP extraction. A separate CLI test covers registration,
  two concurrent installs and corruption. Network transfer comparisons are N/A.
* j4 uses sequential ordinary oJob with shareArgs disabled. j5 and j5b use four
  workers and a dedicated MVStore. This comparison includes scheduler and feature
  differences and cannot isolate the cost of persistence. Recovery includes opening
  and closing the store. Its size is bytes on disk. A separate killed JVM verifies
  recovery with the same idempotency key.
* Groups prefixed f compare the original build and phase 5 before the final
  pending-record fix, with maxN=10000 for parallel and maxN=1000 for channels.
  The legacy groups disable transport and durable mode. The final ordinary jobs
  repeat used the revised durable module. For original versus final AI and
  archive samples use the unchanged modules from phase 5. Peak heap for channels
  and AI was added for this repeat. Older measurements lacking that field are N/A.
  No API compatibility claim is made for JVMs or downstream applications absent
  from the regression report.

## Diagrams

[Parallel and channels](flow-1.svg) · [AI](flow-2.svg) · [oPack](flow-3.svg) · [oJob](flow-4.svg)

The source is in flows.md. To regenerate on macOS, run
`swift render.swift /Applications/OpenAF/Mermaid/lib/mermaid.min.js`
from this directory. The renderer uses the local Mermaid oPack and WebKit.

## Matched repeat and regressions

The chart uses the matched repeat of 2ab2cb82 and 75f7d0d4. It ran under
lower host load than the individual phase comparisons. Each directory needs
the matching repacked openaf.jar and js/opack.js. Use a fresh output directory.

```sh
sh tests/benchmarks/runtime/compare.sh /tmp/runtime0 /tmp/runtime5 /tmp/comparison
sh tests/benchmarks/runtime/small.sh /tmp/runtime0 /tmp/runtime5 /tmp/comparison
sh tests/benchmarks/runtime/warm.sh /tmp/runtime0 /tmp/runtime5 /tmp/comparison
```

Files ending in -original or -candidate contain the corresponding run.
The short runs alternate launch order for three pairs of JVMs. The warm
runs repeat each channel case ten times after five warmups.

* The 100K CPU run reduced whole-JVM allocation by 99.42%. The gain is
  consistent with removing repeated array concatenation. Per-thread results
  and slice snapshots still use memory proportional to input size.
* At 10K, the default fast subscriber improved throughput but increased peak
  heap 20.43%. At 1K its median elapsed time increased 36.89% across the short
  launches and 15.49% with more warmups. The fast path remains a follow-up.
  Group 5 compares upstream with the final code. Group 6 compared upstream
  with a temporary direct-call variant that omitted the argument array.
  Groups 7 and 8 compare final and direct-call code in opposite order. The
  variant allocated more in both orders and the timing direction reversed.
  It was discarded. Allocation counters were added for groups 7 and 8.
* AI used fewer connections at all four concurrency levels. Four-worker p99
  rose 25.49% and the 32-worker peak increased 23.20%. The benchmark retains
  pooled connections and still constructs a wrapper per request. More runs
  with fixed heap occupancy are needed to distinguish pool and GC costs.
* Offline local archive time increased 47.26% in this repeat. Both archives
  came from cache. Each hit still copies and hashes a private snapshot, checks
  the complete graph and revalidates staged payloads before promotion. The
  earlier apparent speedup did not reproduce. Even the unlocked short fixture
  was 17.68% slower, so the difference cannot all be attributed to locking.
* The four-worker checkpoint runner reused 1,000 completions in 459 ms.
  It executes a narrower subset than the ordinary sequential scheduler.
  Its fresh execution times are not a persistence-only comparison.

## Regression evidence

[Structured results](regression.json) · [JAR hashes](runtime-sha256.txt)

All six runs had the same 588 test names and no infrastructure errors.
The full suite ran serially to avoid port conflicts. Implementation continued
while prior suites ran. Each phase had a separate JAR. The final suite and
focused tests used a fresh full build from d884de61, whose runtime sources
match 75f7d0d4. All six packaged JS modules matched the incremental JAR
byte for byte. Hash labels 0 through 5 refer to the suite order. The
incremental JAR in directory 5 was used for the matched benchmark.

| JDK | Arch | Runtime | Pass | Fail | Skip | Assertions | New failures confirmed |
|---|---|---|---:|---:|---:|---:|---|
| 27 | ARM64 | Original | 587 | 1 | 0 | 16,398 | N/A |
| 27 | ARM64 | Parallel | 588 | 0 | 0 | 16,407 | 0 |
| 27 | ARM64 | Channels | 587 | 1 | 0 | 16,404 | 0 |
| 27 | ARM64 | AI | 588 | 0 | 0 | 16,407 | 0 |
| 27 | ARM64 | oPack | 588 | 0 | 0 | 16,407 | 0 |
| 27 | ARM64 | Durable oJob | 587 | 1 | 0 | 16,404 | 0 |

Original ODocReference::TraversalAndMemory exited 137 during its timed
generation. All five candidates passed that case. The channel and final suites
failed MCPOAuth::AutomaticOAuthConcurrentRegistration with a child reporting
an unavailable callback port. Isolated repeats reproduced the identical
failure twice in five upstream trials. Phase 2 and the incremental phase 5
passed five of five each. The full final build passed four of five. These
observations establish an intermittent issue on both revisions. They do
not determine its precise cause. The callback reservation code and test
assertions were unchanged.

From tests, repeat against a selected JAR using the existing fixture.

```sh
java -jar ../openaf.jar -c 'ow.loadTest(); var test = require("autoTestAll.MCPOAuth.js").testAutomaticOAuthConcurrentRegistration; for (var n=0;n<5;n++) { try {test(); print("case pass")} catch(e) {print("case failed " + e)} }'
```

Archive each complete autoTestAll.results.json separately. Run regression.py
with the six paths in order to regenerate the summary. Runtime 27 was the
only locally registered JDK. 8, 17, 21, 25 and AMD64 are untested. The suite
skip counter covers registered records only. Some optional language probes
reported missing executables such as PowerShell. No downstream application
suite, remote CI or publication ran.

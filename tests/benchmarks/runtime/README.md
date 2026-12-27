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

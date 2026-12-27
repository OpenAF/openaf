# Optional execution controls

## Parallel mapping

```js
var metrics = {}
var result = parallel4Array([3,5,7], (x,i) => x+i, 4, __,
  {ordered:true, maxWorkers:4, timeoutMs:500, metrics:metrics, onError:printErr})
```

Ordered calls use CPU pForEach with global indexes and its existing error handling,
adaptive sequential fallback and parallel wait timeout. Sequential callbacks cannot
be preempted. A control map requires the legacy scheduler. Legacy callbacks keep
partition-local indexes and reversed results within each completed partition.
GPU selection remains available for calls without explicit scheduling constraints.

## Subscriber queues

```js
ow.loadCh()
var c = $ch("work").create()
$ch("failed").create()
var id = c.subscribe((name,op,key,value) => print(op), true, __,
  {maxPending:100, overflow:"dropOldest", retries:2, backoffMs:25, deadLetter:"failed"})
c.set({id:1},{n:1})
var report = {}
c.waitForJobs(5000,report)
print(stringify(ow.ch.subscriberStats("work",id)))
```

Omit options for the promise chain. Supplying a map enables a FIFO with 1024
waiting slots by default, excluding running work. Overflow drops the newest event
unless configured to drop the oldest or route the newest to a deadLetter channel.
Keep dead-letter routes acyclic. Use ordered:false and concurrency:4 for four
workers. Failures count attempts. Retried callbacks must tolerate duplicate
side effects. Backoff doubles up to 30 seconds. Stop publishers before draining,
check report.timedOut and then unsubscribe. Cancellation discards waiting work
and allows running callbacks to finish. Never wait for a queue from its callback.

## AI transport

```js
ow.loadAI()
var client = new ow.ai.gpt("ollama", {
  url:"http://127.0.0.1:11434",
  transport:{maxConcurrent:4, maxPending:8, queueMs:1000,
    retries:1, retryBudgetMs:2000, failureThreshold:5, cooldownMs:10000}
})
try {
  print(stringify(client.model.transportStats()))
} finally {
  client.model.closeTransport()
}
```

Pass the configuration map as the provider's `transport` option for OpenAI,
Gemini, Ollama or Anthropic. Each adapter owns its pool. Use one immutable
identity and configuration per instance. Replace the adapter when credentials,
proxy or TLS settings change. Caller-owned HTTP clients bypass this option.
The adapter exposes transportStats() and closeTransport(). Close streams even
on early termination. Drain before closing. Redirects are disabled in this mode.
Retries apply only to non-streaming 429/503 refusals, default to zero, and consume
a concurrency slot during backoff. Retry budgets limit starting another attempt,
not the HTTP call duration. The breaker pauses admission after consecutive errors.
Token totals cover recognized non-streaming response fields. Use provider usage
stats for streaming. These limits do not cover tool execution or outer agent loops.

## Durable JavaScript workflows

Save as workflow.yaml.

```yaml
jobs:
- name: Count
  typeArgs:
    durable:
      output: true
      idempotent: true
      interrupted: retry
      retries: 2
      backoffMs: 100
      jitterMs: 25
      timeoutMs: 5000
  exec: |
    return 42

- name: Display
  deps: [Count]
  exec: |
    print(args.outputs.Count)

todo: [Display]
```

```js
ow.loadOJob()
var workflow = io.readFileYAML("workflow.yaml")
var cancel = $atomic(false,"boolean")
var run = {file:"workflow.db", id:"report-001", workers:2, cancel:cancel}
print(stringify(ow.oJob.runDurable(workflow,run)))
run.resume = true
print(stringify(ow.oJob.runDurable(workflow,run)))
```

Use one dedicated local MVStore file per execution. Keep its lock file.
The runner accepts only names, JavaScript exec bodies, string dependencies,
typeArgs.durable and a todo list of unique root names. Dependencies run once
per graph. Ordinary oJob loading, cron, shortcuts, hooks, job logs, argument
sharing and non-JavaScript adapters remain separate. Use the same definition
and input values on resume. The fingerprint covers definition serialization,
including key order. It excludes runtime args and external code.

The coordinator holds an OS file lock and renews a checkpoint lease (30 seconds
by default). After a crash wait for expiry. Missing, incompatible or damaged
records can require manual recovery. Checksums detect accidental changes to
individual records. Resume requires a record for each job. Checksums cannot
authenticate the store. Keep the directory private and backed up. No distributed fencing.

Each job gets a private copy of run.args plus executionId, attempt,
idempotencyKey and outputs of its dependencies. The default persists no
outputs, arguments, script text or exception messages. Only enable output
for non-sensitive numbers and booleans. Identifiers must also be public.
A retry requires idempotent:true. Backoff doubles up to one hour before
optional jitter. Exhaustion stops the execution. A deadline or cancel.set(true)
requests interruption. Running code may outlive cancellation. Interrupted
work stops on resume unless explicitly marked for retry. The retry limit
covers reported failures. Repeated crashes can trigger additional attempts.

External effects may occur before the completion checkpoint. For replayable
jobs the delivery model is at least once. Use args.idempotencyKey at the
destination to deduplicate. Reconcile uncertain effects before starting a new
execution. Exactly-once external delivery is not guaranteed.

## Metrics integration

Register snapshots under stable, non-sensitive metric names once per process.

```js
ow.loadMetrics()
ow.metrics.add("workDelivery", () => ow.ch.subscriberStats("work",id))
ow.metrics.add("providerHTTP", () => client.model.transportStats())
```

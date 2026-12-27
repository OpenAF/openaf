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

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

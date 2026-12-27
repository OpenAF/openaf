# Runtime flows

## Parallel execution and channel backpressure

```mermaid
flowchart LR
  A[Input] --> B{Ordered CPU?}
  B -->|Yes| C[pForEach partitions]
  B -->|No| D[Threads or GPU]
  C --> E[Global index order]
  D --> F[Legacy results]
  E --> G[Publisher]
  F --> G
  G --> H{Queue full?}
  H -->|No| I[Subscriber workers]
  H -->|Yes| J[Drop or dead letter]
  I -->|Retry budget| I
```

## Provider transport

```mermaid
flowchart TD
  A[Provider instance] --> B{Queue and circuit}
  B -->|Admit| C[Private OkHttp pool]
  B -->|Reject| D[Report overload]
  C --> E{Response}
  E -->|Eligible 429 or 503| F{Retry budget?}
  F -->|Yes| G[Retry-After or jitter]
  G --> C
  F -->|No| H[Release permit]
  E -->|Stream| I[EOF or close]
  I --> H
  E -->|Complete| H
```

## Locked archives

```mermaid
flowchart TD
  A[Archive catalog] --> B[Resolve constraints]
  B --> C[Versioned lock]
  C --> D{Digest cached?}
  D -->|Yes| E[Private snapshot]
  D -->|Online miss| F[Fetch archive]
  D -->|Offline miss| G[Stop]
  F --> E
  E --> H{SHA-256 and manifest valid?}
  H -->|No| G
  H -->|Yes| I[Atomic cache write]
  I --> J[Check complete graph]
  J --> K[Stage and install in dependency order]
```

## Durable execution

```mermaid
flowchart TD
  A[Validate job graph] --> B[Acquire file lock]
  B --> C{Compatible checkpoint?}
  C -->|New| D[Record pending jobs]
  C -->|Resume| E[Validate lease and records]
  D --> F[Dispatch ready jobs]
  E -->|Replay allowed| F
  E -->|Uncertain effect| G[Manual review]
  F --> H[Checkpoint running]
  H --> I[Execute with idempotency key]
  I -->|Success| J[Checkpoint completion]
  I -->|Retryable| K[Persist due time]
  K --> F
  J -->|More jobs| F
  J -->|Done| L[Release lease]
```

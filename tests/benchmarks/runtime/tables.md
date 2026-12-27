# Median observations

Rates are per second. Percentiles use milliseconds. See [method and limitations](README.md).

## Parallel mapping at 100K

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| cpu items/s | 8,855.54 | 720,163.84 | +8032.35% | higher (favorable) |
| cpu allocated bytes | 11,987,408,848.00 | 74,757,312.00 | -99.38% | lower (favorable) |
| cpu peak heap bytes | 1,033,673,784.00 | 179,347,896.00 | -82.65% | lower (favorable) |
| cpu collections | 12.00 | 0.00 | -100.00% | lower (favorable) |
| io items/s | 10,057.74 | 243,639.49 | +2322.41% | higher (favorable) |
| io allocated bytes | 11,989,010,632.00 | 78,758,992.00 | -99.34% | lower (favorable) |
| io peak heap bytes | 1,038,599,464.00 | 170,774,560.00 | -83.56% | lower (favorable) |
| io collections | 12.00 | 0.00 | -100.00% | lower (favorable) |
| uneven items/s | 14,019.94 | 584,594.47 | +4069.74% | higher (favorable) |
| uneven allocated bytes | 12,065,798,448.00 | 153,147,488.00 | -98.73% | lower (favorable) |
| uneven peak heap bytes | 1,128,988,440.00 | 517,289,216.00 | -54.18% | lower (favorable) |
| uneven collections | 11.00 | 0.00 | -100.00% | lower (favorable) |

## Channel delivery at 10K

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| Default fast rate | 592.89 | 1,841.92 | +210.67% | higher (favorable) |
| Default fast p95 | 15,273.71 | 3,773.98 | -75.29% | lower (favorable) |
| Default fast peakPending | 8,857.00 | 6,863.50 | -22.51% | lower (favorable) |
| Default slow rate | 589.96 | 2,235.99 | +279.01% | higher (favorable) |
| Default slow p95 | 18,394.93 | 2,827.49 | -84.63% | lower (favorable) |
| Default slow peakPending | 8,713.50 | 5,315.00 | -39.00% | lower (favorable) |
| Default fail rate | 442.82 | 3,191.23 | +620.66% | higher (favorable) |
| Default fail p95 | 21,382.01 | 2,088.39 | -90.23% | lower (favorable) |
| Default fail peakPending | 9,153.00 | 6,759.50 | -26.15% | lower (favorable) |
| Configured fast rate | 592.89 | 7,465.94 | +1159.25% | higher (favorable) |
| Configured fast p95 | 15,273.71 | 7.31 | -99.95% | lower (favorable) |
| Configured fast peakPending | 8,857.00 | 292.50 | -96.70% | lower (favorable) |
| Configured slow rate | 589.96 | 10,377.05 | +1658.95% | higher (favorable) |
| Configured slow p95 | 18,394.93 | 8.42 | -99.95% | lower (favorable) |
| Configured slow peakPending | 8,713.50 | 334.50 | -96.16% | lower (favorable) |
| Configured fail rate | 442.82 | 10,640.88 | +2302.97% | higher (favorable) |
| Configured fail p95 | 21,382.01 | 7.14 | -99.97% | lower (favorable) |
| Configured fail peakPending | 9,153.00 | 333.50 | -96.36% | lower (favorable) |

## AI loopback requests

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| 1 workers connections | 128.00 | 1.00 | -99.22% | lower (favorable) |
| 1 workers rate | 69.54 | 232.23 | +233.96% | higher (favorable) |
| 1 workers p50 | 5.88 | 4.17 | -29.12% | lower (favorable) |
| 1 workers p95 | 67.56 | 6.01 | -91.10% | lower (favorable) |
| 1 workers p99 | 128.00 | 8.26 | -93.54% | lower (favorable) |
| 4 workers connections | 128.00 | 4.00 | -96.88% | lower (favorable) |
| 4 workers rate | 395.46 | 952.59 | +140.88% | higher (favorable) |
| 4 workers p50 | 4.78 | 3.67 | -23.12% | lower (favorable) |
| 4 workers p95 | 41.82 | 7.24 | -82.69% | lower (favorable) |
| 4 workers p99 | 73.78 | 10.07 | -86.35% | lower (favorable) |
| 8 workers connections | 128.00 | 8.00 | -93.75% | lower (favorable) |
| 8 workers rate | 913.48 | 1,892.72 | +107.20% | higher (favorable) |
| 8 workers p50 | 6.17 | 3.45 | -44.00% | lower (favorable) |
| 8 workers p95 | 19.94 | 7.44 | -62.68% | lower (favorable) |
| 8 workers p99 | 23.82 | 8.53 | -64.19% | lower (favorable) |
| 32 workers connections | 128.00 | 58.50 | -54.30% | lower (favorable) |
| 32 workers rate | 946.28 | 1,485.09 | +56.94% | higher (favorable) |
| 32 workers p50 | 22.19 | 14.80 | -33.29% | lower (favorable) |
| 32 workers p95 | 35.91 | 27.58 | -23.22% | lower (favorable) |
| 32 workers p99 | 47.17 | 34.85 | -26.12% | lower (favorable) |

## Two local oPack archives

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| cold ms | 134.12 | 103.43 | -22.88% | lower (favorable) |
| warm ms | 134.12 | 70.11 | -47.72% | lower (favorable) |
| offline ms | 134.12 | 84.32 | -37.14% | lower (favorable) |

## Independent jobs

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| 10 jobs ms | 602.02 | 210.72 | -65.00% | lower (favorable) |
| 10 jobs recoveryMs | N/A | 100.43 | N/A | New capability |
| 10 jobs size | N/A | 147,456.00 | N/A | New capability |
| 10 jobs reused | N/A | 10.00 | N/A | New capability |
| 100 jobs ms | 3,853.57 | 897.66 | -76.71% | lower (favorable) |
| 100 jobs recoveryMs | N/A | 131.28 | N/A | New capability |
| 100 jobs size | N/A | 2,457,600.00 | N/A | New capability |
| 100 jobs reused | N/A | 100.00 | N/A | New capability |
| 1000 jobs ms | 53,787.22 | 6,176.71 | -88.52% | lower (favorable) |
| 1000 jobs recoveryMs | N/A | 527.56 | N/A | New capability |
| 1000 jobs size | N/A | 41,357,312.00 | N/A | New capability |
| 1000 jobs reused | N/A | 1,000.00 | N/A | New capability |

## Large configured channel runs

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| fast 100000 rate | N/A | 2,769.51 | N/A | No matched baseline |
| fast 100000 p95 | N/A | 15.04 | N/A | No matched baseline |
| fast 100000 peakPending | N/A | 1,164.50 | N/A | No matched baseline |
| fast 100000 peak | N/A | 91,995,208.00 | N/A | No matched baseline |
| fast 1000000 rate | N/A | 11,311.74 | N/A | No matched baseline |
| fast 1000000 p95 | N/A | 7.80 | N/A | No matched baseline |
| fast 1000000 peakPending | N/A | 3,231.50 | N/A | No matched baseline |
| fast 1000000 peak | N/A | 475,872,872.00 | N/A | No matched baseline |
| slow 100000 rate | N/A | 6,233.12 | N/A | No matched baseline |
| slow 100000 p95 | N/A | 15.05 | N/A | No matched baseline |
| slow 100000 peakPending | N/A | 667.00 | N/A | No matched baseline |
| slow 100000 peak | N/A | 112,615,368.00 | N/A | No matched baseline |
| slow 1000000 rate | N/A | 19,281.30 | N/A | No matched baseline |
| slow 1000000 p95 | N/A | 522.05 | N/A | No matched baseline |
| slow 1000000 peakPending | N/A | 17,678.00 | N/A | No matched baseline |
| slow 1000000 peak | N/A | 649,477,588.00 | N/A | No matched baseline |
| fail 100000 rate | N/A | 8,088.64 | N/A | No matched baseline |
| fail 100000 p95 | N/A | 7.42 | N/A | No matched baseline |
| fail 100000 peakPending | N/A | 676.00 | N/A | No matched baseline |
| fail 100000 peak | N/A | 149,621,752.00 | N/A | No matched baseline |
| fail 1000000 rate | N/A | 6,130.58 | N/A | No matched baseline |
| fail 1000000 p95 | N/A | 10.52 | N/A | No matched baseline |
| fail 1000000 peakPending | N/A | 1,858.00 | N/A | No matched baseline |
| fail 1000000 peak | N/A | 650,076,164.00 | N/A | No matched baseline |

## Initial repeat before the missing-record fix

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| cpu 10K items/s | 54,240.49 | 55,072.56 | +1.53% | higher (favorable) |
| io 10K items/s | 94,840.63 | 168,087.47 | +77.23% | higher (favorable) |
| uneven 10K items/s | 148,016.21 | 278,825.95 | +88.38% | higher (favorable) |
| Default fast subscriber 1K rate | 312.85 | 550.98 | +76.12% | higher (favorable) |
| AI pooled sequential rate | 25.73 | 41.44 | +61.04% | higher (favorable) |
| AI default sequential rate | 25.73 | 59.94 | +132.95% | higher (favorable) |
| Default fast subscriber 1K peak | 102,193,392.00 | 84,024,192.00 | -17.78% | lower (favorable) |
| AI pooled sequential peak | 105,156,948.00 | 80,757,748.00 | -23.20% | lower (favorable) |
| AI default sequential peak | 105,156,948.00 | 108,498,092.00 | +3.18% | higher (unfavorable) |
| Default 100 jobs ms | 3,853.57 | 3,504.69 | -9.05% | lower (favorable) |
| Local archives offline ms | 583.44 | 255.46 | -56.21% | lower (favorable) |

## Matched repeat from upstream to final

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| cpu items/s | 35,754.50 | 3,953,246.38 | +10956.64% | higher (favorable) |
| cpu allocated bytes | 11,987,410,824.00 | 69,958,608.00 | -99.42% | lower (favorable) |
| cpu peak | 653,837,832.00 | 196,832,352.00 | -69.90% | lower (favorable) |
| cpu gc | 19.00 | 1.00 | -94.74% | lower (favorable) |
| Default fast rate | 2,016.17 | 4,428.65 | +119.66% | higher (favorable) |
| Default fast p95 | 4,753.59 | 1,533.08 | -67.75% | lower (favorable) |
| Default fast peakPending | 9,188.00 | 7,220.00 | -21.42% | lower (favorable) |
| Default fast peak | 516,346,952.00 | 621,812,044.00 | +20.43% | higher (unfavorable) |
| 1 workers connections | 128.00 | 1.00 | -99.22% | lower (favorable) |
| 1 workers rate | 221.50 | 295.75 | +33.52% | higher (favorable) |
| 1 workers p50 | 4.32 | 3.18 | -26.43% | lower (favorable) |
| 1 workers p95 | 5.87 | 4.50 | -23.40% | lower (favorable) |
| 1 workers p99 | 7.38 | 6.29 | -14.73% | lower (favorable) |
| 1 workers peak | 136,813,384.00 | 143,079,212.00 | +4.58% | higher (unfavorable) |
| 4 workers connections | 128.00 | 4.00 | -96.88% | lower (favorable) |
| 4 workers rate | 932.06 | 1,046.15 | +12.24% | higher (favorable) |
| 4 workers p50 | 3.94 | 3.27 | -16.94% | lower (favorable) |
| 4 workers p95 | 5.88 | 6.08 | +3.29% | higher (unfavorable) |
| 4 workers p99 | 8.66 | 10.87 | +25.49% | higher (unfavorable) |
| 4 workers peak | 206,488,512.00 | 224,276,408.00 | +8.61% | higher (unfavorable) |
| 8 workers connections | 128.00 | 7.00 | -94.53% | lower (favorable) |
| 8 workers rate | 1,457.09 | 1,846.87 | +26.75% | higher (favorable) |
| 8 workers p50 | 4.34 | 3.77 | -13.19% | lower (favorable) |
| 8 workers p95 | 10.86 | 6.54 | -39.76% | lower (favorable) |
| 8 workers p99 | 12.49 | 7.49 | -39.99% | lower (favorable) |
| 8 workers peak | 206,039,016.00 | 223,864,328.00 | +8.65% | higher (unfavorable) |
| 32 workers connections | 128.00 | 20.50 | -83.98% | lower (favorable) |
| 32 workers rate | 1,413.88 | 1,703.62 | +20.49% | higher (favorable) |
| 32 workers p50 | 17.55 | 7.55 | -57.01% | lower (favorable) |
| 32 workers p95 | 26.93 | 19.63 | -27.12% | lower (favorable) |
| 32 workers p99 | 35.59 | 24.02 | -32.50% | lower (favorable) |
| 32 workers peak | 261,728,368.00 | 322,445,792.00 | +23.20% | higher (unfavorable) |
| cold ms | 30.35 | 66.79 | +120.05% | higher (unfavorable) |
| warm ms | 30.35 | 53.08 | +74.87% | higher (unfavorable) |
| offline ms | 30.35 | 44.70 | +47.26% | higher (unfavorable) |
| 10 jobs ms | 263.95 | 131.89 | -50.03% | lower (favorable) |
| 10 jobs recoveryMs | N/A | 28.28 | N/A | New capability |
| 10 jobs size | N/A | 147,456.00 | N/A | New capability |
| 10 jobs reused | N/A | 10.00 | N/A | New capability |
| 100 jobs ms | 1,414.70 | 479.72 | -66.09% | lower (favorable) |
| 100 jobs recoveryMs | N/A | 79.56 | N/A | New capability |
| 100 jobs size | N/A | 2,457,600.00 | N/A | New capability |
| 100 jobs reused | N/A | 100.00 | N/A | New capability |
| 1000 jobs ms | 18,504.76 | 5,462.63 | -70.48% | lower (favorable) |
| 1000 jobs recoveryMs | N/A | 458.86 | N/A | New capability |
| 1000 jobs size | N/A | 41,330,688.00 | N/A | New capability |
| 1000 jobs reused | N/A | 1,000.00 | N/A | New capability |

## Alternating order with new options disabled

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| 1K fast ms | 538.35 | 736.92 | +36.89% | higher (unfavorable) |
| 1K slow ms | 450.40 | 407.85 | -9.45% | lower (favorable) |
| 1K fail ms | 460.29 | 539.70 | +17.25% | higher (unfavorable) |
| Local archive ms | 117.98 | 138.84 | +17.68% | higher (unfavorable) |

## Five warmups and ten measured 1K batches

| Metric | Baseline | Improved | Delta % | Verdict |
|---|---:|---:|---:|---|
| fast ms | 453.53 | 523.77 | +15.49% | higher (unfavorable) |
| slow ms | 493.10 | 430.04 | -12.79% | lower (favorable) |
| fail ms | 531.79 | 442.34 | -16.82% | lower (favorable) |
| Discarded direct call 7 fast ms | 506.88 | 370.30 | -26.94% | lower (favorable) |
| Discarded direct call 7 fast bytes | 226,423,472.00 | 239,428,828.00 | +5.74% | higher (unfavorable) |
| Discarded direct call 8 fast ms | 430.45 | 578.96 | +34.50% | higher (unfavorable) |
| Discarded direct call 8 fast bytes | 217,216,956.00 | 233,738,712.00 | +7.61% | higher (unfavorable) |

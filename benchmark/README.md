# When a better state estimate gives a worse effect estimate

In this simulated oscillator, fitting velocity by ordinary least squares (OLS) improves mean state reconstruction. Yet its **mean intervention error rises slightly** compared with a backward difference. The distinction matters when choosing an estimator by its reconstruction score.

| Mean error over 64 new seeds | Backward difference | OLS | OLS minus backward | Paired 95% interval |
|---|---:|---:|---:|---:|
| Position and velocity | 0.177760 | 0.046542 | −0.131218 | [−0.133333, −0.129046] |
| Effect of the push | 0.00012871 | 0.00013981 | +0.00001110 | [+0.00000838, +0.00001442] |

Both intervals meet the [decision rule](protocol.json). Only 185 of 1,728 individual cells show both directions beyond 1e−12. The aggregate result depends on how we weight the conditions. In the eight exploratory seeds, the corresponding differences were −0.130115 and +0.00000772 (21 of 216 cells). We kept those seeds outside the intervals.

## What the controls tell us

Three simpler effect predictions have higher mean errors in the follow-up. Predicting no effect gives 0.266329. An exact pulse response for a *linear* oscillator gives 0.036192. Two nonlinear trajectories started from the same initial OLS estimate and run forward with known actions but no wind give 0.016325. Only the two main methods keep refreshing the state with observations. These controls differ in what they observe or assume, so the comparison cannot isolate a mechanism.

## Methods and limits

The [protocol](protocol.json) was saved locally before the follow-up. There was no external registration. The simulator holds wind, observations and factual actions fixed within each comparison. We cross three time steps (0.1, 0.025, 0.00625), three observation noise standard deviations (0, 0.00005, 0.005), and three pulse sizes (0.25, 0.5, 1) with cubic coefficient 1. Each pulse lasts the first second of a two-second trajectory. At the coarsest step, the two-point estimators agree up to rounding.

Each error is the square root of the mean squared Euclidean distance across all K+1 time points. The reference effect is the difference between two trajectories integrated at step 0.00078125. This is a numerical reference. We average the 27 cells within each seed and then weight seeds equally. Each bootstrap draw resamples 64 paired seed vectors and retains the entire grid. The 10,000 draws measure variation across synthetic worlds under this generator and grid. They do not establish performance on other systems or reproduce a separate manuscript.

## Reproduce from the repository root

Use Node 22 or 24 and Python 3.12. No external packages or data downloads are required.

```sh
node scripts/embed-simulation.mjs --check
node --test tests/*.mjs
python3 -B benchmark/summary.py
node benchmark/run.mjs
```

The Python check verifies the complete ordered grid, recomputes the intervals and compares the input digests and [summary](summary.json). The last command reruns all [1,944 scenarios](results.csv) from the demo, checking keys exactly and errors within 1e−12. Only an explicit `--write` regenerates each archive. Keep the existing archive for comparison when changing the experiment.

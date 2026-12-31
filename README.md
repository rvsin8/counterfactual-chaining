# Counterfactual Chaining

**Change the push, keep the same wind.** An offline teaching lab for a simulated oscillator. Its camera observes noisy positions, not speed. Change the sampling rate, try either velocity estimator, and compare an error in the recorded trajectory with an error in the estimated effect of a new push.

## Run it

Download [demo/index.html](demo/index.html) and open it in a modern browser. It needs no install, server, or network. Try the linear and noisy presets, scrub the timeline, then generate a fresh synthetic world.

The [paired simulation study](benchmark/README.md) adds 1,944 scenarios to this lab. Across 64 fresh seeds, a better estimate of the original state had a slightly worse mean estimate of the intervention effect. This is a new synthetic study. The original manuscript experiment and physical-device interaction remain unverified.

## Maintain the offline demo

The pure simulation core is in [demo/simulation.js](demo/simulation.js). The browser's self-contained HTML embeds it, so downloading the single HTML file still works offline. After editing the core, regenerate and verify the inline copy:

```sh
node scripts/embed-simulation.mjs
node scripts/embed-simulation.mjs --check
node --test tests/simulation.test.mjs
```

These Node 22 standard-library checks cover the actual numerical core, zero intervention, deterministic replays, error decomposition and two sampling/estimator configurations (plus the linear clean case). They do not claim browser/device or original experiment reproduction.

The refactor was checked against the previous embedded core with two representative option sets: serialized numerical outputs matched exactly on the same Node runtime. No estimator or integration formula was changed.

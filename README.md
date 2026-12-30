# Counterfactual Chaining

**Change the push, keep the same wind.** An offline teaching lab for a simulated oscillator. Its camera observes noisy positions, not speed. Change the sampling rate, try either velocity estimator, and compare an error in the recorded trajectory with an error in the estimated effect of a new push.

## Run it

Download [demo/index.html](demo/index.html) and open it in a modern browser. It needs no install, server, or network. Try the linear and noisy presets, scrub the timeline, then generate a fresh synthetic world.

This is the runnable illustrative part of the teaching lab, not the original experiment or a paper reproduction package. It includes no manuscript results or confirmatory run data. The embedded code was exercised in a Node DOM harness; physical-device interaction was not verified.

## Maintain the offline demo

The pure simulation core is in [demo/simulation.js](demo/simulation.js). The browser's self-contained HTML embeds it, so downloading the single HTML file still works offline. After editing the core, regenerate and verify the inline copy:

```sh
node scripts/embed-simulation.mjs
node scripts/embed-simulation.mjs --check
node --test tests/simulation.test.mjs
```

These Node 22 standard-library checks cover the actual numerical core, zero intervention, deterministic replays, error decomposition and two sampling/estimator configurations (plus the linear clean case). They do not claim browser/device or original experiment reproduction.

The refactor was checked against the previous embedded core with two representative option sets: serialized numerical outputs matched exactly on the same Node runtime. No estimator or integration formula was changed.

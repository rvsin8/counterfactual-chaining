import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import { parentPort, workerData } from 'node:worker_threads';

export const protocol = JSON.parse(readFileSync(new URL('protocol.json', import.meta.url)));
const source = readFileSync(new URL('../demo/simulation.js', import.meta.url), 'utf8');
// Use only the repository's trusted, local simulation. No HTML or input code.
const { compute, rk, zero } = compileFunction(source + '\nreturn { compute, rk, zero };')();

export function rms(errors) {
  const total = errors.reduce((sum, [x, v]) => sum + (x*x + v*v), 0);
  assert.ok(errors.length && Number.isFinite(total));
  return Math.sqrt(total / errors.length);
}

// Unit step response of x'' + x' + x = 1 from rest, differenced at pulse end.
export function linear(t, push) {
  const w = Math.sqrt(3) / 2;
  function step(s) {
    if (s <= 0) return [0, 0];
    const decay = Math.exp(-s/2);
    return [1 - decay * (Math.cos(w*s) + Math.sin(w*s)/(2*w)),
            decay * Math.sin(w*s)/w];
  }
  const end = step(t-1);
  return step(t).map((x, j) => push * (x - end[j]));
}

// Open-loop comparator uses only the initial estimate and factual action schedule.
function rollout(initial, actions, h, stride, push, cubic) {
  let base = initial, changed = initial;
  const path = [[0, 0]];
  for (let i = 0; i < 320/stride; i++) {
    const u = actions(Math.floor(i*stride/16) * .1);
    base = rk(base, i*h, h, u, zero, cubic);
    changed = rk(changed, i*h, h, u + (i*stride < 160 ? push : 0), zero, cubic);
    path.push(changed.map((v, j) => v - base[j]));
  }
  return path;
}

export function measure(seed, hi, ni, push, cubic = protocol.cubic) {
  const lab = { seed, hi, ni, push, cubic };
  const a = compute({...lab, arm: 'A'}), b = compute({...lab, arm: 'B'});
  assert.deepEqual(a.obs, b.obs);
  assert.deepEqual(a.delta, b.delta);
  assert.equal(a.t.at(-1), 2);
  function error(estimate, reference) {
    assert.equal(estimate.length, a.K + 1);
    return rms(estimate.map(([x, v], i) => [x-reference[i][0], v-reference[i][1]]));
  }
  const open = rollout(b.recs[0], b.a, b.h, b.stride, push, cubic);
  return [seed, hi, ni, push, error(a.recs,a.xx), error(b.recs,b.xx),
          error(a.D,a.delta), error(b.D,b.delta), rms(a.delta),
          error(a.t.map(t => linear(t,push)),a.delta), error(open,a.delta)];
}

export function grid(seed) {
  const rows = [];
  for (const h of protocol.sampling_indices)
    for (const n of protocol.noise_indices)
      for (const p of protocol.pushes) rows.push(measure(seed,h,n,p));
  return rows;
}
if (parentPort && workerData?.benchmark) {
  for (const seed of workerData.seeds) parentPort.postMessage(grid(seed));
  parentPort.close();
}

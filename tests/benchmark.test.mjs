import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, rms, linear } from '../benchmark/measure.mjs';

test('RMS uses the vector norm and number of time points', () => {
  assert.equal(rms([[3,4],[4,3]]), 5);
  assert.throws(() => rms([]));
  assert.throws(() => rms([[NaN, 1]]));
});

test('no change means zero effect for every arm and control', () => {
  assert.deepEqual(measure(101,2,4,0).slice(6), [0,0,0,0,0]);
});

test('analytic response agrees with independent fine linear dynamics', () => {
  assert.deepEqual(linear(0,1), [0,0]);
  assert.ok(measure(202,4,4,1,0)[9] < 1e-10);
});

test('a two-sample OLS window agrees with differencing', () => {
  const row = measure(303,0,4,1);
  for (const j of [4,6]) assert.ok(Math.abs(row[j]-row[j+1]) < 1e-12);
});

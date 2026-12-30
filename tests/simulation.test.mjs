import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';
import { test } from 'node:test';

const html = readFileSync(new URL('../demo/index.html', import.meta.url), 'utf8');
const src = readFileSync(new URL('../demo/simulation.js', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new Script(script);
assert.ok(script.includes('// BEGIN INLINE SIMULATION\n' + src + '// END INLINE SIMULATION'));
const context = createContext({});
new Script(src + '\nglobalThis.run = options => JSON.parse(JSON.stringify(compute(options)))').runInContext(context);
const defaults = { seed: 42, hi: 4, ni: 4, cubic: 1, arm: 'A', push: .5 };
const run = overrides => context.run({ ...defaults, ...overrides });
test('zero push: equal paired trajectories and zero estimated intervention', () => {
  const a = run({ push: 0 });
  assert.equal(a.K, 320);
  assert.equal(a.t.length, 321);
  assert.ok(a.delta.every(u => u.every(x => x === 0)));
  assert.ok(a.D.every(u => u.every(x => x === 0)));
});
test('nonzero intervention: deterministic, finite errors and correct decomposition', () => {
  const options = { hi: 0, arm: 'B' };
  const a = run(options);
  assert.equal(a.K, 20);
  assert.equal(a.t.at(-1), 2);
  assert.ok(a.delta.some(u => u.some(x => x !== 0)));
  for (const { r, s, e } of a.errs) {
    for (let i = 0; i < 2; i++) {
      assert.ok([r[i], s[i], e[i]].every(Number.isFinite));
      assert.ok(Math.abs(r[i] + s[i] - e[i]) < 1e-12);
    }
  }
  assert.deepEqual(a, run(options));
});
test('linear clean simulation still retains shared factual and potential state', () => {
  const a = run({ cubic: 0, ni: 0, hi: 2, arm: 'A' });
  assert.equal(a.K, 80);
  assert.deepEqual(a.xx[0], a.yy[0]);
  assert.ok(a.obs.every((value, i) => value === a.xx[i][0]));
  assert.ok(a.errs.every(({ e }) => e.every(Number.isFinite)));
});

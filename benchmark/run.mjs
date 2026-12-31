import { Worker } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { protocol } from './measure.mjs';

const { first_seed, count } = protocol.followup;
const seeds = [...protocol.exploratory_seeds, ...Array.from({length:count}, (_,i)=>first_seed+i)];
const workers = Math.min(4, availableParallelism());
const groups = new Map();
await Promise.all(Array.from({length:workers}, (_,i) => new Promise((resolve,reject) => {
  const workerData = { benchmark:true, seeds:seeds.filter((_,j)=>j%workers === i) };
  const worker = new Worker(new URL('measure.mjs',import.meta.url), {workerData});
  worker.on('message', rows => {
    groups.set(rows[0][0],rows);
    if (groups.size % 8 === 0) console.log(groups.size, 'paired seeds complete');
  });
  worker.on('error', reject);
  worker.on('exit', code => code ? reject(new Error('worker exit '+code)) : resolve());
})));
assert.equal(groups.size, seeds.length);
const header = 'seed,hi,ni,push,state_backward,state_ols,effect_backward,effect_ols,zero,linear,open_loop';
const rows = seeds.flatMap(s=>groups.get(s));
const target = new URL('results.csv',import.meta.url);
if (process.argv.includes('--write')) {
  writeFileSync(target,[header,...rows.map(r=>r.join(','))].join('\n')+'\n');
} else {
  const [fields,...lines] = readFileSync(target,'utf8').trimEnd().split(/\r?\n/);
  assert.equal(header, fields);
  assert.equal(lines.length, rows.length);
  lines.forEach((line,i) => {
    const values = line.split(',');
    assert.equal(values.length,rows[i].length);
    values.forEach((v,j) => assert.ok(v.trim() && Math.abs(Number(v)-rows[i][j]) <= (j<4 ? 0 : 1e-12),
                                       'mismatch at row '+(i+2)+', column '+(j+1)));
  });
  console.log('Verified', rows.length, 'archived scenarios');
}

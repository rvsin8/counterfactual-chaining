import { readFileSync, writeFileSync } from 'node:fs';
const source = new URL('../demo/simulation.js', import.meta.url);
const html = new URL('../demo/index.html', import.meta.url);
const text = readFileSync(html, 'utf8');
const core = readFileSync(source, 'utf8');
const start = '// BEGIN INLINE SIMULATION\n';
const end = '// END INLINE SIMULATION';
if (text.split(start).length !== 2 || text.split(end).length !== 2) {
  throw new Error('Expected exactly one pair of inline simulation markers.');
}
const bounds = text.split(start);
const remaining = bounds[1].split(end);
const result = bounds[0] + start + core + end + remaining[1];
if (process.argv.includes('--check')) {
  if (result !== text) throw new Error('Inline demo differs from simulation.js; run node scripts/embed-simulation.mjs.');
  console.log('PASS: offline HTML contains exact current simulation source.');
} else {
  writeFileSync(html, result);
}

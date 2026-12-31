"""Recompute the paired-seed analysis using only Python's standard library."""
import argparse
import csv
from hashlib import sha256
from itertools import product
import json
from math import fsum, isfinite
from pathlib import Path
import random

ROOT = Path(__file__).resolve().parent
PROTOCOL = ROOT / 'protocol.json'
CSV = ROOT / 'results.csv'
FIELDS = 'state_backward state_ols effect_backward effect_ols zero linear open_loop'.split()


def average(values):
    return fsum(values) / len(values)


def read_blocks(path, protocol):
    plan = protocol['followup']
    first = plan['first_seed']
    fresh = list(range(first, first + plan['count']))
    seeds = protocol['exploratory_seeds'] + fresh
    cells = list(product(protocol['sampling_indices'], protocol['noise_indices'],
                         protocol['pushes']))
    if len(set(seeds)) != 72 or len(seeds) != 72 or len(fresh) != 64:
        raise ValueError('Expected 8 original and 64 distinct follow-up seeds')
    if len(cells) != 27 or len(set(cells)) != 27:
        raise ValueError('Invalid grid')
    with path.open(newline='') as stream:
        rows = csv.reader(stream, strict=True)
        if next(rows, None) != ['seed', 'hi', 'ni', 'push', *FIELDS]:
            raise ValueError('Wrong header')
        blocks = []
        for seed in seeds:
            block = []
            for cell in cells:
                row = list(map(float, next(rows, [])))
                if len(row) != 11 or row[:4] != [seed, *cell]:
                    raise ValueError(f'Missing or misplaced scenario {seed} {cell}')
                if not all(isfinite(v) and v >= 0 for v in row[4:]):
                    raise ValueError(f'Invalid RMS in scenario {seed} {cell}')
                block.append(row[4:])
            blocks.append(block)
        if next(rows, None) is not None:
            raise ValueError('Additional scenario after grid')
    return blocks[:-len(fresh)], blocks[-len(fresh):]


def describe(blocks):
    means = [[average(col) for col in zip(*block)] for block in blocks]
    reversals = sum(b - a < -1e-12 and d - c > 1e-12
                    for block in blocks for a, b, c, d, *_ in block)
    deltas = [(b - a, d - c) for a, b, c, d, *_ in means]
    return dict(seeds=len(blocks), cells=sum(map(len, blocks)),
                cell_reversals=reversals,
                means=dict(zip(FIELDS, map(average, zip(*means)))),
                ols_minus_backward=list(map(average, zip(*deltas)))), deltas


def summarize():
    old, new = read_blocks(CSV, json.loads(PROTOCOL.read_bytes()))
    exploratory, _ = describe(old)
    followup, paired = describe(new)
    rng = random.Random(7719)
    samples = [list(map(average, zip(*rng.choices(paired, k=len(paired)))))
               for _ in range(10_000)]
    state, effect = ([x[250], x[9749]] for x in map(sorted, zip(*samples)))
    followup.update(state_interval=state, effect_interval=effect,
                    decision='mean reversal' if state[1] < 0 < effect[0] else 'unresolved')
    return dict(exploratory=exploratory, followup=followup,
                sha256={p.name: sha256(p.read_bytes()).hexdigest() for p in (PROTOCOL, CSV)})


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--write', action='store_true')
    out = ROOT / 'summary.json'
    content = json.dumps(summarize(), indent=2, allow_nan=False) + '\n'
    if parser.parse_args().write:
        out.write_text(content)
    elif out.read_text() != content:
        raise SystemExit('Paired analysis or input digest differs from the archive')
    else:
        print('Verified paired analysis and input digests')

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const st = require('../src/sim/stats.js');
const core = require('../src/sim/core.js');

test('mean, std and median', () => {
  assert.equal(st.mean([1, 2, 3, 4]), 2.5);
  assert.ok(Math.abs(st.std([2, 4, 4, 4, 5, 5, 7, 9]) - 2.138) < 0.001);
  assert.equal(st.median([5, 1, 3]), 3);
  assert.equal(st.median([1, 2, 3, 4]), 2.5);
});

test('95% confidence interval is centred on the mean and shrinks with more data', () => {
  const small = st.ci95([10, 12, 11, 13, 9]);
  const big = st.ci95([10, 12, 11, 13, 9, 10, 12, 11, 13, 9, 10, 12, 11, 13, 9, 10, 12, 11, 13, 9]);
  assert.ok(Math.abs((small[0] + small[1]) / 2 - 11) < 1e-9);
  assert.ok(big[1] - big[0] < small[1] - small[0]);
});

test('Wilcoxon signed-rank on the classic 1945 paired data (W+ = 40, p about 0.04)', () => {
  const x = [1.83, 0.50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30];
  const y = [0.878, 0.647, 0.598, 2.05, 1.06, 1.29, 1.06, 3.14, 1.29];
  const r = st.wilcoxon(x, y);
  assert.equal(r.n, 9);
  assert.equal(r.wPlus, 40);
  assert.ok(r.p > 0.03 && r.p < 0.06, 'p = ' + r.p);
});

test('Wilcoxon: identical samples give p = 1, a clear shift gives a tiny p', () => {
  const a = Array.from({ length: 30 }, (_, i) => i + 1);
  assert.equal(st.wilcoxon(a, a).p, 1);
  const b = a.map((v) => v + 5 + (v % 3) * 0.1);
  assert.ok(st.wilcoxon(b, a).p < 0.001);
});

test('the PRNG is deterministic and roughly uniform', () => {
  const r1 = core.mulberry32(42), r2 = core.mulberry32(42);
  let sum = 0;
  for (let i = 0; i < 5000; i++) { const v = r1(); assert.equal(v, r2()); sum += v; }
  assert.ok(Math.abs(sum / 5000 - 0.5) < 0.02);
});

/**
 * Traffic Shift - small statistics helpers (no dependencies).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.TS = root.TS || {}; root.TS.stats = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function std(a) {
    if (a.length < 2) return 0;
    const m = mean(a);
    return Math.sqrt(a.reduce(function (x, y) { return x + (y - m) * (y - m); }, 0) / (a.length - 1));
  }
  function median(a) {
    const b = a.slice().sort(function (x, y) { return x - y; });
    const n = b.length;
    return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2;
  }

  // two-sided 97.5% Student-t quantile (exact table for small df, 1.96 beyond)
  const T975 = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228,
    11: 2.201, 12: 2.179, 13: 2.16, 14: 2.145, 15: 2.131, 16: 2.12, 17: 2.11, 18: 2.101, 19: 2.093, 20: 2.086,
    21: 2.08, 22: 2.074, 23: 2.069, 24: 2.064, 25: 2.06, 26: 2.056, 27: 2.052, 28: 2.048, 29: 2.045, 30: 2.042 };
  function tCrit(df) { return df >= 31 ? 1.96 : (T975[df] || 1.96); }
  function ci95(a) {
    const m = mean(a);
    const h = a.length > 1 ? tCrit(a.length - 1) * std(a) / Math.sqrt(a.length) : 0;
    return [m - h, m + h];
  }

  function erf(x) { // Abramowitz-Stegun 7.1.26
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  function normCdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }

  /**
   * Wilcoxon signed-rank test for paired samples (normal approximation with tie and continuity
   * correction). Returns { n, wPlus, z, p } where p is two-sided; n counts the non-zero differences.
   * Use with n >= ~10 pairs.
   */
  function wilcoxon(a, b) {
    const d = [];
    for (let i = 0; i < a.length; i++) { const v = a[i] - b[i]; if (v !== 0) d.push(v); }
    const n = d.length;
    if (n === 0) return { n: 0, wPlus: 0, z: 0, p: 1 };
    const idx = d.map(function (v, i) { return i; }).sort(function (i, j) { return Math.abs(d[i]) - Math.abs(d[j]); });
    const rank = new Array(n);
    let tieTerm = 0;
    for (let i = 0; i < n;) {
      let j = i;
      while (j + 1 < n && Math.abs(d[idx[j + 1]]) === Math.abs(d[idx[i]])) j++;
      const r = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) rank[idx[k]] = r;
      const t = j - i + 1;
      tieTerm += t * t * t - t;
      i = j + 1;
    }
    let wPlus = 0;
    for (let i = 0; i < n; i++) if (d[i] > 0) wPlus += rank[i];
    const mu = n * (n + 1) / 4;
    const sigma = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - tieTerm / 48);
    if (sigma === 0) return { n: n, wPlus: wPlus, z: 0, p: 1 };
    const diff = wPlus - mu;
    const z = (diff - 0.5 * Math.sign(diff)) / sigma;
    const p = Math.min(1, 2 * (1 - normCdf(Math.abs(z))));
    return { n: n, wPlus: wPlus, z: z, p: p };
  }

  return { mean: mean, std: std, median: median, ci95: ci95, tCrit: tCrit, normCdf: normCdf, wilcoxon: wilcoxon };
});

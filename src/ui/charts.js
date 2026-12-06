/**
 * Traffic Shift - two tiny canvas charts (no libraries): a multi-line chart and a bar chart with
 * confidence-interval whiskers. Colours come from the page's CSS variables so both themes work.
 */
(function (root, factory) {
  root.TS = root.TS || {};
  root.TS.charts = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function prep(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.direction = 'ltr';
    return { ctx: ctx, w: w, h: h };
  }
  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v || 1)));
    const m = v / p, steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (let i = 0; i < steps.length; i++) if (m <= steps[i]) return steps[i] * p;
    return 10 * p;
  }

  /**
   * series: [{ label, color, values: [y per x step], width?, dash? }]; xLabel / yLabel are strings.
   */
  function lineChart(canvas, series, opts) {
    opts = opts || {};
    const p = prep(canvas), ctx = p.ctx;
    const L = 40, R = 10, T = 10, B = 28;
    const pw = p.w - L - R, ph = p.h - T - B;
    let n = 0, ymax = 0;
    series.forEach(function (s) { n = Math.max(n, s.values.length); s.values.forEach(function (v) { if (v > ymax) ymax = v; }); });
    ymax = niceMax(ymax * 1.05);
    const X = function (i) { return L + pw * (n <= 1 ? 0 : i / (n - 1)); };
    const Y = function (v) { return T + ph * (1 - v / ymax); };
    ctx.font = '11px Heebo, system-ui, sans-serif';
    ctx.fillStyle = css('--muted'); ctx.strokeStyle = css('--line'); ctx.lineWidth = 1;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let g = 0; g <= 4; g++) {
      const v = ymax * g / 4, y = Y(v);
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
      ctx.fillText(String(Math.round(v)), L - 6, y);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const stepX = n > 100 ? 30 : 15;
    for (let i = 0; i < n; i += stepX) ctx.fillText(String(i), X(i), T + ph + 6);
    series.forEach(function (s) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 1.8;
      ctx.setLineDash(s.dash || []);
      ctx.beginPath();
      s.values.forEach(function (v, i) { if (i === 0) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v)); });
      ctx.stroke();
    });
    ctx.setLineDash([]);
    if (opts.xLabel) { ctx.fillStyle = css('--muted'); ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(opts.xLabel, p.w - R, p.h - 1); }
  }

  /** items: [{ label, value, lo, hi, color }] */
  function barChart(canvas, items, opts) {
    opts = opts || {};
    const p = prep(canvas), ctx = p.ctx;
    const L = 38, R = 8, T = 16, B = 34;
    const pw = p.w - L - R, ph = p.h - T - B;
    let ymax = 0;
    items.forEach(function (it) { ymax = Math.max(ymax, it.hi != null ? it.hi : it.value); });
    ymax = niceMax(ymax * 1.08);
    const Y = function (v) { return T + ph * (1 - v / ymax); };
    ctx.font = '11px Heebo, system-ui, sans-serif';
    ctx.fillStyle = css('--muted'); ctx.strokeStyle = css('--line'); ctx.lineWidth = 1;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let g = 0; g <= 4; g++) {
      const v = ymax * g / 4, y = Y(v);
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
      ctx.fillText(String(Math.round(v)), L - 6, y);
    }
    const slot = pw / items.length, bw = Math.min(54, slot * 0.6);
    items.forEach(function (it, i) {
      const cx = L + slot * (i + 0.5);
      ctx.fillStyle = it.color;
      ctx.fillRect(cx - bw / 2, Y(it.value), bw, T + ph - Y(it.value));
      if (it.lo != null) {
        ctx.strokeStyle = css('--fg'); ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, Y(it.lo)); ctx.lineTo(cx, Y(it.hi));
        ctx.moveTo(cx - 6, Y(it.lo)); ctx.lineTo(cx + 6, Y(it.lo));
        ctx.moveTo(cx - 6, Y(it.hi)); ctx.lineTo(cx + 6, Y(it.hi));
        ctx.stroke();
      }
      ctx.fillStyle = css('--fg'); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.font = '700 12px Heebo, system-ui, sans-serif';
      ctx.fillText(it.value.toFixed(1), cx, Y(it.hi != null ? it.hi : it.value) - 3);
      ctx.font = '12px Heebo, system-ui, sans-serif'; ctx.fillStyle = css('--muted'); ctx.textBaseline = 'top';
      ctx.fillText(it.label, cx, T + ph + 8);
    });
  }

  return { lineChart: lineChart, barChart: barChart };
});

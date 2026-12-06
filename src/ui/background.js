/**
 * Traffic Shift - procedural "orthophoto" background: an aerial view of the city (roofs, parks,
 * parking lots, fields, trees, sidewalks, crosswalks) drawn once per map size and theme.
 * The layout is seeded from the map size, so a given level always looks the same.
 */
(function (root, factory) {
  root.TS = root.TS || {};
  root.TS.background = factory(root.TS.core);
})(typeof self !== 'undefined' ? self : this, function (core) {
  'use strict';
  const CFG = core.CFG;

  const ROOFS = [['#b6b1a8', '#a29d95'], ['#a7664b', '#8f5640'], ['#8c9399', '#79808a'], ['#c8c0b2', '#b4ac9d'],
    ['#5f6b73', '#505b62'], ['#d6cfc2', '#c3bbad'], ['#9b7b63', '#876a55']];
  const CANOPY = ['#3f6b34', '#4f7d3d', '#35592e', '#5d8a45', '#2f5129'];
  const CARCOL = ['#c2c7cc', '#2b2f36', '#a33b32', '#e8e8e8', '#3d6fb0', '#d9c46a', '#5b6770'];

  /**
   * net: the network; view: { pad, scale, dpr, WW, HH } (world units are metres);
   * px: { w, h } canvas size in device pixels; dark: boolean. Returns a canvas.
   */
  function build(net, view, px, dark) {
    const canvas = document.createElement('canvas');
    canvas.width = px.w; canvas.height = px.h;
    const g = canvas.getContext('2d');
    const pad = view.pad, E = CFG.E, D = CFG.D, half = CFG.box / 2, sw = 3.5;
    const k = view.dpr * view.scale;
    const rnd = core.mulberry32(net.R * 100 + net.C * 10 + 7);

    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = '#6d8250'; g.fillRect(0, 0, view.WW, view.HH);
    g.translate(pad, pad);
    const X0 = -pad, X1 = net.W + pad, Y0 = -pad, Y1 = net.H + pad;

    function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
    function C(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
    function tree(x, y, r) {
      C(x + r * 0.35, y + r * 0.45, r * 1.02, 'rgba(0,0,0,.26)');
      C(x, y, r, CANOPY[(rnd() * CANOPY.length) | 0]);
      C(x - r * 0.28, y - r * 0.3, r * 0.55, 'rgba(255,255,255,.13)');
    }

    const xs = [], ys = [];
    for (let c = 0; c < net.C; c++) xs.push(E + c * D);
    for (let r = 0; r < net.R; r++) ys.push(E + r * D);
    function intervals(lines, a, b) {
      const out = []; let prev = a; const edge = half + sw;
      lines.forEach(function (l) { out.push([prev, l - edge]); prev = l + edge; });
      out.push([prev, b]);
      return out;
    }

    function parcel(x, y, w, h) {
      if (w < 8 || h < 8) return;
      const t = rnd();
      if (t < 0.56) { // buildings
        R(x, y, w, h, '#8e9087');
        const ls = 19 + rnd() * 7, cols = Math.max(1, Math.floor(w / ls)), rows = Math.max(1, Math.floor(h / ls));
        const lw = w / cols, lh = h / rows;
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const gap = 2.2 + rnd() * 2;
          const ox = x + i * lw + gap, oy = y + j * lh + gap;
          const bw = lw - 2 * gap - rnd() * lw * 0.28, bh = lh - 2 * gap - rnd() * lh * 0.28;
          if (bw < 5 || bh < 5) continue;
          if (rnd() < 0.12) { tree(ox + bw / 2, oy + bh / 2, 3 + rnd() * 2); continue; }
          R(ox + 1.6, oy + 1.6, bw, bh, 'rgba(0,0,0,.30)');
          const rf = ROOFS[(rnd() * ROOFS.length) | 0];
          if (bw >= bh) { R(ox, oy, bw / 2, bh, rf[0]); R(ox + bw / 2, oy, bw / 2, bh, rf[1]); }
          else { R(ox, oy, bw, bh / 2, rf[0]); R(ox, oy + bh / 2, bw, bh / 2, rf[1]); }
          if (rnd() < 0.35) R(ox + bw * 0.6, oy + bh * 0.25, 2.2, 2.2, 'rgba(60,60,60,.55)');
        }
      } else if (t < 0.78) { // park
        R(x, y, w, h, '#6f8a4e');
        g.strokeStyle = '#cdbf9c'; g.lineWidth = 1.5; g.beginPath();
        const py = y + h * (0.3 + rnd() * 0.4); g.moveTo(x, py);
        for (let u = 0; u <= w; u += 6) g.lineTo(x + u, py + Math.sin(u / 14 + rnd()) * 3);
        g.stroke();
        const n = Math.floor(w * h / 110);
        for (let q = 0; q < n; q++) tree(x + 2 + rnd() * (w - 4), y + 2 + rnd() * (h - 4), 2.4 + rnd() * 3);
      } else if (t < 0.9) { // parking lot
        R(x, y, w, h, '#74777b');
        g.strokeStyle = 'rgba(240,240,240,.7)'; g.lineWidth = 0.3;
        for (let yy = y + 4; yy < y + h - 3; yy += h < 40 ? 9 : 16) {
          for (let xx = x + 2; xx < x + w - 2; xx += 2.6) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 5); g.stroke(); }
        }
        for (let m = 0; m < w * h / 150; m++) {
          const cx = x + 3 + rnd() * (w - 6), cy = y + 3 + rnd() * (h - 8);
          R(cx + 0.5, cy + 0.5, 2.2, 4.4, 'rgba(0,0,0,.25)'); R(cx, cy, 2.2, 4.4, CARCOL[(rnd() * CARCOL.length) | 0]);
        }
      } else { // fields
        const horiz = rnd() < 0.5, cols2 = ['#8a9a55', '#9aa662', '#a8a470', '#7f8f4c', '#9b8f5b'];
        const len = horiz ? h : w; let pos = 0;
        while (pos < len) {
          const sz = Math.min(len - pos, 5 + rnd() * 5), cc = cols2[(rnd() * cols2.length) | 0];
          if (horiz) R(x, y + pos, w, sz, cc); else R(x + pos, y, sz, h, cc);
          pos += sz;
        }
      }
    }
    const bx = intervals(xs, X0, X1), by = intervals(ys, Y0, Y1);
    bx.forEach(function (a) { by.forEach(function (b) { parcel(a[0], b[0], a[1] - a[0], b[1] - b[0]); }); });

    // sidewalks, asphalt, markings
    ys.forEach(function (y) { R(X0, y - half - sw, X1 - X0, 2 * (half + sw), '#b4b3ab'); });
    xs.forEach(function (x) { R(x - half - sw, Y0, 2 * (half + sw), Y1 - Y0, '#b4b3ab'); });
    ys.forEach(function (y) { R(X0, y - half, X1 - X0, 2 * half, '#4d5156'); });
    xs.forEach(function (x) { R(x - half, Y0, 2 * half, Y1 - Y0, '#4d5156'); });
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.3;
    ys.forEach(function (y) { [-1, 1].forEach(function (sg) { g.beginPath(); g.moveTo(X0, y + sg * (half - 0.9)); g.lineTo(X1, y + sg * (half - 0.9)); g.stroke(); }); });
    xs.forEach(function (x) { [-1, 1].forEach(function (sg) { g.beginPath(); g.moveTo(x + sg * (half - 0.9), Y0); g.lineTo(x + sg * (half - 0.9), Y1); g.stroke(); }); });
    g.strokeStyle = 'rgba(236,228,200,.85)'; g.lineWidth = 0.45; g.setLineDash([4, 5]);
    ys.forEach(function (y) { g.beginPath(); g.moveTo(X0, y); g.lineTo(X1, y); g.stroke(); });
    xs.forEach(function (x) { g.beginPath(); g.moveTo(x, Y0); g.lineTo(x, Y1); g.stroke(); });
    g.setLineDash([]);
    net.inters.forEach(function (i) {
      R(i.x - half, i.y - half, 2 * half, 2 * half, '#4d5156');
      for (let o = -half + 1.4; o < half - 1.4; o += 1.7) {
        R(i.x + 5.4, i.y + o, 3.4, 0.85, 'rgba(255,255,255,.82)');
        R(i.x - 8.8, i.y + o, 3.4, 0.85, 'rgba(255,255,255,.82)');
        R(i.x + o, i.y + 5.4, 0.85, 3.4, 'rgba(255,255,255,.82)');
        R(i.x + o, i.y - 8.8, 0.85, 3.4, 'rgba(255,255,255,.82)');
      }
    });

    // street trees
    function streetTrees(horizontal, line) {
      const from = horizontal ? X0 : Y0, to = horizontal ? X1 : Y1;
      for (let t = from + 8; t < to; t += 26 + rnd() * 8) {
        let nearI = false;
        net.inters.forEach(function (i) {
          const d = horizontal ? Math.abs(i.x - t) + Math.abs(i.y - line) : Math.abs(i.y - t) + Math.abs(i.x - line);
          if (d < 24) nearI = true;
        });
        if (nearI) continue;
        [-1, 1].forEach(function (sg) {
          if (rnd() < 0.7) {
            const off = sg * (half + sw * 0.5);
            if (horizontal) tree(t, line + off, 2 + rnd() * 1.2); else tree(line + off, t, 2 + rnd() * 1.2);
          }
        });
      }
    }
    ys.forEach(function (y) { streetTrees(true, y); });
    xs.forEach(function (x) { streetTrees(false, x); });

    // film grain
    const grains = Math.floor((X1 - X0) * (Y1 - Y0) / 6);
    for (let z = 0; z < grains; z++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.045)';
      g.fillRect(X0 + rnd() * (X1 - X0), Y0 + rnd() * (Y1 - Y0), 0.9, 0.9);
    }
    if (dark) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(6,12,18,.45)'; g.fillRect(0, 0, px.w, px.h); }
    return canvas;
  }

  return { build: build };
});

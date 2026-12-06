#!/usr/bin/env node
/**
 * Builds dist/traffic-shift.html: the whole game (HTML, CSS, all scripts and the benchmark data) in
 * ONE file that can be e-mailed and opened by double-click, with no server and no internet
 * (without internet only the Google font falls back to a system font).
 *
 *   npm run build
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

html = html.replace(/<link rel="stylesheet" href="styles\.css">/, function () {
  return '<style>\n' + fs.readFileSync(path.join(root, 'styles.css'), 'utf8') + '\n</style>';
});
html = html.replace(/<script src="([^"]+)"><\/script>/g, function (m, src) {
  const file = path.join(root, src);
  if (!fs.existsSync(file)) { console.warn('skipping missing script', src); return ''; }
  const code = fs.readFileSync(file, 'utf8').replace(/<\/script>/gi, '<\\/script>');
  return '<script>\n' + code + '\n</script>';
});

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'traffic-shift.html');
fs.writeFileSync(out, html);
console.log('wrote', path.relative(root, out), (fs.statSync(out).size / 1024).toFixed(0) + ' KB');

#!/usr/bin/env node
/**
 * Compares human rounds exported from the game ("ייצוא הסיבובים שלי" -> traffic-shift-rounds.json)
 * with the four algorithms on exactly the same traffic (same level, scenario, seed and length).
 *
 *   node experiments/analyze-human.js path/to/traffic-shift-rounds.json
 *
 * For every (level, scenario) with at least 6 human rounds it prints the mean cars per minute of the
 * players and of each algorithm on the same seeds, and a paired Wilcoxon test of the players against
 * the best algorithm. Rounds from several players can simply be concatenated into one JSON array.
 */
'use strict';
const fs = require('fs');
const core = require('../src/sim/core.js');
const controllers = require('../src/sim/controllers.js');
const runner = require('../src/sim/runner.js');
const stats = require('../src/sim/stats.js');

const file = process.argv[2];
if (!file) { console.error('usage: node experiments/analyze-human.js rounds.json'); process.exit(1); }
const rounds = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!Array.isArray(rounds)) { console.error('expected a JSON array of rounds'); process.exit(1); }

const groups = {};
for (const r of rounds) {
  if (r.who && r.who !== 'human') continue;
  const key = [r.level, r.scen, r.duration].join('|');
  (groups[key] = groups[key] || []).push(r);
}

const names = {}; controllers.ORDER.forEach((k) => { names[k] = controllers.INFO[k].name; });
console.log(`${rounds.length} rounds read\n`);
for (const key of Object.keys(groups)) {
  const [level, scen, dur] = key.split('|');
  const list = groups[key];
  // one value per seed: the best round the player(s) had on that seed
  const bySeed = {};
  for (const r of list) bySeed[r.seed] = Math.max(bySeed[r.seed] || 0, r.thr);
  const seeds = Object.keys(bySeed).map(Number);
  const human = seeds.map((s) => bySeed[s]);
  const algo = {};
  controllers.ORDER.forEach((k) => { algo[k] = seeds.map((s) => runner.run({ level, scen, ctrl: k, duration: +dur, seed: s }).thr); });
  const best = controllers.ORDER.slice().sort((a, b) => stats.mean(algo[b]) - stats.mean(algo[a]))[0];
  console.log(`${core.LEVELS[level].name} | ${core.SCENARIOS[scen].name} | ${dur} s | ${list.length} rounds on ${seeds.length} seeds`);
  console.log(`  players        ${stats.mean(human).toFixed(1)} cars/min`);
  controllers.ORDER.forEach((k) => console.log(`  ${names[k].padEnd(14)} ${stats.mean(algo[k]).toFixed(1)}`));
  if (seeds.length >= 6) {
    const w = stats.wilcoxon(human, algo[best]);
    console.log(`  players vs ${names[best]}: Wilcoxon p = ${w.p.toFixed(3)} (n = ${w.n})`);
  } else {
    console.log('  (fewer than 6 seeds: no significance test)');
  }
  console.log('');
}

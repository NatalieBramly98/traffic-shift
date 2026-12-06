/**
 * Traffic Shift - headless runs (no drawing). Used by the experiments, the tests and by the game
 * itself to compute the algorithm results shown next to the player's score.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./controllers.js'));
  else { root.TS = root.TS || {}; root.TS.runner = factory(root.TS.core, root.TS.controllers); }
})(typeof self !== 'undefined' ? self : this, function (core, controllers) {
  'use strict';

  /** opts: { level, scen, ctrl: key | controller object, duration, seed } -> result object */
  function run(opts) {
    const ctrl = typeof opts.ctrl === 'string' ? controllers.make(opts.ctrl) : opts.ctrl;
    const s = core.makeSim({ level: opts.level, scen: opts.scen, seed: opts.seed, duration: opts.duration, controller: ctrl });
    const steps = Math.round(opts.duration / core.CFG.dt);
    for (let i = 0; i < steps; i++) s.step();
    const r = s.result();
    r.redRuns = s.redRuns; r.overlaps = s.overlaps; r.arrivals = s.arrivalsTotal;
    return r;
  }

  /** every algorithm on the same traffic -> { fixed, webster, actuated, maxpressure } */
  function compareAll(level, scen, duration, seed) {
    const out = {};
    controllers.ORDER.forEach(function (k) {
      out[k] = run({ level: level, scen: scen, ctrl: k, duration: duration, seed: seed });
    });
    return out;
  }

  /** 1-3 stars from how the player's score ranks against the algorithms on the same traffic */
  function stars(thr, algoResults) {
    const v = controllers.ORDER.map(function (k) { return algoResults[k].thr; }).sort(function (a, b) { return a - b; });
    if (thr >= v[v.length - 1]) return 3;
    if (thr >= v[v.length - 2]) return 2;
    if (thr >= v[0]) return 1;
    return 0;
  }

  return { run: run, compareAll: compareAll, stars: stars };
});

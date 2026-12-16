# CLAUDE.md — Traffic Shift

Hand-off and working guide for Claude Code. Read this first: it says what the project is, what has been built, what the team decided, what is still open, and the rules to keep.

## What this is

A two-person mini software project for the course **"נושאים ביישומים של מדעי המחשב" (232.1.4741)**, lecturer Prof. Moshe Sipper. **Due Friday 15 January 2027.** It is graded on the **final report**, which is this repo's `README.md` (Hebrew), submitted as a GitHub repo with code plus README.

For a "system/software" project the README must contain: introduction, system characterization, implementation description, demonstration (screenshots/video), conclusions. Group members' names at the top, no ID numbers. The lecturer already **approved the idea**.

**The game:** *Traffic Shift*. A human switches traffic lights in real time to maximize cars per minute, and the result is compared with traffic-control algorithms on **identical traffic**.

Team: Natalie Bramly and Ziv (Ziv's surname is still missing from the README team line and from `LICENSE`).

## Status (what exists and works)

- **Simulator** (`src/sim/core.js`): deterministic discrete-time microsimulation (dt 0.1 s, step counter, no float time), 1-D lane tracks, car following `v = sqrt(2·b·(gap−s0))`, yellow 3 s, all-red 1.5 s, minimum green 8 s, box-blocking avoidance, Poisson arrivals from per-lane seeds, ambulance event, virtual entry queue counted in waits. Levels 1x1, 1x2, 2x2, 2x3. Scenarios: normal, rush, event, emergency.
- **Controllers** (`src/sim/controllers.js`, `ORDER = fixed, webster, actuated, maxpressure, ea`): four classical ones plus the evolved `ea`.
- **EA** (`src/sim/ea.js` search, `src/sim/ea-genome.js` installed weights): a rule with 7 weights, `score = w0 + w1·Δpressure + w2·cars(other) + w3·cars(current) + w4·green/10 + w5·amb(other) + w6·amb(current)`, switch if score > 0. Found by a genetic algorithm (pop 24, 40 generations, tournament 3, BLX-0.3 crossover, Gaussian mutation, 2 elites; 6 fresh training seeds per generation from 101–200; fitness = mean cars/min minus 0.02·ambulance delay). Final genome picked on validation seeds 201–230.
- **Game UI** (`index.html`, `styles.css`, `src/ui/*`): Hebrew RTL, tabs play / benchmark / about, light and dark, mobile. Human rounds are logged (every click with queue state) in `localStorage` key `traffic-shift-rounds-v1` and exportable as JSON. URL params: `?demo=round` (scripted player, **not a human**), `?tab=`, `?level=`, `?scen=`, `?seed=`, `?ctrl=`, `?warm=`.
- **Experiments** (`experiments/`): `tune.js` (grid-tunes fixed/actuated/maxpressure on seeds 101–110), `benchmark.js` (30 seeds × 4 levels × 4 scenarios × 5 controllers = 2,400 runs → `results/`), `evolve.js` (trains and tests the EA), `analyze-human.js` (Wilcoxon of exported human rounds vs algorithms).
- **Tests:** 21 pass (`npm test`, which runs `node --test tests/*.test.js`; do **not** use `node --test tests/` — it fails on Node 26).
- **Single-file build:** `npm run build` → `dist/traffic-shift.html` (about 133 KB, works from `file://`, no server).
- **Docs:** README sections 1–5 are complete and match the numbers below; screenshots in `docs/screenshots/`, `docs/demo.gif`, `docs/demo.mp4`.

## Results (seeds 1–30, never seen by tuning or training)

Mean over the 16 level × scenario cells, cars/min: **EA 46.3**, Max-pressure 45.0, Actuated 42.9, Fixed-time 42.4, Webster 37.2. EA wins 16/16 cells (average rank 1.00; Max-pressure 2.19), significant (Wilcoxon p<0.05, best vs second) in 12 of 16. Two more random starts: 46.2 and 46.3, again 16/16. Training only on normal+rush: 46.3 and 16/16, so it transfers to unseen scenarios. Full tables: `results/summary.md`, `results/ea.md`.

## Decisions the team made (and why)

1. **Idea:** the traffic-light game (over an earlier "Cupid's Chaos" matching idea, shelved). The lecturer approved it.
2. **Comparison design:** same seed ⇒ identical traffic for the player and every controller, so comparisons are paired and Wilcoxon applies.
3. **Fair baselines:** fixed/actuated/maxpressure are tuned on seeds 101–110, disjoint from the benchmark seeds 1–30, so they are not strawmen. Webster is a formula and has nothing to tune.
4. **Added an EA as a fifth opponent** ("option A": an algorithm of our own, with experiments). It is trained **before** the game, in simulation only.
5. **UI wording:** the Hebrew word "זרע" for *seed* confused users; the UI says **"מספר תנועה"** instead (the README defines "זרע (seed)" once).
6. **Repo is public** (made public on 2026-12-16 so the lecturer can open it), committed under the GitHub no-reply identity.

## Honest limits — keep these in the report, do not overclaim

- **No user study yet.** Every result is algorithm-vs-algorithm. Never present the scripted `?demo=round` player as a human, and do not claim anything about "human vs algorithm" until real rounds are collected and analyzed.
- **The EA does not learn from the player.** That was the original idea and is only a possible continuation.
- **The EA's ambulance weights do nothing.** Zeroing them changes ambulance delay by less than 1 s. Its lower ambulance delay comes from better general flow, not priority. Do not write that it "learned to give way".
- **Fairness vs the baselines:** the EA has 7 parameters, the classical ones 2–3, and it had a larger search. The conclusion must stay careful: automatic search beats hand-tuning *inside this simulator*.
- **Wins are inside the model**, not on real roads. No turns, pedestrians, lane changes or green waves. Rounds are 2 minutes starting from an empty road.
- The citations Webster (1958, Road Research Technical Paper 39) and Varaiya (2013, Transportation Research Part C 36) were written from memory — **verify them** before submission.
- The EA is now a strong opponent, so most human players will probably not beat it. That is a result, not a bug.

## Open decisions (options discussed, with rough effort)

| # | Option | Effort | Status |
|---|---|---|---|
| A | EA as opponent | 1 day | **Done** |
| B | Shared control: human and EA split intersections during play; conditions human / algorithm / both | 1 day | Recommended next |
| C | EA that learns from the player's clicks | 2–3 days | Optional, only if time remains |
| D | **User study**: 15–20 people play 5–10 traffic numbers, export JSON, run `analyze-human.js` | 1–2 days (mostly recruiting) | Needed in practice — the main open question is unanswered without it |
| E | Simulator validation: saturation flow, sensitivity to parameters | 0.5 day | Cheap, recommended |
| F | Robustness: train on one scenario, test on another | 0.5 day | Partly done (normal+rush → all) |
| G | Model extensions (turns, multi-lane, green wave) | 2–4 days | Not recommended, high risk |
| H | Polish: GitHub Pages link for the game, CI for tests, PDF report, Ziv's surname, verify citations (repo is already public) | 0.5–1 day | Recommended |

Recommended path: **B + D + F + H**, with E if cheap. Still to agree with Ziv: who recruits players and by when, who writes which report section, and whether to ask the lecturer if an EA is expected or a bonus.

## Commands

```bash
npm test                         # 21 tests
npm run bench                    # benchmark, writes results/
npm run tune                     # tune classical controllers (results/tuning.md)
npm run evolve                   # train + test the EA (~3.5 min), writes results/ea.md/.json
npm run evolve -- --install      # same, and install the winning genome into src/sim/ea-genome.js
npm run analyze -- rounds.json   # human rounds vs algorithms
npm run build                    # dist/traffic-shift.html
npm run serve                    # python3 -m http.server 8080
```

If you change a controller, the simulator or the genome, re-run `npm run bench`, `npm run build`, and update the README tables (`results/summary.md` is generated; the README copies its numbers).

## Code conventions

- No dependencies. Core files are UMD modules: the same file runs in the browser (`TS.*` namespace) and in Node (`require`). Load order in `index.html` matters (`ea-genome.js` before `controllers.js`).
- The simulator must stay **deterministic** (step counter, seeded `mulberry32`). A change that breaks determinism breaks every comparison and the tests.
- A controller is `{ decide(sim, intersection) -> boolean, init?(sim) }`. The simulator enforces yellow, all-red and minimum green for everyone, so controllers cannot cheat safety.
- Benchmark seeds are 1–30; tuning uses 101–110; EA training uses 101–200 and validation 201–230. Keep them disjoint.
- UI text is Hebrew, RTL. Number ranges in RTL text need `dir="ltr"` (`<bdi>`), otherwise "2–3" renders reversed.
- Stars rank the player among the algorithms on identical traffic, so adding a controller to `ORDER` changes them.

## Working with git

Remote `origin` is `https://github.com/NatalieBramly98/traffic-shift` (public; Ziv was added as a collaborator). Since it is public, never put e-mail addresses, ID numbers or credentials in the repo.

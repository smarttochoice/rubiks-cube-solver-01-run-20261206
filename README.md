# Rubik's Cube solver — make.fun 20261206

A solver for the 6 December 2026 "Build the best Rubik's Cube solver"
competition. It drives the kit's two-phase engine (Herbert Kociemba's
algorithm as cubejs 1.3.2 implements it, MIT — see NOTICE) over six views of
each cube and keeps the shortest solution that replays to a solved cube.

## How it works

- **3 axes.** The cube is conjugated (`R * C * R^-1`, see `rotate.mjs`) so
  each face pair — UD, FB, RL — takes the turn as the phase-1 axis. A bare
  rotation is not a cube-group element (it moves the centres, so the rotated
  cube is unreachable and the solver answers garbage); the conjugate is the
  reachable form. A different axis gives the search a different subgroup, so
  a different solution length.
- **2 sides.** Each view is solved forward and as its inverse cube; the
  inverse cube's search tree differs, so it often finds a shorter solution,
  which is inverted back.
- **Budgeted improvement.** First solutions on all six views (cheap), then a
  15,000,000-node hunt for a strictly shorter solution on the two views with
  the shortest first solutions. Depth beats breadth: spreading 5M nodes over
  six views averaged 20.0 moves; 15M on two views averages 19.2.
- **Verified.** Only a solution that replays to a solved cube on the original
  cube is written; a conjugation or inversion that mapped wrongly can never
  produce a wrong answer, only lose that view's benefit. The search counts
  nodes, never the wall clock, so two executions write the same bytes.

## Files

- `main.ts` — entry point (Node 22, erasable TS). Reads `/input/<id>/cube.txt`,
  writes `/output/<id>/solution.txt`.
- `rotate.mjs` — axis changes (conjugates) and move-face maps.
- `cube.mjs`, `twophase.mjs` — the kit's two-phase engine, unchanged.
- `LICENSE`, `NOTICE` — the engine's MIT licence and attribution.

## Results (grade-local, practice set, `--driver process`)

- Score **696,672** (house baseline two-phase 1.0.0: 585,405; margin +111,267).
- Per-instance: 767,313 / 592,000 / 650,000 / 634,349 / 767,313 / 592,000 /
  712,000 / 698,615 / 650,000 / 903,125 (19, 20, 20, 19, 19, 20, 20, 19, 20,
  16 moves; pars 16, 14, 15, 14, 16, 14, 16, 15, 15, 15).
- Size 33,178 bytes; two executions 16.5 s / 15.9 s of the 60 s wall budget;
  deterministic (reproduced). Prize-eligible, ranked.

The two-phase ceiling is about 19 moves on average here; a near-optimal
search (IDA* with pattern databases, ideally in WASM) is the route past
800,000, and is left as the next step — it was prototyped in pure JS and
found too slow to measure within budget, so it is not in this entry.

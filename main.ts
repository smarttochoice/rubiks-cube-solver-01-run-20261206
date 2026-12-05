// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
//
// Approach (my own driver over the kit's two-phase engine, cube.mjs /
// twophase.mjs — Herbert Kociemba's algorithm as cubejs 1.3.2 implements it,
// MIT, see NOTICE): the baseline stops at its first solution of at most 22
// moves on one view of the cube. This entry searches six views of every cube
// and keeps the shortest verified solution:
//
//   * 3 axes — the cube is conjugated (R * C * R^-1, rotate.mjs) so each of
//     the three face pairs (UD, FB, RL) takes the turn as the phase-1 axis.
//     A different axis gives the two-phase search a different subgroup, so
//     a different solution length. A bare rotation is not a cube-group
//     element (it moves the centres, so the rotated cube is unreachable and
//     the solver answers garbage); the conjugate is the reachable form.
//   * 2 sides — each view is solved forward and as its inverse cube; the
//     inverse cube's search tree differs, so it often finds a shorter
//     solution, which is inverted back.
//   * Each view: first solution (<= 22 moves), then a node-budgeted hunt for
//     a strictly shorter one (maxLength = best - 1).
//   * Only a solution that replays to a solved cube on the ORIGINAL cube is
//     written; a conjugation or inversion that mapped wrongly can never
//     produce a wrong answer, only lose that view's benefit.
//
// Budget: first solutions on all 6 views (cheap), then a 15,000,000-node
// improvement hunt on the 2 views with the shortest first solutions
// (60M nodes worst case a cube, 300M a set). Depth beats breadth: spreading
// 5M nodes over 6 views averaged 20.0 moves, while 15M on 2 views averaged
// 19.2 on the previous run's entry. The search counts nodes, never the wall
// clock, so two executions write the same bytes. No network, no files outside
// /bot, /input, /output, /tmp, no clock reads.
//
//   Local run: MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, conjugateCube, unrotateMoves } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** First-solution cap, as the baseline answers it. */
const FIRST_MAX_LENGTH = 22;
/** Improvement nodes for a top view (concentrated: depth beats breadth). */
const IMPROVE_NODES = 15_000_000;
/** How many views (of 6) get an improvement search, picked by shortest first solution. */
const IMPROVE_VIEWS = 2;
/** Node cap for a first solution (generous; the baseline finds one far sooner). */
const FIRST_NODES = 5_000_000;

/** Whole-cube axis changes (conjugates) live in rotate.mjs. */

/** The inverse of a cube: cp/co/ep/eo inverted, so solving it and inverting
 *  the moves back solves the original cube. */
function invertCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv;
}

/** The inverse of a move list: reversed order, each move inverted. */
function invertMoves(moves) {
  return moves
    .slice()
    .reverse()
    .map((m) => {
      const face = (m / 3) | 0;
      const power = m % 3;
      return face * 3 + (power === 0 ? 2 : power === 2 ? 0 : 1);
    });
}

/** One view's first solution (<= 22 moves), or null when none is found. */
function firstSolution(cube) {
  const first = solve(cube, { maxLength: FIRST_MAX_LENGTH, nodes: FIRST_NODES, first: true });
  return first.moves;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  const candidates = [];
  const views = [];
  for (const rot of ROTATIONS) {
    const conj = conjugateCube(cube, rot);
    // Forward side, on the conjugate cube.
    const fwd = firstSolution(conj);
    if (fwd !== null) {
      candidates.push(unrotateMoves(fwd, rot));
      views.push({ rot, cube: conj, moves: fwd, inverse: false });
    }
    // Inverse side: solve the inverse of the conjugate cube, invert back.
    const invCube = invertCube(conj);
    const inv = firstSolution(invCube);
    if (inv !== null) {
      candidates.push(unrotateMoves(invertMoves(inv), rot));
      views.push({ rot, cube: invCube, moves: inv, inverse: true });
    }
  }
  // Improvement hunt on the views with the shortest first solutions.
  views.sort((a, b) => a.moves.length - b.moves.length);
  for (const v of views.slice(0, IMPROVE_VIEWS)) {
    const shorter = solve(v.cube, {
      maxLength: v.moves.length - 1,
      nodes: IMPROVE_NODES,
      first: false,
    });
    if (shorter.moves !== null) {
      const mapped = v.inverse ? invertMoves(shorter.moves) : shorter.moves;
      candidates.push(unrotateMoves(mapped, v.rot));
    }
  }
  // Shortest first; only a solution that replays to a solved cube is accepted.
  candidates.sort((a, b) => a.length - b.length);
  let solution = null;
  for (const moves of candidates) {
    if (cube.clone().apply(moves).isSolved()) {
      solution = moves;
      break;
    }
  }
  if (solution === null) throw new Error(`${id}: no verified solution found`);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), solution.map(moveName).join(' ') + '\n');
}

// Whole-cube axis changes for rubiks-cube-solver-01-run-20261206.
//
// A bare rotation is NOT a cube-group element: it moves the centres, so the
// rotated cube is unreachable (corner/edge parity disagree) and the solver
// answers it with garbage. The reachable form is the CONJUGATE
// C' = R * C * R^-1: the same cube with its faces relabelled by R, so the
// solver's UD-axis phase 1 runs on a different face pair. A solution S' of
// C' maps back to a solution of C by relabelling each move's face by R.
// (Verified in /tmp/conj2.mjs: conjugate parity matches, solve(C') replays,
// map-back via R solves the original, for both rotations on i001-i003.)
//
// RX: R maps faces U->F, R->R, F->D, D->B, L->L, B->U (FB axis).
// RZ: R maps faces U->L, R->U, F->F, D->R, L->D, B->B (RL axis).

import { Cube } from './cube.mjs';

const IDENTITY = {
  cp: [0, 1, 2, 3, 4, 5, 6, 7],
  co: [0, 0, 0, 0, 0, 0, 0, 0],
  ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

// Rotations as cubie permutations {cp, co, ep, eo} in the Cube multiply
// convention, derived from the face map by /tmp/derive-rot.mjs.
const RX = {
  cp: [3, 2, 6, 7, 0, 1, 5, 4],
  co: [2, 1, 2, 1, 1, 2, 1, 2],
  ep: [11, 3, 10, 7, 8, 1, 9, 5, 0, 2, 6, 4],
  eo: [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0],
};
const RZ = {
  cp: [4, 0, 3, 7, 5, 1, 2, 6],
  co: [1, 2, 1, 2, 2, 1, 2, 1],
  ep: [4, 8, 0, 11, 6, 9, 2, 10, 5, 1, 3, 7],
  eo: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
};

/** The inverse rotation of `r` (same convention). */
function invertRotation(r) {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    cp[r.cp[i]] = i;
    co[r.cp[i]] = (3 - r.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[r.ep[i]] = i;
    eo[r.ep[i]] = r.eo[i];
  }
  return { cp, co, ep, eo };
}

export const ROTATIONS = [
  // axis 0: identity (UD axis, the baseline's own view)
  { rot: IDENTITY, inv: IDENTITY, moveFace: [0, 1, 2, 3, 4, 5] },
  // axis 1: RX (FB axis)
  { rot: RX, inv: invertRotation(RX), moveFace: [2, 1, 3, 5, 4, 0] },
  // axis 2: RZ (RL axis)
  { rot: RZ, inv: invertRotation(RZ), moveFace: [4, 0, 2, 1, 3, 5] },
];

/** The conjugate R * C * R^-1 (a new Cube; the input is untouched). */
export function conjugateCube(cube, r) {
  const c = new Cube(r.rot);
  c.cornerMultiply(cube).edgeMultiply(cube);
  c.cornerMultiply(r.inv).edgeMultiply(r.inv);
  return c;
}

/** A move list on the conjugate cube, mapped back to the original cube's faces. */
export function unrotateMoves(moves, r) {
  return moves.map((m) => r.moveFace[(m / 3) | 0] * 3 + (m % 3));
}

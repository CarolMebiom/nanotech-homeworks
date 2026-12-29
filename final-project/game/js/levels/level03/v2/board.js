// Level 03 v2 board model: creates the 6×6 crossbar state (two target cells
// holding the synaptic weight pair G⁺/G⁻, the rest seeded decoys) and derives
// the pair metrics. All physics (G ↔ state x conversion, conductances) comes
// from the team-owned js/physics/level03v2.js — mocked in tests. Pure module:
// no DOM, no canvas.
import { mulberry32 } from "../../level01/rng.js";
import { conductance, stateFromConductance } from "../../../physics/level03v2.js";

// Pure: initial board from the game config. Decoy cells draw a conductance in
// [decoyGMin, decoyGMax] from the seeded PRNG (same seed → same board), then
// the two target cells are overwritten with the start G⁺/G⁻.
// Returns { xs, plus, minus, n }: xs = n×n array of device states x ∈ [0, 1].
export function createBoard(game) {
  const rng = mulberry32(game.decoySeed);
  const xs = [];
  for (let r = 0; r < game.gridN; r++) {
    const line = [];
    for (let c = 0; c < game.gridN; c++) {
      const g = game.decoyGMin + (game.decoyGMax - game.decoyGMin) * rng();
      line.push(stateFromConductance(g));
    }
    xs.push(line);
  }
  xs[game.plusCell.row][game.plusCell.col] = stateFromConductance(game.startGPlus);
  xs[game.minusCell.row][game.minusCell.col] = stateFromConductance(game.startGMinus);
  return {
    xs,
    plus: { row: game.plusCell.row, col: game.plusCell.col },
    minus: { row: game.minusCell.row, col: game.minusCell.col },
    n: game.gridN,
  };
}

// Pure: true pair metrics — { Gp, Gm, weight, total } in siemens.
// W = G⁺ − G⁻ and the monitored total G⁺ + G⁻ (spec equations).
export function pairMetrics(board) {
  const Gp = conductance(board.xs[board.plus.row][board.plus.col]);
  const Gm = conductance(board.xs[board.minus.row][board.minus.col]);
  return { Gp, Gm, weight: Gp - Gm, total: Gp + Gm };
}

// Pure: n×n grid of cell conductances (S) for the renderer.
export function conductanceGrid(board) {
  return board.xs.map((line) => line.map((x) => conductance(x)));
}

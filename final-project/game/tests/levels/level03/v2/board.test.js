import { beforeEach, describe, expect, it, vi } from "vitest";

// Physics is always mocked in tests (team-owned domain): the G ↔ x conversion
// is replaced by a controllable identity-style mapping (x stored as a µS
// number, conductance returns siemens) so the board logic can be asserted
// without testing physics.
vi.mock("../../../../js/physics/level03v2.js", () => ({
  conductance: vi.fn((x) => x * 1e-6),
  stateFromConductance: vi.fn((G) => G * 1e6),
}));

import { conductance, stateFromConductance } from "../../../../js/physics/level03v2.js";
import {
  conductanceGrid,
  createBoard,
  pairMetrics,
} from "../../../../js/levels/level03/v2/board.js";
import { GAME } from "../../../../js/levels/level03/v2/config.js";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createBoard", () => {
  it("builds an n×n state grid with the target pair at the config cells", () => {
    const board = createBoard(GAME);
    expect(board.n).toBe(GAME.gridN);
    expect(board.xs.length).toBe(GAME.gridN);
    for (const line of board.xs) expect(line.length).toBe(GAME.gridN);
    expect(board.plus).toEqual(GAME.plusCell);
    expect(board.minus).toEqual(GAME.minusCell);
    // mocked conversion: state = G in µS
    expect(board.xs[GAME.plusCell.row][GAME.plusCell.col]).toBe(80);
    expect(board.xs[GAME.minusCell.row][GAME.minusCell.col]).toBe(20);
    expect(stateFromConductance).toHaveBeenCalledWith(GAME.startGPlus);
    expect(stateFromConductance).toHaveBeenCalledWith(GAME.startGMinus);
  });

  it("fills decoys from the seeded PRNG inside [decoyGMin, decoyGMax]", () => {
    const board = createBoard(GAME);
    for (let r = 0; r < board.n; r++) {
      for (let c = 0; c < board.n; c++) {
        if (r === board.plus.row && c === board.plus.col) continue;
        if (r === board.minus.row && c === board.minus.col) continue;
        const g = board.xs[r][c]; // mocked: µS number
        expect(g).toBeGreaterThanOrEqual(GAME.decoyGMin * 1e6);
        expect(g).toBeLessThanOrEqual(GAME.decoyGMax * 1e6);
      }
    }
  });

  it("is deterministic for a fixed seed and differs across seeds", () => {
    const a = createBoard(GAME);
    const b = createBoard(GAME);
    expect(a.xs).toEqual(b.xs);
    const other = createBoard({ ...GAME, decoySeed: GAME.decoySeed + 1 });
    expect(other.xs).not.toEqual(a.xs);
  });
});

describe("pairMetrics (W = G⁺ − G⁻, total = G⁺ + G⁻)", () => {
  it("derives the weight and the monitored total from the target cells", () => {
    const board = createBoard(GAME);
    const m = pairMetrics(board);
    expect(m.Gp).toBeCloseTo(80e-6, 12);
    expect(m.Gm).toBeCloseTo(20e-6, 12);
    expect(m.weight).toBeCloseTo(60e-6, 12);
    expect(m.total).toBeCloseTo(100e-6, 12);
    expect(conductance).toHaveBeenCalledWith(80);
    expect(conductance).toHaveBeenCalledWith(20);
  });

  it("tracks changes when a target cell state changes", () => {
    const board = createBoard(GAME);
    board.xs[board.plus.row][board.plus.col] = 50; // mocked µS
    const m = pairMetrics(board);
    expect(m.weight).toBeCloseTo(30e-6, 12);
    expect(m.total).toBeCloseTo(70e-6, 12);
  });
});

describe("conductanceGrid", () => {
  it("maps every cell state through the physics conductance", () => {
    const board = createBoard(GAME);
    const gs = conductanceGrid(board);
    expect(gs.length).toBe(GAME.gridN);
    expect(gs[board.plus.row][board.plus.col]).toBeCloseTo(80e-6, 12);
    expect(gs[board.minus.row][board.minus.col]).toBeCloseTo(20e-6, 12);
  });
});

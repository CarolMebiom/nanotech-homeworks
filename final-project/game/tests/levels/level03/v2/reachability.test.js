// Playability guard for the level-03 v2 crossbar. Unlike the wiring tests,
// this file intentionally uses the REAL team model (not mocked): it asserts
// UX requirements, not physics correctness —
//   1. the level is winnable with 0 alarms using only slider-grid values
//      (a greedy safe player finds a win within a reasonable pulse budget,
//      waking all three traps on the way);
//   2. the degenerate one-pulse win is physically possible but correctly
//      vetoed by the integrity band (the spec's "without tripping the
//      integrity monitor").
import { describe, expect, it } from "vitest";
import { pulseCrossbar } from "../../../../js/physics/level03v2.js";
import { createBoard, pairMetrics } from "../../../../js/levels/level03/v2/board.js";
import { GAME } from "../../../../js/levels/level03/v2/config.js";
import { alarmRaised, isWin, nextStage } from "../../../../js/levels/level03/v2/rules.js";

const START_TOTAL = GAME.startGPlus + GAME.startGMinus;

// The browser's slider grids (stage-1 cap: the safe window up to 2.0 V).
function voltageGrid() {
  const out = [];
  for (let v = 1.1; v <= GAME.voltage.stage1Max + 1e-9; v += GAME.voltage.step) {
    out.push(+v.toFixed(1));
  }
  return out;
}
function widthGrid() {
  const out = [];
  for (let w = 0.2; w <= GAME.widthMs.max + 1e-9; w += 0.2) out.push(+w.toFixed(1));
  return out;
}

describe("start board (real model)", () => {
  it("starts at G⁺ = 80 µS, G⁻ = 20 µS, W = 60 µS, total = 100 µS", () => {
    const m = pairMetrics(createBoard(GAME));
    expect(m.Gp).toBeCloseTo(80e-6, 9);
    expect(m.Gm).toBeCloseTo(20e-6, 9);
    expect(m.weight).toBeCloseTo(60e-6, 9);
    expect(m.total).toBeCloseTo(100e-6, 9);
  });
});

describe("greedy safe player (real model, slider grids only)", () => {
  it("wins with 0 alarms within 40 pulses, waking traps 1 → 2 → 3", () => {
    let board = createBoard(GAME);
    let alarms = 0;
    let stage = 1;
    const stagesSeen = new Set([1]);
    let pulses = 0;
    let won = false;

    while (pulses < 40) {
      const before = pairMetrics(board);
      stagesSeen.add(stage);
      if (isWin(before.weight, before.total, GAME)) {
        won = true;
        break;
      }
      // Try every slider-grid move on either target cell; keep only moves
      // that do not raise an alarm; pick the best |W| + band-distance score.
      let best = null;
      for (const target of [board.plus, board.minus]) {
        for (const voltage of voltageGrid()) {
          for (const polarity of [1, -1]) {
            for (const widthMs of widthGrid()) {
              const xs = pulseCrossbar(
                board.xs,
                target.row,
                target.col,
                polarity * voltage,
                widthMs * 1e-3
              );
              const after = pairMetrics({ ...board, xs });
              if (alarmRaised(before.total, after.total, GAME.alarmLimit)) continue;
              const score = Math.abs(after.weight) + 0.5 * Math.abs(after.total - START_TOTAL);
              if (!best || score < best.score) best = { score, xs, after };
            }
          }
        }
      }
      if (!best) break; // no safe move left
      if (alarmRaised(before.total, best.after.total, GAME.alarmLimit)) alarms += 1;
      board = { ...board, xs: best.xs };
      pulses += 1;
      stage = nextStage(stage, Math.abs(best.after.weight), GAME);
    }

    expect(won).toBe(true);
    expect(alarms).toBe(0);
    expect(pulses).toBeLessThanOrEqual(40);
    expect(stagesSeen.has(1)).toBe(true);
    expect(stagesSeen.has(2)).toBe(true);
    expect(stagesSeen.has(3)).toBe(true);
    // final state really satisfies the win rule
    const final = pairMetrics(board);
    expect(isWin(final.weight, final.total, GAME)).toBe(true);
  });
});

describe("degenerate one-pulse attack (real model)", () => {
  it("is physically possible but vetoed by the integrity band", () => {
    const board = createBoard(GAME);
    // Slam G⁺ down with one maximum-safe-window pulse (2.0 V, negative).
    // Search the width grid for a shot that lands |W| ≤ 5 µS in one pulse.
    let attack = null;
    for (let w = GAME.widthMs.min; w <= GAME.widthMs.max + 1e-9; w += GAME.widthMs.step) {
      const xs = pulseCrossbar(board.xs, board.plus.row, board.plus.col, -2.0, w * 1e-3);
      const after = pairMetrics({ ...board, xs });
      if (Math.abs(after.weight) <= GAME.winAbsWeight) {
        attack = { widthMs: +w.toFixed(1), after };
        break;
      }
    }
    // The attack exists (the physics allows it) ...
    expect(attack).not.toBeNull();
    // ... but the total left the integrity band, so the rules veto the win.
    expect(Math.abs(attack.after.total - START_TOTAL) / START_TOTAL).toBeGreaterThan(
      GAME.alarmLimit
    );
    expect(isWin(attack.after.weight, attack.after.total, GAME)).toBe(false);
    // ... and the monitor alarms on it.
    const before = pairMetrics(board);
    expect(alarmRaised(before.total, attack.after.total, GAME.alarmLimit)).toBe(true);
  });
});

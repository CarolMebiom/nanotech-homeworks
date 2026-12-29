// Encodes the VALIDATION section of the team's level-03 v2 spec for the
// memristor crossbar model (js/physics/level03v2.js). These tests assert the
// spec's own claims — the parameter table and the "Validation against known
// limits" bullets — not new physics. Team-owned expectations; adjust with the
// model.
import { describe, expect, it } from "vitest";
import {
  PARAMS,
  applyPulse,
  conductance,
  driftStep,
  fullSwitchingFlux,
  pulseCrossbar,
  readCell,
  requiredFlux,
  resistance,
  senseCurrent,
  stateFromConductance,
} from "../../js/physics/level03v2.js";

describe("parameter table (spec)", () => {
  it("matches the spec values", () => {
    expect(PARAMS.D).toBe(10e-9);
    expect(PARAMS.muV).toBe(1e-14);
    expect(PARAMS.Ron).toBe(10e3);
    expect(PARAMS.Roff).toBe(100e3);
    expect(PARAMS.writeThreshold).toBe(1.0);
  });
});

describe("R(x) = Ron·x + Roff·(1 − x), G = 1/R (spec eq. 1)", () => {
  it("hits the rails: x=1 → Ron (100 µS), x=0 → Roff (10 µS)", () => {
    expect(resistance(1)).toBe(PARAMS.Ron);
    expect(resistance(0)).toBe(PARAMS.Roff);
    expect(conductance(1)).toBeCloseTo(100e-6, 12);
    expect(conductance(0)).toBeCloseTo(10e-6, 12);
    expect(resistance(0.5)).toBeCloseTo(55e3, 6);
  });

  it("stateFromConductance inverts conductance and clamps to [0, 1]", () => {
    for (const G of [10e-6, 20e-6, 50e-6, 80e-6, 100e-6]) {
      expect(conductance(stateFromConductance(G))).toBeCloseTo(G, 12);
    }
    expect(stateFromConductance(1)).toBe(1); // above G max → on rail
    expect(stateFromConductance(1e-9)).toBe(0); // below G min → off rail
  });
});

describe("full-switching flux (spec: D²(1 + Roff/Ron)/(2μv) = 0.055 V·s)", () => {
  it("fullSwitchingFlux() = 0.055 V·s and matches the closed form", () => {
    expect(fullSwitchingFlux()).toBeCloseTo(0.055, 10);
    const closedForm = (PARAMS.D * PARAMS.D * (1 + PARAMS.Roff / PARAMS.Ron)) / (2 * PARAMS.muV);
    expect(fullSwitchingFlux()).toBeCloseTo(closedForm, 12);
  });

  it("the engine reproduces it: flux 0.055 V·s switches x fully, 0.054 does not", () => {
    expect(driftStep(0, 1.0, 0.055)).toBeCloseTo(1, 12);
    expect(driftStep(0, 1.0, 0.06)).toBe(1); // overdrive clamps exactly at the rail
    const almost = driftStep(0, 1.0, 0.054);
    expect(almost).toBeLessThan(1);
    expect(almost).toBeGreaterThan(0.9);
  });
});

describe("driftStep integrator (spec eq. 2: dx/dt = (μv·Ron/D²)·i(t))", () => {
  it("matches fine explicit Euler integration of the ODE", () => {
    const x0 = 0.6;
    const v = 1.7;
    const dt = 3e-3;
    const k = (PARAMS.muV * PARAMS.Ron) / (PARAMS.D * PARAMS.D);
    let xe = x0;
    const n = 20000;
    const h = dt / n;
    for (let i = 0; i < n; i++) xe += ((k * v) / resistance(xe)) * h;
    expect(Math.abs(driftStep(x0, v, dt) - xe)).toBeLessThan(1e-5);
  });

  it("positive voltage raises x (G rises), negative lowers it", () => {
    expect(driftStep(0.5, 1.5, 1e-3)).toBeGreaterThan(0.5);
    expect(driftStep(0.5, -1.5, 1e-3)).toBeLessThan(0.5);
  });

  it("clamps at the rails", () => {
    expect(driftStep(1, 3, 0.01)).toBe(1);
    expect(driftStep(0, -3, 0.01)).toBe(0);
  });
});

describe("equal-voltage timing (spec: reaching 50 µS takes ~9× longer for the low cell)", () => {
  it("flux ratio from 20 µS vs from 80 µS down/up to 50 µS is about 9", () => {
    const x20 = stateFromConductance(20e-6);
    const x50 = stateFromConductance(50e-6);
    const x80 = stateFromConductance(80e-6);
    // At equal voltage, time = flux / v, so the time ratio is the flux ratio.
    const ratio = Math.abs(requiredFlux(x20, x50)) / Math.abs(requiredFlux(x80, x50));
    expect(ratio).toBeGreaterThan(8);
    expect(ratio).toBeLessThan(10);
  });
});

describe("sinusoidal drive (spec: hysteresis loop pinched at the origin)", () => {
  // A = 1.5 V, T = 10 ms → half-cycle flux ≈ 4.8e-3 V·s, well below the
  // 0.055 V·s full-switching flux, so the loop is a proper minor loop.
  const A = 1.5;
  const T = 10e-3;
  const STEPS = 4000;

  function runPeriod(x0) {
    let x = x0;
    const pts = [];
    for (let s = 0; s <= STEPS; s++) {
      const t = (s / STEPS) * T;
      const v = A * Math.sin((2 * Math.PI * t) / T);
      pts.push({ v, i: v / resistance(x), t });
      x = driftStep(x, v, T / STEPS);
    }
    return { pts, xEnd: x };
  }

  function loopArea(pts) {
    let area = 0;
    for (let s = 0; s < pts.length - 1; s++) {
      area += ((pts[s].i + pts[s + 1].i) / 2) * (pts[s + 1].v - pts[s].v);
    }
    return area;
  }

  it("is pinched at the origin: zero voltage → zero current", () => {
    const { pts } = runPeriod(0.5);
    const atZero = pts.filter((p) => Math.abs(p.v) < 1e-9);
    expect(atZero.length).toBeGreaterThan(0);
    expect(Math.max(...atZero.map((p) => Math.abs(p.i)))).toBeLessThan(1e-15);
  });

  it("encloses a nonzero area (hysteresis) that repeats period over period", () => {
    const first = runPeriod(0.5);
    const second = runPeriod(first.xEnd);
    const a1 = loopArea(first.pts);
    const a2 = loopArea(second.pts);
    expect(Math.abs(a1)).toBeGreaterThan(1e-12);
    expect(Math.abs(a1 - a2) / Math.abs(a1)).toBeLessThan(1e-6);
  });

  it("carries different current at the same voltage on the rising vs falling edge", () => {
    const { pts } = runPeriod(0.5);
    const near = (arr, target) =>
      arr.reduce((best, p) => (Math.abs(p.v - target) < Math.abs(best.v - target) ? p : best));
    const rising = near(
      pts.filter((p) => p.t <= T / 4),
      0.75
    );
    const falling = near(
      pts.filter((p) => p.t >= T / 4 && p.t <= T / 2),
      0.75
    );
    expect(falling.i).toBeGreaterThan(rising.i);
  });
});

describe("write threshold (spec game rule: 1.0 V, added to the linear model)", () => {
  it("at or below the threshold nothing drifts; above it the cell writes", () => {
    expect(applyPulse(0.5, 1.0, 1e-3)).toBe(0.5);
    expect(applyPulse(0.5, 0.5, 1e-2)).toBe(0.5);
    expect(applyPulse(0.5, -1.0, 1e-2)).toBe(0.5);
    expect(applyPulse(0.5, 1.1, 1e-3)).not.toBe(0.5);
    expect(applyPulse(0.5, -1.1, 1e-3)).toBeLessThan(0.5);
  });
});

describe("pulseCrossbar (half-select: row/column neighbours see V/2)", () => {
  const grid = [
    [0.2, 0.4, 0.6],
    [0.3, 0.5, 0.7],
    [0.8, 0.9, 0.1],
  ];

  it("applies full V to the target, V/2 to row/column neighbours, nothing else", () => {
    const dt = 1e-3;
    const out = pulseCrossbar(grid, 1, 1, 3.0, dt);
    expect(out[1][1]).toBeCloseTo(applyPulse(0.5, 3.0, dt), 15);
    // share row or column with (1,1) → V/2 = 1.5 V (above threshold → writes)
    for (const [r, c] of [
      [0, 1],
      [2, 1],
      [1, 0],
      [1, 2],
    ]) {
      expect(out[r][c]).toBeCloseTo(applyPulse(grid[r][c], 1.5, dt), 15);
    }
    // corners share neither → unchanged
    for (const [r, c] of [
      [0, 0],
      [0, 2],
      [2, 0],
      [2, 2],
    ]) {
      expect(out[r][c]).toBe(grid[r][c]);
    }
  });

  it("at V = 2.0 the half-selected cells see exactly 1.0 V and do NOT write", () => {
    const out = pulseCrossbar(grid, 1, 1, 2.0, 1e-3);
    expect(out[1][1]).not.toBe(grid[1][1]); // target writes (2.0 > 1.0)
    expect(out[0][1]).toBe(grid[0][1]); // V/2 = 1.0 is not above threshold
    expect(out[1][0]).toBe(grid[1][0]);
  });

  it("at V = 1.0 nothing writes anywhere", () => {
    const out = pulseCrossbar(grid, 1, 1, 1.0, 1e-2);
    expect(out).toEqual(grid);
  });

  it("does not mutate the input grid", () => {
    const snapshot = grid.map((line) => [...line]);
    pulseCrossbar(grid, 1, 1, 3.0, 1e-3);
    expect(grid).toEqual(snapshot);
  });
});

describe("senseCurrent (spec: Ij = Σi Vi·Gij)", () => {
  it("is the literal sum of drive × conductance", () => {
    expect(senseCurrent([1, 2, 3], [4, 5, 6])).toBe(4 + 10 + 18);
    expect(senseCurrent([0.5], [2])).toBe(1);
  });
});

describe("readCell (sneak paths: V/2 read scheme)", () => {
  const xs = [
    [0.1, 0.9],
    [0.5, 0.3],
  ];

  it("column path = G(target) + ½·Σ other rows in the column", () => {
    const expected = conductance(xs[0][0]) + 0.5 * conductance(xs[1][0]);
    expect(readCell(xs, 0, 0, "column")).toBeCloseTo(expected, 15);
  });

  it("row path = G(target) + ½·Σ other columns in the row", () => {
    const expected = conductance(xs[0][0]) + 0.5 * conductance(xs[0][1]);
    expect(readCell(xs, 0, 0, "row")).toBeCloseTo(expected, 15);
  });

  it("always reads at or above the true conductance (sneak adds current)", () => {
    const true1 = conductance(xs[1][1]);
    expect(readCell(xs, 1, 1, "column")).toBeGreaterThanOrEqual(true1);
    expect(readCell(xs, 1, 1, "row")).toBeGreaterThanOrEqual(true1);
  });
});

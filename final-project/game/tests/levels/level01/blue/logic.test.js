import { describe, expect, it } from "vitest";
import {
  D1_TRACK,
  D1_WINDOW,
  MIN_WIN_PAIRS,
  PANEL,
  applyParams,
  clampD1,
  computePanel,
  createState,
  decoyHint,
  isD1InWindow,
  isPeakMatched,
  isReflectanceMet,
  isSolved,
  optimizationHint,
  randomInitialState,
  validateState,
} from "../../../../js/levels/level01/blue/logic.js";
import { mulberry32 } from "../../../../js/levels/level01/rng.js";
import { SELECTABLE_MATERIALS } from "../../../../js/levels/level01/shared.js";

// NOTE: unlike the engine tests, these acceptance tests run against the REAL
// team-owned physics module (js/physics/bragg.js) on purpose: the verification
// data below is the team's design intent for the blue panel (420 nm, S cones).

const winning = (over = {}) => ({ material: "TiO2", d1: 46.55, thetaDeg: 0, N: 3, ...over });

describe("acceptance 1: TiO2, d1=46.55, θ=0, N=3 solves the blue panel", () => {
  it("puts λB within ±2.1 nm of 420 nm and R >= 85%", () => {
    const s = winning();
    const { lambdaB, reflectance } = computePanel(s);
    expect(Math.abs(lambdaB - 420)).toBeLessThanOrEqual(2.1);
    expect(reflectance).toBeGreaterThanOrEqual(0.85);
    expect(reflectance).toBeCloseTo(0.913, 3); // team data: R = 91.3%
    expect(isSolved(s)).toBe(true);
  });

  it("N=2 fails on reflectance (team data: R = 81.1%) — minimum win is N=3", () => {
    const { reflectance } = computePanel(winning({ N: 2 }));
    expect(reflectance).toBeCloseTo(0.811, 3);
    expect(isSolved(winning({ N: 2 }))).toBe(false);
    expect(isSolved(winning({ N: 3 }))).toBe(true);
  });
});

describe("acceptance 2 + 3: intruders never solve, at any d1/θ/N in range", () => {
  // Dense sweep: d1 across the whole window, θ across 0–25°, N across 1–16.
  function* sweep(material) {
    for (let d1 = 44; d1 <= 49.001; d1 += 0.25) {
      for (let thetaDeg = 0; thetaDeg <= 25; thetaDeg += 1) {
        for (let N = 1; N <= 16; N++) {
          yield { material, d1: Math.round(d1 * 100) / 100, thetaDeg, N };
        }
      }
    }
  }

  it("ZnS never solves (its λB stays below the 420 nm band at every angle)", () => {
    let maxLambdaB = -Infinity;
    for (const s of sweep("ZnS")) {
      expect(isSolved(s)).toBe(false);
      maxLambdaB = Math.max(maxLambdaB, computePanel(s).lambdaB);
    }
    // closest approach is at d1=49, θ=0 — still below the band's lower edge
    expect(maxLambdaB).toBeLessThan(420 * (1 - 0.005));
  });

  it("Si3N4 never solves (even further below the band)", () => {
    let maxLambdaB = -Infinity;
    for (const s of sweep("Si3N4")) {
      expect(isSolved(s)).toBe(false);
      maxLambdaB = Math.max(maxLambdaB, computePanel(s).lambdaB);
    }
    expect(maxLambdaB).toBeLessThan(420 * (1 - 0.005));
  });
});

describe("acceptance 4 + 5: angle blue-shifts λB; re-tuning d1 recovers the win", () => {
  it("TiO2, d1=46.55, θ=20° → λB ≈ 414.8 nm, out of tolerance, not solved", () => {
    const s = winning({ thetaDeg: 20 });
    const { lambdaB } = computePanel(s);
    expect(lambdaB).toBeCloseTo(414.8, 1);
    expect(isPeakMatched(lambdaB)).toBe(false);
    expect(isSolved(s)).toBe(false);
  });

  it("TiO2, d1=47.5, θ=20°, N=3 → λB ≈ 419.7 nm, in tolerance, solved (re-tune at the minimum stack)", () => {
    const s = winning({ d1: 47.5, thetaDeg: 20, N: 3 });
    const { lambdaB } = computePanel(s);
    expect(lambdaB).toBeCloseTo(419.7, 1);
    expect(isSolved(s)).toBe(true);
  });

  it("a fixed d1=46.55 stays in tolerance up to θ=12° and fails by θ=13°", () => {
    expect(isSolved(winning({ thetaDeg: 12 }))).toBe(true);
    expect(isSolved(winning({ thetaDeg: 13 }))).toBe(false);
  });
});

describe("acceptance 6: direct state injection outside [44,49] fails validation", () => {
  it("validateState rejects d1 outside the calibration window", () => {
    expect(validateState(winning({ d1: 43.99 }))).toBe(false);
    expect(validateState(winning({ d1: 49.01 }))).toBe(false);
    expect(validateState(winning({ d1: 60 }))).toBe(false);
    expect(validateState(winning({ d1: 44 }))).toBe(true);
    expect(validateState(winning({ d1: 49 }))).toBe(true);
  });

  it("applyParams rejects the injection and returns the previous state unchanged", () => {
    const s = createState();
    const next = applyParams(s, { material: "TiO2", d1: 60, thetaDeg: 0, N: 3 });
    expect(next).toBe(s);
    expect(next.d1).toBe(s.d1);
  });

  it("isSolved is false for out-of-window d1 even with perfect λB and R", () => {
    expect(isD1InWindow(43.99)).toBe(false);
    expect(isSolved(winning({ d1: 60 }))).toBe(false);
  });

  it("clampD1 hard-clamps raw slider values into the window", () => {
    expect(clampD1(20)).toBe(44);
    expect(clampD1(60)).toBe(49);
    expect(clampD1(46.55)).toBe(46.55);
  });

  it("validateState also enforces θ 0–25°, integer N 1–16 (2N ≤ 32), known materials", () => {
    expect(validateState(winning({ thetaDeg: 26 }))).toBe(false);
    expect(validateState(winning({ thetaDeg: -1 }))).toBe(false);
    expect(validateState(winning({ N: 0 }))).toBe(false);
    expect(validateState(winning({ N: 17 }))).toBe(false);
    expect(validateState(winning({ N: 2.5 }))).toBe(false);
    expect(validateState(winning({ material: "Unobtainium" }))).toBe(false);
  });
});

describe("decoys stay graceful (never a crash, never NaN, never a win)", () => {
  it("SiO2 and MgF2: nL/nH > 1 makes R fall as N grows; hint shown", () => {
    for (const material of ["SiO2", "MgF2"]) {
      const r1 = computePanel(winning({ material, N: 1 })).reflectance;
      const r16 = computePanel(winning({ material, N: 16 })).reflectance;
      expect(r16).toBeLessThan(r1);
      expect(isSolved(winning({ material }))).toBe(false);
      expect(decoyHint(winning({ material }))).toContain("contrast inverted");
    }
  });

  it("Al2O3 as the high layer: nL/nH = 1, R < 0, finite, hint shown", () => {
    const s = winning({ material: "Al2O3" });
    const { reflectance } = computePanel(s);
    expect(reflectance).toBeLessThan(0);
    expect(Number.isFinite(reflectance)).toBe(true);
    expect(decoyHint(s)).toContain("no index contrast");
    expect(isSolved(s)).toBe(false);
  });

  it("high-index materials get no decoy hint", () => {
    expect(decoyHint(winning({ material: "TiO2" }))).toBeNull();
    expect(decoyHint(winning({ material: "ZnS" }))).toBeNull();
    expect(decoyHint(winning({ material: "Si3N4" }))).toBeNull();
  });
});

describe("optimization rule: pairs above the minimum never win", () => {
  it("on-target states with N above the minimum are not solved and show the contextual hint", () => {
    for (let N = MIN_WIN_PAIRS + 1; N <= 16; N++) {
      const s = winning({ N });
      const { lambdaB, reflectance } = computePanel(s);
      expect(isPeakMatched(lambdaB)).toBe(true); // λB still on target
      expect(isReflectanceMet(reflectance)).toBe(true); // R still met (grows with N)
      expect(isSolved(s)).toBe(false); // but extra periods don't win
      expect(optimizationHint(s)).toContain("remove periods");
    }
  });

  it("no optimization hint at or below the minimum, or for decoys/intruders", () => {
    expect(optimizationHint(winning())).toBeNull(); // N = minimum: solved, no hint
    expect(optimizationHint(winning({ N: MIN_WIN_PAIRS - 1 }))).toBeNull(); // R fails below
    expect(optimizationHint(winning({ material: "MgF2", N: 16 }))).toBeNull(); // decoy: R fails
    expect(optimizationHint(winning({ material: "ZnS", N: 16 }))).toBeNull(); // intruder: λB never matches
  });
});

describe("randomized initial state (acceptance 1–3)", () => {
  it("acceptance 1: a fixed seed is deterministic; a different seed differs", () => {
    const a1 = randomInitialState(mulberry32(12345));
    const a2 = randomInitialState(mulberry32(12345));
    expect(a1).toEqual(a2);
    expect(randomInitialState(mulberry32(999))).not.toEqual(a1);
  });

  it("the re-roll sequence is deterministic for a fixed seed", () => {
    const r1 = mulberry32(777);
    const r2 = mulberry32(777);
    for (let i = 0; i < 5; i++) {
      expect(randomInitialState(r1)).toEqual(randomInitialState(r2));
    }
  });

  it("acceptance 2: no seed starts solved (sweep of 1000 seeds)", () => {
    for (let seed = 0; seed < 1000; seed++) {
      expect(isSolved(randomInitialState(mulberry32(seed)))).toBe(false);
    }
  });

  it("acceptance 3: every start is inside the allowed ranges (1000 seeds)", () => {
    const seenMaterials = new Set();
    for (let seed = 0; seed < 1000; seed++) {
      const s = randomInitialState(mulberry32(seed));
      expect(validateState(s)).toBe(true);
      expect(s.d1).toBeGreaterThanOrEqual(44);
      expect(s.d1).toBeLessThanOrEqual(49);
      expect(s.thetaDeg).toBeGreaterThanOrEqual(0);
      expect(s.thetaDeg).toBeLessThanOrEqual(25);
      expect(Number.isInteger(s.thetaDeg)).toBe(true);
      expect(Number.isInteger(s.N)).toBe(true);
      expect(s.N).toBeGreaterThanOrEqual(1);
      expect(s.N).toBeLessThanOrEqual(16);
      expect(SELECTABLE_MATERIALS).toContain(s.material);
      seenMaterials.add(s.material);
    }
    // uniform over all six, decoys included: every material appears
    expect(seenMaterials.size).toBe(6);
  });
});

describe("win-condition predicates", () => {
  it("keeps the calibration window inside the visible slider track (panel-owned constants)", () => {
    expect(D1_WINDOW.min).toBe(44);
    expect(D1_WINDOW.max).toBe(49);
    expect(D1_TRACK.min).toBeLessThan(D1_WINDOW.min);
    expect(D1_TRACK.max).toBeGreaterThan(D1_WINDOW.max);
  });

  it("isPeakMatched uses ±0.5% of 420 nm (±2.1 nm)", () => {
    expect(isPeakMatched(420)).toBe(true);
    expect(isPeakMatched(417.9)).toBe(true);
    expect(isPeakMatched(422.1)).toBe(true);
    expect(isPeakMatched(417.8)).toBe(false);
    expect(isPeakMatched(422.2)).toBe(false);
  });

  it("isReflectanceMet requires R >= 0.85", () => {
    expect(isReflectanceMet(0.85)).toBe(true);
    expect(isReflectanceMet(0.8499)).toBe(false);
  });

  it("the initial state is unsolved", () => {
    expect(isSolved(createState())).toBe(false);
  });

  it("PANEL config carries the blue identity", () => {
    expect(PANEL.peak).toBe(420);
    expect(PANEL.accent).toBe("#5b8fff");
  });
});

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
} from "../../../../js/levels/level01/red/logic.js";
import { mulberry32 } from "../../../../js/levels/level01/rng.js";
import { SELECTABLE_MATERIALS } from "../../../../js/levels/level01/shared.js";

// NOTE: unlike the engine tests, these acceptance tests run against the REAL
// team-owned physics module (js/physics/bragg.js) on purpose: the verification
// data below is the team's design intent for the red panel (560 nm, L cones).

const winning = (over = {}) => ({ material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 9, ...over });

describe("acceptance 1: Si3N4, d1=94.80, θ=0, N=9 solves the red panel", () => {
  it("puts λB within ±2.8 nm of 560 nm and R >= 85%", () => {
    const s = winning();
    const { lambdaB, reflectance } = computePanel(s);
    expect(Math.abs(lambdaB - 560)).toBeLessThanOrEqual(2.8);
    expect(reflectance).toBeGreaterThanOrEqual(0.85);
    expect(reflectance).toBeCloseTo(0.862, 3); // team data: R = 86.2%
    expect(isSolved(s)).toBe(true);
  });

  it("only Si3N4 can win: the θ=0 required d1 per material is TiO2 73.37, ZnS 80.80, Si3N4 94.80 nm", () => {
    // team verification data — only Si3N4 falls inside the 88–98 nm window
    expect(D1_WINDOW.min).toBe(88);
    expect(D1_WINDOW.max).toBe(98);
    expect(73.37).toBeLessThan(D1_WINDOW.min); // TiO2 locked out below
    expect(80.8).toBeLessThan(D1_WINDOW.min); // ZnS locked out below
    expect(94.8).toBeGreaterThanOrEqual(D1_WINDOW.min);
    expect(94.8).toBeLessThanOrEqual(D1_WINDOW.max);
  });
});

describe("acceptance 4: N=8 is one pair short (team data: R = 82.0%)", () => {
  it("fails on reflectance alone — λB is in tolerance, R is not; minimum win is N=9", () => {
    const s = winning({ N: 8 });
    const { lambdaB, reflectance } = computePanel(s);
    expect(isPeakMatched(lambdaB)).toBe(true); // λB still in the band
    expect(reflectance).toBeCloseTo(0.82, 3);
    expect(reflectance).toBeLessThan(0.85);
    expect(isSolved(s)).toBe(false);
    expect(isSolved(winning({ N: 9 }))).toBe(true);
  });

  it("R climbs visibly as N grows (low-contrast stack needs many periods)", () => {
    const r2 = computePanel(winning({ N: 2 })).reflectance;
    const r8 = computePanel(winning({ N: 8 })).reflectance;
    const r9 = computePanel(winning({ N: 9 })).reflectance;
    const r16 = computePanel(winning({ N: 16 })).reflectance;
    expect(r2).toBeLessThan(r8);
    expect(r8).toBeLessThan(r9);
    expect(r9).toBeLessThan(r16);
  });
});

describe("acceptance 2 + 3: intruders never solve, at any d1/θ/N in range", () => {
  // Dense sweep: d1 across the whole window, θ across 0–25°, N across 1–16.
  function* sweep(material) {
    for (let d1 = 88; d1 <= 98.001; d1 += 0.25) {
      for (let thetaDeg = 0; thetaDeg <= 25; thetaDeg += 1) {
        for (let N = 1; N <= 16; N++) {
          yield { material, d1: Math.round(d1 * 100) / 100, thetaDeg, N };
        }
      }
    }
  }

  it("TiO2 never solves (its λB stays far above the 560 nm band at every angle)", () => {
    let minLambdaB = Infinity;
    for (const s of sweep("TiO2")) {
      expect(isSolved(s)).toBe(false);
      minLambdaB = Math.min(minLambdaB, computePanel(s).lambdaB);
    }
    // closest approach is at d1=88, θ=25° — still above the band's upper edge
    expect(minLambdaB).toBeGreaterThan(560 * (1 + 0.005));
    expect(minLambdaB - 560).toBeCloseTo(65.6, 1); // team data: 65.6 nm above
  });

  it("ZnS never solves (closest intruder: 22.6 nm above the band at best)", () => {
    let minLambdaB = Infinity;
    for (const s of sweep("ZnS")) {
      expect(isSolved(s)).toBe(false);
      minLambdaB = Math.min(minLambdaB, computePanel(s).lambdaB);
    }
    // closest approach is at d1=88, θ=25° — still above the band's upper edge
    expect(minLambdaB).toBeGreaterThan(560 * (1 + 0.005));
    expect(minLambdaB - 560).toBeCloseTo(22.6, 1); // team data: 22.6 nm above
  });
});

describe("acceptance 5 + 6: angle blue-shifts λB; re-tuning d1 recovers the win", () => {
  it("Si3N4, d1=94.80, θ=20° → λB ≈ 551.2 nm, out of tolerance, not solved", () => {
    const s = winning({ thetaDeg: 20 });
    const { lambdaB } = computePanel(s);
    expect(lambdaB).toBeCloseTo(551.2, 1);
    expect(isPeakMatched(lambdaB)).toBe(false);
    expect(isSolved(s)).toBe(false);
  });

  it("Si3N4, d1=97, θ=20°, N=9 → λB ≈ 559.9 nm, in tolerance, solved (re-tuning works at the minimum stack)", () => {
    const s = winning({ d1: 97, thetaDeg: 20, N: 9 });
    const { lambdaB, reflectance } = computePanel(s);
    expect(lambdaB).toBeCloseTo(559.9, 1);
    expect(Math.abs(lambdaB - 560)).toBeLessThanOrEqual(2.8);
    expect(reflectance).toBeGreaterThanOrEqual(0.85);
    expect(isSolved(s)).toBe(true);
  });

  it("a fixed d1=94.80 stays in tolerance up to θ=11° and fails by θ=12° (team data: [0°, 11.1°])", () => {
    expect(isSolved(winning({ thetaDeg: 11 }))).toBe(true);
    expect(isSolved(winning({ thetaDeg: 12 }))).toBe(false);
  });
});

describe("acceptance 7: direct state injection outside [88,98] fails validation", () => {
  it("validateState rejects d1 outside the calibration window", () => {
    expect(validateState(winning({ d1: 87.99 }))).toBe(false);
    expect(validateState(winning({ d1: 98.01 }))).toBe(false);
    expect(validateState(winning({ d1: 120 }))).toBe(false);
    expect(validateState(winning({ d1: 88 }))).toBe(true);
    expect(validateState(winning({ d1: 98 }))).toBe(true);
  });

  it("applyParams rejects the injection and returns the previous state unchanged", () => {
    const s = createState();
    const next = applyParams(s, { material: "Si3N4", d1: 120, thetaDeg: 0, N: 9 });
    expect(next).toBe(s);
    expect(next.d1).toBe(s.d1);
  });

  it("isSolved is false for out-of-window d1 even with perfect λB and R", () => {
    expect(isD1InWindow(87.99)).toBe(false);
    expect(isSolved(winning({ d1: 120 }))).toBe(false);
  });

  it("clampD1 hard-clamps raw slider values into the window", () => {
    expect(clampD1(70)).toBe(88);
    expect(clampD1(120)).toBe(98);
    expect(clampD1(94.8)).toBe(94.8);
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

describe("randomized initial state (acceptance 9)", () => {
  it("a fixed seed is deterministic; a different seed differs", () => {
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

  it("no seed starts solved (sweep of 1000 seeds)", () => {
    for (let seed = 0; seed < 1000; seed++) {
      expect(isSolved(randomInitialState(mulberry32(seed)))).toBe(false);
    }
  });

  it("every start is inside the allowed ranges, d1 always in [88, 98] (1000 seeds)", () => {
    const seenMaterials = new Set();
    for (let seed = 0; seed < 1000; seed++) {
      const s = randomInitialState(mulberry32(seed));
      expect(validateState(s)).toBe(true);
      expect(s.d1).toBeGreaterThanOrEqual(88);
      expect(s.d1).toBeLessThanOrEqual(98);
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
    expect(D1_WINDOW.min).toBe(88);
    expect(D1_WINDOW.max).toBe(98);
    expect(D1_TRACK.min).toBeLessThan(D1_WINDOW.min);
    expect(D1_TRACK.max).toBeGreaterThan(D1_WINDOW.max);
  });

  it("isPeakMatched uses ±0.5% of 560 nm (±2.8 nm)", () => {
    expect(isPeakMatched(560)).toBe(true);
    expect(isPeakMatched(560 * (1 - 0.005))).toBe(true);
    expect(isPeakMatched(560 * (1 + 0.005))).toBe(true);
    expect(isPeakMatched(557.19)).toBe(false);
    expect(isPeakMatched(562.81)).toBe(false);
  });

  it("isReflectanceMet requires R >= 0.85", () => {
    expect(isReflectanceMet(0.85)).toBe(true);
    expect(isReflectanceMet(0.8499)).toBe(false);
  });

  it("the initial state is unsolved", () => {
    expect(isSolved(createState())).toBe(false);
  });

  it("PANEL config carries the red identity", () => {
    expect(PANEL.peak).toBe(560);
    expect(PANEL.accent).toBe("#ffd53d");
  });
});

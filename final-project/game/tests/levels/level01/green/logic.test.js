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
} from "../../../../js/levels/level01/green/logic.js";
import { mulberry32 } from "../../../../js/levels/level01/rng.js";
import { SELECTABLE_MATERIALS } from "../../../../js/levels/level01/shared.js";

// NOTE: unlike the engine tests, these acceptance tests run against the REAL
// team-owned physics module (js/physics/bragg.js) on purpose: the verification
// data below is the team's design intent for the green panel (530 nm, M cones).

const winning = (over = {}) => ({ material: "ZnS", d1: 74.47, thetaDeg: 0, N: 4, ...over });

describe("acceptance 1: ZnS, d1=74.47, θ=0, N=4 solves the green panel", () => {
  it("puts λB within ±2.65 nm of 530 nm and R >= 85%", () => {
    const s = winning();
    const { lambdaB, reflectance } = computePanel(s);
    expect(Math.abs(lambdaB - 530)).toBeLessThanOrEqual(2.65);
    expect(reflectance).toBeGreaterThanOrEqual(0.85);
    expect(reflectance).toBeCloseTo(0.895, 3); // team data: R = 89.5%
    expect(isSolved(s)).toBe(true);
  });

  it("N=3 fails on reflectance (team data: R = 81.2%) — minimum win is N=4", () => {
    const { reflectance } = computePanel(winning({ N: 3 }));
    expect(reflectance).toBeCloseTo(0.812, 3);
    expect(isSolved(winning({ N: 3 }))).toBe(false);
    expect(isSolved(winning({ N: 4 }))).toBe(true);
  });

  it("only ZnS can win: the θ=0 required d1 per material is TiO2 67.62, ZnS 74.47, Si3N4 87.38 nm", () => {
    // team verification data — only ZnS falls inside the 73–80 nm window
    expect(D1_WINDOW.min).toBe(73);
    expect(D1_WINDOW.max).toBe(80);
    expect(67.62).toBeLessThan(D1_WINDOW.min); // TiO2 locked out below
    expect(87.38).toBeGreaterThan(D1_WINDOW.max); // Si3N4 locked out above
    expect(74.47).toBeGreaterThanOrEqual(D1_WINDOW.min);
    expect(74.47).toBeLessThanOrEqual(D1_WINDOW.max);
  });
});

describe("acceptance 2 + 3: intruders never solve, at any d1/θ/N in range", () => {
  // Dense sweep: d1 across the whole window, θ across 0–25°, N across 1–16.
  function* sweep(material) {
    for (let d1 = 73; d1 <= 80.001; d1 += 0.25) {
      for (let thetaDeg = 0; thetaDeg <= 25; thetaDeg += 1) {
        for (let N = 1; N <= 16; N++) {
          yield { material, d1: Math.round(d1 * 100) / 100, thetaDeg, N };
        }
      }
    }
  }

  it("TiO2 never solves (its λB stays above the 530 nm band at every angle)", () => {
    let minLambdaB = Infinity;
    for (const s of sweep("TiO2")) {
      expect(isSolved(s)).toBe(false);
      minLambdaB = Math.min(minLambdaB, computePanel(s).lambdaB);
    }
    // closest approach is at d1=73, θ=25° — still above the band's upper edge
    expect(minLambdaB).toBeGreaterThan(530 * (1 + 0.005));
    expect(minLambdaB - 530).toBeCloseTo(18.3, 1); // team data: 18.3 nm above
  });

  it("Si3N4 never solves (its λB stays below the 530 nm band at every angle)", () => {
    let maxLambdaB = -Infinity;
    for (const s of sweep("Si3N4")) {
      expect(isSolved(s)).toBe(false);
      maxLambdaB = Math.max(maxLambdaB, computePanel(s).lambdaB);
    }
    // closest approach is at d1=80, θ=0 — still below the band's lower edge
    expect(maxLambdaB).toBeLessThan(530 * (1 - 0.005));
    expect(530 - maxLambdaB).toBeCloseTo(29.8, 1); // team data: 29.8 nm below
  });
});

describe("acceptance 4 + 5: angle blue-shifts λB; re-tuning d1 recovers the win", () => {
  it("ZnS, d1=74.47, θ=20° → λB ≈ 523.1 nm, out of tolerance, not solved", () => {
    const s = winning({ thetaDeg: 20 });
    const { lambdaB } = computePanel(s);
    expect(lambdaB).toBeCloseTo(523.1, 1);
    expect(isPeakMatched(lambdaB)).toBe(false);
    expect(isSolved(s)).toBe(false);
  });

  it("ZnS, d1=76, θ=20°, N=4 → λB ≈ 530.3 nm, in tolerance, solved (re-tuning works at the minimum stack)", () => {
    const s = winning({ d1: 76, thetaDeg: 20, N: 4 });
    const { lambdaB, reflectance } = computePanel(s);
    expect(lambdaB).toBeCloseTo(530.3, 1);
    expect(Math.abs(lambdaB - 530)).toBeLessThanOrEqual(2.65);
    expect(reflectance).toBeGreaterThanOrEqual(0.85);
    expect(isSolved(s)).toBe(true);
  });

  it("a fixed d1=74.47 stays in tolerance up to θ=12° and fails by θ=13° (team data: [0°, 12.3°])", () => {
    expect(isSolved(winning({ thetaDeg: 12 }))).toBe(true);
    expect(isSolved(winning({ thetaDeg: 13 }))).toBe(false);
  });
});

describe("acceptance 6: direct state injection outside [73,80] fails validation", () => {
  it("validateState rejects d1 outside the calibration window", () => {
    expect(validateState(winning({ d1: 72.99 }))).toBe(false);
    expect(validateState(winning({ d1: 80.01 }))).toBe(false);
    expect(validateState(winning({ d1: 90 }))).toBe(false);
    expect(validateState(winning({ d1: 73 }))).toBe(true);
    expect(validateState(winning({ d1: 80 }))).toBe(true);
  });

  it("applyParams rejects the injection and returns the previous state unchanged", () => {
    const s = createState();
    const next = applyParams(s, { material: "ZnS", d1: 90, thetaDeg: 0, N: 4 });
    expect(next).toBe(s);
    expect(next.d1).toBe(s.d1);
  });

  it("isSolved is false for out-of-window d1 even with perfect λB and R", () => {
    expect(isD1InWindow(72.99)).toBe(false);
    expect(isSolved(winning({ d1: 90 }))).toBe(false);
  });

  it("clampD1 hard-clamps raw slider values into the window", () => {
    expect(clampD1(50)).toBe(73);
    expect(clampD1(90)).toBe(80);
    expect(clampD1(74.47)).toBe(74.47);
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
    expect(optimizationHint(winning({ material: "TiO2", N: 16 }))).toBeNull(); // intruder: λB never matches
  });
});

describe("randomized initial state (acceptance 8)", () => {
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

  it("every start is inside the allowed ranges, d1 always in [73, 80] (1000 seeds)", () => {
    const seenMaterials = new Set();
    for (let seed = 0; seed < 1000; seed++) {
      const s = randomInitialState(mulberry32(seed));
      expect(validateState(s)).toBe(true);
      expect(s.d1).toBeGreaterThanOrEqual(73);
      expect(s.d1).toBeLessThanOrEqual(80);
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
    expect(D1_WINDOW.min).toBe(73);
    expect(D1_WINDOW.max).toBe(80);
    expect(D1_TRACK.min).toBeLessThan(D1_WINDOW.min);
    expect(D1_TRACK.max).toBeGreaterThan(D1_WINDOW.max);
  });

  it("isPeakMatched uses ±0.5% of 530 nm (±2.65 nm)", () => {
    expect(isPeakMatched(530)).toBe(true);
    expect(isPeakMatched(530 * (1 - 0.005))).toBe(true);
    expect(isPeakMatched(530 * (1 + 0.005))).toBe(true);
    expect(isPeakMatched(527.34)).toBe(false);
    expect(isPeakMatched(532.66)).toBe(false);
  });

  it("isReflectanceMet requires R >= 0.85", () => {
    expect(isReflectanceMet(0.85)).toBe(true);
    expect(isReflectanceMet(0.8499)).toBe(false);
  });

  it("the initial state is unsolved", () => {
    expect(isSolved(createState())).toBe(false);
  });

  it("PANEL config carries the green identity", () => {
    expect(PANEL.peak).toBe(530);
    expect(PANEL.accent).toBe("#4fd58a");
  });
});

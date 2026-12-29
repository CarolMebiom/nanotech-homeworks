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
import {
  N_MAX,
  N_MIN,
  SELECTABLE_MATERIALS,
  THETA_MAX,
  THETA_MIN,
} from "../../../../js/levels/level01/shared.js";
import { refractiveIndex } from "../../../../js/physics/bragg.js";

const winning = (over = {}) => ({ material: "TiO2", d1: 51.8, thetaDeg: 0, N: 3, ...over });
const lowN = refractiveIndex("Al2O3");
const lowD = 50;

describe("blue panel: supplied 420 nm physics", () => {
  it("wins at TiO2 d1=51.8 nm, θ=0, N=3 periods (6 physical layers)", () => {
    const state = winning();
    const { lambdaB, reflectance } = computePanel(state);
    expect(MIN_WIN_PAIRS).toBe(3);
    expect(Math.abs(lambdaB - 420)).toBeLessThanOrEqual(2.1);
    expect(reflectance).toBeCloseTo(0.931, 3);
    expect(isSolved(state)).toBe(true);
  });

  it("requires exactly three periods; extra periods do not win", () => {
    expect(computePanel(winning({ N: 2 })).reflectance).toBeCloseTo(0.837, 3);
    expect(isSolved(winning({ N: 2 }))).toBe(false);
    expect(isSolved(winning({ N: 3 }))).toBe(true);
    expect(isSolved(winning({ N: 4 }))).toBe(false);
    expect(optimizationHint(winning({ N: 4 }))).toContain("remove periods");
  });

  it("reproduces the tabulated θ=0 thicknesses and locks out the other high-index materials", () => {
    const required = Object.fromEntries(
      ["TiO2", "ZnS", "Si3N4"].map((material) => [
        material,
        (420 / 2 - lowN * lowD) / refractiveIndex(material),
      ])
    );
    expect(required.TiO2).toBeCloseTo(51.8, 1);
    expect(required.ZnS).toBeCloseTo(55.8, 1);
    expect(required.Si3N4).toBeCloseTo(63.9, 1);
    expect(required.TiO2).toBeGreaterThanOrEqual(D1_WINDOW.min);
    expect(required.TiO2).toBeLessThanOrEqual(D1_WINDOW.max);
    expect(required.ZnS).toBeGreaterThan(D1_WINDOW.max);
    expect(required.Si3N4).toBeGreaterThan(D1_WINDOW.max);
  });

  it("never lets an intruder solve anywhere in the allowed control ranges", () => {
    for (const material of SELECTABLE_MATERIALS.filter((m) => m !== "TiO2")) {
      for (let d1 = D1_WINDOW.min; d1 <= D1_WINDOW.max + 1e-9; d1 += 0.5) {
        for (let thetaDeg = THETA_MIN; thetaDeg <= THETA_MAX; thetaDeg += 1) {
          for (const N of [N_MIN, MIN_WIN_PAIRS, N_MAX]) {
            expect(isSolved({ material, d1, thetaDeg, N })).toBe(false);
          }
        }
      }
    }
  });

  it("blue-shifts with angle and can be re-tuned inside the new window", () => {
    expect(computePanel(winning({ thetaDeg: 20 })).lambdaB).toBeCloseTo(414.2, 1);
    expect(isSolved(winning({ thetaDeg: 20 }))).toBe(false);
    const retuned = winning({ d1: 53, thetaDeg: 20 });
    expect(computePanel(retuned).lambdaB).toBeCloseTo(420.1, 1);
    expect(isSolved(retuned)).toBe(true);
    expect(isSolved(winning({ thetaDeg: 11 }))).toBe(true);
    expect(isSolved(winning({ thetaDeg: 12 }))).toBe(false);
  });
});

describe("blue panel: control validation and hints", () => {
  it("enforces d1 [49,54], θ [0,25], and integer N [1,13]", () => {
    expect(D1_WINDOW).toEqual({ min: 49, max: 54 });
    expect(validateState(winning({ d1: 48.99 }))).toBe(false);
    expect(validateState(winning({ d1: 54.01 }))).toBe(false);
    expect(validateState(winning({ d1: 49 }))).toBe(true);
    expect(validateState(winning({ d1: 54 }))).toBe(true);
    expect(validateState(winning({ thetaDeg: -1 }))).toBe(false);
    expect(validateState(winning({ thetaDeg: 26 }))).toBe(false);
    expect(validateState(winning({ N: 0 }))).toBe(false);
    expect(validateState(winning({ N: 14 }))).toBe(false);
    expect(validateState(winning({ N: 2.5 }))).toBe(false);
    expect(validateState(winning({ material: "Unobtainium" }))).toBe(false);
    expect(validateState(winning({ N: 13 }))).toBe(true);
  });

  it("rejects direct injection and clamps the slider to the calibration window", () => {
    const previous = createState();
    expect(applyParams(previous, winning({ d1: 60 }))).toBe(previous);
    expect(clampD1(20)).toBe(49);
    expect(clampD1(60)).toBe(54);
    expect(clampD1(51.8)).toBe(51.8);
    expect(isD1InWindow(48.99)).toBe(false);
    expect(isD1InWindow(54.01)).toBe(false);
  });

  it("keeps decoy and minimum-stack hints graceful", () => {
    for (const material of ["SiO2", "MgF2"]) {
      expect(decoyHint(winning({ material }))).toContain("contrast inverted");
      expect(isSolved(winning({ material, N: 13 }))).toBe(false);
    }
    expect(decoyHint(winning({ material: "Al2O3" }))).toContain("no index contrast");
    expect(decoyHint(winning())).toBeNull();
    expect(optimizationHint(winning({ N: 2 }))).toBeNull();
    expect(optimizationHint(winning({ N: 4 }))).toContain("remove periods");
    expect(optimizationHint(winning())).toBeNull();
  });

  it("randomizes deterministic, valid, unsolved starts", () => {
    const first = randomInitialState(mulberry32(12345));
    expect(randomInitialState(mulberry32(12345))).toEqual(first);
    expect(randomInitialState(mulberry32(999))).not.toEqual(first);
    const seen = new Set();
    for (let seed = 0; seed < 250; seed++) {
      const state = randomInitialState(mulberry32(seed));
      expect(validateState(state)).toBe(true);
      expect(isSolved(state)).toBe(false);
      expect(state.d1).toBeGreaterThanOrEqual(49);
      expect(state.d1).toBeLessThanOrEqual(54);
      expect(state.N).toBeGreaterThanOrEqual(1);
      expect(state.N).toBeLessThanOrEqual(13);
      seen.add(state.material);
    }
    expect(seen.size).toBe(6);
    expect(isSolved(createState())).toBe(false);
  });
});

describe("blue panel: predicates and identity", () => {
  it("keeps the calibration window inside its visible track", () => {
    expect(D1_TRACK.min).toBeLessThan(D1_WINDOW.min);
    expect(D1_TRACK.max).toBeGreaterThan(D1_WINDOW.max);
  });

  it("uses the ±0.5% peak band and R ≥ 85%", () => {
    expect(isPeakMatched(417.9)).toBe(true);
    expect(isPeakMatched(422.1)).toBe(true);
    expect(isPeakMatched(417.8)).toBe(false);
    expect(isPeakMatched(422.2)).toBe(false);
    expect(isReflectanceMet(0.85)).toBe(true);
    expect(isReflectanceMet(0.8499)).toBe(false);
    expect(PANEL.peak).toBe(420);
    expect(PANEL.accent).toBe("#5b8fff");
  });
});

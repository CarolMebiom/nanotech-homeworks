import { describe, expect, it } from "vitest";
import {
  STAGES,
  REFLECT_TARGET,
  PEAK_TOLERANCE,
  SELECTABLE_MATERIALS,
  applyStageResult,
  canMaterialWin,
  canMoveAngle,
  createState,
  formatStageObjective,
  isLevelComplete,
  isPeakMatched,
  isStageSolved,
  pinnedD2For,
} from "../../../js/levels/level01/logic.js";

describe("isPeakMatched (±0.5% of the peak)", () => {
  const blue = STAGES[0]; // 420 nm
  it("accepts the peak itself and values clearly within ±0.5%", () => {
    expect(isPeakMatched(420, blue)).toBe(true);
    expect(isPeakMatched(420 * (1 - PEAK_TOLERANCE * 0.5), blue)).toBe(true);
    expect(isPeakMatched(420 * (1 + PEAK_TOLERANCE * 0.5), blue)).toBe(true);
  });
  it("rejects values clearly outside the ±0.5% window", () => {
    expect(isPeakMatched(420 * (1 - PEAK_TOLERANCE * 2), blue)).toBe(false);
    expect(isPeakMatched(420 * (1 + PEAK_TOLERANCE * 2), blue)).toBe(false);
  });
});

describe("isStageSolved (R >= 85% and peak matched)", () => {
  const green = STAGES[1]; // 530 nm
  it("requires both reflectance and wavelength", () => {
    expect(isStageSolved(530, REFLECT_TARGET, green)).toBe(true);
    expect(isStageSolved(530, 0.99, green)).toBe(true);
    expect(isStageSolved(530, REFLECT_TARGET - 0.001, green)).toBe(false);
    expect(isStageSolved(600, REFLECT_TARGET, green)).toBe(false);
  });
});

describe("applyStageResult (state machine + angle lock)", () => {
  it("does not advance or lock when the stage is not solved", () => {
    const s0 = createState();
    const s1 = applyStageResult(s0, 500, 0.5);
    expect(s1.stageIndex).toBe(0);
    expect(s1.angleLocked).toBe(false);
    expect(s1.solved).toEqual([false, false, false]);
    expect(s0).not.toBe(s1); // pure: returns a new state
  });

  it("solving stage 0 advances to stage 1 and locks the angle", () => {
    const s1 = applyStageResult(createState(), 420, 0.9);
    expect(s1.stageIndex).toBe(1);
    expect(s1.solved).toEqual([true, false, false]);
    expect(canMoveAngle(s1)).toBe(false);
  });

  it("solving all three stages completes the level", () => {
    let s = createState();
    s = applyStageResult(s, 420, 0.9);
    s = applyStageResult(s, 530, 0.86);
    expect(isLevelComplete(s)).toBe(false);
    s = applyStageResult(s, 560, 0.85);
    expect(isLevelComplete(s)).toBe(true);
    expect(s.solved).toEqual([true, true, true]);
  });

  it("a wrong attempt in a later stage keeps the angle locked", () => {
    let s = applyStageResult(createState(), 420, 0.9);
    s = applyStageResult(s, 999, 0.1);
    expect(s.stageIndex).toBe(1);
    expect(canMoveAngle(s)).toBe(false);
  });
});

describe("selectable materials", () => {
  it("allows all six materials", () => {
    expect(SELECTABLE_MATERIALS).toEqual(["TiO2", "Si3N4", "ZnS", "Al2O3", "SiO2", "MgF2"]);
  });
  it("low-index materials can never win, high-index ones can", () => {
    expect(canMaterialWin("SiO2")).toBe(false);
    expect(canMaterialWin("MgF2")).toBe(false);
    expect(canMaterialWin("TiO2")).toBe(true);
    expect(canMaterialWin("Si3N4")).toBe(true);
    expect(canMaterialWin("ZnS")).toBe(true);
    expect(canMaterialWin("Al2O3")).toBe(true); // nL/nH = 1 -> R stays negative
  });
});

describe("formatStageObjective", () => {
  it("names the peak and the reflectance target", () => {
    expect(formatStageObjective(STAGES[2])).toBe(
      "λB within ±0.5% of 560 nm and R ≥ 85% (red // L cones)"
    );
  });
});

describe("pinnedD2For (per-stage low-layer thickness pin)", () => {
  it("pins d2=50 for stage 0 (420 nm)", () => {
    expect(pinnedD2For({ stageIndex: 0 })).toBe(50);
  });
  it("pins d2=50 for stage 1 (530 nm)", () => {
    expect(pinnedD2For({ stageIndex: 1 })).toBe(50);
  });
  it("pins d2=58 for stage 2 (560 nm)", () => {
    expect(pinnedD2For({ stageIndex: 2 })).toBe(58);
  });
  it("clamps to the last stage when the level is complete", () => {
    expect(pinnedD2For({ stageIndex: 3 })).toBe(58);
  });
});

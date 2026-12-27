import { describe, expect, it } from "vitest";
import { createState } from "../../../../js/levels/level01/blue/logic.js";
import {
  BADGE_TEXT,
  formatCalibration,
  formatD1,
  formatLambdaB,
  formatLayers,
  formatObjective,
  formatReflectance,
  formatTheta,
  panelStatus,
} from "../../../../js/levels/level01/blue/win.js";

describe("panelStatus", () => {
  it("reports a winning state as solved with live physics numbers", () => {
    const s = panelStatus({ material: "TiO2", d1: 46.55, thetaDeg: 0, N: 3 });
    expect(s.valid).toBe(true);
    expect(s.solved).toBe(true);
    expect(s.layers).toBe(6);
    expect(s.hint).toBeNull();
    expect(s.lambdaB).toBeCloseTo(420, 0);
    expect(s.reflectance).toBeGreaterThanOrEqual(0.85);
  });

  it("reports the initial state as unsolved", () => {
    const s = panelStatus(createState());
    expect(s.valid).toBe(true);
    expect(s.solved).toBe(false);
  });

  it("carries the decoy hint for low-contrast materials", () => {
    const s = panelStatus({ material: "SiO2", d1: 46, thetaDeg: 0, N: 3 });
    expect(s.solved).toBe(false);
    expect(s.hint).toContain("contrast inverted");
  });

  it("reports an over-minimum on-target state as unsolved with the contextual hint", () => {
    const s = panelStatus({ material: "TiO2", d1: 46.55, thetaDeg: 0, N: 4 });
    expect(s.valid).toBe(true);
    expect(s.solved).toBe(false);
    expect(s.hint).toContain("remove periods");
  });

  it("stays graceful for invalid states: valid false, solved false, no win", () => {
    const s = panelStatus({ material: "TiO2", d1: 99, thetaDeg: 0, N: 3 });
    expect(s.valid).toBe(false);
    expect(s.solved).toBe(false);
  });
});

describe("formatting", () => {
  it("formats λB with one decimal and guards non-finite values", () => {
    expect(formatLambdaB(419.99)).toBe("λB(θ) = 420.0 nm");
    expect(formatLambdaB(NaN)).toBe("λB(θ) = –");
  });

  it("clamps reflectance into 0–100% (decoy R can go negative)", () => {
    expect(formatReflectance(0.913)).toBe("R = 91%");
    expect(formatReflectance(-0.94)).toBe("R = 0%");
    expect(formatReflectance(1.2)).toBe("R = 100%");
    expect(formatReflectance(NaN)).toBe("R = –");
  });

  it("formats d1, θ, layers, and the calibration window", () => {
    expect(formatD1(46.55)).toBe("d1 = 46.55 nm");
    expect(formatTheta(20)).toBe("θ = 20°");
    expect(formatLayers(3)).toBe("N=3 // 6 layers");
    expect(formatCalibration()).toBe("CAL 44–49 nm");
  });

  it("formats the objective without revealing the winning material", () => {
    expect(formatObjective()).toBe("Target: λB within ±2.1 nm of 420 nm and R ≥ 85%");
    expect(formatObjective()).not.toContain("TiO2");
  });

  it("names the per-panel badge", () => {
    expect(BADGE_TEXT).toBe("HELIOS BLINDED");
  });
});

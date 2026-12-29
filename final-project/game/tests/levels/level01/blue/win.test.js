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

const winning = { material: "TiO2", d1: 51.8, thetaDeg: 0, N: 3 };

describe("blue panelStatus", () => {
  it("reports the tabulated winning state with live physics", () => {
    const status = panelStatus(winning);
    expect(status.valid).toBe(true);
    expect(status.solved).toBe(true);
    expect(status.layers).toBe(6);
    expect(status.hint).toBeNull();
    expect(status.lambdaB).toBeCloseTo(420, 0);
    expect(status.reflectance).toBeCloseTo(0.931, 3);
  });

  it("reports the initial state as unsolved", () => {
    const status = panelStatus(createState());
    expect(status.valid).toBe(true);
    expect(status.solved).toBe(false);
  });

  it("carries decoy hints and rejects below-minimum stacks", () => {
    expect(panelStatus({ ...winning, material: "SiO2" }).hint).toContain("contrast inverted");
    const below = panelStatus({ ...winning, N: 2 });
    expect(below.solved).toBe(false);
    expect(below.hint).toBeNull();
  });

  it("rejects an over-minimum stack with the contextual hint", () => {
    const status = panelStatus({ ...winning, N: 4 });
    expect(status.valid).toBe(true);
    expect(status.solved).toBe(false);
    expect(status.layers).toBe(8);
    expect(status.hint).toContain("remove periods");
  });

  it("stays graceful for invalid states", () => {
    const status = panelStatus({ ...winning, d1: 60 });
    expect(status.valid).toBe(false);
    expect(status.solved).toBe(false);
    expect(Number.isFinite(status.lambdaB)).toBe(false);
  });
});

describe("blue formatting", () => {
  it("formats wavelength, reflectance, dimensions, layers, and calibration", () => {
    expect(formatLambdaB(419.99)).toBe("λB(θ) = 420.0 nm");
    expect(formatLambdaB(NaN)).toBe("λB(θ) = –");
    expect(formatReflectance(0.931)).toBe("R = 93%");
    expect(formatReflectance(-0.94)).toBe("R = 0%");
    expect(formatReflectance(1.2)).toBe("R = 100%");
    expect(formatReflectance(NaN)).toBe("R = –");
    expect(formatD1(51.8)).toBe("d1 = 51.80 nm");
    expect(formatTheta(20)).toBe("θ = 20°");
    expect(formatLayers(3)).toBe("N=3 // 6 layers");
    expect(formatCalibration()).toBe("CAL 49–54 nm");
  });

  it("formats the objective and badge without revealing the material", () => {
    expect(formatObjective()).toBe("Target: λB within ±2.1 nm of 420 nm and R ≥ 85%");
    expect(formatObjective()).not.toContain("TiO2");
    expect(BADGE_TEXT).toBe("HELIOS BLINDED");
  });
});

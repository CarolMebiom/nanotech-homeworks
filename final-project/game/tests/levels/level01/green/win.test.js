import { describe, expect, it } from "vitest";
import { createState } from "../../../../js/levels/level01/green/logic.js";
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
} from "../../../../js/levels/level01/green/win.js";

const winning = { material: "ZnS", d1: 79.7, thetaDeg: 0, N: 3 };

describe("green panelStatus", () => {
  it("reports the tabulated winning state with live physics", () => {
    const status = panelStatus(winning);
    expect(status.valid).toBe(true);
    expect(status.solved).toBe(true);
    expect(status.layers).toBe(6);
    expect(status.hint).toBeNull();
    expect(status.lambdaB).toBeCloseTo(530, 0);
    expect(status.reflectance).toBeCloseTo(0.874, 3);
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
    const status = panelStatus({ ...winning, d1: 99 });
    expect(status.valid).toBe(false);
    expect(status.solved).toBe(false);
    expect(Number.isFinite(status.lambdaB)).toBe(false);
  });
});

describe("green formatting", () => {
  it("formats wavelength, reflectance, dimensions, layers, and calibration", () => {
    expect(formatLambdaB(529.99)).toBe("λB(θ) = 530.0 nm");
    expect(formatLambdaB(NaN)).toBe("λB(θ) = –");
    expect(formatReflectance(0.874)).toBe("R = 87%");
    expect(formatReflectance(-0.94)).toBe("R = 0%");
    expect(formatReflectance(1.2)).toBe("R = 100%");
    expect(formatReflectance(NaN)).toBe("R = –");
    expect(formatD1(79.7)).toBe("d1 = 79.70 nm");
    expect(formatTheta(20)).toBe("θ = 20°");
    expect(formatLayers(3)).toBe("N=3 // 6 layers");
    expect(formatCalibration()).toBe("CAL 77–85 nm");
  });

  it("formats the objective and badge without revealing the material", () => {
    expect(formatObjective()).toBe("Target: λB within ±2.6 nm of 530 nm and R ≥ 85%");
    expect(formatObjective()).not.toContain("ZnS");
    expect(BADGE_TEXT).toBe("HELIOS BLINDED");
  });
});

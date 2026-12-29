import { describe, expect, it } from "vitest";
import { createState } from "../../../../js/levels/level01/red/logic.js";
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
} from "../../../../js/levels/level01/red/win.js";

const winning = { material: "Si3N4", d1: 98.5, thetaDeg: 0, N: 6 };

describe("red panelStatus", () => {
  it("reports the tabulated winning state with live physics", () => {
    const status = panelStatus(winning);
    expect(status.valid).toBe(true);
    expect(status.solved).toBe(true);
    expect(status.layers).toBe(12);
    expect(status.hint).toBeNull();
    expect(status.lambdaB).toBeCloseTo(560, 0);
    expect(status.reflectance).toBeCloseTo(0.902, 3);
  });

  it("reports the initial state as unsolved", () => {
    const status = panelStatus(createState());
    expect(status.valid).toBe(true);
    expect(status.solved).toBe(false);
  });

  it("carries decoy hints and rejects below-minimum stacks", () => {
    expect(panelStatus({ ...winning, material: "SiO2" }).hint).toContain("contrast inverted");
    const below = panelStatus({ ...winning, N: 5 });
    expect(below.solved).toBe(false);
    expect(below.hint).toBeNull();
  });

  it("rejects an over-minimum stack with the contextual hint", () => {
    const status = panelStatus({ ...winning, N: 7 });
    expect(status.valid).toBe(true);
    expect(status.solved).toBe(false);
    expect(status.layers).toBe(14);
    expect(status.hint).toContain("remove periods");
  });

  it("stays graceful for invalid states", () => {
    const status = panelStatus({ ...winning, d1: 120 });
    expect(status.valid).toBe(false);
    expect(status.solved).toBe(false);
    expect(Number.isFinite(status.lambdaB)).toBe(false);
  });
});

describe("red formatting", () => {
  it("formats wavelength, reflectance, dimensions, layers, and calibration", () => {
    expect(formatLambdaB(559.99)).toBe("λB(θ) = 560.0 nm");
    expect(formatLambdaB(NaN)).toBe("λB(θ) = –");
    expect(formatReflectance(0.902)).toBe("R = 90%");
    expect(formatReflectance(-0.94)).toBe("R = 0%");
    expect(formatReflectance(1.2)).toBe("R = 100%");
    expect(formatReflectance(NaN)).toBe("R = –");
    expect(formatD1(98.5)).toBe("d1 = 98.50 nm");
    expect(formatTheta(20)).toBe("θ = 20°");
    expect(formatLayers(6)).toBe("N=6 // 12 layers");
    expect(formatCalibration()).toBe("CAL 97–99 nm");
  });

  it("formats the objective and badge without revealing the material", () => {
    expect(formatObjective()).toBe("Target: λB within ±2.8 nm of 560 nm and R ≥ 85%");
    expect(formatObjective()).not.toContain("Si3N4");
    expect(BADGE_TEXT).toBe("HELIOS BLINDED");
  });
});

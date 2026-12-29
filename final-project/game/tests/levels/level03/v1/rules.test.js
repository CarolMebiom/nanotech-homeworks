import { describe, expect, it } from "vitest";
import {
  evaluateOutcome,
  formatCurrent,
  formatPower,
  formatResistance,
  formatTempC,
  nextStatus,
} from "../../../../js/levels/level03/v1/rules.js";

// Thresholds are physics-owned; tests use stand-in values. These tests assert
// the game-rule mapping (level design), never the physics model itself.
const THRESHOLDS = { TShutdown: 398.15, IShutdown: 0.8, Ic: 0.84 };

describe("evaluateOutcome (win window rule)", () => {
  it("runaway when no steady state exists", () => {
    expect(evaluateOutcome({ I: 0.9, steady: null }, THRESHOLDS)).toBe("runaway");
  });

  it("runaway at or above the critical current, even with a steady state", () => {
    const steady = { T: 480, P: 9, R: 10 };
    expect(evaluateOutcome({ I: 0.84, steady }, THRESHOLDS)).toBe("runaway");
    expect(evaluateOutcome({ I: 0.95, steady }, THRESHOLDS)).toBe("runaway");
  });

  it("shutdown inside the window: I >= IShutdown and below Ic", () => {
    expect(evaluateOutcome({ I: 0.8, steady: { T: 398.15, P: 5, R: 7 } }, THRESHOLDS)).toBe(
      "shutdown"
    );
    expect(evaluateOutcome({ I: 0.82, steady: { T: 417, P: 6, R: 8 } }, THRESHOLDS)).toBe(
      "shutdown"
    );
  });

  it("shutdown when the hotspot reaches TShutdown even below IShutdown (defensive)", () => {
    expect(evaluateOutcome({ I: 0.7, steady: { T: 400, P: 5, R: 7 } }, THRESHOLDS)).toBe(
      "shutdown"
    );
  });

  it("running below the window", () => {
    expect(evaluateOutcome({ I: 0.5, steady: { T: 350, P: 1, R: 5 } }, THRESHOLDS)).toBe("running");
    expect(evaluateOutcome({ I: 0.79, steady: { T: 390, P: 4, R: 6 } }, THRESHOLDS)).toBe(
      "running"
    );
  });
});

describe("nextStatus (play status machine)", () => {
  it("keeps dialing after a 'running' outcome", () => {
    expect(nextStatus("dialing", "running")).toBe("dialing");
  });

  it("won after a shutdown outcome", () => {
    expect(nextStatus("dialing", "shutdown")).toBe("won");
  });

  it("destroyed after a runaway outcome", () => {
    expect(nextStatus("dialing", "runaway")).toBe("destroyed");
  });

  it("won and destroyed are sticky (only a reset leaves them)", () => {
    expect(nextStatus("won", "runaway")).toBe("won");
    expect(nextStatus("destroyed", "shutdown")).toBe("destroyed");
  });
});

describe("formatting helpers", () => {
  it("formats current with 3 decimals", () => {
    expect(formatCurrent(0.7982)).toBe("0.798 A");
    expect(formatCurrent(0.5)).toBe("0.500 A");
  });

  it("converts K to °C with 1 decimal", () => {
    expect(formatTempC(398.15)).toBe("125.0 °C");
    expect(formatTempC(481.818181818)).toBe("208.7 °C");
  });

  it("formats power and resistance with 2 decimals", () => {
    expect(formatPower(5.3963)).toBe("5.40 W");
    expect(formatResistance(4)).toBe("4.00 Ω");
    expect(formatResistance(10.5283)).toBe("10.53 Ω");
  });
});

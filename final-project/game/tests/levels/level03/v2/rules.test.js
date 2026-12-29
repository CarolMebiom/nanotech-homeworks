import { describe, expect, it } from "vitest";
import {
  alarmRaised,
  formatMicroS,
  formatVolt,
  formatWidth,
  inIntegrityBand,
  isWin,
  nextStage,
  nextStatus,
  sneakLevel,
  stageForWeight,
} from "../../../../js/levels/level03/v2/rules.js";

// Game-rule constants are level design (config.js); tests use the real config
// values as stand-ins where convenient. These tests assert the rule mapping,
// never the physics model itself.
const GAME = {
  startGPlus: 80e-6,
  startGMinus: 20e-6,
  winAbsWeight: 5e-6,
  alarmLimit: 0.14,
  maxAlarms: 3,
  stage2AtWeight: 40e-6,
  stage3AtWeight: 20e-6,
};

describe("alarmRaised (per-pulse Weber-fraction monitor)", () => {
  it("raises only when the relative change is ABOVE the limit", () => {
    expect(alarmRaised(100e-6, 114e-6, 0.14)).toBe(false); // exactly 14%
    expect(alarmRaised(100e-6, 114.1e-6, 0.14)).toBe(true);
    expect(alarmRaised(100e-6, 86e-6, 0.14)).toBe(false);
    expect(alarmRaised(100e-6, 85.9e-6, 0.14)).toBe(true);
  });

  it("is relative to the pre-pulse total, not the start total", () => {
    // 90 -> 100 is +11.1% of 90 (no alarm) even though it is back at start.
    expect(alarmRaised(90e-6, 100e-6, 0.14)).toBe(false);
    // 88 -> 101 is +14.8% of 88 (alarm) while both ends sit inside the band.
    expect(alarmRaised(88e-6, 101e-6, 0.14)).toBe(true);
  });

  it("never alarms on a zero/negative pre-pulse total (defensive)", () => {
    expect(alarmRaised(0, 100e-6, 0.14)).toBe(false);
  });
});

describe("inIntegrityBand (win gate: total within ±limit of the start total)", () => {
  it("includes the band edges", () => {
    expect(inIntegrityBand(100e-6, 100e-6, 0.14)).toBe(true);
    expect(inIntegrityBand(114e-6, 100e-6, 0.14)).toBe(true);
    expect(inIntegrityBand(86e-6, 100e-6, 0.14)).toBe(true);
    expect(inIntegrityBand(114.1e-6, 100e-6, 0.14)).toBe(false);
    expect(inIntegrityBand(85.9e-6, 100e-6, 0.14)).toBe(false);
  });
});

describe("isWin (|W| ≤ winAbs AND total inside the band)", () => {
  it("wins inside both conditions, at the boundaries", () => {
    expect(isWin(4e-6, 100e-6, GAME)).toBe(true);
    expect(isWin(-5e-6, 95e-6, GAME)).toBe(true); // |W| exactly at the limit
    expect(isWin(0, 114e-6, GAME)).toBe(true); // total exactly at the band edge
  });

  it("rejects |W| above the limit", () => {
    expect(isWin(6e-6, 100e-6, GAME)).toBe(false);
    expect(isWin(-5.1e-6, 100e-6, GAME)).toBe(false);
  });

  it("rejects a small |W| whose total left the band (degenerate one-pulse win)", () => {
    // One reckless pulse can land |W| ≤ 5 µS with the total at ~45 µS; the
    // spec's "without tripping the integrity monitor" must veto it.
    expect(isWin(4e-6, 45e-6, GAME)).toBe(false);
    expect(isWin(0, 30e-6, GAME)).toBe(false);
  });
});

describe("stageForWeight / nextStage (traps wake one at a time, sticky)", () => {
  it("maps |W| to stages 1/2/3 at the config thresholds", () => {
    expect(stageForWeight(60e-6, GAME)).toBe(1);
    expect(stageForWeight(41e-6, GAME)).toBe(1);
    expect(stageForWeight(40e-6, GAME)).toBe(2);
    expect(stageForWeight(21e-6, GAME)).toBe(2);
    expect(stageForWeight(20e-6, GAME)).toBe(3);
    expect(stageForWeight(5e-6, GAME)).toBe(3);
  });

  it("never goes back down once a trap is awake", () => {
    expect(nextStage(1, 30e-6, GAME)).toBe(2);
    expect(nextStage(2, 10e-6, GAME)).toBe(3);
    expect(nextStage(3, 60e-6, GAME)).toBe(3);
    expect(nextStage(2, 60e-6, GAME)).toBe(2);
  });
});

describe("nextStatus (play status machine)", () => {
  it("won on a win, lost at maxAlarms, playing otherwise", () => {
    expect(nextStatus("playing", true, 0, 3)).toBe("won");
    expect(nextStatus("playing", false, 3, 3)).toBe("lost");
    expect(nextStatus("playing", false, 2, 3)).toBe("playing");
    expect(nextStatus("playing", false, 0, 3)).toBe("playing");
  });

  it("a win takes precedence over the alarm count", () => {
    expect(nextStatus("playing", true, 3, 3)).toBe("won");
  });

  it("won and lost are sticky (only a reset leaves them)", () => {
    expect(nextStatus("won", false, 3, 3)).toBe("won");
    expect(nextStatus("lost", true, 0, 3)).toBe("lost");
  });
});

describe("sneakLevel (qualitative stage-3 meter)", () => {
  const meters = { low: 15e-6, med: 40e-6 };
  it("buckets the sneak current", () => {
    expect(sneakLevel(10e-6, meters)).toBe("low");
    expect(sneakLevel(15e-6, meters)).toBe("med");
    expect(sneakLevel(39e-6, meters)).toBe("med");
    expect(sneakLevel(40e-6, meters)).toBe("high");
    expect(sneakLevel(200e-6, meters)).toBe("high");
  });
});

describe("formatting helpers", () => {
  it("formats conductances in µS with one decimal", () => {
    expect(formatMicroS(80e-6)).toBe("80.0 µS");
    expect(formatMicroS(60e-6)).toBe("60.0 µS");
    expect(formatMicroS(4.74e-6)).toBe("4.7 µS");
  });

  it("formats volts and milliseconds with one decimal", () => {
    expect(formatVolt(1.5)).toBe("1.5 V");
    expect(formatVolt(2)).toBe("2.0 V");
    expect(formatWidth(1)).toBe("1.0 ms");
    expect(formatWidth(0.1)).toBe("0.1 ms");
  });
});

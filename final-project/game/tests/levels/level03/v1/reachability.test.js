// Playability guard for the level-03 current slider. Unlike the wiring tests,
// this file intentionally uses the REAL team model (not mocked): it asserts a
// UX requirement, not physics correctness — the slider grid must let the
// player land exactly on the shutdown-temperature readout and win there.
// (Requirement from playtesting: at 1 mA steps the readout jumped 124.9 →
// 125.6 °C and never displayed the shutdown temperature at all.)
import { describe, expect, it } from "vitest";
import { getThresholds, steadyState } from "../../../../js/physics/level03.js";
import { SLIDER } from "../../../../js/levels/level03/v1/config.js";
import { evaluateOutcome, formatTempC } from "../../../../js/levels/level03/v1/rules.js";

// The browser's slider grid: min + k·step, snapped to the step's decimals.
function gridCurrents() {
  const decimals = (String(SLIDER.step).split(".")[1] ?? "").length;
  const count = Math.round((SLIDER.max - SLIDER.min) / SLIDER.step);
  const out = [];
  for (let k = 0; k <= count; k++) {
    out.push(+(SLIDER.min + k * SLIDER.step).toFixed(decimals));
  }
  return out;
}

describe("slider grid reachability (real model)", () => {
  it("some slider position displays exactly the shutdown temperature and wins there", () => {
    const thresholds = getThresholds();
    const target = formatTempC(thresholds.TShutdown); // "125.0 °C"
    const hits = gridCurrents().filter((I) => {
      const steady = steadyState(I);
      return steady !== null && formatTempC(steady.T) === target;
    });
    expect(hits.length).toBeGreaterThan(0);
    const winning = hits.filter(
      (I) => evaluateOutcome({ I, steady: steadyState(I) }, thresholds) === "shutdown"
    );
    expect(winning.length).toBeGreaterThan(0);
  });

  it("the window is comfortably hittable (many winning grid positions)", () => {
    const thresholds = getThresholds();
    const wins = gridCurrents().filter(
      (I) => evaluateOutcome({ I, steady: steadyState(I) }, thresholds) === "shutdown"
    );
    // 0.1 mA steps over the ~46 mA window → ~456 winning positions.
    expect(wins.length).toBeGreaterThan(100);
  });
});

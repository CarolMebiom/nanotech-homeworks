import { describe, expect, it } from "vitest";
import { createState, STAGES } from "../../../js/levels/level01/logic.js";
import {
  advanceState,
  formatLambdaB,
  formatObjective,
  formatReflectance,
  stageInfo,
} from "../../../js/levels/level01/win.js";

describe("stageInfo / advanceState", () => {
  it("reports the current stage and whether it is solved", () => {
    const s = createState();
    expect(stageInfo(s, 420, 0.9).solved).toBe(true);
    expect(stageInfo(s, 420, 0.5).solved).toBe(false);
    expect(stageInfo(s, 500, 0.9).stage).toBe(STAGES[0]);
  });

  it("advances only when the current stage is solved", () => {
    const s = createState();
    expect(advanceState(s, 500, 0.9).stageIndex).toBe(0);
    const next = advanceState(s, 420, 0.9);
    expect(next.stageIndex).toBe(1);
    expect(next.angleLocked).toBe(true);
  });
});

describe("formatting", () => {
  it("formats λB and clamped reflectance", () => {
    expect(formatLambdaB(420.3)).toBe("λB(θ) = 420 nm");
    expect(formatReflectance(0.9)).toBe("R = 90%");
    expect(formatReflectance(-0.94)).toBe("R = 0%");
    expect(formatReflectance(1.2)).toBe("R = 100%");
  });

  it("formats the staged objective and the all-clear", () => {
    const s = createState();
    expect(formatObjective(s, STAGES[0])).toBe(
      "STAGE 1/3 — λB within ±0.5% of 420 nm and R ≥ 85% (blue // S cones)"
    );
    const done = { stageIndex: 2, angleLocked: true, solved: [true, true, true] };
    expect(formatObjective(done, STAGES[2])).toContain("ALL CONE PEAKS BLINDED");
  });
});

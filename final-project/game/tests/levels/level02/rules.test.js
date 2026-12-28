import { describe, expect, it } from "vitest";
import { STAGES } from "../../../js/levels/level02/stages.js";
import {
  createProgress,
  formatGoal,
  mergeProduct,
  recordMerge,
  stageFailed,
  stageWon,
} from "../../../js/levels/level02/rules.js";

const [selfAssembly, spinValve, phaseMatch] = STAGES;

describe("mergeProduct", () => {
  it("binds complementary pairs in both orders", () => {
    expect(mergeProduct(selfAssembly, "A", "B")).toBe("AB");
    expect(mergeProduct(selfAssembly, "B", "A")).toBe("AB");
    expect(mergeProduct(selfAssembly, "C", "D")).toBe("CD");
    expect(mergeProduct(phaseMatch, "+90", "-90")).toBe("RESONANCE");
    expect(mergeProduct(phaseMatch, "-90", "+90")).toBe("RESONANCE");
  });

  it("binds same-type pairs (parallel spins)", () => {
    expect(mergeProduct(spinValve, "UP", "UP")).toBe("UP_UP");
    expect(mergeProduct(spinValve, "DOWN", "DOWN")).toBe("DOWN_DOWN");
  });

  it("returns null for pairs that do not bind", () => {
    expect(mergeProduct(selfAssembly, "A", "C")).toBeNull();
    expect(mergeProduct(selfAssembly, "A", "A")).toBeNull();
    expect(mergeProduct(spinValve, "UP", "DOWN")).toBeNull();
    expect(mergeProduct(selfAssembly, "A", "ZZ")).toBeNull();
  });
});

describe("createProgress", () => {
  it("starts every goal product at 0", () => {
    expect(createProgress(selfAssembly)).toEqual({ AB: 0, CD: 0 });
    expect(createProgress(phaseMatch)).toEqual({ RESONANCE: 0 });
  });
});

describe("recordMerge", () => {
  it("increments goal products and ignores non-goal products", () => {
    const start = createProgress(selfAssembly);
    const afterAB = recordMerge(selfAssembly, start, "AB");
    expect(afterAB).toEqual({ AB: 1, CD: 0 });
    expect(recordMerge(selfAssembly, afterAB, "XY")).toEqual({ AB: 1, CD: 0 });
  });

  it("does not mutate the input progress object", () => {
    const start = createProgress(selfAssembly);
    recordMerge(selfAssembly, start, "AB");
    expect(start).toEqual({ AB: 0, CD: 0 });
  });
});

describe("stageWon", () => {
  it("is false until every goal count is reached", () => {
    const progress = createProgress(selfAssembly);
    expect(stageWon(selfAssembly, progress)).toBe(false);
    const one = recordMerge(selfAssembly, progress, "AB");
    const two = recordMerge(selfAssembly, one, "AB");
    expect(stageWon(selfAssembly, two)).toBe(false); // CD still missing
    const three = recordMerge(selfAssembly, two, "CD");
    const four = recordMerge(selfAssembly, three, "CD");
    expect(stageWon(selfAssembly, four)).toBe(true);
  });

  it("refuses to win a stage with an empty goal", () => {
    expect(stageWon({ goal: {} }, {})).toBe(false);
  });
});

describe("stageFailed", () => {
  it("fails only when shots are exhausted and the goal is unmet", () => {
    const progress = createProgress(selfAssembly);
    expect(stageFailed(selfAssembly, progress, 5)).toBe(false);
    expect(stageFailed(selfAssembly, progress, 0)).toBe(true);
    const won = { AB: 2, CD: 2 };
    expect(stageFailed(selfAssembly, won, 0)).toBe(false);
  });
});

describe("formatGoal", () => {
  it("formats goal progress in config order", () => {
    expect(formatGoal(selfAssembly, { AB: 0, CD: 0 })).toBe("AB 0/2  CD 0/2");
    expect(formatGoal(selfAssembly, { AB: 1, CD: 2 })).toBe("AB 1/2  CD 2/2");
    expect(formatGoal(phaseMatch, { RESONANCE: 1 })).toBe("RESONANCE 1/2");
  });

  it("treats missing counters as 0", () => {
    expect(formatGoal(selfAssembly, {})).toBe("AB 0/2  CD 0/2");
  });
});

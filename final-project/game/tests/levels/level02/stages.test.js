import { describe, expect, it } from "vitest";
import { COUNTERMEASURE_KEYS, STAGES, getStage } from "../../../js/levels/level02/stages.js";

describe("STAGES config integrity", () => {
  it("declares exactly three stages with unique ids", () => {
    expect(STAGES.length).toBe(3);
    expect(new Set(STAGES.map((s) => s.id)).size).toBe(3);
  });

  it("gives every type and every merge product a color and a label", () => {
    for (const stage of STAGES) {
      const known = new Set([...stage.types, ...stage.merges.map((m) => m.product)]);
      for (const key of known) {
        expect(stage.colors[key], `${stage.id}: color for ${key}`).toBeTruthy();
        expect(stage.labels[key], `${stage.id}: label for ${key}`).toBeTruthy();
      }
    }
  });

  it("only merges declared types and only sets goals on merge products", () => {
    for (const stage of STAGES) {
      const products = new Set();
      for (const merge of stage.merges) {
        expect(stage.types).toContain(merge.pair[0]);
        expect(stage.types).toContain(merge.pair[1]);
        products.add(merge.product);
      }
      for (const goalKey of Object.keys(stage.goal)) {
        expect(products.has(goalKey), `${stage.id}: goal ${goalKey} is a merge product`).toBe(true);
        expect(stage.goal[goalKey]).toBeGreaterThan(0);
      }
    }
  });

  it("uses known countermeasure keys and positive shot/block budgets", () => {
    for (const stage of STAGES) {
      expect(COUNTERMEASURE_KEYS).toContain(stage.countermeasure);
      expect(stage.maxShots).toBeGreaterThan(0);
      expect(stage.startBlocks).toBeGreaterThan(0);
    }
  });

  it("carries team-editable text fields on every stage", () => {
    for (const stage of STAGES) {
      for (const field of [
        "tag",
        "title",
        "objective",
        "equation",
        "countermeasureText",
        "popupText",
      ]) {
        expect(typeof stage[field]).toBe("string");
        expect(stage[field].length).toBeGreaterThan(0);
      }
    }
  });
});

describe("getStage", () => {
  it("returns the stage at a valid index and null out of range", () => {
    expect(getStage(0).id).toBe("self-assembly");
    expect(getStage(2).id).toBe("phase-match");
    expect(getStage(3)).toBeNull();
    expect(getStage(-1)).toBeNull();
  });
});

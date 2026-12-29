import { describe, expect, it } from "vitest";
import { getLevel, LEVELS, levelMode } from "../../js/levels/registry.js";

describe("level registry", () => {
  it("levelMode reflects what is registered", () => {
    expect(levelMode(0)).toBe("play"); // level 01
    expect(levelMode(1)).toBe("play"); // level 02 registered (L2 PR-A)
    expect(levelMode(2)).toBe("play"); // level 03 container registered (L3-01)
  });

  it("levelMode is 'play' when a level module is registered", () => {
    const fake = { start: () => {}, stop: () => {} };
    expect(levelMode(0, { 0: fake, 1: null, 2: null })).toBe("play");
    expect(levelMode(1, { 0: fake, 1: null, 2: null })).toBe("empty");
  });

  it("getLevel returns the module or null", () => {
    const fake = { start: () => {}, stop: () => {} };
    expect(getLevel.call(null, 0)).toBe(LEVELS[0]);
    expect(levelMode(0, { 0: fake })).toBe("play");
    expect(getLevel(1)).toBe(LEVELS[1]);
    expect(typeof getLevel(1).start).toBe("function");
    expect(typeof getLevel(1).stop).toBe("function");
    expect(typeof getLevel(2).start).toBe("function"); // level 03 container (L3-01)
    expect(getLevel(99)).toBe(null);
  });
});

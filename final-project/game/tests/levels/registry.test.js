import { describe, expect, it } from "vitest";
import { getLevel, LEVELS, levelMode } from "../../js/levels/registry.js";

describe("level registry", () => {
  it("levelMode is 'empty' when no level is registered", () => {
    expect(levelMode(1)).toBe("empty");
    expect(levelMode(2)).toBe("empty");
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
    expect(getLevel(99)).toBe(null);
  });
});

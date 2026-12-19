import { describe, expect, it } from "vitest";
import { hubStats } from "../../js/scenes/hub.js";

describe("hubStats", () => {
  it("counts completed missions", () => {
    expect(hubStats({ unlocked: 1, completed: [false, false, false] })).toBe(
      "0 / 3 MISSIONS COMPLETE"
    );
    expect(hubStats({ unlocked: 3, completed: [true, true, false] })).toBe(
      "2 / 3 MISSIONS COMPLETE"
    );
    expect(hubStats({ unlocked: 3, completed: [true, true, true] })).toBe(
      "3 / 3 MISSIONS COMPLETE"
    );
  });
});

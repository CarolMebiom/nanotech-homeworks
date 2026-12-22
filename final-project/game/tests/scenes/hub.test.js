import { describe, expect, it } from "vitest";
import { clockText, hubStats } from "../../js/scenes/hub.js";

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

describe("clockText (pure hub clock)", () => {
  it("formats local time in the story year 2081", () => {
    expect(clockText(new Date(2026, 11, 22, 3, 12))).toBe("2081 // 03:12");
    expect(clockText(new Date(2026, 11, 22, 15, 5))).toBe("2081 // 15:05");
  });
});

import { describe, expect, it } from "vitest";
import { checkWin, formatReadout, formatT0, THRESHOLD } from "../../../js/levels/level01/win.js";

describe("checkWin", () => {
  it("is true below the threshold and false at/above it", () => {
    expect(checkWin(THRESHOLD - 0.01)).toBe(true);
    expect(checkWin(THRESHOLD)).toBe(false);
    expect(checkWin(0.99)).toBe(false);
  });
});

describe("formatting", () => {
  it("formats the gap readout", () => {
    expect(formatReadout(490)).toBe("λ_gap = 2·n·d = 490 nm");
    expect(formatReadout(489.6)).toBe("λ_gap = 2·n·d = 490 nm");
  });

  it("formats T(λ₀) as a rounded percent", () => {
    expect(formatT0(0.99)).toBe("T(λ₀) = 99%");
    expect(formatT0(0.194)).toBe("T(λ₀) = 19%");
  });
});

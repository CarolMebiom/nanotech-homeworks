import { describe, expect, it } from "vitest";
import {
  DEFAULT_VARIANT,
  KNOWN_VARIANTS,
  parseVariant,
} from "../../../js/levels/level03/variants.js";

describe("level 03 variant ids", () => {
  it("uses canonical 03A and 03B ids", () => {
    expect(KNOWN_VARIANTS).toEqual(["03A", "03B"]);
    expect(parseVariant("03A")).toBe("03A");
    expect(parseVariant("03B")).toBe("03B");
  });

  it("defaults missing, unknown, and legacy version flags to 03A", () => {
    expect(DEFAULT_VARIANT).toBe("03A");
    expect(parseVariant(undefined)).toBe("03A");
    expect(parseVariant(null)).toBe("03A");
    expect(parseVariant("banana")).toBe("03A");
    expect(parseVariant("v2")).toBe("03A");
    expect(parseVariant("?level3=v2")).toBe("03A");
  });

  it("is case-sensitive", () => {
    expect(parseVariant("03a")).toBe("03A");
    expect(parseVariant("03b")).toBe("03A");
  });
});

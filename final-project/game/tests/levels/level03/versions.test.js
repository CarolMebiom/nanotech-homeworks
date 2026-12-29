import { describe, expect, it } from "vitest";
import { DEFAULT_VERSION, parseVersion } from "../../../js/levels/level03/versions.js";

describe("parseVersion (?level3= flag)", () => {
  it("reads v1 and v2", () => {
    expect(parseVersion("?level3=v1")).toBe("v1");
    expect(parseVersion("?level3=v2")).toBe("v2");
  });

  it("defaults to v1 when the flag is missing", () => {
    expect(parseVersion("")).toBe(DEFAULT_VERSION);
    expect(parseVersion("?seed=7")).toBe("v1");
    expect(parseVersion(undefined)).toBe("v1");
  });

  it("falls back to v1 for unknown or empty values", () => {
    expect(parseVersion("?level3=banana")).toBe("v1");
    expect(parseVersion("?level3=")).toBe("v1");
  });

  it("is case-sensitive", () => {
    expect(parseVersion("?level3=V2")).toBe("v1");
  });

  it("reads the flag among other parameters", () => {
    expect(parseVersion("?seed=7&level3=v2")).toBe("v2");
  });
});

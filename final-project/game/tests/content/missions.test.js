import { describe, expect, it } from "vitest";
import { MISSIONS } from "../../js/content/missions.js";

describe("MISSIONS content", () => {
  it("declares three missions with every field filled", () => {
    expect(MISSIONS.length).toBe(3);
    for (const m of MISSIONS) {
      for (const field of ["codename", "title", "phenomenon", "brief", "objective"]) {
        expect(typeof m[field], `mission field ${field}`).toBe("string");
        expect(m[field].length, `mission field ${field}`).toBeGreaterThan(0);
      }
    }
  });

  it("missions 02 and 03 carry real draft content (no placeholder markers)", () => {
    // Both playable levels ship with draft wording; this guard catches a
    // regression back to placeholder text.
    for (const m of [MISSIONS[1], MISSIONS[2]]) {
      const text = [m.codename, m.title, m.phenomenon, m.brief, m.objective].join(" ");
      expect(text).not.toMatch(/pending|TBD|to be defined/i);
    }
  });
});

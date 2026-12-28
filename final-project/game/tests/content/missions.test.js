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

  it("mission 02 carries real draft content (no placeholder markers)", () => {
    // Mission 03 intentionally remains TBD until its phenomenon is chosen;
    // this guard covers the mission that ships with a playable level.
    const m = MISSIONS[1];
    const text = [m.codename, m.title, m.phenomenon, m.brief, m.objective].join(" ");
    expect(text).not.toMatch(/pending|TBD|to be defined/i);
  });
});

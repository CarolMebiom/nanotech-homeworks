import { describe, expect, it } from "vitest";
import { MISSIONS, missionVariant, playableLevels } from "../../js/content/missions.js";

const REQUIRED_FIELDS = ["codename", "title", "phenomenon", "brief", "objective"];

describe("MISSIONS content", () => {
  it("declares three progression nodes with every parent field filled", () => {
    expect(MISSIONS.length).toBe(3);
    for (const m of MISSIONS) {
      for (const field of REQUIRED_FIELDS) {
        expect(typeof m[field], `mission field ${field}`).toBe("string");
        expect(m[field].length, `mission field ${field}`).toBeGreaterThan(0);
      }
    }
  });

  it("exposes four playable levels, including distinct 03A and 03B final paths", () => {
    const levels = playableLevels(MISSIONS);
    expect(levels).toHaveLength(4);
    expect(levels.map((m) => m.label)).toEqual(["01", "02", "03A", "03B"]);
    expect(levels.map((m) => m.missionIndex)).toEqual([0, 1, 2, 2]);
    for (const m of levels) {
      for (const field of REQUIRED_FIELDS) {
        expect(typeof m[field], `level field ${field}`).toBe("string");
        expect(m[field].length, `level field ${field}`).toBeGreaterThan(0);
      }
    }
  });

  it("gives each final path its own ending and epilogue", () => {
    const a = missionVariant(MISSIONS[2], "03A");
    const b = missionVariant(MISSIONS[2], "03B");
    expect(a.ending).toBe("sleep");
    expect(b.ending).toBe("erasure");
    expect(a.epilogue).toBe("after2A");
    expect(b.epilogue).toBe("after2B");
  });

  it("describes reversible 03A sleep versus 03B permanent infrastructure loss", () => {
    const a = missionVariant(MISSIONS[2], "03A");
    const b = missionVariant(MISSIONS[2], "03B");
    expect(a.brief).toContain("protected sleep");
    expect(a.brief).toContain("wake it later");
    expect(b.brief).toContain("permanently erase");
    expect(b.brief).toContain("networks and infrastructure");
    expect(b.brief).toContain("electric-grid");
  });

  it("missions 02 and both final paths carry real content (no placeholders)", () => {
    for (const m of playableLevels(MISSIONS).slice(1)) {
      const text = REQUIRED_FIELDS.map((field) => m[field]).join(" ");
      expect(text).not.toMatch(/pending|TBD|to be defined/i);
    }
  });
});

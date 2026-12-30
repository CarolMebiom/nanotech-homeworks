import { beforeEach, describe, expect, it } from "vitest";
import { renderCodex } from "../../js/scenes/codex.js";
import { MISSIONS, missionLabel, playableLevels } from "../../js/content/missions.js";

describe("renderCodex", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="codex-list"></div>';
  });

  it("renders one entry per playable level, including both final paths", () => {
    const list = document.getElementById("codex-list");
    renderCodex(list);
    expect(list.querySelectorAll(".codex-entry")).toHaveLength(playableLevels(MISSIONS).length);
    expect(list.querySelectorAll(".codex-entry")).toHaveLength(4);
  });

  it("each entry shows the canonical level label and phenomenon", () => {
    const list = document.getElementById("codex-list");
    const levels = playableLevels(MISSIONS);
    renderCodex(list);
    const entries = list.querySelectorAll(".codex-entry");
    entries.forEach((entry, i) => {
      expect(entry.querySelector("h3").textContent).toContain(
        `MISSION ${missionLabel(levels[i], levels[i].missionIndex)}`
      );
      expect(entry.querySelector("h3").textContent).toContain(levels[i].phenomenon);
      expect(entry.querySelector("p").textContent).toBe(levels[i].objective);
    });
    expect(entries[2].querySelector("h3").textContent).toContain("MISSION 03A");
    expect(entries[3].querySelector("h3").textContent).toContain("MISSION 03B");
  });

  it("clears previous entries before rendering", () => {
    const list = document.getElementById("codex-list");
    renderCodex(list);
    renderCodex(list);
    expect(list.querySelectorAll(".codex-entry")).toHaveLength(4);
  });
});

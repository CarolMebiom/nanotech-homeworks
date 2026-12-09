import { beforeEach, describe, expect, it } from "vitest";
import { renderCodex } from "../../js/scenes/codex.js";
import { MISSIONS } from "../../js/content/missions.js";

describe("renderCodex", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="codex-list"></div>';
  });

  it("renders one entry per mission", () => {
    const list = document.getElementById("codex-list");
    renderCodex(list);
    expect(list.querySelectorAll(".codex-entry")).toHaveLength(MISSIONS.length);
  });

  it("each entry shows the mission number and phenomenon", () => {
    const list = document.getElementById("codex-list");
    renderCodex(list);
    const entries = list.querySelectorAll(".codex-entry");
    entries.forEach((entry, i) => {
      expect(entry.querySelector("h3").textContent).toContain(`MISSION 0${i + 1}`);
      expect(entry.querySelector("h3").textContent).toContain(MISSIONS[i].phenomenon);
      expect(entry.querySelector("p").textContent).toBe(MISSIONS[i].objective);
    });
  });

  it("clears previous entries before rendering", () => {
    const list = document.getElementById("codex-list");
    renderCodex(list);
    renderCodex(list);
    expect(list.querySelectorAll(".codex-entry")).toHaveLength(MISSIONS.length);
  });
});

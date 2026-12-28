import { describe, expect, it, vi } from "vitest";
import { CONTROLS_HINT, buildHud, hudModel, updateHud } from "../../../js/levels/level02/hud.js";
import { STAGES } from "../../../js/levels/level02/stages.js";

const stage = STAGES[0]; // self-assembly: types A/B/C/D
const view = { progress: { AB: 1, CD: 0 }, shotsLeft: 17, score: 30, currentType: "B" };

describe("hudModel", () => {
  it("derives every panel field from the stage config and the play state", () => {
    const m = hudModel(stage, view);
    expect(m.tag).toBe(stage.tag);
    expect(m.title).toBe(stage.title);
    expect(m.objective).toBe(stage.objective);
    expect(m.equation).toBe(stage.equation);
    expect(m.countermeasure).toBe(stage.countermeasureText);
    expect(m.goal).toBe("Goal: AB 1/2  CD 0/2");
    expect(m.shots).toBe("Injections: 17");
    expect(m.score).toBe("Yield: 30");
  });

  it("builds one toolkit entry per type with the active one flagged", () => {
    const m = hudModel(stage, view);
    expect(m.tools.map((t) => t.type)).toEqual(["A", "B", "C", "D"]);
    expect(m.tools.map((t) => t.key)).toEqual(["1", "2", "3", "4"]);
    expect(m.tools.find((t) => t.active).type).toBe("B");
    expect(m.tools[0].color).toBe(stage.colors.A);
    expect(m.tools[0].label).toBe("A");
  });

  it("uses the stage labels for non-letter types (arrows, phases)", () => {
    const spin = STAGES[1];
    const m = hudModel(spin, {
      progress: { UP_UP: 0, DOWN_DOWN: 0 },
      shotsLeft: 25,
      score: 0,
      currentType: "UP",
    });
    expect(m.tools.map((t) => t.label)).toEqual(["↑", "↓"]);
    expect(m.goal).toBe("Goal: UP_UP 0/1  DOWN_DOWN 0/1");
  });
});

describe("buildHud / updateHud (DOM layer)", () => {
  function setup() {
    document.body.innerHTML = '<div id="panel"></div>';
    const panel = document.getElementById("panel");
    const onSelect = vi.fn();
    const refs = buildHud(panel, onSelect);
    return { panel, onSelect, refs };
  }

  it("fills the panel texts and telemetry from the model", () => {
    const { panel, refs } = setup();
    updateHud(refs, stage, view);
    expect(panel.querySelector(".l2-tag").textContent).toBe(stage.tag);
    expect(panel.querySelector(".l2-title").textContent).toBe(stage.title);
    expect(panel.querySelector(".l2-equation").textContent).toBe(stage.equation);
    expect(panel.querySelector(".l2-helios").textContent).toBe(stage.countermeasureText);
    const stats = panel.querySelectorAll(".l2-stat");
    expect(stats[0].textContent).toBe("Goal: AB 1/2  CD 0/2");
    expect(stats[1].textContent).toBe("Injections: 17");
    expect(stats[2].textContent).toBe("Yield: 30");
    expect(panel.querySelector(".l2-controls").textContent).toBe(CONTROLS_HINT);
  });

  it("renders one clickable chip per type with the active one highlighted", () => {
    const { panel, onSelect, refs } = setup();
    updateHud(refs, stage, view);
    const chips = panel.querySelectorAll(".l2-tool");
    expect(chips.length).toBe(4);
    expect(chips[1].classList.contains("active")).toBe(true);
    expect(chips[0].classList.contains("active")).toBe(false);
    chips[2].click();
    expect(onSelect).toHaveBeenCalledWith("C");
  });

  it("rebuilds the toolkit when the stage changes (different types)", () => {
    const { panel, refs } = setup();
    updateHud(refs, stage, view);
    updateHud(refs, STAGES[1], {
      progress: { UP_UP: 0, DOWN_DOWN: 0 },
      shotsLeft: 25,
      score: 0,
      currentType: "DOWN",
    });
    const chips = panel.querySelectorAll(".l2-tool");
    expect(chips.length).toBe(2);
    expect(chips[0].textContent).toContain("↑");
    expect(chips[1].textContent).toContain("↓");
    expect(chips[1].classList.contains("active")).toBe(true);
  });
});

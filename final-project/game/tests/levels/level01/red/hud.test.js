import { describe, expect, it, vi } from "vitest";
import { createState } from "../../../../js/levels/level01/red/logic.js";
import {
  applyStateToControls,
  buildPanelDom,
  pinnedNoteText,
  readControls,
  snapD1ToWindow,
  updateHud,
  windowPercents,
  wireControls,
} from "../../../../js/levels/level01/red/hud.js";

function setup() {
  document.body.innerHTML = '<div id="panel-root"></div>';
  const root = document.getElementById("panel-root");
  const refs = buildPanelDom(root);
  return { root, refs };
}

const winning = { material: "Si3N4", d1: 98.5, thetaDeg: 0, N: 6 };

describe("red HUD construction", () => {
  it("builds all controls and readouts with the new calibration and layer cap", () => {
    const { root, refs } = setup();
    expect(root.classList.contains("bragg-panel")).toBe(true);
    expect(root.style.getPropertyValue("--accent")).toBe("#ffd53d");
    expect(refs.material.options.length).toBe(6);
    expect(refs.material.options[0].textContent).toContain("n=");
    expect(refs.d1.min).toBe("75");
    expect(refs.d1.max).toBe("110");
    expect(refs.theta.min).toBe("0");
    expect(refs.theta.max).toBe("25");
    expect(refs.n.min).toBe("1");
    expect(refs.n.max).toBe("13");
    expect(refs.badge.hidden).toBe(true);
    expect(refs.hint.hidden).toBe(true);
    expect(root.querySelectorAll(".cal-tick")).toHaveLength(2);
    expect(root.querySelector(".cal-band")).not.toBeNull();
    expect(refs.objective.textContent).toContain("560");
    expect(refs.calOut.textContent).toBe("CAL 97–99 nm");
  });

  it("marks 97–99 inside the 75–110 track", () => {
    const { left, right } = windowPercents();
    expect(left).toBeCloseTo(62.8571, 3);
    expect(right).toBeCloseTo(68.5714, 3);
  });

  it("shows the pinned Al2O3 index and no d2 control", () => {
    const { root, refs } = setup();
    const note = "Al2O3 · n = 1.62 · d2 = 50 nm (pinned)";
    expect(pinnedNoteText()).toBe(note);
    expect(refs.pinnedNote.textContent).toBe(note);
    expect(root.querySelectorAll("input, select")).toHaveLength(4);
    expect(root.querySelector(".ctl-d2")).toBeNull();
  });

  it("has a RE-ROLL START button", () => {
    const { refs } = setup();
    expect(refs.reroll.tagName).toBe("BUTTON");
    expect(refs.reroll.textContent).toBe("RE-ROLL START");
  });
});

describe("red HUD controls", () => {
  it("reads every control", () => {
    const { refs } = setup();
    applyStateToControls(refs, { material: "Si3N4", d1: 99, thetaDeg: 12, N: 10 });
    expect(readControls(refs)).toEqual({ material: "Si3N4", d1: 99, thetaDeg: 12, N: 10 });
  });

  it("hard-clamps d1 into 97–99 nm", () => {
    const { refs } = setup();
    refs.d1.value = "105";
    snapD1ToWindow(refs);
    expect(Number(refs.d1.value)).toBe(99);
    refs.d1.value = "70";
    snapD1ToWindow(refs);
    expect(Number(refs.d1.value)).toBe(97);
    refs.d1.value = "98.5";
    snapD1ToWindow(refs);
    expect(Number(refs.d1.value)).toBe(98.5);
  });

  it("propagates input events from every control", () => {
    const { refs } = setup();
    const onChange = vi.fn();
    wireControls(refs, onChange);
    for (const el of [refs.material, refs.d1, refs.theta, refs.n])
      el.dispatchEvent(new Event("input"));
    expect(onChange).toHaveBeenCalledTimes(4);
  });
});

describe("red HUD live status", () => {
  it("writes the real physics readouts and shows the badge at the minimum stack", () => {
    const { refs } = setup();
    const status = updateHud(refs, winning);
    expect(refs.lambda.textContent).toBe("λB(θ) = 559.9 nm");
    expect(refs.r.textContent).toBe("R = 90%");
    expect(refs.d1out.textContent).toBe("d1 = 98.50 nm");
    expect(refs.thetaOut.textContent).toBe("θ = 0°");
    expect(refs.nOut.textContent).toBe("N=6 // 12 layers");
    expect(refs.calOut.textContent).toBe("CAL 97–99 nm");
    expect(status.solved).toBe(true);
    expect(refs.badge.hidden).toBe(false);
    expect(refs.hint.hidden).toBe(true);
  });

  it("shows R climbing as periods are added", () => {
    const { refs } = setup();
    updateHud(refs, { ...winning, N: 2 });
    expect(refs.r.textContent).toBe("R = 43%");
    updateHud(refs, winning);
    expect(refs.r.textContent).toBe("R = 90%");
  });

  it("enforces the minimum stack and shows the over-minimum hint", () => {
    const { refs } = setup();
    const over = updateHud(refs, { ...winning, N: 7 });
    expect(over.solved).toBe(false);
    expect(refs.badge.hidden).toBe(true);
    expect(refs.hint.hidden).toBe(false);
    expect(refs.hint.textContent).toContain("remove periods");
    const below = updateHud(refs, { ...winning, N: 5 });
    expect(below.solved).toBe(false);
    expect(refs.badge.hidden).toBe(true);
    expect(refs.hint.hidden).toBe(true);
  });

  it("clamps decoy reflectance and keeps the decoy hint", () => {
    const { refs } = setup();
    const status = updateHud(refs, { ...winning, material: "MgF2", N: 13 });
    expect(status.solved).toBe(false);
    expect(refs.hint.textContent).toContain("contrast inverted");
    expect(refs.r.textContent).toBe("R = 0%");
    expect(refs.badge.hidden).toBe(true);
  });

  it("unlights the badge when the peak no longer matches", () => {
    const { refs } = setup();
    updateHud(refs, winning);
    expect(refs.badge.hidden).toBe(false);
    updateHud(refs, { ...winning, thetaDeg: 20 });
    expect(refs.badge.hidden).toBe(true);
  });

  it("keeps the initial state unsolved with no hint", () => {
    const { refs } = setup();
    const status = updateHud(refs, createState());
    expect(status.solved).toBe(false);
    expect(refs.badge.hidden).toBe(true);
    expect(refs.hint.hidden).toBe(true);
  });
});

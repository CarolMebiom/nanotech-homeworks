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

// jsdom DOM tests against the REAL physics module (same rationale as
// logic.test.js: the numbers asserted here are the team's verification data).

function setup() {
  document.body.innerHTML = '<div id="panel-root"></div>';
  const root = document.getElementById("panel-root");
  const refs = buildPanelDom(root);
  return { root, refs };
}

describe("buildPanelDom", () => {
  it("builds all controls, readouts, badge, and hint inside the root", () => {
    const { root, refs } = setup();
    expect(root.classList.contains("bragg-panel")).toBe(true);
    expect(root.style.getPropertyValue("--accent")).toBe("#ffd53d");
    expect(refs.material.options.length).toBe(6);
    // team decision (PR-25): refractive indices stay visible in the dropdown
    expect(refs.material.options[0].textContent).toContain("n=");
    expect(refs.d1.min).toBe("75");
    expect(refs.d1.max).toBe("110");
    expect(refs.theta.min).toBe("0");
    expect(refs.theta.max).toBe("25");
    expect(refs.n.min).toBe("1");
    expect(refs.n.max).toBe("16");
    expect(refs.badge.hidden).toBe(true);
    expect(refs.hint.hidden).toBe(true);
    expect(root.querySelectorAll(".cal-tick").length).toBe(2);
    expect(root.querySelector(".cal-band")).not.toBeNull();
    expect(refs.objective.textContent).toContain("560");
    expect(refs.calOut.textContent).toBe("CAL 88–98 nm");
  });

  it("marks the calibration window on the wider track (88–98 inside 75–110)", () => {
    const { left, right } = windowPercents();
    expect(left).toBeCloseTo(37.1429, 3);
    expect(right).toBeCloseTo(65.7143, 3);
  });

  it("static Al2O3 note renders; no control exists for d2", () => {
    const { root, refs } = setup();
    expect(pinnedNoteText()).toBe("Al2O3 · n = 1.77 · d2 = 50 nm (pinned)");
    expect(refs.pinnedNote.textContent).toBe("Al2O3 · n = 1.77 · d2 = 50 nm (pinned)");
    // exactly four controls: the material select + d1/θ/N sliders — none for d2
    const controls = root.querySelectorAll("input, select");
    expect(controls.length).toBe(4);
    for (const el of controls) {
      expect(el.className).not.toContain("d2");
    }
    expect(root.querySelector(".ctl-d2")).toBeNull();
    expect(root.textContent).not.toContain("slider-d2");
  });

  it("has a RE-ROLL START button for an explicit new start", () => {
    const { refs } = setup();
    expect(refs.reroll.tagName).toBe("BUTTON");
    expect(refs.reroll.textContent).toBe("RE-ROLL START");
  });
});

describe("controls", () => {
  it("readControls reads every control (d1 rounded to the 0.05 nm grid)", () => {
    const { refs } = setup();
    applyStateToControls(refs, { material: "Si3N4", d1: 97, thetaDeg: 20, N: 10 });
    expect(readControls(refs)).toEqual({ material: "Si3N4", d1: 97, thetaDeg: 20, N: 10 });
  });

  it("snapD1ToWindow hard-clamps the thumb into the calibration window", () => {
    const { refs } = setup();
    refs.d1.value = "105";
    snapD1ToWindow(refs);
    expect(Number(refs.d1.value)).toBe(98);
    refs.d1.value = "70"; // jsdom clamps to the track min (75) first
    snapD1ToWindow(refs);
    expect(Number(refs.d1.value)).toBe(88);
    refs.d1.value = "94.8";
    snapD1ToWindow(refs);
    expect(Number(refs.d1.value)).toBe(94.8);
  });

  it("wireControls propagates input events from every control", () => {
    const { refs } = setup();
    const onChange = vi.fn();
    wireControls(refs, onChange);
    for (const el of [refs.material, refs.d1, refs.theta, refs.n]) {
      el.dispatchEvent(new Event("input"));
    }
    expect(onChange).toHaveBeenCalledTimes(4);
  });
});

describe("updateHud", () => {
  it("writes live readouts from real physics and shows the badge when won", () => {
    const { refs } = setup();
    const status = updateHud(refs, { material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 9 });
    expect(refs.lambda.textContent).toBe("λB(θ) = 560.0 nm");
    expect(refs.r.textContent).toBe("R = 86%");
    expect(refs.d1out.textContent).toBe("d1 = 94.80 nm");
    expect(refs.thetaOut.textContent).toBe("θ = 0°");
    expect(refs.nOut.textContent).toBe("N=9 // 18 layers");
    expect(refs.calOut.textContent).toBe("CAL 88–98 nm");
    expect(status.solved).toBe(true);
    expect(refs.badge.hidden).toBe(false);
    expect(refs.hint.hidden).toBe(true);
  });

  it("shows R climbing live as N grows (the low-contrast stack needs periods)", () => {
    const { refs } = setup();
    updateHud(refs, { material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 2 });
    const low = refs.r.textContent;
    updateHud(refs, { material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 9 });
    const high = refs.r.textContent;
    expect(low).toBe("R = 12%");
    expect(high).toBe("R = 86%");
  });

  it("shows the contextual hint when on target but over the minimum stack, and clears it at the minimum", () => {
    const { refs } = setup();
    const over = updateHud(refs, { material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 11 });
    expect(over.solved).toBe(false);
    expect(refs.badge.hidden).toBe(true);
    expect(refs.hint.hidden).toBe(false);
    expect(refs.hint.textContent).toContain("remove periods");
    expect(refs.lambda.textContent).toBe("λB(θ) = 560.0 nm"); // still on target
    // back at the minimum stack: badge returns, hint clears
    const at = updateHud(refs, { material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 9 });
    expect(at.solved).toBe(true);
    expect(refs.badge.hidden).toBe(false);
    expect(refs.hint.hidden).toBe(true);
  });

  it("shows the decoy hint gracefully (negative R clamped, no NaN, no badge)", () => {
    const { refs } = setup();
    const status = updateHud(refs, { material: "MgF2", d1: 93, thetaDeg: 0, N: 16 });
    expect(status.solved).toBe(false);
    expect(refs.hint.hidden).toBe(false);
    expect(refs.hint.textContent).toContain("contrast inverted");
    expect(refs.r.textContent).toBe("R = 0%");
    expect(refs.badge.hidden).toBe(true);
  });

  it("hides the badge again when the win condition stops holding (live, not latched)", () => {
    const { refs } = setup();
    updateHud(refs, { material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 9 });
    expect(refs.badge.hidden).toBe(false);
    updateHud(refs, { material: "Si3N4", d1: 94.8, thetaDeg: 20, N: 9 });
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

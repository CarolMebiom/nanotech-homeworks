import { beforeEach, describe, expect, it, vi } from "vitest";

// Physics is team-owned: mock js/physics/bragg.js.
vi.mock("../../../js/physics/bragg.js", () => ({
  refractiveIndex: vi.fn(
    (m) => ({ TiO2: 2.61, Si3N4: 2.02, ZnS: 2.37, Al2O3: 1.77, SiO2: 1.46, MgF2: 1.38 })[m]
  ),
  braggWavelength: vi.fn(() => 420),
  stackReflectance: vi.fn(() => 0.9),
}));

import { braggWavelength, refractiveIndex, stackReflectance } from "../../../js/physics/bragg.js";
import { createState } from "../../../js/levels/level01/logic.js";
import {
  computeStack,
  populateMaterials,
  readParams,
  updateHud,
  wireControls,
} from "../../../js/levels/level01/hud.js";

function setupHud() {
  document.body.innerHTML = `
    <div id="hud-objective"></div><div id="hud-readout"></div><div id="hud-t0"></div>
    <select id="sel-material"></select>
    <input type="range" id="slider-d1" value="50" />
    <input type="range" id="slider-d2" value="50" />
    <input type="range" id="slider-theta" value="38" />
    <input type="range" id="slider-n" value="10" />
    <button id="btn-complete" disabled></button>
  `;
  const hud = {
    objective: document.getElementById("hud-objective"),
    readout: document.getElementById("hud-readout"),
    t0: document.getElementById("hud-t0"),
    material: document.getElementById("sel-material"),
    d1: document.getElementById("slider-d1"),
    d2: document.getElementById("slider-d2"),
    theta: document.getElementById("slider-theta"),
    n: document.getElementById("slider-n"),
    complete: document.getElementById("btn-complete"),
  };
  populateMaterials(hud.material);
  return hud;
}

const params = { material: "TiO2", d1: 50, d2: 50, thetaDeg: 38, N: 10 };

describe("computeStack", () => {
  beforeEach(() => vi.clearAllMocks());

  it("treats the selected material as the high layer and Al2O3 as pinned low", () => {
    computeStack(params);
    expect(refractiveIndex).toHaveBeenCalledWith("TiO2");
    expect(braggWavelength).toHaveBeenCalledWith({
      n1: 2.61,
      d1: 50,
      n2: 1.77,
      d2: 50,
      thetaDeg: 38,
    });
    expect(stackReflectance).toHaveBeenCalledWith({ nH: 2.61, nL: 1.77, nS: 1.52, N: 10 });
  });
});

describe("updateHud", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset default implementations — clearAllMocks does not reset mockReturnValue.
    vi.mocked(braggWavelength).mockReturnValue(420);
    vi.mocked(stackReflectance).mockReturnValue(0.9);
  });

  it("writes λB / R readouts and the stage objective", () => {
    const hud = setupHud();
    const r = updateHud(hud, createState(), params);
    expect(hud.readout.textContent).toBe("λB(θ) = 420 nm");
    expect(hud.t0.textContent).toBe("R = 90%");
    expect(hud.objective.textContent).toContain("STAGE 2/3"); // stage 0 solved by these values
    expect(r.complete).toBe(false);
    expect(hud.complete.disabled).toBe(true);
  });

  it("solving stage 0 advances the stage and locks the angle slider", () => {
    const hud = setupHud();
    const r = updateHud(hud, createState(), params); // λB 420, R 0.9 solves stage 0
    expect(r.state.stageIndex).toBe(1);
    expect(r.state.angleLocked).toBe(true);
    expect(hud.theta.disabled).toBe(true);
  });

  it("pins and disables the d2 slider at the current stage's value", () => {
    const hud = setupHud();
    // Stage 0 unsolved: d2 stays pinned at 50
    vi.mocked(braggWavelength).mockReturnValueOnce(600).mockReturnValueOnce(600);
    updateHud(hud, createState(), { ...params, d2: 99 }); // raw slider value is ignored
    expect(hud.d2.disabled).toBe(true);
    expect(hud.d2.value).toBe("50");
  });

  it("updates the pinned d2 when advancing to a stage with a different pin", () => {
    const hud = setupHud();
    let state = createState();
    // Solve stage 0 (λB 420) -> stage 1, d2 still pinned at 50
    state = updateHud(hud, state, params).state;
    expect(hud.d2.value).toBe("50");
    // Solve stage 1 (λB 530) -> stage 2, d2 pin changes to 58
    vi.mocked(braggWavelength).mockReturnValue(530);
    state = updateHud(hud, state, params).state;
    expect(state.stageIndex).toBe(2);
    expect(hud.d2.value).toBe("58");
    expect(hud.d2.disabled).toBe(true);
  });

  it("feeds the pinned d2 (not the raw slider value) to the physics", () => {
    const hud = setupHud();
    vi.mocked(braggWavelength).mockReturnValueOnce(600).mockReturnValueOnce(600);
    updateHud(hud, createState(), { ...params, d2: 99 });
    // Every braggWavelength call must have received d2=50 (stage 0 pin), never 99
    for (const call of vi.mocked(braggWavelength).mock.calls) {
      expect(call[0].d2).toBe(50);
    }
  });

  it("keeps the angle editable while stage 0 is unsolved", () => {
    // Both the stage-check and display computations must see an unsolved λB.
    vi.mocked(braggWavelength).mockReturnValueOnce(600).mockReturnValueOnce(600);
    const hud = setupHud();
    updateHud(hud, createState(), params);
    expect(hud.theta.disabled).toBe(false);
  });

  it("enables COMPLETE only when all three stages are solved", () => {
    const hud = setupHud();
    let state = createState();
    state = updateHud(hud, state, params).state; // stage 0 solved -> stage 1
    vi.mocked(braggWavelength).mockReturnValue(530);
    state = updateHud(hud, state, params).state; // stage 1 -> 2
    expect(hud.complete.disabled).toBe(true);
    vi.mocked(braggWavelength).mockReturnValue(560);
    const r = updateHud(hud, state, params);
    expect(r.complete).toBe(true);
    expect(hud.complete.disabled).toBe(false);
    expect(hud.objective.textContent).toContain("ALL CONE PEAKS BLINDED");
  });

  it("warns that a low-index material can never win", () => {
    const hud = setupHud();
    updateHud(hud, createState(), { ...params, material: "SiO2" });
    expect(hud.objective.textContent).toContain("low-index pick");
  });
});

describe("controls", () => {
  it("readParams reads all controls and wireControls propagates input events", () => {
    const hud = setupHud();
    expect(readParams(hud)).toEqual(params);
    const onChange = vi.fn();
    wireControls(hud, onChange);
    hud.d1.value = "80";
    hud.d1.dispatchEvent(new Event("input"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("does not wire the pinned d2 slider", () => {
    const hud = setupHud();
    const onChange = vi.fn();
    wireControls(hud, onChange);
    hud.d2.dispatchEvent(new Event("input"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows the refractive index in each material option label", () => {
    const hud = setupHud();
    const labels = Array.from(hud.material.options).map((o) => o.text);
    expect(labels).toContain("TiO2 · n=2.61");
    expect(labels).toContain("SiO2 · n=1.46");
    expect(labels).toContain("MgF2 · n=1.38");
    // Option values stay as bare material names for readParams
    expect(hud.material.value).toBe("TiO2");
  });
});

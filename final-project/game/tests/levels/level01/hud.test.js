import { beforeEach, describe, expect, it, vi } from "vitest";

// Physics is team-owned: mock js/physics/bragg.js.
vi.mock("../../../js/physics/bragg.js", () => ({
  gapWavelength: vi.fn((d, n) => 2 * n * d),
  transmission: vi.fn((lam, p) => {
    const gap = 2 * p.n_eff * p.d_nm;
    return 1 - 0.95 * Math.exp(-Math.pow((lam - gap) / 45, 2));
  }),
}));

import { transmission } from "../../../js/physics/bragg.js";
import { updateHud, wireHud } from "../../../js/levels/level01/hud.js";
import { LAM0, N_AVG } from "../../../js/levels/level01/render.js";

function setupHud() {
  document.body.innerHTML = `
    <div id="hud-objective"></div><div id="hud-readout"></div><div id="hud-t0"></div>
    <input type="range" id="slider-d" min="120" max="260" value="140" step="1" />
    <button id="btn-complete" disabled></button>
  `;
  return {
    objective: document.getElementById("hud-objective"),
    readout: document.getElementById("hud-readout"),
    t0: document.getElementById("hud-t0"),
    slider: document.getElementById("slider-d"),
    complete: document.getElementById("btn-complete"),
  };
}

describe("updateHud", () => {
  beforeEach(() => vi.clearAllMocks());

  it("writes formatted readouts from the mocked physics", () => {
    const hud = setupHud();
    const { gap, t0 } = updateHud(hud, 140);
    expect(transmission).toHaveBeenCalledWith(LAM0, { d_nm: 140, n_eff: N_AVG });
    expect(hud.readout.textContent).toBe(`λ_gap = 2·n·d = ${Math.round(gap)} nm`);
    expect(hud.t0.textContent).toBe(`T(λ₀) = ${Math.round(t0 * 100)}%`);
  });

  it("keeps COMPLETE disabled while T(λ₀) >= 20%", () => {
    const hud = setupHud();
    const { won } = updateHud(hud, 140); // gap = 490, far from λ₀ = 700
    expect(won).toBe(false);
    expect(hud.complete.disabled).toBe(true);
    expect(hud.objective.textContent).toBe("OBJECTIVE: transmission at λ₀ < 20%");
    expect(hud.objective.style.color).toBe("var(--ink)");
  });

  it("flips the objective and enables COMPLETE at the threshold", () => {
    const hud = setupHud();
    const d = 700 / (2 * N_AVG); // gap lands exactly on λ₀
    const { won } = updateHud(hud, d);
    expect(won).toBe(true);
    expect(hud.complete.disabled).toBe(false);
    expect(hud.objective.textContent).toBe("OBJECTIVE COMPLETE: transmission at λ₀ < 20%");
    expect(hud.objective.style.color).toBe("var(--green)");
  });
});

describe("wireHud", () => {
  it("propagates slider input as a number", () => {
    const hud = setupHud();
    const onChange = vi.fn();
    wireHud(hud, onChange);
    hud.slider.value = "200";
    hud.slider.dispatchEvent(new Event("input"));
    expect(onChange).toHaveBeenCalledWith(200);
  });
});

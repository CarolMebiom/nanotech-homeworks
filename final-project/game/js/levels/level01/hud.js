// Level 01 HUD: controls -> physics -> stage logic -> DOM.
// The selected material is always the high-index layer; Al2O3 is pinned low.
import { braggWavelength, refractiveIndex, stackReflectance } from "../../physics/bragg.js";
import {
  PINNED_LOW_MATERIAL,
  SELECTABLE_MATERIALS,
  SUBSTRATE_N,
  canMaterialWin,
  pinnedD2For,
} from "./logic.js";
import {
  advanceState,
  canMoveAngle,
  formatLambdaB,
  formatObjective,
  formatReflectance,
  isLevelComplete,
  stageInfo,
} from "./win.js";

export function populateMaterials(select) {
  select.innerHTML = "";
  for (const m of SELECTABLE_MATERIALS) {
    select.add(new Option(`${m} · n=${refractiveIndex(m)}`, m));
  }
  select.value = "TiO2";
}

export function readParams(hud) {
  return {
    material: hud.material.value,
    d1: Number(hud.d1.value),
    d2: Number(hud.d2.value),
    thetaDeg: Number(hud.theta.value),
    N: Number(hud.n.value),
  };
}

// Physics call: λB(θ) of the two-layer pair + reflectance of the N-layer stack.
export function computeStack({ material, d1, d2, thetaDeg, N }) {
  const n1 = refractiveIndex(material);
  const n2 = refractiveIndex(PINNED_LOW_MATERIAL);
  return {
    lambdaB: braggWavelength({ n1, d1, n2, d2, thetaDeg }),
    reflectance: stackReflectance({ nH: n1, nL: n2, nS: SUBSTRATE_N, N }),
  };
}

// Recomputes the HUD from the current control values, advancing the stage
// machine when the current stage is solved. The low-layer thickness d2 is
// pinned per stage (team decision): stage-check uses the current stage's
// pinned d2, display uses the next stage's, so canvas and readouts agree.
export function updateHud(hud, state, params) {
  const check = computeStack({ ...params, d2: pinnedD2For(state) });
  const next = advanceState(state, check.lambdaB, check.reflectance);
  const display = computeStack({ ...params, d2: pinnedD2For(next) });
  const info = stageInfo(next, display.lambdaB, display.reflectance);
  const complete = isLevelComplete(next);

  hud.d2.value = pinnedD2For(next);
  hud.d2.disabled = true;
  hud.readout.textContent = formatLambdaB(display.lambdaB);
  hud.t0.textContent = formatReflectance(display.reflectance);
  hud.objective.textContent = formatObjective(next, info.stage);
  if (!canMaterialWin(params.material) && !complete) {
    hud.objective.textContent += " // low-index pick: R can never reach 85%";
  }
  hud.objective.style.color = complete ? "var(--green)" : "var(--ink)";
  hud.theta.disabled = !canMoveAngle(next);
  hud.complete.disabled = !complete;
  return { state: next, lambdaB: display.lambdaB, reflectance: display.reflectance, complete };
}

export function wireControls(hud, onChange) {
  // d2 is pinned per stage and disabled — not wired.
  for (const el of [hud.material, hud.d1, hud.theta, hud.n]) {
    el.addEventListener("input", onChange);
  }
}

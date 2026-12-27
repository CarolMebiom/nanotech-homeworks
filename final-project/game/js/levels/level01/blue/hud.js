// Blue panel HUD: builds the panel DOM (controls + readouts) inside a root
// element, reads control values, and writes live readouts. All physics
// numbers arrive via win.js. Classes (not IDs) scope everything to the panel
// root, so several panels can live side by side without collisions.
import { refractiveIndex } from "../../../physics/bragg.js";
import { PANEL, clampD1 } from "./logic.js";
import {
  BADGE_TEXT,
  formatCalibration,
  formatD1,
  formatLambdaB,
  formatLayers,
  formatObjective,
  formatReflectance,
  formatTheta,
  panelStatus,
} from "./win.js";
import {
  D1_STEP,
  D1_TRACK,
  D1_WINDOW,
  N_MAX,
  N_MIN,
  PINNED_LOW_D2,
  PINNED_LOW_MATERIAL,
  SELECTABLE_MATERIALS,
  THETA_MAX,
  THETA_MIN,
} from "../shared.js";

// Pure: where the calibration window sits on the d1 slider track, in percent.
export function windowPercents() {
  const span = D1_TRACK.max - D1_TRACK.min;
  return {
    left: ((D1_WINDOW.min - D1_TRACK.min) / span) * 100,
    right: ((D1_WINDOW.max - D1_TRACK.min) / span) * 100,
  };
}

export function buildPanelDom(root) {
  root.classList.add("bragg-panel");
  root.style.setProperty("--accent", PANEL.accent);
  root.innerHTML = `
    <div class="panel-header">
      <span class="panel-label">${PANEL.label}</span>
      <span class="panel-badge" hidden>${BADGE_TEXT}</span>
    </div>
    <canvas class="panel-canvas" width="420" height="320"></canvas>
    <div class="panel-controls">
      <div class="ctl-row">
        <span class="ctl-label">HIGH LAYER</span>
        <select class="ctl-material"></select>
      </div>
      <div class="ctl-row">
        <span class="ctl-label">d1 nm</span>
        <span class="slider-wrap">
          <input type="range" class="ctl-d1" min="${D1_TRACK.min}" max="${D1_TRACK.max}" step="${D1_STEP}" />
          <span class="cal-ruler"></span>
        </span>
      </div>
      <div class="ctl-row">
        <span class="ctl-label">θ°</span>
        <input type="range" class="ctl-theta" min="${THETA_MIN}" max="${THETA_MAX}" step="1" />
      </div>
      <div class="ctl-row">
        <span class="ctl-label">N periods</span>
        <input type="range" class="ctl-n" min="${N_MIN}" max="${N_MAX}" step="1" />
      </div>
    </div>
    <div class="panel-readouts">
      <div class="box ro-lambda"></div>
      <div class="box ro-r"></div>
      <div class="box ro-d1"></div>
      <div class="box ro-theta"></div>
      <div class="box ro-n"></div>
      <div class="box ro-cal"></div>
    </div>
    <div class="panel-pinned-note"></div>
    <div class="panel-objective"></div>
    <div class="panel-hint" hidden></div>
    <div class="panel-footer">
      <button type="button" class="btn small panel-reroll">RE-ROLL START</button>
    </div>
  `;
  const refs = {
    root,
    canvas: root.querySelector(".panel-canvas"),
    material: root.querySelector(".ctl-material"),
    d1: root.querySelector(".ctl-d1"),
    theta: root.querySelector(".ctl-theta"),
    n: root.querySelector(".ctl-n"),
    badge: root.querySelector(".panel-badge"),
    hint: root.querySelector(".panel-hint"),
    objective: root.querySelector(".panel-objective"),
    pinnedNote: root.querySelector(".panel-pinned-note"),
    reroll: root.querySelector(".panel-reroll"),
    lambda: root.querySelector(".ro-lambda"),
    r: root.querySelector(".ro-r"),
    d1out: root.querySelector(".ro-d1"),
    thetaOut: root.querySelector(".ro-theta"),
    nOut: root.querySelector(".ro-n"),
    calOut: root.querySelector(".ro-cal"),
  };
  populateMaterials(refs.material);
  buildCalibrationRuler(root.querySelector(".cal-ruler"));
  refs.objective.textContent = formatObjective();
  refs.calOut.textContent = formatCalibration();
  refs.pinnedNote.textContent = pinnedNoteText();
  return refs;
}

// Static note for the pinned low layer. The Al2O3 layer (n = 1.77, d2 = 50 nm)
// has NO control anywhere in the panel — it appears only as this note and as
// the drawn layer in the stack render. Built from the shared constants and
// the team-owned physics table, never hardcoded.
export function pinnedNoteText() {
  return `${PINNED_LOW_MATERIAL} · n = ${refractiveIndex(PINNED_LOW_MATERIAL)} · d2 = ${PINNED_LOW_D2} nm (pinned)`;
}

// Team decision (PR-25): show each material's refractive index in the
// dropdown — all six are listed, so this teaches the physics without
// revealing which material can win.
export function populateMaterials(select) {
  select.innerHTML = "";
  for (const m of SELECTABLE_MATERIALS) {
    select.add(new Option(`${m} · n=${refractiveIndex(m)}`, m));
  }
}

// Chamber-calibration marks on the d1 track: a highlighted band between the
// window edges, tick marks, and labels at the window bounds.
function buildCalibrationRuler(ruler) {
  const { left, right } = windowPercents();
  ruler.innerHTML = `
    <span class="cal-band" style="left: ${left}%; width: ${right - left}%"></span>
    <span class="cal-tick" style="left: ${left}%"></span>
    <span class="cal-tick" style="left: ${right}%"></span>
    <span class="cal-label" style="left: ${left}%">${D1_WINDOW.min}</span>
    <span class="cal-label" style="left: ${right}%">${D1_WINDOW.max}</span>
  `;
}

// Hard clamp: the thumb cannot rest outside the calibration window. Values
// outside are unreachable through the UI; applyParams rejects them anyway.
export function snapD1ToWindow(refs) {
  const raw = Number(refs.d1.value);
  const clamped = clampD1(raw);
  if (clamped !== raw) refs.d1.value = String(clamped);
}

// Reads the controls into params. d1 is rounded to the slider's 0.05 nm
// grid (2 decimals) so floating-point step noise never fails validation.
export function readControls(refs) {
  return {
    material: refs.material.value,
    d1: Math.round(Number(refs.d1.value) * 100) / 100,
    thetaDeg: Math.round(Number(refs.theta.value)),
    N: Math.round(Number(refs.n.value)),
  };
}

export function applyStateToControls(refs, state) {
  refs.material.value = state.material;
  refs.d1.value = String(state.d1);
  refs.theta.value = String(state.thetaDeg);
  refs.n.value = String(state.N);
}

// Writes every live readout from the panel status. Returns the status so the
// caller can redraw the canvas and notify the page container.
export function updateHud(refs, state) {
  const status = panelStatus(state);
  refs.lambda.textContent = formatLambdaB(status.lambdaB);
  refs.r.textContent = formatReflectance(status.reflectance);
  refs.d1out.textContent = formatD1(state.d1);
  refs.thetaOut.textContent = formatTheta(state.thetaDeg);
  refs.nOut.textContent = formatLayers(state.N);
  refs.badge.hidden = !status.solved;
  refs.hint.hidden = !status.hint;
  refs.hint.textContent = status.hint ?? "";
  return status;
}

export function wireControls(refs, onChange) {
  for (const el of [refs.material, refs.d1, refs.theta, refs.n]) {
    el.addEventListener("input", onChange);
  }
}

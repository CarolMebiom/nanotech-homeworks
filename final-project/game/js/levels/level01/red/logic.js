// Red panel (560 nm, L cones) pure game logic. No physics formulas in this
// file — every physical number comes from js/physics/bragg.js (team-owned)
// via imports. This file mirrors the blue/green panels exactly and changes
// only the PANEL config block, the d1 calibration window, and the fallback
// state.
import { braggWavelength, refractiveIndex, stackReflectance } from "../../../physics/bragg.js";
import { rollInitialState } from "../rng.js";
import {
  D1_STEP,
  MAX_PHYSICAL_LAYERS,
  N_MAX,
  N_MIN,
  PEAK_TOLERANCE,
  PINNED_LOW_D2,
  PINNED_LOW_MATERIAL,
  REFLECT_TARGET,
  SELECTABLE_MATERIALS,
  SUBSTRATE_N,
  THETA_MAX,
  THETA_MIN,
} from "../shared.js";

// Panel configuration: cone peak, accent color, spectrum domain.
export const PANEL = {
  id: "red",
  label: "RED // L CONES",
  peak: 560, // nm, L-cone peak
  accent: "#ffd53d",
  spectrumDomain: [400, 700], // nm shown on the transmission spectrum
};

// Panel-specific d1 calibration: the slider track shows the wider chamber
// range, but the thumb is hard-clamped to the calibration window and state
// validation rejects anything outside it (values outside are unreachable).
export const D1_TRACK = { min: 75, max: 110 }; // nm, visible slider range
export const D1_WINDOW = { min: 97, max: 99 }; // nm, chamber calibration window

// Minimum stack for this cone peak. The existing team optimization rule
// requires a win at this minimum; the level container separately enforces the
// shared 26-physical-layer budget across all three mirrors during edits and
// re-rolls.
export const MIN_WIN_PAIRS = 6; // periods; minimum winning stack (12 physical layers)

// Deterministic default state: the randomizer's fallback and a convenience
// for tests. An intruder material (ZnS) at the window edge, always unsolved.
export function createState() {
  return { material: "ZnS", d1: D1_WINDOW.min, thetaDeg: 0, N: MIN_WIN_PAIRS };
}

// Pure: is every control inside its hard limits? Direct state injection
// outside these bounds is rejected (see applyParams).
export function validateState(state) {
  return (
    SELECTABLE_MATERIALS.includes(state.material) &&
    Number.isFinite(state.d1) &&
    state.d1 >= D1_WINDOW.min &&
    state.d1 <= D1_WINDOW.max &&
    Number.isFinite(state.thetaDeg) &&
    state.thetaDeg >= THETA_MIN &&
    state.thetaDeg <= THETA_MAX &&
    Number.isInteger(state.N) &&
    state.N >= N_MIN &&
    state.N <= N_MAX &&
    2 * state.N <= MAX_PHYSICAL_LAYERS
  );
}

// Pure transition: apply control params to the state. Params that fail
// validation are rejected — the previous state is returned unchanged.
export function applyParams(state, params) {
  const next = {
    material: params.material,
    d1: params.d1,
    thetaDeg: params.thetaDeg,
    N: params.N,
  };
  return validateState(next) ? next : state;
}

// Pure: hard clamp of a raw slider value into the calibration window.
export function clampD1(raw) {
  return Math.min(D1_WINDOW.max, Math.max(D1_WINDOW.min, raw));
}

// Physics calls (team-owned module): λB(θ) of the layer pair and the
// reflectance of the N-period stack on glass.
export function computePanel(state) {
  const n1 = refractiveIndex(state.material);
  const n2 = refractiveIndex(PINNED_LOW_MATERIAL);
  return {
    lambdaB: braggWavelength({
      n1,
      d1: state.d1,
      n2,
      d2: PINNED_LOW_D2,
      thetaDeg: state.thetaDeg,
    }),
    reflectance: stackReflectance({ nH: n1, nL: n2, nS: SUBSTRATE_N, N: state.N }),
  };
}

// Win condition — d1 inside the calibration window, λB(θ) within ±0.5%
// of the cone peak, R >= 85%, and exactly the tabulated minimum stack
// (the existing team optimization rule). The combined layer budget is a
// separate level-level constraint.
export function isD1InWindow(d1) {
  return d1 >= D1_WINDOW.min && d1 <= D1_WINDOW.max;
}

export function isPeakMatched(lambdaB) {
  // The tiny epsilon keeps the inclusive ±tolerance boundary honest against
  // floating-point noise (0.005 * 560 and 560 - 557.2 differ in the last bits).
  return Math.abs(lambdaB - PANEL.peak) <= PEAK_TOLERANCE * PANEL.peak + 1e-9;
}

export function isReflectanceMet(reflectance) {
  return reflectance >= REFLECT_TARGET;
}

export function isSolved(state) {
  if (!validateState(state)) return false;
  const { lambdaB, reflectance } = computePanel(state);
  return (
    isD1InWindow(state.d1) &&
    isPeakMatched(lambdaB) &&
    isReflectanceMet(reflectance) &&
    state.N === MIN_WIN_PAIRS
  );
}

// Randomized starting controls (shared level rule, implemented in
// ../rng.js): uniform over all six materials (decoys included), d1 uniform on
// the calibration-window grid, theta uniform in 0–25°, N uniform in 1–13 —
// re-rolled until the start does NOT satisfy the win condition, so the panel
// never starts already solved. Never randomized: the win condition, the
// calibration window, the pinned d2, the angle range, and the physics.
// `rng` is a mulberry32 stream (see ../rng.js); the same seed always
// reproduces the same start. Optional nMax/isAllowed constraints let the page
// container keep randomized starts inside the shared layer budget.
export function randomInitialState(rng, options = {}) {
  const nMax = Math.max(N_MIN, Math.min(N_MAX, options.nMax ?? N_MAX));
  const baseFallback = createState();
  const fallback = options.fallback ?? { ...baseFallback, N: Math.min(baseFallback.N, nMax) };
  return rollInitialState(rng, {
    materials: SELECTABLE_MATERIALS,
    d1Min: D1_WINDOW.min,
    d1Max: D1_WINDOW.max,
    d1Step: D1_STEP,
    thetaMin: THETA_MIN,
    thetaMax: THETA_MAX,
    nMin: N_MIN,
    nMax,
    isSolved,
    isAllowed: options.isAllowed,
    fallback,
  });
}

// Pure: graceful hint for decoy materials. With Al2O3 pinned as the low
// layer, a high layer with nL/nH >= 1 can never reach the reflectance
// target: nL/nH > 1 makes R fall as N grows, nL/nH = 1 keeps R below zero.
// Never reveals which material CAN win.
export function decoyHint(state) {
  if (!SELECTABLE_MATERIALS.includes(state.material)) return null;
  const ratio = refractiveIndex(PINNED_LOW_MATERIAL) / refractiveIndex(state.material);
  if (ratio > 1) return "contrast inverted (nL/nH > 1): R falls as N grows — R cannot reach 85%";
  if (ratio === 1) return "no index contrast (nL/nH = 1): R cannot reach 85%";
  return null;
}

// Pure: contextual hint for the existing optimization rule. Shown when the
// optical targets are met but N exceeds the minimum winning stack; the shared
// 26-layer budget is reported separately by the level container.
export function optimizationHint(state) {
  if (!validateState(state) || state.N <= MIN_WIN_PAIRS) return null;
  const { lambdaB, reflectance } = computePanel(state);
  if (!isPeakMatched(lambdaB) || !isReflectanceMet(reflectance)) return null;
  return "on target, but over the minimum stack — remove periods to win";
}

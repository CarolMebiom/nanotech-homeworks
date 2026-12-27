// Green panel win/status helpers: pure wrappers over logic.js plus formatting.
// No physics in this file — numbers arrive from logic.js, which imports the
// team-owned physics module.
import {
  D1_WINDOW,
  PANEL,
  computePanel,
  decoyHint,
  isSolved,
  optimizationHint,
  validateState,
} from "./logic.js";
import { PEAK_TOLERANCE, REFLECT_TARGET } from "../shared.js";

export const BADGE_TEXT = "HELIOS BLINDED";

// Full live status of the panel for the HUD and the renderer. Invalid states
// (e.g. rejected direct injection) report valid: false and solved: false
// without leaking NaN into the win flag. The hint combines the decoy hint
// (material problem) with the optimization hint (over-minimum stack),
// decoy first.
export function panelStatus(state) {
  const valid = validateState(state);
  const { lambdaB, reflectance } = valid ? computePanel(state) : { lambdaB: NaN, reflectance: NaN };
  return {
    valid,
    solved: valid && isSolved(state),
    lambdaB,
    reflectance,
    layers: 2 * state.N,
    hint: decoyHint(state) ?? optimizationHint(state),
  };
}

export function formatLambdaB(lambdaB) {
  return Number.isFinite(lambdaB) ? `λB(θ) = ${lambdaB.toFixed(1)} nm` : "λB(θ) = –";
}

// Reflectance is clamped into 0–100% for display: decoy materials can drive
// R negative, and the HUD must stay graceful (never NaN).
export function formatReflectance(reflectance) {
  if (!Number.isFinite(reflectance)) return "R = –";
  const pct = Math.round(Math.max(0, Math.min(1, reflectance)) * 100);
  return `R = ${pct}%`;
}

export function formatD1(d1) {
  return `d1 = ${d1.toFixed(2)} nm`;
}

export function formatTheta(thetaDeg) {
  return `θ = ${thetaDeg}°`;
}

export function formatLayers(N) {
  return `N=${N} // ${2 * N} layers`;
}

export function formatCalibration() {
  return `CAL ${D1_WINDOW.min}–${D1_WINDOW.max} nm`;
}

// Static objective line. Names the target band and reflectance goal but
// never reveals which material can win.
export function formatObjective() {
  const tol = (PEAK_TOLERANCE * PANEL.peak).toFixed(1);
  return `Target: λB within ±${tol} nm of ${PANEL.peak} nm and R ≥ ${Math.round(REFLECT_TARGET * 100)}%`;
}

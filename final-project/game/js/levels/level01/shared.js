// Shared constants for the three independent Bragg-mirror panels of level 01.
// Refractive indices and every formula live in js/physics/bragg.js (team-owned);
// this file only holds game-side tuning that all panels share. Panel-specific
// configuration (cone peak, accent color) lives in each panel's logic.js.

// All six materials are selectable as the high layer. Alphabetical order keeps
// the dropdown neutral (no hint about which material can win).
export const SELECTABLE_MATERIALS = ["Al2O3", "MgF2", "Si3N4", "SiO2", "TiO2", "ZnS"];

// The low-index layer is pinned identically in all three panels: Al2O3 at
// 50 nm. It is drawn in the stack but never editable.
export const PINNED_LOW_MATERIAL = "Al2O3";
export const PINNED_LOW_D2 = 50; // nm

export const SUBSTRATE_N = 1.41; // glass substrate index, passed to stackReflectance [7]

// High-layer thickness d1: the slider grid is shared, but each panel defines
// its own visible track (D1_TRACK) and chamber calibration window (D1_WINDOW)
// in its logic.js next to the PANEL config — the windows differ per cone peak.
export const D1_STEP = 0.05; // nm, slider grid (also the randomizer's d1 grid)

export const THETA_MIN = 0; // degrees
export const THETA_MAX = 25; // HELIOS's gaze never tilts past 25°

// N is the number of high/low periods in the UI. Each period contains two
// physical layers, so the tabulated minima 6/6/12 layers are 3/3/6 periods.
export const N_MIN = 1; // periods (pairs)
export const N_MAX = 13; // periods; no single mirror can exceed the 26-layer budget
export const MAX_TOTAL_LAYERS = 26; // physical layers across all three mirrors
export const MAX_PHYSICAL_LAYERS = MAX_TOTAL_LAYERS; // legacy per-panel cap name

export const REFLECT_TARGET = 0.85; // HELIOS OD 0.85 -> need R >= 85%
export const PEAK_TOLERANCE = 0.005; // cone peak matched within ±0.5% (±2.1 nm at 420 nm)

// Pure layer-budget helpers. The container supplies the three panel states;
// standalone panels can still use their local N limits without shared state.
export function physicalLayerCount(N) {
  return 2 * N;
}

export function totalPhysicalLayers(states = []) {
  return states.reduce(
    (total, state) => total + (state && Number.isFinite(state.N) ? physicalLayerCount(state.N) : 0),
    0
  );
}

export function isWithinLayerBudget(states) {
  return (
    Array.isArray(states) &&
    states.length > 0 &&
    states.every(
      (state) => state && Number.isInteger(state.N) && state.N >= N_MIN && state.N <= N_MAX
    ) &&
    totalPhysicalLayers(states) <= MAX_TOTAL_LAYERS
  );
}

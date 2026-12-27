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

export const SUBSTRATE_N = 1.52; // glass substrate index, passed to stackReflectance

// High-layer thickness d1: the slider track shows the wider chamber range,
// but the thumb is hard-clamped to the calibration window and state validation
// rejects anything outside it (values outside are unreachable).
export const D1_TRACK = { min: 35, max: 60 }; // nm, visible slider range
export const D1_WINDOW = { min: 44, max: 49 }; // nm, chamber calibration window
export const D1_STEP = 0.05; // nm, slider grid (also the randomizer's d1 grid)

export const THETA_MIN = 0; // degrees
export const THETA_MAX = 25; // HELIOS's gaze never tilts past 25°

export const N_MIN = 1; // periods (pairs)
export const N_MAX = 16; // periods; 2N <= 32 physical layers per panel
export const MAX_PHYSICAL_LAYERS = 32;

export const REFLECT_TARGET = 0.85; // HELIOS OD 0.85 -> need R >= 85%
export const PEAK_TOLERANCE = 0.005; // cone peak matched within ±0.5% (±2.1 nm at 420 nm)

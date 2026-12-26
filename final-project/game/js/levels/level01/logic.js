// Level 01 pure game logic: three-stage Bragg-mirror level against HELIOS's
// cone vision. No physics in this file — all numbers come from
// js/physics/bragg.js (team-owned) and are passed in as arguments.

// The three cone peaks HELIOS can see (nm): S/blue, M/green, L/red.
// Each stage pins the low-index (Al2O3) layer thickness — team decision:
// the player experiments with d1, θ, N and material, never with d2.
export const STAGES = [
  { peak: 420, label: "blue // S cones", pinnedD2: 50, color: "#5b8fff" },
  { peak: 530, label: "green // M cones", pinnedD2: 50, color: "#4fd58a" },
  { peak: 560, label: "red // L cones", pinnedD2: 58, color: "#ffd53d" },
];

export const REFLECT_TARGET = 0.85; // HELIOS OD 0.85 -> need R >= 85%
export const PEAK_TOLERANCE = 0.005; // a peak is correct within 0.5% each side
export const PINNED_LOW_MATERIAL = "Al2O3"; // team decision: low-index layer is fixed
export const SELECTABLE_MATERIALS = ["TiO2", "Si3N4", "ZnS", "Al2O3", "SiO2", "MgF2"];
// Low-index materials are selectable but can never win: with Al2O3 pinned as
// the low layer, they make nL/nH >= 1, so R can never reach REFLECT_TARGET.
export const LOW_MATERIALS = ["SiO2", "MgF2"];
export const SUBSTRATE_N = 1.52; // glass substrate

// Pure: can a stack whose first layer is this material ever reach the target?
export function canMaterialWin(material) {
  return !LOW_MATERIALS.includes(material);
}

export function createState() {
  return { stageIndex: 0, angleLocked: false, solved: [false, false, false] };
}

// Pure: is the computed Bragg wavelength within ±0.5% of the stage peak?
export function isPeakMatched(lambdaB, stage) {
  return Math.abs(lambdaB - stage.peak) <= PEAK_TOLERANCE * stage.peak;
}

// Pure: a stage is solved when reflectance reaches the target AND the
// Bragg peak matches the stage wavelength.
export function isStageSolved(lambdaB, reflectance, stage) {
  return reflectance >= REFLECT_TARGET && isPeakMatched(lambdaB, stage);
}

// Pure transition: apply the current stage's result. Returns a NEW state.
// Team rule: once stage 0 is solved, the light angle is locked for the rest
// of the level.
export function applyStageResult(state, lambdaB, reflectance) {
  const stage = STAGES[state.stageIndex];
  const next = { ...state, solved: state.solved.slice() };
  if (isStageSolved(lambdaB, reflectance, stage)) {
    next.solved[state.stageIndex] = true;
    if (state.stageIndex === 0) next.angleLocked = true;
    if (state.stageIndex < STAGES.length - 1) next.stageIndex += 1;
  }
  return next;
}

export function isLevelComplete(state) {
  return state.solved.every(Boolean);
}

export function canMoveAngle(state) {
  return !state.angleLocked;
}

// Pure: the low-layer thickness pinned for the state's current stage.
// Clamps to the last stage when the level is complete.
export function pinnedD2For(state) {
  return STAGES[Math.min(state.stageIndex, STAGES.length - 1)].pinnedD2;
}

export function formatStageObjective(stage) {
  const pct = PEAK_TOLERANCE * 100;
  return `λB within ±${pct}% of ${stage.peak} nm and R ≥ 85% (${stage.label})`;
}

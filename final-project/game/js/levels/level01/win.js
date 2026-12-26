// Level 01 win/stage helpers: pure wrappers over logic.js plus formatting.
// No physics here — numbers arrive as arguments from the HUD layer.
import {
  STAGES,
  applyStageResult,
  canMoveAngle,
  formatStageObjective,
  isLevelComplete,
  isStageSolved,
} from "./logic.js";

// Info about the stage the player is currently on.
export function stageInfo(state, lambdaB, reflectance) {
  const stage = STAGES[Math.min(state.stageIndex, STAGES.length - 1)];
  return { stage, solved: isStageSolved(lambdaB, reflectance, stage) };
}

// Advance the state machine when the current stage is solved; otherwise identity.
export function advanceState(state, lambdaB, reflectance) {
  return stageInfo(state, lambdaB, reflectance).solved
    ? applyStageResult(state, lambdaB, reflectance)
    : state;
}

export function formatLambdaB(lambdaB) {
  return `λB(θ) = ${Math.round(lambdaB)} nm`;
}

export function formatReflectance(reflectance) {
  const pct = Math.round(Math.max(0, Math.min(1, reflectance)) * 100);
  return `R = ${pct}%`;
}

export function formatObjective(state, stage) {
  if (isLevelComplete(state)) {
    return "ALL CONE PEAKS BLINDED — R ≥ 85% at 420 / 530 / 560 nm";
  }
  return `STAGE ${state.stageIndex + 1}/3 — ${formatStageObjective(stage)}`;
}

export { canMoveAngle, isLevelComplete };

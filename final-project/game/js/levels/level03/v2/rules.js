// Pure rules + formatting for level 03 v2 (Memristor Core Override). No DOM,
// no canvas, no physics: every physical quantity arrives as an argument from
// the team-owned js/physics/level03v2.js (mocked in tests). The rules below
// are level design from the team spec:
//   - integrity monitor: a per-pulse change of the total G⁺+G⁻ above the
//     Weber-fraction limit raises an alarm; maxAlarms alarms lose the run;
//   - win: |W| ≤ winAbsWeight AND the total inside the integrity band
//     (±alarmLimit around the start total) — the spec's "rewrites that weight
//     to zero WITHOUT TRIPPING the integrity monitor" and "the weight falls
//     while the total stays almost constant". The band also blocks the
//     degenerate one-pulse win (see tests/levels/level03/v2/reachability).
//   - traps escalate one at a time as |W| falls (stage 1 → 2 → 3, sticky).
export function alarmRaised(totalBefore, totalAfter, limit) {
  if (totalBefore <= 0) return false;
  return Math.abs(totalAfter - totalBefore) / totalBefore > limit;
}

export function inIntegrityBand(total, startTotal, limit) {
  if (startTotal <= 0) return false;
  return Math.abs(total - startTotal) / startTotal <= limit;
}

// Pure: win check. game = { winAbsWeight, alarmLimit, startGPlus, startGMinus }.
export function isWin(weight, total, game) {
  const startTotal = game.startGPlus + game.startGMinus;
  return (
    Math.abs(weight) <= game.winAbsWeight && inIntegrityBand(total, startTotal, game.alarmLimit)
  );
}

// Pure: trap stage implied by the current |W| (1 = monitor only, 2 = +
// half-select, 3 = + sneak paths).
export function stageForWeight(absWeight, game) {
  if (absWeight <= game.stage3AtWeight) return 3;
  if (absWeight <= game.stage2AtWeight) return 2;
  return 1;
}

// Pure: stages are sticky — once a trap is awake it stays awake even if the
// player pushes |W| back up.
export function nextStage(current, absWeight, game) {
  return Math.max(current, stageForWeight(absWeight, game));
}

// Pure: play status after a pulse. "won" and "lost" are sticky — only a reset
// (R) returns to "playing". A win takes precedence over the alarm count.
export function nextStatus(status, win, alarms, maxAlarms) {
  if (status === "won" || status === "lost") return status;
  if (win) return "won";
  if (alarms >= maxAlarms) return "lost";
  return "playing";
}

// Pure: qualitative sneak meter for the stage-3 readouts ("low" | "med" | "high").
export function sneakLevel(sneak, meters) {
  if (sneak < meters.low) return "low";
  if (sneak < meters.med) return "med";
  return "high";
}

// Formatting helpers — engine-side unit conversion only (S -> µS), no model.
export function formatMicroS(G) {
  return (G * 1e6).toFixed(1) + " µS";
}
export function formatVolt(v) {
  return v.toFixed(1) + " V";
}
export function formatWidth(ms) {
  return ms.toFixed(1) + " ms";
}

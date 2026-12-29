// Pure rules + formatting for level 03 v1 (Thermal Lockout). No DOM, no
// canvas, no physics: every physical quantity arrives as an argument from
// the team-owned js/physics/level03.js (mocked in tests). The outcome mapping
// is level design (team decision): win inside the window IShutdown ≤ I < Ic
// (protection triggers a safe shutdown), runaway at or above Ic, HELIOS keeps
// running below the window.

// Pure: outcome of one ENGAGE commit.
//   view.I      committed current (A)
//   view.steady physics steady-state result: null when no steady state exists
//               (thermal runaway), else { T, P, R } — K, W, Ω
//   thresholds  physics-derived { TShutdown, IShutdown, Ic }
export function evaluateOutcome(view, thresholds) {
  if (view.steady === null || view.I >= thresholds.Ic) return "runaway";
  if (view.I >= thresholds.IShutdown || view.steady.T >= thresholds.TShutdown) return "shutdown";
  return "running";
}

// Pure: play status after an outcome. "won" and "destroyed" are sticky — only
// a reset (R) returns to "dialing". A "running" outcome keeps the player
// dialing.
export function nextStatus(status, outcome) {
  if (status === "won" || status === "destroyed") return status;
  if (outcome === "runaway") return "destroyed";
  if (outcome === "shutdown") return "won";
  return "dialing";
}

// Formatting helpers — engine-side unit conversion only (K -> °C), no model.
export function formatCurrent(I) {
  return I.toFixed(3) + " A";
}
export function formatTempC(TK) {
  return (TK - 273.15).toFixed(1) + " °C";
}
export function formatPower(P) {
  return P.toFixed(2) + " W";
}
export function formatResistance(R) {
  return R.toFixed(2) + " Ω";
}

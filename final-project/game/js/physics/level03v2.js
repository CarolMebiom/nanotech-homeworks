// ============================================================================
// TEAM-OWNED PHYSICS FILE — model ported verbatim from the team's level-03
// version-2 spec ("Level 3: Core Sever — Memristor Core Override"): a 6×6
// memristor crossbar whose synaptic weight W = G⁺ − G⁻ must be rewritten to
// zero. Linear dopant-drift model of Strukov et al. [1] (inline [n] citations
// mirror the spec's reference list). The AI transcribed the spec's equations
// and parameter table below; the team owns this file, its parameters, and any
// future revision. Game-rule additions are exactly the ones the spec lists
// under "What we simplified" (write threshold; no spread/thermal/wire R).
// ============================================================================

// Spec parameter table.
export const PARAMS = {
  D: 10e-9, // m, film thickness — example in [1]
  muV: 1e-14, // m²/(V·s), ion mobility — example in [1]
  Ron: 10e3, // Ω, on resistance (game choice)
  Roff: 100e3, // Ω, off resistance (game choice)
  writeThreshold: 1.0, // V — game rule added to the linear model for playability
};

// Drift constant of dx/dt = (μv·Ron/D²)·i(t): k = μv·Ron/D² (Ω/(V·s)).
const K = (PARAMS.muV * PARAMS.Ron) / (PARAMS.D * PARAMS.D);

// Eq. (1): device resistance at state x = w/D ∈ [0, 1]:
// R(x) = Ron·x + Roff·(1 − x). x = 1 is the on state (G max), x = 0 the off state.
export function resistance(x) {
  return PARAMS.Ron * x + PARAMS.Roff * (1 - x);
}

// G = 1/R.
export function conductance(x) {
  return 1 / resistance(x);
}

// Inverse of conductance(): state x whose conductance is G (clamped to [0, 1]).
// R = 1/G and R(x) is linear in x, so x = (Roff − R)/(Roff − Ron).
export function stateFromConductance(G) {
  const R = 1 / G;
  return Math.min(1, Math.max(0, (PARAMS.Roff - R) / (PARAMS.Roff - PARAMS.Ron)));
}

// Antiderivative of R(x): F(x) = ∫R dx = Roff·x + (Ron − Roff)·x²/2.
// F is strictly increasing on [0, 1] because F′(x) = R(x) > 0.
function F(x) {
  return PARAMS.Roff * x + ((PARAMS.Ron - PARAMS.Roff) * x * x) / 2;
}

// Inverse of F on [0, 1] (quadratic root; defensive root selection + clamp).
function invertF(T) {
  const a = (PARAMS.Ron - PARAMS.Roff) / 2;
  const b = PARAMS.Roff;
  if (a === 0) return Math.min(1, Math.max(0, T / b));
  const disc = b * b + 4 * a * T; // b² − 4a·c with c = −T
  if (disc < 0) return T <= F(0) ? 0 : 1;
  const sq = Math.sqrt(disc);
  const roots = [(-b + sq) / (2 * a), (-b - sq) / (2 * a)];
  const inside = roots.filter((r) => r >= -1e-12 && r <= 1 + 1e-12);
  const x = inside.length > 0 ? inside[0] : roots[0];
  return Math.min(1, Math.max(0, x));
}

// Flux (V·s) needed to drift the state from x0 to x1 under constant voltage:
// ∫R dx = k·∫v dt  →  flux = (F(x1) − F(x0))/k. Signed: negative x1 < x0.
export function requiredFlux(x0, x1) {
  return (F(x1) - F(x0)) / K;
}

// Spec validation limit: full switching (x: 0 → 1) needs the flux
// D²(1 + Roff/Ron)/(2μv) = 0.055 V·s.
export function fullSwitchingFlux() {
  return requiredFlux(0, 1);
}

// Eq. (2): one integration step of the linear model under constant voltage v
// for time dt (s). Separable ODE: F(x1) = F(x0) + k·v·dt, solved exactly via
// invertF; the state clamps at the rails 0 and 1. NO write threshold here —
// this is the bare linear model (the spec's validation claims apply to it).
export function driftStep(x, v, dt) {
  const T = F(x) + K * v * dt;
  return invertF(Math.min(F(1), Math.max(F(0), T)));
}

// Game wrapper around driftStep: the spec's write threshold. A cell drifts
// only when the voltage across it EXCEEDS the threshold (|v| > 1.0 V), so the
// safe write window is 1.0 < V ≤ 2.0 V: at V = 2.0 the half-selected cells
// see V/2 = 1.0 V, which does not exceed the threshold ("V/2 stays below
// threshold"). Positive v raises x (G rises); negative v lowers x (G falls).
export function applyPulse(x, v, dt) {
  if (Math.abs(v) <= PARAMS.writeThreshold) return x;
  return driftStep(x, v, dt);
}

// Crossbar write: pulsing cell (row, col) at voltage v applies the full v to
// the target and v/2 to every other cell sharing its row or column
// (half-select). Each cell passes through applyPulse, so half-selected cells
// drift only when |v/2| exceeds the write threshold (i.e. |v| > 2.0 V).
// xs is an n×n array of states; returns a NEW array (input not mutated).
export function pulseCrossbar(xs, row, col, v, dt) {
  return xs.map((line, r) =>
    line.map((x, c) => {
      if (r === row && c === col) return applyPulse(x, v, dt);
      if (r === row || c === col) return applyPulse(x, v / 2, dt);
      return x;
    })
  );
}

// Spec formula: column output current Ij = Σi Vi·Gij. `conductances` are the
// cell conductances along the sensed line, `drives` the voltages applied to
// the crossing lines; returns Σ drives[i]·conductances[i].
export function senseCurrent(conductances, drives) {
  let sum = 0;
  for (let i = 0; i < conductances.length; i++) sum += drives[i] * conductances[i];
  return sum;
}

// Sneak-path read of cell (row, col) with the V/2 read scheme, normalized to
// a read voltage of 1 V so the result is a measured conductance (S):
//   path "column": drive row `row` at 1, all other rows at 1/2, sense column
//                  `col`  → Ĝ = G(row,col) + ½·Σ_{i≠row} G(i,col)
//   path "row":    drive column `col` at 1, all other columns at 1/2, sense
//                  row `row`  → Ĝ = G(row,col) + ½·Σ_{j≠col} G(row,j)
// The neighbour current is the sneak path: reading one cell also collects
// current through its neighbours (spec trap 3).
export function readCell(xs, row, col, path) {
  const n = xs.length;
  const conductances = [];
  const drives = [];
  if (path === "row") {
    for (let c = 0; c < n; c++) {
      conductances.push(conductance(xs[row][c]));
      drives.push(c === col ? 1 : 0.5);
    }
  } else {
    for (let r = 0; r < n; r++) {
      conductances.push(conductance(xs[r][col]));
      drives.push(r === row ? 1 : 0.5);
    }
  }
  return senseCurrent(conductances, drives);
}

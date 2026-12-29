// ============================================================================
// TEAM-OWNED PHYSICS FILE — STUB. The AI provides these signatures only,
// marked TODO-PHYSICS; the team replaces them with the real level-03 model
// (thermal lockout: GaN HEMT on diamond, TBR-limited heat flow, thermal
// runaway — eqs. (1)-(5) and the parameter table from the team's report).
// Placeholder returns keep the level mountable; they are NOT the real model.
// ============================================================================

// Steady-state hotspot result for a drain current I (amperes).
// TODO-PHYSICS (team): solve Tj = Tb + Rth·I²·R0·(Tj/T0)^α on the stable lower
// branch (eqs. 1-3); return null when no steady state exists (κ > κc —
// thermal runaway). Placeholder: no heating, echoes the queried current.
export function steadyState(I) {
  return { I, T: 300, P: 0, R: 1 };
}

// Derived thresholds for the game rules.
// TODO-PHYSICS (team): TShutdown (K), IShutdown and Ic (A) from eq. (4) with
// κshutdown and κc. Placeholder values, not the report's numbers.
export function getThresholds() {
  return { TShutdown: 500, IShutdown: 0.5, Ic: 2 };
}

// Lifetime ratio L(T)/L(TRef) — eq. (5), Arrhenius with Ea = 1 eV.
// TODO-PHYSICS (team): real Arrhenius exponent. Placeholder: zero exponent,
// so the ratio is 1 everywhere.
export function lifetimeRatio(T, TRef) {
  return Math.exp(0 * (1 / T - 1 / TRef));
}

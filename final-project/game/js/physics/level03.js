// ============================================================================
// TEAM-OWNED PHYSICS FILE — model ported verbatim from the team's level-03
// report ("Level: Thermal Lockout safety checking"): GaN HEMT on a diamond
// substrate, TBR-limited heat flow, thermal runaway. The AI transcribed the
// report's equations (1)-(5) and parameter table below; the team owns this
// file, its parameters, and any future revision. Inline [n] citations mirror
// the report's reference list.
// ============================================================================

// Report parameter table.
export const PARAMS = {
  alpha: 2.65, // R(T) exponent, fitted to RDS(on) = 150 mΩ (298.15 K) / 380 mΩ (423.15 K) [3]
  TBR: 10e-9, // m²·K/W — 10 m²·K/GW; = 10 for a 5 nm SiNx interlayer [2]; range 3–61 in [1]
  kGaN: 130, // W/(m·K)
  kSub: 2000, // W/(m·K), diamond
  tGaN: 1e-6, // m
  tSub: 1e-6, // m
  Aeff: 1e-9, // m² — 10 W/mm over 1 μm (1 μm × 1 mm gate width)
  Tb: 300, // K, base plate temperature
  T0: 300, // K, reference temperature
  R0: 4, // Ω, reference resistance [3]
  TShutdown: 398.15, // K — 125 °C, safety choice below Tj,max = 150 °C [3]
  Ea: 1, // eV, activation energy
};

const KB_EV = 8.617333262e-5; // eV/K, Boltzmann constant

// Eq. (2): total thermal resistance (K/W) — GaN layer + TBR interface + substrate.
export function thermalResistance() {
  return (PARAMS.tGaN / PARAMS.kGaN + PARAMS.TBR + PARAMS.tSub / PARAMS.kSub) / PARAMS.Aeff;
}

// Eq. (1): channel resistance at temperature T (K): R(T) = R0·(T/T0)^α.
export function channelResistance(T) {
  return PARAMS.R0 * Math.pow(T / PARAMS.T0, PARAMS.alpha);
}

// Eq. (3) dimensionless groups: x = Tj/T0, xb = Tb/T0, κ = Rth·R0·I²/T0.
// Steady state: x = xb + κ·x^α. For α > 1 the stable lower branch exists only
// for κ ≤ κc; past κc no steady state exists (thermal runaway). Limit point:
// xc = α·xb/(α−1), κc = (xc − xb)/xc^α.
function kappa(I) {
  return (thermalResistance() * PARAMS.R0 * I * I) / PARAMS.T0;
}

function criticalPoint() {
  const xb = PARAMS.Tb / PARAMS.T0;
  const xc = (PARAMS.alpha * xb) / (PARAMS.alpha - 1);
  return { xb, xc, kappaC: (xc - xb) / Math.pow(xc, PARAMS.alpha) };
}

// Report limit: Tc = α·Tb/(α−1) (K) — the hotspot temperature at the fold.
export function criticalTemperature() {
  return (PARAMS.alpha * PARAMS.Tb) / (PARAMS.alpha - 1);
}

// Eq. (3) steady-state solve on the stable lower branch: bisection on
// f(x) = xb + κ·x^α − x over [xb, xc] (f(xb) > 0, f(xc) < 0 for κ < κc).
// Returns { I, T, P, R } (A, K, W, Ω) — or null when κ > κc: no steady state
// exists and the transistor runs away. At exactly κ = κc the fold is marginal
// and floating point may tip either way; the game rules treat I ≥ Ic as
// runaway regardless (the win window is IShutdown ≤ I < Ic).
export function steadyState(I) {
  const { xb, xc, kappaC } = criticalPoint();
  const k = kappa(I);
  if (k > kappaC) return null;
  const f = (x) => xb + k * Math.pow(x, PARAMS.alpha) - x;
  let lo = xb;
  let hi = xc;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  const T = ((lo + hi) / 2) * PARAMS.T0;
  const R = channelResistance(T);
  return { I, T, P: I * I * R, R };
}

// Eq. (4): currents from κ values, I = sqrt(κ·T0/(Rth·R0)). Ic uses κc;
// IShutdown uses κshutdown = (xshutdown − xb)/xshutdown^α, xshutdown = TShutdown/T0.
export function getThresholds() {
  const { xb, kappaC } = criticalPoint();
  const xShutdown = PARAMS.TShutdown / PARAMS.T0;
  const kappaShutdown = (xShutdown - xb) / Math.pow(xShutdown, PARAMS.alpha);
  const factor = PARAMS.T0 / (thermalResistance() * PARAMS.R0);
  return {
    TShutdown: PARAMS.TShutdown,
    IShutdown: Math.sqrt(kappaShutdown * factor),
    Ic: Math.sqrt(kappaC * factor),
  };
}

// Eq. (5): Arrhenius lifetime ratio L(T)/L(TRef) = exp[(Ea/kB)(1/T − 1/TRef)].
export function lifetimeRatio(T, TRef) {
  return Math.exp((PARAMS.Ea / KB_EV) * (1 / T - 1 / TRef));
}

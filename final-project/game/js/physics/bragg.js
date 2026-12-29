// ============================================================================
// TEAM-OWNED PHYSICS FILE. The AI only provides these stubs, marked
// TODO-PHYSICS. The team replaces them with the real model
// (quarter-wave condition / transfer-matrix method).
// ============================================================================

// TODO-PHYSICS (team): replace with the real quarter-wave / transfer-matrix model.
export function gapWavelength(d_nm, n_eff) {
  return 2 * n_eff * d_nm; // placeholder from the validated prototype; team to validate/replace
}

// TODO-PHYSICS (team): real transfer-matrix spectrum T(lambda).
export function transmission(lambda_nm, params) {
  const gap = gapWavelength(params.d_nm, params.n_eff);
  return 1 - 0.95 * Math.exp(-Math.pow((lambda_nm - gap) / 45, 2)); // placeholder smooth dip
}

// ---------------------------------------------------------------------------
// Level 01 (mission 1, HELIOS cone vision). Model provided by the team.
// ---------------------------------------------------------------------------

// Refractive indices at visible wavelengths (team-provided table).
const N_TABLE = {
  TiO2: 2.49,
  SiO2: 1.47,
  Si3N4: 2.02,
  ZnS: 2.31,
  Al2O3: 1.62,
  MgF2: 1.42,
};

export function refractiveIndex(material) {
  return N_TABLE[material];
}

// Bragg wavelength of a two-layer stack at incidence angle θ (degrees):
// λB(θ) = 2·d_total·√(n_avg² − sin²θ), with n_avg = (d1·n1 + d2·n2)/d_total
// and d_total = d1 + d2. At θ = 0 this reduces to λB = 2(n1·d1 + n2·d2).
export function braggWavelength({ n1, d1, n2, d2, thetaDeg }) {
  const dTotal = d1 + d2;
  const nAvg = (d1 * n1 + d2 * n2) / dTotal;
  const theta = (thetaDeg * Math.PI) / 180;
  return 2 * dTotal * Math.sqrt(nAvg * nAvg - Math.sin(theta) ** 2);
}

// Transmission of an N-period high/low stack on a substrate of index nS:
// T = (4·nS/nH²)·(nL/nH)^(2N). N counts periods; a period has two
// physical layers, hence the exponent 2N.
export function stackTransmission({ nH, nL, nS, N }) {
  return ((4 * nS) / (nH * nH)) * Math.pow(nL / nH, 2 * N);
}

// Reflectance is R = 1 − T, with the 85% blocking target applied by the
// level logic rather than hidden in the physics function.
export function stackReflectance(params) {
  return 1 - stackTransmission(params);
}

// TODO-PHYSICS (team): real transfer-matrix spectrum T(λ) for the full stack.
// Placeholder: smooth Gaussian dip centred at λB with depth set by R.
export function spectrumTransmission(lambda_nm, lambdaB, reflectance) {
  return 1 - reflectance * Math.exp(-Math.pow((lambda_nm - lambdaB) / 45, 2));
}

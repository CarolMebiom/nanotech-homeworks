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

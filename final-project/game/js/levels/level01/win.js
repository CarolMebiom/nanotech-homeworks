// Win condition + readout formatting for level 01. Pure and exported for
// tests; physics itself is never implemented here.

export const THRESHOLD = 0.2; // transmission at λ₀ must fall below this

export function checkWin(t0) {
  return t0 < THRESHOLD;
}

export function formatReadout(gap) {
  return `λ_gap = 2·n·d = ${Math.round(gap)} nm`;
}

export function formatT0(t0) {
  return `T(λ₀) = ${Math.round(t0 * 100)}%`;
}

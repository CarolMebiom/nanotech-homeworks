// ============================================================================
// TEAM-OWNED PHYSICS FILE — model implemented from the team's physics report
// ("Level 2: Nanolithography Override", Skyrmion Hall / Magnus drift section,
// v1 — the team notes the effect may still be refined later).
// The AI ported the report's operator and parameter table verbatim and wired
// the seam; the team owns this file, its parameters, and any future revision.
// ============================================================================

// Hall-relation background from the report: tan θ ≈ 2Δ / (αR), with Δ = 5 nm
// domain-wall width, α ≈ 0.3 damping, R = 50–200 nm skyrmion radius (θ ≈ 34°
// at R = 50 nm, ≈ 9.5° at R = 200 nm). The game operates in the small-angle /
// large-R regime, so the drift is integrated directly as a perpendicular
// velocity kick with the per-stage coefficient below instead of solving the
// full Hall relation.

// Report parameter table — `hallEffect` per phase, keyed by stage id
// (js/levels/level02/stages.js). Values are per FIXED 1/60 s simulation step
// (js/levels/level02/clock.js), matching the report's per-frame-at-60fps
// calibration, so they behave identically on 60/120/144 Hz displays.
//   phase 1 "self-assembly": passive monitoring, no drift (k = 0)
//   phase 2 "spin-valve":    medium Magnus drift (HELIOS spin-orbit override)
//   phase 3 "phase-match":   maximum drift (HELIOS overdrives the current)
const HALL_EFFECT_BY_STAGE = {
  "self-assembly": 0,
  "spin-valve": 0.005,
  "phase-match": 0.006,
};

// Per-step velocity change applied to a flung ball — the report's operator,
// applied simultaneously to both components:
//   vx ← vx − k·vy,   vy ← vy + k·vx      (v_drift ∝ ẑ × v)
//   vx, vy:  current ball velocity (px per step)
//   stageId: the stage's id from js/levels/level02/stages.js
// Returns { ax, ay } in px per step², added to the velocity once per fixed
// 1/60 s step by js/levels/level02/arena.js stepBall. The loop also calls it
// once per step on the firing velocity for the cannon's aim-preview vector
// (same operator, so the preview matches the initial trajectory).
// Unknown stage ids default to no drift.
export function driftAcceleration(vx, vy, stageId) {
  const k = HALL_EFFECT_BY_STAGE[stageId] ?? 0;
  if (k === 0) return { ax: 0, ay: 0 };
  return { ax: -k * vy, ay: k * vx };
}

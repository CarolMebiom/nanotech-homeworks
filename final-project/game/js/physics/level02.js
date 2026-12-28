// ============================================================================
// TEAM-OWNED PHYSICS FILE. The AI only provides these stubs, marked
// TODO-PHYSICS. The team replaces them with the real countermeasure models
// (Skyrmion Hall / Magnus drift for the "hall-drift" stages, plus any binding
// or phase-cancellation models the stages end up needing).
// ============================================================================

// Per-step velocity change applied to a flung ball.
//   vx, vy:          current ball velocity (px per step)
//   countermeasure:  the stage's key from js/levels/level02/stages.js
//                    ("none" | "hall-drift")
// Returns { ax, ay } in px per step^2, added to the velocity once per
// simulation step by js/levels/level02/arena.js stepBall (the game loop wires
// the two together). The loop runs a FIXED timestep (js/levels/level02/clock.js):
// one step is always 1/60 s of simulated time regardless of the display's
// refresh rate, so constants calibrated per step behave identically on
// 60/120/144 Hz displays. Calibrate models against that 1/60 s step unit.
//
// TODO-PHYSICS (team): real Skyrmion Hall / Magnus force model — the
// prototype curved shots with a velocity-perpendicular drift proportional to
// speed. Placeholder: zero drift, so every stage is playable while the model
// is pending. "none" correctly returns zero (stage 1 has no countermeasure).
export function driftAcceleration(vx, vy, countermeasure) {
  if (countermeasure === "none") return { ax: 0, ay: 0 };
  return { ax: 0, ay: 0 }; // TODO-PHYSICS placeholder for "hall-drift"
}

// Fixed-timestep clock for level 02: the simulation advances in constant
// 1/60 s steps inside the requestAnimationFrame render loop, so per-step
// constants (shot speed, drift acceleration, damping) mean the same thing on
// 60/120/144 Hz displays. Rendering happens as often as rAF fires; the
// simulation catches up in whole steps via an accumulator.
//
// Why this matters for physics: the team's models in js/physics/level02.js
// are calibrated per simulation step — with a naive one-update-per-frame loop
// they would run ~2.4x faster on a 144 Hz display than on a 60 Hz one. This
// clock is pure and unit-tested; js/levels/level02/index.js is the thin wiring.

export const STEP_MS = 1000 / 60; // one simulation step = 1/60 s
export const MAX_FRAME_MS = 250; // clamp on per-frame elapsed time (tab
// switches, breakpoints) so a returning tab cannot fast-forward the game:
// at most 15 catch-up steps per rendered frame.

// Pure: fresh clock state. `last` is the previous rAF timestamp (null until
// the first frame); `accumulator` holds leftover sub-step milliseconds.
export function createClock() {
  return { last: null, accumulator: 0 };
}

// Pure: feed one rAF timestamp (ms). Returns the next clock state and how
// many fixed simulation steps to run now. The first frame only records the
// timestamp (zero steps); elapsed time is clamped to [0, MAX_FRAME_MS].
// `nowMs` must be a finite timestamp (rAF always provides one).
export function tickClock(clock, nowMs) {
  if (clock.last === null) {
    return { clock: { last: nowMs, accumulator: clock.accumulator }, steps: 0 };
  }
  const elapsed = Math.min(Math.max(nowMs - clock.last, 0), MAX_FRAME_MS);
  const accumulator = clock.accumulator + elapsed;
  const steps = Math.floor(accumulator / STEP_MS);
  return {
    clock: { last: nowMs, accumulator: accumulator - steps * STEP_MS },
    steps,
  };
}

// Level registry: THE plug-in point. Mission index -> level module
// ({ start(ctx), stop() }) or null when the mission has no level yet.
// Adding a level = create js/levels/levelNN/ and register it here; nothing
// else in the engine changes.

import level01 from "./level01/index.js";
import level02 from "./level02/index.js";

export const LEVELS = {
  0: level01, // PR-09
  1: level02, // L2 PR-A: combo-pool merge game (playable core)
  2: null, // plug mission 3 here
};

export function getLevel(missionIndex) {
  return LEVELS[missionIndex] ?? null;
}

// Pure dispatch rule: a registered level means "play" mode, null means
// the "sector encrypted" placeholder ("empty" mode).
export function levelMode(missionIndex, levels = LEVELS) {
  return levels[missionIndex] ? "play" : "empty";
}

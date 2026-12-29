// Level registry: THE plug-in point. Mission index -> level module
// ({ start(ctx), stop() }) or null when the mission has no level yet.
// Adding a level = create js/levels/levelNN/ and register it here; nothing
// else in the engine changes.

import level01 from "./level01/index.js";
import level02 from "./level02/index.js";
import level03 from "./level03/index.js";

export const LEVELS = {
  0: level01, // PR-09
  1: level02, // L2 PR-A: combo-pool merge game (playable core)
  2: level03, // L3-01: thermal lockout container (?level3=v1|v2 version flag)
};

export function getLevel(missionIndex) {
  return LEVELS[missionIndex] ?? null;
}

// Pure dispatch rule: a registered level means "play" mode, null means
// the "sector encrypted" placeholder ("empty" mode).
export function levelMode(missionIndex, levels = LEVELS) {
  return levels[missionIndex] ? "play" : "empty";
}

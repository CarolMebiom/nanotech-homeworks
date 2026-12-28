// Level 02 play logic: pure functions for moment-to-moment play — aim
// clamping, start-block spawning, pair resolution (bounce vs merge), and
// status evaluation. No DOM, no canvas, no physics models: the countermeasure
// drift is injected by the caller from js/physics/level02.js (team-owned).
// WHICH types merge and WHAT the goals are live in rules.js / stages.js;
// this module is the simulation around them.

import { collidePair, pairContact } from "./arena.js";
import { mergeProduct, recordMerge, stageWon } from "./rules.js";

// Game-feel constants from the validated prototype (placeholder values).
export const BALL_R = 12; // px, flung ball radius
export const PRODUCT_R = 16; // px, merged (locked) product radius
export const SHOT_SPEED = 7; // px/frame muzzle velocity
export const SCORE_PER_MERGE = 10;
export const AIM_MIN = -Math.PI + 0.1; // cannon cannot aim below the horizon
export const AIM_MAX = -0.1;

// Pure: clamp a raw pointer angle to the cannon's upper-hemisphere range.
export function clampAimAngle(angle) {
  return Math.min(AIM_MAX, Math.max(AIM_MIN, angle));
}

// Pure: the stage's random starting blocks (prototype ranges). `rng` is
// injectable (Math.random in the game, a seeded PRNG in tests) so tests are
// deterministic. Positions stay inside the walls and above the floor.
export function randomStartBalls(stage, arena, rng) {
  const balls = [];
  for (let i = 0; i < stage.startBlocks; i++) {
    balls.push({
      x: arena.leftWallX + 30 + rng() * (arena.rightWallX - arena.leftWallX - 60),
      y: 80 + rng() * (arena.floorY - 160),
      vx: (rng() - 0.5) * 0.4,
      vy: (rng() - 0.5) * 0.4,
      type: stage.types[Math.floor(rng() * stage.types.length)],
      r: BALL_R,
      locked: false,
    });
  }
  return balls;
}

// Pure: resolve every contacting pair in one pass. Complementary pairs merge
// (both consumed, a locked product spawns at the midpoint, goal progress and
// score update, a popup is emitted); any other contact bounces. Dead balls
// are skipped and filtered out. Returns new state; inputs are not mutated.
export function resolvePairs(stage, balls, progress) {
  const next = balls.map((b) => ({ ...b }));
  const snapshot = next.slice();
  const popups = [];
  let gained = 0;
  let updated = progress;
  for (let i = 0; i < snapshot.length; i++) {
    for (let j = i + 1; j < snapshot.length; j++) {
      const a = snapshot[i];
      const b = snapshot[j];
      if (a.dead || b.dead) continue;
      if (!pairContact(a, b)) continue;
      const product = mergeProduct(stage, a.type, b.type);
      if (product) {
        a.dead = true;
        b.dead = true;
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        next.push({ x: midX, y: midY, vx: 0, vy: 0, type: product, r: PRODUCT_R, locked: true });
        popups.push({
          x: midX,
          y: midY,
          text: `+${SCORE_PER_MERGE} ${stage.popupText}`,
          color: stage.colors[product] ?? "#ffffff",
        });
        updated = recordMerge(stage, updated, product);
        gained += SCORE_PER_MERGE;
      } else {
        const [ra, rb] = collidePair(a, b);
        Object.assign(a, ra);
        Object.assign(b, rb);
      }
    }
  }
  return { balls: next.filter((b) => !b.dead), progress: updated, gained, popups };
}

// Pure: next play status after one pass. "playing" continues until the stage
// goal is met ("transition" to the next stage, or "won" on the last one) or
// the shots run out first ("lost"). Non-playing statuses are sticky.
export function evaluateStatus(stage, status, progress, shotsLeft, isLastStage) {
  if (status !== "playing") return status;
  if (stageWon(stage, progress)) return isLastStage ? "won" : "transition";
  if (shotsLeft <= 0) return "lost";
  return "playing";
}

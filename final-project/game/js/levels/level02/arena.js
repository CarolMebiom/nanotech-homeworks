// Level 02 arena: geometry and motion helpers for the combo-pool merge game.
// Pure functions only (no DOM, no canvas, no physics models) so Vitest can
// test them directly; the game loop (a later PR) stays thin around them.
//
// Boundary (agreed with the team): generic arcade motion — constant-velocity
// flight, wall/floor/slope and ball bounces — lives here as clearly-labeled
// placeholder game feel, with constants taken from the validated prototype.
// The phenomenon models (HELIOS countermeasure drift, etc.) are NOT here:
// the caller injects a per-step acceleration computed by
// js/physics/level02.js (team-owned, TODO-PHYSICS stub, currently zero).

// Game-feel constants from the validated prototype (placeholder values).
export const RESTITUTION = 0.75; // bounce damping on walls, floor and slopes
export const WALL_MARGIN = 24; // px, top/left/right wall inset
export const FLOOR_OFFSET = 76; // px, the floor line sits this far above the bottom
export const GAP_HALF_WIDTH = 44; // px, half-width of the floor drain gap
export const SLOPE_RUN = 28; // px, horizontal run of the two funnel slopes
export const CANNON_OFFSET = 36; // px, the cannon sits this far above the bottom
export const DEAD_MARGIN = 50; // px below the canvas where a fallen ball is lost

// Pure: arena geometry for a canvas of the given size. The drain gap is
// centered under the cannon; two slopes funnel balls toward it. Each slope
// is a segment plus a `side` flag that forces the collision normal to point
// back into the play area (+1 keeps nx >= 0, -1 keeps nx <= 0).
export function createArena(width, height) {
  const floorY = height - FLOOR_OFFSET;
  const cannonX = width / 2;
  const cannonY = height - CANNON_OFFSET;
  const gapLeftX = cannonX - GAP_HALF_WIDTH;
  const gapRightX = cannonX + GAP_HALF_WIDTH;
  return {
    width,
    height,
    leftWallX: WALL_MARGIN,
    rightWallX: width - WALL_MARGIN,
    topWallY: WALL_MARGIN,
    floorY,
    gapLeftX,
    gapRightX,
    cannonX,
    cannonY,
    slopes: [
      { x1: gapLeftX - SLOPE_RUN, y1: floorY, x2: gapLeftX, y2: floorY + SLOPE_RUN, side: 1 },
      { x1: gapRightX + SLOPE_RUN, y1: floorY, x2: gapRightX, y2: floorY + SLOPE_RUN, side: -1 },
    ],
  };
}

// Pure: collide one ball with one slope segment — closest-point push-out
// plus a damped reflection when the ball moves into the segment. Returns a
// new ball object; a ball that clears the segment is returned unchanged.
export function collideSlope(segment, ball) {
  const dx = segment.x2 - segment.x1;
  const dy = segment.y2 - segment.y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return ball;
  let t = ((ball.x - segment.x1) * dx + (ball.y - segment.y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const px = segment.x1 + dx * t;
  const py = segment.y1 + dy * t;
  const ox = ball.x - px;
  const oy = ball.y - py;
  const dist = Math.hypot(ox, oy);
  if (dist >= ball.r || dist === 0) return ball;
  let nx = ox / dist;
  let ny = oy / dist;
  if (nx * segment.side < 0) {
    nx = -nx;
    ny = -ny;
  }
  const push = ball.r - dist;
  const x = ball.x + nx * push;
  const y = ball.y + ny * push;
  const vn = ball.vx * nx + ball.vy * ny;
  let vx = ball.vx;
  let vy = ball.vy;
  if (vn < 0) {
    vx -= (1 + RESTITUTION) * vn * nx;
    vy -= (1 + RESTITUTION) * vn * ny;
  }
  return { ...ball, x, y, vx, vy };
}

// Pure: one collision pass of a ball against the arena — side/top walls,
// the floor (except over the drain gap), then both funnel slopes. Returns a
// new ball object; locked (settled product) balls are returned unchanged.
export function collideArena(arena, ball) {
  if (ball.locked) return ball;
  const e = RESTITUTION;
  let x = ball.x;
  let y = ball.y;
  let vx = ball.vx;
  let vy = ball.vy;
  if (x - ball.r < arena.leftWallX) {
    x = arena.leftWallX + ball.r;
    if (vx < 0) vx *= -e;
  }
  if (x + ball.r > arena.rightWallX) {
    x = arena.rightWallX - ball.r;
    if (vx > 0) vx *= -e;
  }
  if (y - ball.r < arena.topWallY) {
    y = arena.topWallY + ball.r;
    if (vy < 0) vy *= -e;
  }
  const overGap = x >= arena.gapLeftX && x <= arena.gapRightX;
  if (!overGap && y + ball.r > arena.floorY) {
    y = arena.floorY - ball.r;
    if (vy > 0) vy *= -e;
  }
  let out = { ...ball, x, y, vx, vy };
  for (const segment of arena.slopes) out = collideSlope(segment, out);
  return out;
}

// Pure: advance one ball by one time step. `accel` is the per-step velocity
// change supplied by the caller — in the game loop it comes from
// js/physics/level02.js (team-owned countermeasure models; currently a zero
// placeholder). Velocity updates first, then position integrates, then arena
// collisions resolve, then a ball that fell through the gap is marked dead.
// Locked balls never move.
export function stepBall(arena, ball, accel = { ax: 0, ay: 0 }) {
  if (ball.locked) return ball;
  const vx = ball.vx + accel.ax;
  const vy = ball.vy + accel.ay;
  const moved = { ...ball, x: ball.x + vx, y: ball.y + vy, vx, vy };
  const resolved = collideArena(arena, moved);
  if (resolved.y > arena.height + DEAD_MARGIN) return { ...resolved, dead: true };
  return resolved;
}

// Pure: contact between two overlapping balls, or null when they clear each
// other. The normal (nx, ny) points from a to b. Perfectly coincident balls
// (dist 0) report no contact — the prototype produced NaN there.
export function pairContact(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= a.r + b.r || dist === 0) return null;
  return { nx: dx / dist, ny: dy / dist, dist };
}

// Pure: resolve a contacting pair — equal-mass elastic exchange along the
// normal (prototype game feel) plus overlap separation. Locked balls are
// never collided with: settled products are markers the flings pass through
// (prototype behavior, flagged for review). Returns [a', b'].
export function collidePair(a, b) {
  const contact = pairContact(a, b);
  if (!contact || a.locked || b.locked) return [a, b];
  const { nx, ny, dist } = contact;
  let avx = a.vx;
  let avy = a.vy;
  let bvx = b.vx;
  let bvy = b.vy;
  const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (p > 0) {
    avx -= p * nx;
    avy -= p * ny;
    bvx += p * nx;
    bvy += p * ny;
  }
  const overlap = (a.r + b.r - dist) / 2;
  return [
    { ...a, x: a.x - nx * overlap, y: a.y - ny * overlap, vx: avx, vy: avy },
    { ...b, x: b.x + nx * overlap, y: b.y + ny * overlap, vx: bvx, vy: bvy },
  ];
}

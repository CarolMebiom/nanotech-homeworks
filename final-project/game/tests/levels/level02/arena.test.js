import { describe, expect, it } from "vitest";
import {
  CANNON_OFFSET,
  DEAD_MARGIN,
  FLOOR_OFFSET,
  GAP_HALF_WIDTH,
  RESTITUTION,
  SLOPE_RUN,
  WALL_MARGIN,
  collideArena,
  collidePair,
  collideSlope,
  createArena,
  pairContact,
  stepBall,
} from "../../../js/levels/level02/arena.js";

const W = 510;
const H = 600;
const arena = createArena(W, H);

// Ball factory: sane defaults, override per test.
function ball(over = {}) {
  return { x: 100, y: 100, vx: 0, vy: 0, r: 12, locked: false, ...over };
}

describe("createArena", () => {
  it("derives walls, floor, gap and cannon from the canvas size", () => {
    expect(arena.leftWallX).toBe(WALL_MARGIN);
    expect(arena.rightWallX).toBe(W - WALL_MARGIN);
    expect(arena.topWallY).toBe(WALL_MARGIN);
    expect(arena.floorY).toBe(H - FLOOR_OFFSET);
    expect(arena.cannonX).toBe(W / 2);
    expect(arena.cannonY).toBe(H - CANNON_OFFSET);
    expect(arena.gapLeftX).toBe(W / 2 - GAP_HALF_WIDTH);
    expect(arena.gapRightX).toBe(W / 2 + GAP_HALF_WIDTH);
  });

  it("builds two mirrored funnel slopes that end at the gap edges", () => {
    const [left, right] = arena.slopes;
    expect(left).toEqual({
      x1: arena.gapLeftX - SLOPE_RUN,
      y1: arena.floorY,
      x2: arena.gapLeftX,
      y2: arena.floorY + SLOPE_RUN,
      side: 1,
    });
    expect(right).toEqual({
      x1: arena.gapRightX + SLOPE_RUN,
      y1: arena.floorY,
      x2: arena.gapRightX,
      y2: arena.floorY + SLOPE_RUN,
      side: -1,
    });
  });
});

describe("collideArena walls", () => {
  it("clamps at the left wall and flips+damps the velocity", () => {
    const out = collideArena(arena, ball({ x: 30, y: 200, vx: -4 }));
    expect(out.x).toBe(arena.leftWallX + 12);
    expect(out.vx).toBe(4 * RESTITUTION);
  });

  it("clamps at the right wall and flips+damps the velocity", () => {
    const out = collideArena(arena, ball({ x: 479, y: 200, vx: 4 }));
    expect(out.x).toBe(arena.rightWallX - 12);
    expect(out.vx).toBe(-4 * RESTITUTION);
  });

  it("clamps at the top wall", () => {
    const out = collideArena(arena, ball({ x: 255, y: 30, vy: -2 }));
    expect(out.y).toBe(arena.topWallY + 12);
    expect(out.vy).toBe(2 * RESTITUTION);
  });

  it("leaves a ball inside the arena untouched", () => {
    const b = ball({ x: 100, y: 200, vx: -4, vy: 3 });
    expect(collideArena(arena, b)).toEqual(b);
  });

  it("never moves locked balls, even out of bounds", () => {
    const b = ball({ locked: true, x: 30, y: 200, vx: -4 });
    expect(collideArena(arena, b)).toEqual(b);
  });
});

describe("collideArena floor and drain gap", () => {
  it("bounces a ball on the floor outside the gap", () => {
    const out = collideArena(arena, ball({ x: 100, y: 517, vy: 4 }));
    expect(out.y).toBe(arena.floorY - 12);
    expect(out.vy).toBe(-4 * RESTITUTION);
  });

  it("lets a ball over the gap keep falling", () => {
    const b = ball({ x: 255, y: 517, vy: 4 });
    expect(collideArena(arena, b)).toEqual(b);
  });

  it("treats the exact gap edge as over the gap (prototype rule)", () => {
    const b = ball({ x: arena.gapLeftX, y: 517, vy: 4 });
    expect(collideArena(arena, b)).toEqual(b);
  });
});

describe("collideSlope", () => {
  const segment = arena.slopes[0]; // left slope: (183,524) -> (211,552), side 1
  const mid = { x: 197, y: 538 };
  const n = { x: Math.SQRT1_2, y: -Math.SQRT1_2 }; // unit normal into the arena

  it("pushes a resting ball out to exactly one radius along the normal", () => {
    const b = ball({ x: mid.x + n.x * 10, y: mid.y + n.y * 10, r: 12 });
    const out = collideSlope(segment, b);
    expect(out.x).toBeCloseTo(mid.x + n.x * 12, 4);
    expect(out.y).toBeCloseTo(mid.y + n.y * 12, 4);
  });

  it("reflects a ball moving into the slope with restitution damping", () => {
    const b = ball({
      x: mid.x + n.x * 10,
      y: mid.y + n.y * 10,
      vx: -4 * n.x,
      vy: -4 * n.y,
      r: 12,
    });
    const out = collideSlope(segment, b);
    // Reflected along the normal, speed 4 * 0.75 = 3.
    expect(out.vx).toBeCloseTo(3 * n.x, 4);
    expect(out.vy).toBeCloseTo(3 * n.y, 4);
  });

  it("forces the normal to the arena side even for a ball behind the slope", () => {
    const b = ball({ x: mid.x - n.x * 10, y: mid.y - n.y * 10, r: 12 });
    const out = collideSlope(segment, b);
    expect(out.x).toBeGreaterThan(b.x);
    expect(out.y).toBeLessThan(b.y);
  });

  it("ignores balls that clear the segment and degenerate segments", () => {
    const far = ball({ x: 197, y: 500 });
    expect(collideSlope(segment, far)).toEqual(far);
    const degenerate = { x1: 5, y1: 5, x2: 5, y2: 5, side: 1 };
    expect(collideSlope(degenerate, far)).toEqual(far);
  });
});

describe("stepBall", () => {
  it("integrates position with the current velocity when accel is zero", () => {
    const out = stepBall(arena, ball({ x: 100, y: 100, vx: 3, vy: -2 }));
    expect(out).toMatchObject({ x: 103, y: 98, vx: 3, vy: -2 });
    expect(out.dead).toBeFalsy();
  });

  it("applies the injected acceleration before integrating (physics seam)", () => {
    const out = stepBall(arena, ball({ x: 100, y: 100, vx: 3, vy: -2 }), { ax: 1, ay: 0.5 });
    expect(out).toMatchObject({ x: 104, y: 98.5, vx: 4, vy: -1.5 });
  });

  it("marks a ball dead once it falls past the dead margin below the canvas", () => {
    const fallen = stepBall(arena, ball({ x: 255, y: H + DEAD_MARGIN + 1, vy: 5 }));
    expect(fallen.dead).toBe(true);
    const almost = stepBall(arena, ball({ x: 255, y: H + DEAD_MARGIN - 10, vy: 5 }));
    expect(almost.dead).toBeFalsy();
  });

  it("never moves locked balls, even with acceleration", () => {
    const b = ball({ locked: true, x: 100, y: 100, vx: 3 });
    expect(stepBall(arena, b, { ax: 5, ay: 5 })).toEqual(b);
  });
});

describe("pairContact", () => {
  it("reports the normal from a to b for overlapping balls", () => {
    const contact = pairContact(ball({ x: 0, y: 0, r: 10 }), ball({ x: 15, y: 0, r: 10 }));
    expect(contact).toEqual({ nx: 1, ny: 0, dist: 15 });
    const diagonal = pairContact(ball({ x: 0, y: 0, r: 10 }), ball({ x: 6, y: 8, r: 10 }));
    expect(diagonal.nx).toBeCloseTo(0.6, 4);
    expect(diagonal.ny).toBeCloseTo(0.8, 4);
  });

  it("returns null when the balls clear each other or coincide exactly", () => {
    expect(pairContact(ball({ x: 0, y: 0, r: 10 }), ball({ x: 25, y: 0, r: 10 }))).toBeNull();
    expect(pairContact(ball({ x: 0, y: 0, r: 10 }), ball({ x: 0, y: 0, r: 10 }))).toBeNull();
  });
});

describe("collidePair", () => {
  it("exchanges normal velocities head-on and separates the overlap", () => {
    const a = ball({ x: 0, y: 0, vx: 2, r: 10 });
    const b = ball({ x: 15, y: 0, vx: 0, r: 10 });
    const [a2, b2] = collidePair(a, b);
    expect(a2.vx).toBe(0);
    expect(b2.vx).toBe(2);
    expect(a2.x).toBeCloseTo(-2.5, 4);
    expect(b2.x).toBeCloseTo(17.5, 4);
    // Inputs are not mutated.
    expect(a.vx).toBe(2);
    expect(b.x).toBe(15);
  });

  it("keeps velocities of a separating pair but still separates the overlap", () => {
    const a = ball({ x: 0, y: 0, vx: -2, r: 10 });
    const b = ball({ x: 15, y: 0, vx: 0, r: 10 });
    const [a2, b2] = collidePair(a, b);
    expect(a2.vx).toBe(-2);
    expect(b2.vx).toBe(0);
    expect(a2.x).toBeCloseTo(-2.5, 4);
    expect(b2.x).toBeCloseTo(17.5, 4);
  });

  it("never collides with locked balls (settled products are pass-through)", () => {
    const a = ball({ x: 0, y: 0, vx: 2, r: 10, locked: true });
    const b = ball({ x: 15, y: 0, vx: 0, r: 10 });
    const [a2, b2] = collidePair(a, b);
    expect(a2).toBe(a);
    expect(b2).toBe(b);
  });

  it("returns the pair untouched when they do not overlap", () => {
    const a = ball({ x: 0, y: 0, r: 10 });
    const b = ball({ x: 25, y: 0, r: 10 });
    const [a2, b2] = collidePair(a, b);
    expect(a2).toBe(a);
    expect(b2).toBe(b);
  });
});

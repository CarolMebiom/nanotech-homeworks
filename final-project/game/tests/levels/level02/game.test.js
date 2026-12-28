import { describe, expect, it } from "vitest";
import { createArena } from "../../../js/levels/level02/arena.js";
import {
  AIM_MAX,
  AIM_MIN,
  BALL_R,
  PRODUCT_R,
  clampAimAngle,
  evaluateStatus,
  randomStartBalls,
  resolvePairs,
} from "../../../js/levels/level02/game.js";
import { STAGES } from "../../../js/levels/level02/stages.js";

const arena = createArena(510, 600);
const stage = STAGES[0]; // self-assembly: A+B -> AB, C+D -> CD, goal AB 2 / CD 2

// Deterministic injectable RNG: cycles through the given values.
function seqRng(values) {
  let i = 0;
  return () => values[i++ % values.length];
}

function ball(over = {}) {
  return { x: 100, y: 100, vx: 0, vy: 0, r: 12, locked: false, type: "A", ...over };
}

describe("clampAimAngle", () => {
  it("clamps to the upper hemisphere and passes through valid angles", () => {
    expect(clampAimAngle(0)).toBe(AIM_MAX);
    expect(clampAimAngle(-Math.PI)).toBe(AIM_MIN);
    expect(clampAimAngle(-Math.PI / 2)).toBe(-Math.PI / 2);
  });
});

describe("randomStartBalls", () => {
  it("spawns startBlocks balls inside the walls with valid types", () => {
    const balls = randomStartBalls(stage, arena, seqRng([0.1, 0.5, 0.9, 0.3, 0.7, 0.2, 0.8, 0.4]));
    expect(balls.length).toBe(stage.startBlocks);
    for (const b of balls) {
      expect(b.r).toBe(BALL_R);
      expect(b.locked).toBe(false);
      expect(stage.types).toContain(b.type);
      expect(b.x).toBeGreaterThanOrEqual(arena.leftWallX + 30);
      expect(b.x).toBeLessThanOrEqual(arena.rightWallX - 30);
      expect(b.y).toBeGreaterThanOrEqual(80);
      expect(b.y).toBeLessThanOrEqual(arena.floorY - 80);
    }
  });

  it("is deterministic for the same rng sequence", () => {
    const values = [0.1, 0.5, 0.9, 0.3, 0.7, 0.2, 0.8, 0.4];
    const a = randomStartBalls(stage, arena, seqRng(values));
    const b = randomStartBalls(stage, arena, seqRng(values));
    expect(a).toEqual(b);
  });
});

describe("resolvePairs", () => {
  it("merges a complementary pair into a locked product at the midpoint", () => {
    const a = ball({ x: 100, y: 100, type: "A" });
    const b = ball({ x: 115, y: 100, type: "B" });
    const out = resolvePairs(stage, [a, b], { AB: 0, CD: 0 });
    expect(out.balls.length).toBe(1);
    expect(out.balls[0]).toMatchObject({
      x: 107.5,
      y: 100,
      vx: 0,
      vy: 0,
      type: "AB",
      r: PRODUCT_R,
      locked: true,
    });
    expect(out.progress).toEqual({ AB: 1, CD: 0 });
    expect(out.gained).toBe(10);
    expect(out.popups.length).toBe(1);
    expect(out.popups[0].text).toBe("+10 LATTICE LOCKED");
    expect(out.popups[0].color).toBe(stage.colors.AB);
  });

  it("bounces a non-binding contact instead of merging", () => {
    const a = ball({ x: 100, y: 100, vx: 2, type: "A" });
    const b = ball({ x: 115, y: 100, vx: 0, type: "C" });
    const out = resolvePairs(stage, [a, b], { AB: 0, CD: 0 });
    expect(out.balls.length).toBe(2);
    expect(out.balls[0].vx).toBe(0); // head-on equal-mass exchange
    expect(out.balls[1].vx).toBe(2);
    expect(out.balls[0].x).toBeCloseTo(95.5, 4); // overlap separated
    expect(out.balls[1].x).toBeCloseTo(119.5, 4);
    expect(out.gained).toBe(0);
    expect(out.progress).toEqual({ AB: 0, CD: 0 });
    expect(out.popups).toEqual([]);
  });

  it("leaves non-contacting balls untouched", () => {
    const a = ball({ x: 100, y: 100 });
    const b = ball({ x: 300, y: 300, type: "B" });
    const out = resolvePairs(stage, [a, b], { AB: 0, CD: 0 });
    expect(out.balls).toEqual([a, b]);
    expect(out.gained).toBe(0);
  });

  it("skips dead balls and filters them out", () => {
    const a = ball({ x: 100, y: 100, dead: true });
    const b = ball({ x: 115, y: 100, type: "B" });
    const out = resolvePairs(stage, [a, b], { AB: 0, CD: 0 });
    expect(out.balls.length).toBe(1);
    expect(out.balls[0]).toMatchObject({ x: 115, type: "B" });
    expect(out.gained).toBe(0);
  });

  it("never merges with or bounces off locked products (pass-through)", () => {
    const product = ball({ x: 100, y: 100, type: "AB", locked: true, r: 16 });
    const a = ball({ x: 115, y: 100, type: "A" });
    const out = resolvePairs(stage, [product, a], { AB: 0, CD: 0 });
    expect(out.balls.length).toBe(2);
    expect(out.balls[0]).toMatchObject({ x: 100, type: "AB" });
    expect(out.balls[1]).toMatchObject({ x: 115, type: "A" });
    expect(out.gained).toBe(0);
  });

  it("resolves several merges in one pass", () => {
    const balls = [
      ball({ x: 100, y: 100, type: "A" }),
      ball({ x: 115, y: 100, type: "B" }),
      ball({ x: 300, y: 300, type: "C" }),
      ball({ x: 315, y: 300, type: "D" }),
    ];
    const out = resolvePairs(stage, balls, { AB: 0, CD: 0 });
    expect(out.gained).toBe(20);
    expect(out.progress).toEqual({ AB: 1, CD: 1 });
    expect(out.balls.map((b) => b.type).sort()).toEqual(["AB", "CD"]);
  });

  it("does not mutate its inputs", () => {
    const a = ball({ x: 100, y: 100, type: "A" });
    const b = ball({ x: 115, y: 100, type: "B" });
    const progress = { AB: 0, CD: 0 };
    resolvePairs(stage, [a, b], progress);
    expect(a.dead).toBeUndefined();
    expect(b.dead).toBeUndefined();
    expect(progress).toEqual({ AB: 0, CD: 0 });
  });
});

describe("evaluateStatus", () => {
  const won = { AB: 2, CD: 2 };
  const unmet = { AB: 1, CD: 0 };

  it("keeps playing while the goal is unmet and shots remain", () => {
    expect(evaluateStatus(stage, "playing", unmet, 5, false)).toBe("playing");
  });

  it("transitions when the goal is met, and wins on the last stage", () => {
    expect(evaluateStatus(stage, "playing", won, 5, false)).toBe("transition");
    expect(evaluateStatus(stage, "playing", won, 5, true)).toBe("won");
  });

  it("loses when the shots run out before the goal", () => {
    expect(evaluateStatus(stage, "playing", unmet, 0, false)).toBe("lost");
    expect(evaluateStatus(stage, "playing", won, 0, false)).toBe("transition"); // goal first
  });

  it("treats non-playing statuses as sticky", () => {
    expect(evaluateStatus(stage, "lost", won, 5, false)).toBe("lost");
    expect(evaluateStatus(stage, "transition", unmet, 5, false)).toBe("transition");
    expect(evaluateStatus(stage, "won", unmet, 5, true)).toBe("won");
  });
});

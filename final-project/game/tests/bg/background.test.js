import { describe, expect, it } from "vitest";
import {
  makeParticle,
  makePulse,
  respawnPulse,
  stepParticle,
  stepPulse,
  wrap01,
} from "../../js/bg/background.js";

describe("wrap01", () => {
  it("keeps values inside [0, 1) unchanged", () => {
    expect(wrap01(0)).toBe(0);
    expect(wrap01(0.5)).toBe(0.5);
  });

  it("wraps values past 1 back to the start", () => {
    expect(wrap01(1)).toBe(0);
    expect(wrap01(1.25)).toBeCloseTo(0.25);
  });

  it("wraps negative values to the end", () => {
    expect(wrap01(-0.25)).toBeCloseTo(0.75);
  });
});

describe("stepParticle", () => {
  it("moves the particle by its velocity", () => {
    const p = { x: 0.5, y: 0.5, vx: 0.01, vy: -0.02, r: 1, orange: false };
    const next = stepParticle(p);
    expect(next.x).toBeCloseTo(0.51);
    expect(next.y).toBeCloseTo(0.48);
  });

  it("wraps around the right edge", () => {
    const p = { x: 0.999, y: 0.5, vx: 0.01, vy: 0, r: 1, orange: false };
    expect(stepParticle(p).x).toBeCloseTo(0.009);
  });

  it("wraps around the left edge", () => {
    const p = { x: 0.001, y: 0.5, vx: -0.01, vy: 0, r: 1, orange: false };
    expect(stepParticle(p).x).toBeCloseTo(0.991);
  });

  it("does not mutate the original particle", () => {
    const p = { x: 0.5, y: 0.5, vx: 0.01, vy: 0, r: 1, orange: false };
    stepParticle(p);
    expect(p.x).toBe(0.5);
  });
});

describe("stepPulse", () => {
  it("moves the pulse by its speed", () => {
    const p = { x: 0.5, y: 0.5, v: 0.01, orange: false };
    expect(stepPulse(p).x).toBeCloseTo(0.51);
  });

  it("respawns at the left edge when it leaves the right edge", () => {
    const p = { x: 1.09, y: 0.5, v: 0.02, orange: false };
    const next = stepPulse(p, () => 0.5); // deterministic rng
    expect(next.x).toBe(-0.1);
    expect(next.y).toBeCloseTo(0.5); // 0.1 + 0.5 * 0.8
  });
});

describe("respawnPulse", () => {
  it("resets x to -0.1 and picks a y in [0.1, 0.9]", () => {
    const p = { x: 1.2, y: 0.3, v: 0.01, orange: true };
    const next = respawnPulse(p, () => 0);
    expect(next.x).toBe(-0.1);
    expect(next.y).toBeCloseTo(0.1);
    const next2 = respawnPulse(p, () => 0.999);
    expect(next2.y).toBeLessThan(0.9);
    expect(next2.y).toBeGreaterThanOrEqual(0.1);
  });
});

describe("factories", () => {
  it("makeParticle produces normalized coordinates and small velocities", () => {
    const p = makeParticle(() => 0.5);
    expect(p.x).toBe(0.5);
    expect(p.y).toBe(0.5);
    expect(p.r).toBeCloseTo(1.5);
    expect(Math.abs(p.vx)).toBeLessThanOrEqual(0.00006);
    expect(Math.abs(p.vy)).toBeLessThanOrEqual(0.00004);
  });

  it("makePulse produces a pulse inside the vertical band", () => {
    const p = makePulse(() => 0.5);
    expect(p.y).toBeCloseTo(0.5);
    expect(p.v).toBeGreaterThan(0.0022);
    expect(p.v).toBeLessThan(0.0037);
  });
});

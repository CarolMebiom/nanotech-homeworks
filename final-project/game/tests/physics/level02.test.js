// Encodes the VALIDATION section of the team's physics report for the
// Skyrmion Hall / Magnus drift model (js/physics/level02.js). These tests
// assert the report's own claims — the per-phase parameter table, the
// v_drift ∝ ẑ×v sign convention, perpendicularity, and linearity in
// hallEffect — not new physics. Team-owned expectations; adjust with the model.
import { describe, expect, it } from "vitest";
import { driftAcceleration } from "../../js/physics/level02.js";

describe("driftAcceleration (report validation)", () => {
  it("phase 1 (self-assembly) is passive monitoring: zero drift", () => {
    expect(driftAcceleration(3, 4, "self-assembly")).toEqual({ ax: 0, ay: 0 });
  });

  it("applies the report's parameter table: k = 0.005 (phase 2), 0.006 (phase 3)", () => {
    const a2 = driftAcceleration(3, 4, "spin-valve");
    expect(a2.ax).toBeCloseTo(-0.005 * 4, 12); // ax = -k·vy
    expect(a2.ay).toBeCloseTo(0.005 * 3, 12); // ay = +k·vx
    const a3 = driftAcceleration(3, 4, "phase-match");
    expect(a3.ax).toBeCloseTo(-0.006 * 4, 12);
    expect(a3.ay).toBeCloseTo(0.006 * 3, 12);
  });

  it("drift is perpendicular to velocity with the ẑ×v sign convention", () => {
    for (const [vx, vy] of [
      [3, 4],
      [-2, 5],
      [7, 0],
      [0, -6],
    ]) {
      const { ax, ay } = driftAcceleration(vx, vy, "spin-valve");
      expect(ax * vx + ay * vy).toBeCloseTo(0, 12); // dot product = 0
      expect(ax).toBeCloseTo(-0.005 * vy, 12); // ẑ×v = (-vy, vx)
      expect(ay).toBeCloseTo(0.005 * vx, 12);
    }
  });

  it("curvature is linear in hallEffect: |a| = k·|v| (report small-angle check)", () => {
    const speed = Math.hypot(3, 4); // |v| = 5
    const a2 = driftAcceleration(3, 4, "spin-valve");
    const a3 = driftAcceleration(3, 4, "phase-match");
    expect(Math.hypot(a2.ax, a2.ay)).toBeCloseTo(0.005 * speed, 12);
    expect(Math.hypot(a3.ax, a3.ay)).toBeCloseTo(0.006 * speed, 12);
    // doubling k doubles the curvature (report: linear small-angle prediction)
    expect(Math.hypot(a3.ax, a3.ay) / Math.hypot(a2.ax, a2.ay)).toBeCloseTo(0.006 / 0.005, 12);
  });

  it("unknown stage ids default to no drift", () => {
    expect(driftAcceleration(1, 1, "no-such-stage")).toEqual({ ax: 0, ay: 0 });
  });
});

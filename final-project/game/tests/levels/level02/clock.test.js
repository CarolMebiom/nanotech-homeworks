import { describe, expect, it } from "vitest";
import { MAX_FRAME_MS, STEP_MS, createClock, tickClock } from "../../../js/levels/level02/clock.js";

describe("tickClock", () => {
  it("records the first timestamp without running a step", () => {
    const tick = tickClock(createClock(), 100);
    expect(tick.steps).toBe(0);
    expect(tick.clock.last).toBe(100);
    expect(tick.clock.accumulator).toBe(0);
  });

  it("runs one step per STEP_MS of elapsed time", () => {
    const start = tickClock(createClock(), 0).clock;
    expect(tickClock(start, STEP_MS - 1).steps).toBe(0); // just under one step
    expect(tickClock(start, STEP_MS).steps).toBe(1);
    expect(tickClock(start, 2 * STEP_MS).steps).toBe(2);
  });

  it("accumulates sub-step leftovers across frames", () => {
    let clock = tickClock(createClock(), 0).clock;
    const a = tickClock(clock, 10); // 10 ms: no step yet
    expect(a.steps).toBe(0);
    expect(a.clock.accumulator).toBeCloseTo(10, 6);
    const b = tickClock(a.clock, 20); // 20 ms total: one step, remainder kept
    expect(b.steps).toBe(1);
    expect(b.clock.accumulator).toBeCloseTo(20 - STEP_MS, 6);
    clock = b.clock;
    expect(tickClock(clock, 20 + STEP_MS).steps).toBe(1); // remainder + full step
  });

  it("runs multiple catch-up steps on a slow frame", () => {
    const start = tickClock(createClock(), 0).clock;
    const tick = tickClock(start, 3 * STEP_MS); // 50 ms: three steps at once
    expect(tick.steps).toBe(3);
    expect(tick.clock.accumulator).toBeCloseTo(0, 6);
  });

  it("clamps huge elapsed gaps (tab switch) to MAX_FRAME_MS", () => {
    const start = tickClock(createClock(), 0).clock;
    const tick = tickClock(start, 60_000); // a minute away
    expect(tick.steps).toBe(Math.floor(MAX_FRAME_MS / STEP_MS)); // 15, not 3600
    expect(tick.steps).toBeLessThanOrEqual(15);
  });

  it("ignores negative elapsed time (clock skew)", () => {
    const start = tickClock(createClock(), 100).clock;
    const tick = tickClock(start, 50);
    expect(tick.steps).toBe(0);
    expect(tick.clock.accumulator).toBe(0);
  });

  it("is deterministic: the same timestamp sequence yields the same steps", () => {
    const run = () => {
      let clock = createClock();
      const counts = [];
      for (const t of [0, 16, 33, 50, 66, 100, 116, 200]) {
        const tick = tickClock(clock, t);
        clock = tick.clock;
        counts.push(tick.steps);
      }
      return counts;
    };
    expect(run()).toEqual(run());
    expect(run().reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
});

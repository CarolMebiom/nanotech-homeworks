import { describe, expect, it } from "vitest";
import {
  deriveSessionSeed,
  drawPanelSeed,
  mulberry32,
  readSeedParam,
  rollInitialState,
} from "../../../js/levels/level01/rng.js";

describe("mulberry32", () => {
  it("produces the same sequence for the same seed", () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });

  it("produces floats in [0, 1)", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("different seeds produce different sequences", () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(a()).not.toBe(b());
  });
});

describe("readSeedParam", () => {
  it("parses ?seed= and &seed= from a URL search string", () => {
    expect(readSeedParam("?seed=123")).toBe(123);
    expect(readSeedParam("?foo=1&seed=42")).toBe(42);
    expect(readSeedParam("?seed=42&foo=1")).toBe(42);
    expect(readSeedParam("?seed=0")).toBe(0);
  });

  it("returns null when absent or invalid", () => {
    expect(readSeedParam("")).toBeNull();
    expect(readSeedParam("?foo=1")).toBeNull();
    expect(readSeedParam("?seed=abc")).toBeNull();
    expect(readSeedParam("?seed=-5")).toBeNull();
    expect(readSeedParam("?seed=1.5")).toBeNull();
    expect(readSeedParam("?seed=12x")).toBeNull();
    expect(readSeedParam(undefined)).toBeNull();
  });

  it("takes the value mod 2^32", () => {
    expect(readSeedParam("?seed=4294967296")).toBe(0);
    expect(readSeedParam("?seed=4294967297")).toBe(1);
  });
});

describe("deriveSessionSeed", () => {
  it("derives a uint32 from the injected random source", () => {
    expect(deriveSessionSeed(() => 0.5)).toBe(2147483648);
    expect(deriveSessionSeed(() => 0)).toBe(0);
    expect(deriveSessionSeed(() => 0.9999999999)).toBe(4294967295);
  });
});

describe("drawPanelSeed", () => {
  it("draws a deterministic sequence of panel seeds from a master stream", () => {
    const m1 = mulberry32(99);
    const m2 = mulberry32(99);
    expect(drawPanelSeed(m1)).toBe(drawPanelSeed(m2));
    expect(drawPanelSeed(m1)).toBe(drawPanelSeed(m2));
  });
});

describe("rollInitialState (shared rules)", () => {
  const baseSpec = {
    materials: ["A", "B", "C"],
    d1Min: 44,
    d1Max: 49,
    d1Step: 0.05,
    thetaMin: 0,
    thetaMax: 25,
    nMin: 1,
    nMax: 16,
    fallback: { material: "A", d1: 44, thetaDeg: 0, N: 1 },
  };

  it("draws inside the allowed ranges, aligned to the grids", () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 200; i++) {
      const s = rollInitialState(rng, { ...baseSpec, isSolved: () => false });
      expect(baseSpec.materials).toContain(s.material);
      expect(s.d1).toBeGreaterThanOrEqual(44);
      expect(s.d1).toBeLessThanOrEqual(49);
      expect(Math.round(s.d1 * 100) / 100).toBe(s.d1); // on the 0.05 grid
      expect(s.thetaDeg).toBeGreaterThanOrEqual(0);
      expect(s.thetaDeg).toBeLessThanOrEqual(25);
      expect(Number.isInteger(s.thetaDeg)).toBe(true);
      expect(Number.isInteger(s.N)).toBe(true);
      expect(s.N).toBeGreaterThanOrEqual(1);
      expect(s.N).toBeLessThanOrEqual(16);
    }
  });

  it("re-rolls until the candidate is not solved", () => {
    // every "A" start is solved; the roller must keep drawing until not-A
    const spec = { ...baseSpec, isSolved: (s) => s.material === "A" };
    for (let seed = 0; seed < 50; seed++) {
      const s = rollInitialState(mulberry32(seed), spec);
      expect(s.material).not.toBe("A");
    }
  });

  it("honors an optional shared constraint while drawing", () => {
    const spec = { ...baseSpec, isSolved: () => false, isAllowed: (s) => s.N <= 2 };
    for (let seed = 0; seed < 50; seed++) {
      expect(rollInitialState(mulberry32(seed), spec).N).toBeLessThanOrEqual(2);
    }
  });

  it("uses the fallback when every candidate is disallowed", () => {
    const spec = { ...baseSpec, isSolved: () => false, isAllowed: () => false };
    expect(rollInitialState(mulberry32(1), spec)).toEqual(baseSpec.fallback);
  });

  it("is deterministic for a fixed seed, including the re-roll sequence", () => {
    const spec = { ...baseSpec, isSolved: (s) => s.material === "A" };
    const r1 = mulberry32(31);
    const r2 = mulberry32(31);
    for (let i = 0; i < 5; i++) {
      expect(rollInitialState(r1, spec)).toEqual(rollInitialState(r2, spec));
    }
  });

  it("falls back to the provided state if every candidate is solved", () => {
    const spec = { ...baseSpec, isSolved: () => true };
    expect(rollInitialState(mulberry32(1), spec)).toEqual(baseSpec.fallback);
  });
});

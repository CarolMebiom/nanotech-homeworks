// Shared seeded randomness for the level 01 panels. All three panels reuse
// these exact rules (the green/red panels mirror the blue panel and import
// this module unchanged). Nothing here touches physics or the win condition —
// those stay in each panel's logic.js and in js/physics/bragg.js.

// mulberry32: tiny seeded PRNG. Returns a function producing floats in [0, 1).
// Same seed -> same sequence, everywhere, forever.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pure: parse ?seed=<digits> from a URL search string (e.g. location.search).
// Returns a uint32 seed (taken mod 2^32) or null when the parameter is absent
// or invalid — the caller then derives one from Math.random(). The digits must
// run to the end of the value (?seed=1.5 or ?seed=12x are rejected).
export function readSeedParam(search) {
  const match = /[?&]seed=(\d+)(?=&|$)/.exec(search ?? "");
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isSafeInteger(value)) return null;
  return value >>> 0;
}

// Derive a session seed when the URL provides none, so no two sessions start
// the same. `random` is injectable for tests.
export function deriveSessionSeed(random = Math.random) {
  return Math.floor(random() * 4294967296) >>> 0;
}

// Pure: draw the next panel seed from a master stream. The page container
// draws one per mounted panel, in mount order, so a fixed session seed
// reproduces the whole page while each panel keeps its own PRNG instance
// (no shared mutable state between panels).
export function drawPanelSeed(master) {
  return Math.floor(master() * 4294967296) >>> 0;
}

// Shared initial-state rules: uniform draws over the allowed ranges, aligned
// to the sliders' grids (d1 on its step grid, theta in whole degrees, N an
// integer), re-rolled until the candidate does NOT satisfy the panel's win
// condition — a panel may never start already solved. Draw order is fixed
// (material, d1, theta, N) so a seed always reproduces the same start.
//
// spec = { materials, d1Min, d1Max, d1Step, thetaMin, thetaMax, nMin, nMax,
//          isSolved, isAllowed?, fallback }
// `isAllowed` optionally applies a shared constraint such as the layer budget.
// `fallback` is returned if 1000 re-rolls all land on solved/disallowed states;
// panels pass a known-unsolved state that also satisfies their constraints.
export function rollInitialState(rng, spec) {
  const d1Steps = Math.round((spec.d1Max - spec.d1Min) / spec.d1Step);
  const thetaSteps = spec.thetaMax - spec.thetaMin;
  for (let attempt = 0; attempt < 1000; attempt++) {
    const candidate = {
      material: spec.materials[Math.floor(rng() * spec.materials.length)],
      d1: Math.round((spec.d1Min + spec.d1Step * Math.floor(rng() * (d1Steps + 1))) * 100) / 100,
      thetaDeg: spec.thetaMin + Math.floor(rng() * (thetaSteps + 1)),
      N: spec.nMin + Math.floor(rng() * (spec.nMax - spec.nMin + 1)),
    };
    if ((!spec.isAllowed || spec.isAllowed(candidate)) && !spec.isSolved(candidate))
      return candidate;
  }
  return spec.fallback;
}

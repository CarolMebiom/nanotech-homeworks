import { describe, expect, it } from "vitest";
import {
  D1_STEP,
  MAX_PHYSICAL_LAYERS,
  MAX_TOTAL_LAYERS,
  N_MAX,
  N_MIN,
  PEAK_TOLERANCE,
  PINNED_LOW_D2,
  PINNED_LOW_MATERIAL,
  REFLECT_TARGET,
  SELECTABLE_MATERIALS,
  SUBSTRATE_N,
  THETA_MAX,
  THETA_MIN,
  isWithinLayerBudget,
  physicalLayerCount,
  totalPhysicalLayers,
} from "../../../js/levels/level01/shared.js";

describe("shared panel constants", () => {
  it("offers all six materials, alphabetically (no hint which one wins)", () => {
    expect(SELECTABLE_MATERIALS).toEqual(["Al2O3", "MgF2", "Si3N4", "SiO2", "TiO2", "ZnS"]);
  });

  it("pins the low layer identically for every panel: Al2O3 at 50 nm", () => {
    expect(PINNED_LOW_MATERIAL).toBe("Al2O3");
    expect(PINNED_LOW_D2).toBe(50);
    expect(SUBSTRATE_N).toBe(1.41);
  });

  it("shares the d1 slider grid; each panel owns its track and window", () => {
    expect(D1_STEP).toBe(0.05);
  });

  it("keeps θ exploration at 0–25° and caps each mirror at 13 periods / 26 layers", () => {
    expect(THETA_MIN).toBe(0);
    expect(THETA_MAX).toBe(25);
    expect(N_MIN).toBe(1);
    expect(N_MAX).toBe(13);
    expect(MAX_TOTAL_LAYERS).toBe(26);
    expect(MAX_PHYSICAL_LAYERS).toBe(26);
    expect(2 * N_MAX).toBeLessThanOrEqual(MAX_PHYSICAL_LAYERS);
  });

  it("sets the win targets: R ≥ 85%, peak tolerance ±0.5%", () => {
    expect(REFLECT_TARGET).toBe(0.85);
    expect(PEAK_TOLERANCE).toBe(0.005);
    expect(PEAK_TOLERANCE * 420).toBeCloseTo(2.1, 5);
  });
});

describe("shared physical-layer budget", () => {
  const minimum = [{ N: 3 }, { N: 3 }, { N: 6 }];

  it("counts two physical layers per high/low period", () => {
    expect(physicalLayerCount(3)).toBe(6);
    expect(totalPhysicalLayers(minimum)).toBe(24);
    expect(isWithinLayerBudget(minimum)).toBe(true);
  });

  it("allows one extra period (26 layers) but rejects 28 layers", () => {
    expect(isWithinLayerBudget([{ N: 4 }, { N: 3 }, { N: 6 }])).toBe(true);
    expect(totalPhysicalLayers([{ N: 4 }, { N: 3 }, { N: 6 }])).toBe(26);
    expect(isWithinLayerBudget([{ N: 5 }, { N: 3 }, { N: 6 }])).toBe(false);
    expect(totalPhysicalLayers([{ N: 5 }, { N: 3 }, { N: 6 }])).toBe(28);
  });

  it("rejects incomplete or locally invalid state sets", () => {
    expect(isWithinLayerBudget([])).toBe(false);
    expect(isWithinLayerBudget([{ N: 3 }, null, { N: 6 }])).toBe(false);
    expect(isWithinLayerBudget([{ N: 14 }, { N: 1 }, { N: 1 }])).toBe(false);
    expect(isWithinLayerBudget([{ N: 2.5 }, { N: 3 }, { N: 6 }])).toBe(false);
  });
});

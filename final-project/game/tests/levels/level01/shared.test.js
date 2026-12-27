import { describe, expect, it } from "vitest";
import {
  D1_TRACK,
  D1_WINDOW,
  MAX_PHYSICAL_LAYERS,
  N_MAX,
  N_MIN,
  PEAK_TOLERANCE,
  PINNED_LOW_D2,
  PINNED_LOW_MATERIAL,
  REFLECT_TARGET,
  SELECTABLE_MATERIALS,
  THETA_MAX,
  THETA_MIN,
} from "../../../js/levels/level01/shared.js";

describe("shared panel constants", () => {
  it("offers all six materials, alphabetically (no hint which one wins)", () => {
    expect(SELECTABLE_MATERIALS).toEqual(["Al2O3", "MgF2", "Si3N4", "SiO2", "TiO2", "ZnS"]);
  });

  it("pins the low layer identically for every panel: Al2O3 at 50 nm", () => {
    expect(PINNED_LOW_MATERIAL).toBe("Al2O3");
    expect(PINNED_LOW_D2).toBe(50);
  });

  it("keeps the calibration window inside the visible slider track", () => {
    expect(D1_WINDOW.min).toBe(44);
    expect(D1_WINDOW.max).toBe(49);
    expect(D1_TRACK.min).toBeLessThan(D1_WINDOW.min);
    expect(D1_TRACK.max).toBeGreaterThan(D1_WINDOW.max);
  });

  it("fixes θ to 0–25° and N to 1–16 with 2N ≤ 32 physical layers", () => {
    expect(THETA_MIN).toBe(0);
    expect(THETA_MAX).toBe(25);
    expect(N_MIN).toBe(1);
    expect(N_MAX).toBe(16);
    expect(2 * N_MAX).toBeLessThanOrEqual(MAX_PHYSICAL_LAYERS);
  });

  it("sets the win targets: R ≥ 85%, peak tolerance ±0.5%", () => {
    expect(REFLECT_TARGET).toBe(0.85);
    expect(PEAK_TOLERANCE).toBe(0.005);
    expect(PEAK_TOLERANCE * 420).toBeCloseTo(2.1, 5);
  });
});

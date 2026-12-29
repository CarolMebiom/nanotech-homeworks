import { describe, expect, it } from "vitest";
import {
  braggWavelength,
  refractiveIndex,
  stackReflectance,
  stackTransmission,
} from "../../js/physics/bragg.js";

const LOW_N = 1.62;
const LOW_D = 50;
const SUBSTRATE_N = 1.41;
const TOLERANCE = 0.005;

const CASES = [
  {
    name: "blue",
    peak: 420,
    material: "TiO2",
    nH: 2.49,
    d1: 51.8,
    minPeriods: 3,
    minLayers: 6,
    maxTheta: 11.9,
  },
  {
    name: "green",
    peak: 530,
    material: "ZnS",
    nH: 2.31,
    d1: 79.7,
    minPeriods: 3,
    minLayers: 6,
    maxTheta: 11.8,
  },
  {
    name: "red",
    peak: 560,
    material: "Si3N4",
    nH: 2.02,
    d1: 98.5,
    minPeriods: 6,
    minLayers: 12,
    maxTheta: 10.9,
  },
];

describe("level 01 team-provided Bragg physics", () => {
  it("uses the supplied visible-light refractive indices", () => {
    expect({
      TiO2: refractiveIndex("TiO2"),
      SiO2: refractiveIndex("SiO2"),
      Si3N4: refractiveIndex("Si3N4"),
      ZnS: refractiveIndex("ZnS"),
      Al2O3: refractiveIndex("Al2O3"),
      MgF2: refractiveIndex("MgF2"),
    }).toEqual({ TiO2: 2.49, SiO2: 1.47, Si3N4: 2.02, ZnS: 2.31, Al2O3: 1.62, MgF2: 1.42 });
  });

  it.each(CASES)(
    "$name: reproduces the tabulated matching thickness and normal-incidence wavelength",
    (c) => {
      const exactD1 = (c.peak / 2 - LOW_N * LOW_D) / c.nH;
      expect(exactD1).toBeCloseTo(c.d1, 1);
      expect(refractiveIndex(c.material)).toBe(c.nH);
      const lambdaB = braggWavelength({ n1: c.nH, d1: exactD1, n2: LOW_N, d2: LOW_D, thetaDeg: 0 });
      expect(lambdaB).toBeCloseTo(c.peak, 10);
    }
  );

  it.each(CASES)(
    "$name: reproduces the tabulated angle interval at the exact matching thickness",
    (c) => {
      const d1 = (c.peak / 2 - LOW_N * LOW_D) / c.nH;
      const dTotal = d1 + LOW_D;
      const lowerPeak = c.peak * (1 - TOLERANCE);
      // Solve 2*dTotal*sqrt(nAvg²-sin²θ) = lowerPeak directly.
      const sinSquared = ((c.peak / 2) ** 2 - (lowerPeak / 2) ** 2) / dTotal ** 2;
      const theta = (Math.asin(Math.sqrt(sinSquared)) * 180) / Math.PI;
      expect(theta).toBeCloseTo(c.maxTheta, 1);
      expect(braggWavelength({ n1: c.nH, d1, n2: LOW_N, d2: LOW_D, thetaDeg: theta })).toBeCloseTo(
        lowerPeak,
        8
      );
    }
  );

  it.each(CASES)(
    "$name: enforces the tabulated minimum physical layer count through R >= 85%",
    (c) => {
      const params = { nH: c.nH, nL: LOW_N, nS: SUBSTRATE_N };
      const below = stackReflectance({ ...params, N: c.minPeriods - 1 });
      const minimum = stackReflectance({ ...params, N: c.minPeriods });
      expect(below).toBeLessThan(0.85);
      expect(minimum).toBeGreaterThanOrEqual(0.85);
      expect(stackTransmission({ ...params, N: c.minPeriods })).toBeCloseTo(1 - minimum, 12);
      expect(c.minPeriods * 2).toBe(c.minLayers);
    }
  );
});

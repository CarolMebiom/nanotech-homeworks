// Encodes the VALIDATION section of the team's level-03 report for the
// thermal lockout model (js/physics/level03.js). These tests assert the
// report's own claims — the parameter table, the comparison-with-data table
// and the results section — not new physics. Team-owned expectations; adjust
// with the model.
import { describe, expect, it } from "vitest";
import {
  PARAMS,
  channelResistance,
  criticalTemperature,
  getThresholds,
  lifetimeRatio,
  steadyState,
  thermalResistance,
} from "../../js/physics/level03.js";

describe("thermal resistance (report eq. 2 + comparison table)", () => {
  it("Rth = 18.2 K/W (18.2 K·mm/W over the 1 mm gate width)", () => {
    expect(thermalResistance()).toBeCloseTo(18.2, 1);
  });

  it("without the TBR, Rth = 8.2 K/W — the TBR carries 55% of the total", () => {
    const noTBR = (PARAMS.tGaN / PARAMS.kGaN + PARAMS.tSub / PARAMS.kSub) / PARAMS.Aeff;
    expect(noTBR).toBeCloseTo(8.2, 1);
    const tbrPart = PARAMS.TBR / PARAMS.Aeff;
    expect(tbrPart / thermalResistance()).toBeCloseTo(0.55, 2);
  });
});

describe("R(T) rise (report: datasheet [3] ratio 2.53)", () => {
  it("R(423.15 K)/R(298.15 K) = 2.53", () => {
    expect(channelResistance(423.15) / channelResistance(298.15)).toBeCloseTo(2.53, 2);
  });

  it("R(T0) = R0", () => {
    expect(channelResistance(PARAMS.T0)).toBe(PARAMS.R0);
  });
});

describe("low-current limit (report: 0.728 K linear, 0.732 K self-consistent at 0.1 A)", () => {
  it("linear estimate Rth·R0·I² = 0.728 K", () => {
    expect(thermalResistance() * PARAMS.R0 * 0.1 * 0.1).toBeCloseTo(0.728, 2);
  });

  it("self-consistent steady state gives ΔT = 0.732 K", () => {
    const s = steadyState(0.1);
    expect(s).not.toBeNull();
    expect(s.T - PARAMS.Tb).toBeCloseTo(0.732, 2);
  });
});

describe("thresholds (report results: IShutdown = 0.80 A, Ic = 0.84 A, Tc = 209 °C)", () => {
  it("TShutdown = 125 °C", () => {
    expect(getThresholds().TShutdown).toBe(398.15);
  });

  it("IShutdown = 0.80 A and Ic = 0.84 A, with Ic > IShutdown (the window exists)", () => {
    const t = getThresholds();
    expect(t.IShutdown).toBeCloseTo(0.8, 2);
    expect(t.Ic).toBeCloseTo(0.84, 2);
    expect(t.Ic).toBeGreaterThan(t.IShutdown);
  });

  it("the window is narrow: about 46 mA wide", () => {
    const t = getThresholds();
    expect(t.Ic - t.IShutdown).toBeCloseTo(0.0456, 3);
  });

  it("Tc = α·Tb/(α−1) = 209 °C", () => {
    expect(criticalTemperature() - 273.15).toBeCloseTo(209, 0);
  });
});

describe("steady-state solver (eq. 3, stable lower branch)", () => {
  it("zero current stays at the base temperature with zero power", () => {
    const s = steadyState(0);
    expect(s.T).toBeCloseTo(PARAMS.Tb, 10);
    expect(s.P).toBe(0);
  });

  it("temperature rises monotonically with current on the lower branch", () => {
    const temps = [0.5, 0.7, 0.79, 0.8, 0.82, 0.84].map((I) => steadyState(I).T);
    for (let i = 1; i < temps.length; i++) expect(temps[i]).toBeGreaterThan(temps[i - 1]);
    expect(steadyState(0.5).T).toBeCloseTo(321.9, 1);
    expect(steadyState(0.8).T).toBeCloseTo(399.5, 1);
    expect(steadyState(0.84).T).toBeCloseTo(453.35, 1);
  });

  it("dissipated power is I²·R(T) at the solved temperature", () => {
    const s = steadyState(0.8);
    expect(s.P).toBeCloseTo(0.8 * 0.8 * s.R, 10);
  });

  it("approaching Ic from below, the hotspot approaches Tc", () => {
    const t = getThresholds();
    const s = steadyState(t.Ic - 0.001);
    expect(s).not.toBeNull();
    expect(s.T).toBeGreaterThan(460);
    expect(s.T).toBeLessThan(criticalTemperature());
  });

  it("past Ic no steady state exists (thermal runaway)", () => {
    const t = getThresholds();
    expect(steadyState(t.Ic + 0.001)).toBeNull();
    expect(steadyState(0.85)).toBeNull();
    expect(steadyState(0.9)).toBeNull();
  });
});

describe("lifetime ratio (report eq. 5: L(Tc)/L(TShutdown) ≈ 0.0065, ≈150× fall)", () => {
  it("L(T)/L(T) = 1 and the ratio falls as T rises", () => {
    expect(lifetimeRatio(400, 400)).toBe(1);
    expect(lifetimeRatio(450, 400)).toBeLessThan(1);
  });

  it("from TShutdown to Tc the lifetime falls by about 150×", () => {
    const ratio = lifetimeRatio(criticalTemperature(), PARAMS.TShutdown);
    expect(ratio).toBeCloseTo(0.0063, 3);
    const fall = 1 / ratio;
    expect(fall).toBeGreaterThan(150);
    expect(fall).toBeLessThan(160);
  });
});

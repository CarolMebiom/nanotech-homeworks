import { beforeEach, describe, expect, it, vi } from "vitest";

// Physics is team-owned: tests mock js/physics/bragg.js and assert only the
// game-side logic around it.
vi.mock("../../../js/physics/bragg.js", () => ({
  refractiveIndex: vi.fn(
    (m) => ({ TiO2: 2.61, Si3N4: 2.02, ZnS: 2.37, Al2O3: 1.77, SiO2: 1.46, MgF2: 1.38 })[m]
  ),
  braggWavelength: vi.fn(() => 520),
  stackReflectance: vi.fn(() => 0.9),
  spectrumTransmission: vi.fn(
    (lam, lambdaB, R) => 1 - R * Math.exp(-(((lam - lambdaB) / 45) ** 2))
  ),
}));

import {
  braggWavelength,
  refractiveIndex,
  spectrumTransmission,
  stackReflectance,
} from "../../../js/physics/bragg.js";
import {
  clampGapX,
  drawLevel,
  LAM_MAX,
  LAM_MIN,
  lamToX,
  spectrumY,
} from "../../../js/levels/level01/render.js";

function fakeCtx() {
  return {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn(),
    setLineDash: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    canvas: { width: 900, height: 470 },
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "",
  };
}

const params = { material: "TiO2", d1: 100, d2: 50, thetaDeg: 0, N: 10 };

describe("lamToX", () => {
  it("maps the spectrum edges to the panel edges", () => {
    expect(lamToX(LAM_MIN, 370, 870)).toBe(370);
    expect(lamToX(LAM_MAX, 370, 870)).toBe(870);
    expect(lamToX((LAM_MIN + LAM_MAX) / 2, 370, 870)).toBe(620);
  });
});

describe("spectrumY", () => {
  it("maps T=1 to the top and T=0 to the bottom of the panel", () => {
    expect(spectrumY(1, 150, 370)).toBe(170);
    expect(spectrumY(0, 150, 370)).toBe(350);
  });
});

describe("clampGapX", () => {
  it("keeps an in-range gap at its natural position", () => {
    const x = lamToX(620, 370, 870);
    expect(clampGapX(620, 370, 870)).toBe(x);
  });
  it("clamps a gap below LAM_MIN to the left edge padding", () => {
    expect(clampGapX(200, 370, 870)).toBe(370 + 50);
  });
  it("clamps a gap above LAM_MAX to the right edge padding", () => {
    expect(clampGapX(1500, 370, 870)).toBe(870 - 50);
  });
});

describe("drawLevel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes λB and R from the full params via the physics module", () => {
    const { lambdaB, reflectance } = drawLevel(fakeCtx(), 900, 470, params);
    expect(refractiveIndex).toHaveBeenCalledWith("TiO2");
    expect(refractiveIndex).toHaveBeenCalledWith("Al2O3");
    expect(braggWavelength).toHaveBeenCalledWith({
      n1: 2.61,
      d1: 100,
      n2: 1.77,
      d2: 50,
      thetaDeg: 0,
    });
    expect(stackReflectance).toHaveBeenCalledWith({ nH: 2.61, nL: 1.77, nS: 1.52, N: 10 });
    expect(lambdaB).toBe(520);
    expect(reflectance).toBe(0.9);
  });

  it("draws 2 fillRect calls per layer pair (high + low) plus background", () => {
    const ctx = fakeCtx();
    drawLevel(ctx, 900, 470, { ...params, N: 6 });
    // 1 background + 6 pairs × 2 layers = 13 fillRect calls
    expect(ctx.fillRect).toHaveBeenCalledTimes(1 + 6 * 2);
  });

  it("scales layer widths with d1/d2 ratio", () => {
    const ctx = fakeCtx();
    drawLevel(ctx, 900, 470, { ...params, d1: 120, d2: 30, N: 4 });
    // First high layer fillRect: wider than the first low layer when d1 > d2
    const rects = ctx.fillRect.mock.calls;
    const highW = rects[1][2]; // first layer pair, high-index width
    const lowW = rects[2][2]; // first layer pair, low-index width
    expect(highW).toBeGreaterThan(lowW);
    expect(highW / lowW).toBeCloseTo(120 / 30, 1);
  });

  it("feeds the spectrum curve through spectrumTransmission", () => {
    const ctx = fakeCtx();
    drawLevel(ctx, 900, 470, params);
    expect(spectrumTransmission).toHaveBeenCalled();
    const [lam, lambdaB, R] = spectrumTransmission.mock.calls[0];
    expect(lambdaB).toBe(520);
    expect(R).toBe(0.9);
    expect(lam).toBeGreaterThanOrEqual(LAM_MIN);
    expect(lam).toBeLessThanOrEqual(LAM_MAX);
  });

  it("clamps the gap label inside the panel when λB is out of range", () => {
    vi.mocked(braggWavelength).mockReturnValueOnce(1200);
    const ctx = fakeCtx();
    drawLevel(ctx, 900, 470, params);
    const gapCall = ctx.fillText.mock.calls.find(([text]) => String(text).startsWith("gap:"));
    expect(gapCall).toBeDefined();
    const x = gapCall[1];
    expect(x).toBeGreaterThanOrEqual(370);
    expect(x).toBeLessThanOrEqual(870);
  });

  it("shows θ in the signal label", () => {
    const ctx = fakeCtx();
    drawLevel(ctx, 900, 470, { ...params, thetaDeg: 35 });
    const label = ctx.fillText.mock.calls.find(([text]) => String(text).includes("θ = 35"));
    expect(label).toBeDefined();
  });
});

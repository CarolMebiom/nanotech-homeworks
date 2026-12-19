import { beforeEach, describe, expect, it, vi } from "vitest";

// Physics is team-owned: tests mock js/physics/bragg.js and assert only the
// game-side logic around it.
vi.mock("../../../js/physics/bragg.js", () => ({
  gapWavelength: vi.fn((d, n) => 2 * n * d),
  transmission: vi.fn((lam, p) => {
    const gap = 2 * p.n_eff * p.d_nm;
    return 1 - 0.95 * Math.exp(-Math.pow((lam - gap) / 45, 2));
  }),
}));

import { gapWavelength, transmission } from "../../../js/physics/bragg.js";
import {
  drawLevel,
  LAM0,
  LAM_MAX,
  LAM_MIN,
  lamToX,
  N_AVG,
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

describe("drawLevel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the gap and T(λ₀) from the physics module", () => {
    const { gap, t0 } = drawLevel(fakeCtx(), 900, 470, 200);
    expect(gapWavelength).toHaveBeenCalledWith(200, N_AVG);
    expect(gap).toBe(2 * N_AVG * 200);
    expect(transmission).toHaveBeenCalledWith(LAM0, { d_nm: 200, n_eff: N_AVG });
    const expected = 1 - 0.95 * Math.exp(-Math.pow((LAM0 - 2 * N_AVG * 200) / 45, 2));
    expect(t0).toBeCloseTo(expected);
  });

  it("draws the layer stack (N_LAYERS fillRect calls for layers)", () => {
    const ctx = fakeCtx();
    drawLevel(ctx, 900, 470, 140);
    // background + 8 layers
    expect(ctx.fillRect).toHaveBeenCalledTimes(9);
  });
});

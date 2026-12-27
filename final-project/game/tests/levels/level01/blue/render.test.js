import { describe, expect, it, vi } from "vitest";
import {
  drawPanel,
  lamToX,
  rayPoints,
  spectrumY,
  stackLayers,
  withAlpha,
} from "../../../../js/levels/level01/blue/render.js";
import { panelStatus } from "../../../../js/levels/level01/blue/win.js";

function fakeCtx() {
  return {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    setLineDash: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "",
    globalAlpha: 1,
  };
}

describe("lamToX", () => {
  it("maps the spectrum domain edges to the panel edges", () => {
    expect(lamToX(280, 36, 404, 280, 480)).toBe(36);
    expect(lamToX(480, 36, 404, 280, 480)).toBe(404);
    expect(lamToX(380, 36, 404, 280, 480)).toBe(220);
  });
});

describe("spectrumY", () => {
  it("maps T=1 to the top and T=0 to the bottom of the panel", () => {
    expect(spectrumY(1, 100, 300)).toBe(116);
    expect(spectrumY(0, 100, 300)).toBe(284);
  });

  it("clamps out-of-range and non-finite transmission gracefully", () => {
    expect(spectrumY(1.5, 100, 300)).toBe(116);
    expect(spectrumY(-2, 100, 300)).toBe(284);
    expect(spectrumY(NaN, 100, 300)).toBe(116);
  });
});

describe("stackLayers", () => {
  it("builds N periods of (high d1, pinned Al2O3 50 nm) on a glass substrate", () => {
    const layers = stackLayers({ material: "TiO2", d1: 46.55, thetaDeg: 0, N: 3 });
    expect(layers.length).toBe(7); // 2N layers + substrate
    expect(layers[0]).toEqual({ kind: "high", material: "TiO2", thicknessNm: 46.55 });
    expect(layers[1]).toEqual({ kind: "low", material: "Al2O3", thicknessNm: 50 });
    expect(layers[2].kind).toBe("high");
    expect(layers[6]).toEqual({ kind: "substrate", material: "glass", thicknessNm: 0 });
  });
});

describe("rayPoints", () => {
  it("keeps the incident ray vertical at θ=0", () => {
    const p = rayPoints(200, 100, 0, 50);
    expect(p.source.x).toBeCloseTo(200);
    expect(p.source.y).toBeCloseTo(50);
    expect(p.reflected.x).toBeCloseTo(200);
  });

  it("tilts the incident ray by θ from the normal and mirrors the reflection", () => {
    const p = rayPoints(200, 100, 25, 50);
    const dx = p.hit.x - p.source.x;
    const dy = p.hit.y - p.source.y;
    expect((Math.atan2(dx, dy) * 180) / Math.PI).toBeCloseTo(25, 5);
    expect(p.reflected.x - p.hit.x).toBeCloseTo(dx);
    expect(p.reflected.y).toBeCloseTo(p.source.y);
  });
});

describe("withAlpha", () => {
  it("converts a hex accent plus alpha into an rgba string", () => {
    expect(withAlpha("#5b8fff", 0.5)).toBe("rgba(91,143,255,0.5)");
  });
});

describe("drawPanel", () => {
  it("draws background, stack layers, target band, rays, and spectrum", () => {
    const ctx = fakeCtx();
    const state = { material: "TiO2", d1: 46.55, thetaDeg: 20, N: 3 };
    drawPanel(ctx, 420, 320, state, panelStatus(state));
    // background + 7 stack layers + target band = at least 9 fillRect calls
    expect(ctx.fillRect.mock.calls.length).toBeGreaterThanOrEqual(9);
    expect(ctx.strokeRect.mock.calls.length).toBeGreaterThanOrEqual(8); // layers + spectrum frame
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled();
    expect(ctx.arc).toHaveBeenCalled(); // θ arc at θ=20°
  });

  it("scales the reflected ray's opacity with R", () => {
    const alphas = [];
    const ctx = fakeCtx();
    let current = 1;
    Object.defineProperty(ctx, "globalAlpha", {
      get: () => current,
      set: (v) => {
        current = v;
        alphas.push(v);
      },
    });
    const dim = { material: "TiO2", d1: 46.55, thetaDeg: 0, N: 1 }; // R ≈ 59%
    const bright = { material: "TiO2", d1: 46.55, thetaDeg: 0, N: 8 }; // R ≈ 99.8%
    drawPanel(ctx, 420, 320, dim, panelStatus(dim));
    drawPanel(ctx, 420, 320, bright, panelStatus(bright));
    // per draw, the only alpha strictly inside (0,1) is the reflected ray's
    const reflected = alphas.filter((a) => a > 0 && a < 1);
    expect(reflected.length).toBe(2);
    expect(reflected[1]).toBeGreaterThan(reflected[0]);
  });

  it("stays graceful for decoy states (negative R) and invalid states", () => {
    const ctx = fakeCtx();
    const decoy = { material: "MgF2", d1: 46, thetaDeg: 0, N: 16 };
    expect(() => drawPanel(ctx, 420, 320, decoy, panelStatus(decoy))).not.toThrow();
    const invalid = { material: "TiO2", d1: 99, thetaDeg: 0, N: 3 };
    expect(() => drawPanel(ctx, 420, 320, invalid, panelStatus(invalid))).not.toThrow();
  });
});

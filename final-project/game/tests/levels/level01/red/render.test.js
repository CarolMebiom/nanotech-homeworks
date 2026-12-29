import { describe, expect, it, vi } from "vitest";
import {
  drawPanel,
  lamToX,
  rayPoints,
  spectrumY,
  stackLayers,
  withAlpha,
} from "../../../../js/levels/level01/red/render.js";
import { panelStatus } from "../../../../js/levels/level01/red/win.js";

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
    expect(lamToX(400, 36, 404, 400, 700)).toBe(36);
    expect(lamToX(700, 36, 404, 400, 700)).toBe(404);
    expect(lamToX(550, 36, 404, 400, 700)).toBe(220);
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
    const layers = stackLayers({ material: "Si3N4", d1: 98.5, thetaDeg: 0, N: 6 });
    expect(layers.length).toBe(13); // 2N layers + substrate
    expect(layers[0]).toEqual({ kind: "high", material: "Si3N4", thicknessNm: 98.5 });
    expect(layers[1]).toEqual({ kind: "low", material: "Al2O3", thicknessNm: 50 });
    expect(layers[2].kind).toBe("high");
    expect(layers[12]).toEqual({ kind: "substrate", material: "glass", thicknessNm: 0 });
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
    expect(withAlpha("#ffd53d", 0.5)).toBe("rgba(255,213,61,0.5)");
  });
});

describe("drawPanel", () => {
  it("draws background, stack layers, target band, rays, and spectrum", () => {
    const ctx = fakeCtx();
    const state = { material: "Si3N4", d1: 98.5, thetaDeg: 20, N: 6 };
    drawPanel(ctx, 420, 320, state, panelStatus(state));
    // background + 13 stack layers + target band = at least 15 fillRect calls
    expect(ctx.fillRect.mock.calls.length).toBeGreaterThanOrEqual(15);
    expect(ctx.strokeRect.mock.calls.length).toBeGreaterThanOrEqual(14); // layers + spectrum frame
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled();
    expect(ctx.arc).toHaveBeenCalled(); // θ arc at θ=20°
  });

  it("scales the reflected ray's opacity with R (visible climb as N grows)", () => {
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
    const dim = { material: "Si3N4", d1: 98.5, thetaDeg: 0, N: 2 }; // R ≈ 43%
    const bright = { material: "Si3N4", d1: 98.5, thetaDeg: 0, N: 13 }; // R ≈ 99%
    drawPanel(ctx, 420, 320, dim, panelStatus(dim));
    drawPanel(ctx, 420, 320, bright, panelStatus(bright));
    // per draw, the only alpha strictly inside (0,1) is the reflected ray's
    const reflected = alphas.filter((a) => a > 0 && a < 1);
    expect(reflected.length).toBe(2);
    expect(reflected[1]).toBeGreaterThan(reflected[0]);
  });

  it("stays graceful for decoy states (negative R) and invalid states", () => {
    const ctx = fakeCtx();
    const decoy = { material: "MgF2", d1: 98.5, thetaDeg: 0, N: 13 };
    expect(() => drawPanel(ctx, 420, 320, decoy, panelStatus(decoy))).not.toThrow();
    const invalid = { material: "Si3N4", d1: 120, thetaDeg: 0, N: 6 };
    expect(() => drawPanel(ctx, 420, 320, invalid, panelStatus(invalid))).not.toThrow();
  });
});

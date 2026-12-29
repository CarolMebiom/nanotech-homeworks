import { describe, expect, it, vi } from "vitest";
import { CANVAS_TEXT } from "../../../../js/levels/level03/v1/config.js";
import {
  GAUGE_SPAN_K,
  drawGauge,
  drawHeatFlow,
  drawHotspot,
  drawScene,
  drawStack,
  gaugePosition,
  hotspotGlow,
  layerGeometry,
} from "../../../../js/levels/level03/v1/render.js";

const W = 510;
const H = 340;
const T_SHUTDOWN = 398.15; // stand-in threshold (physics-owned, mocked here)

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
    fill: vi.fn(),
    fillText: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "",
  };
}

describe("gaugePosition", () => {
  it("maps the display window around the shutdown temperature to [0, 1]", () => {
    expect(gaugePosition(T_SHUTDOWN - GAUGE_SPAN_K, T_SHUTDOWN)).toBe(0);
    expect(gaugePosition(T_SHUTDOWN, T_SHUTDOWN)).toBe(0.5);
    expect(gaugePosition(T_SHUTDOWN + GAUGE_SPAN_K, T_SHUTDOWN)).toBe(1);
  });

  it("clamps out-of-window temperatures to the ends", () => {
    expect(gaugePosition(200, T_SHUTDOWN)).toBe(0);
    expect(gaugePosition(600, T_SHUTDOWN)).toBe(1);
  });

  it("pins a null temperature (no steady state — runaway) to the top", () => {
    expect(gaugePosition(null, T_SHUTDOWN)).toBe(1);
  });
});

describe("hotspotGlow", () => {
  it("grows radius and alpha with the normalized temperature", () => {
    const cold = hotspotGlow(0);
    const hot = hotspotGlow(1);
    expect(cold.radius).toBeLessThan(hot.radius);
    expect(cold.alpha).toBeLessThan(hot.alpha);
    expect(hotspotGlow(0.5).radius).toBeCloseTo((cold.radius + hot.radius) / 2);
    expect(hotspotGlow(0.5).alpha).toBeCloseTo((cold.alpha + hot.alpha) / 2);
  });
});

describe("layerGeometry", () => {
  const g = layerGeometry(W, H);

  it("stacks the bands top to bottom without gaps", () => {
    const [gan, tbr, diamond, base] = g.bands;
    expect(gan.y).toBeLessThan(tbr.y);
    expect(tbr.y).toBeCloseTo(gan.y + gan.h);
    expect(diamond.y).toBeCloseTo(tbr.y + tbr.h);
    expect(base.y).toBeCloseTo(diamond.y + diamond.h);
  });

  it("puts the hotspot at the drain edge of the gate on the GaN surface", () => {
    expect(g.hotspot.x).toBeCloseTo(g.contacts.gate.x + g.contacts.gate.w);
    expect(g.hotspot.y).toBeCloseTo(g.bands[0].y);
  });

  it("keeps the gauge inside the canvas", () => {
    expect(g.gauge.x).toBeGreaterThan(0);
    expect(g.gauge.x + g.gauge.w).toBeLessThan(W);
    expect(g.gauge.y + g.gauge.h).toBeLessThan(H);
  });
});

describe("drawStack", () => {
  it("fills and labels every band and both contacts", () => {
    const ctx = fakeCtx();
    drawStack(ctx, W, layerGeometry(W, H), CANVAS_TEXT);
    expect(ctx.fillRect).toHaveBeenCalledTimes(6); // 4 bands + 2 contacts
    expect(ctx.strokeRect).toHaveBeenCalledTimes(6); // bands + contacts
    expect(ctx.createLinearGradient).toHaveBeenCalledTimes(6); // gradient fills
    const texts = ctx.fillText.mock.calls.map((c) => c[0]);
    for (const key of ["gan", "tbr", "diamond", "base", "gate", "drain"]) {
      expect(texts).toContain(CANVAS_TEXT[key]);
    }
  });
});

describe("drawHotspot", () => {
  it("draws a radial glow whose radius follows the temperature", () => {
    const ctx = fakeCtx();
    const g = layerGeometry(W, H);
    drawHotspot(ctx, g, 1);
    expect(ctx.createRadialGradient).toHaveBeenCalled();
    expect(ctx.arc).toHaveBeenCalledWith(
      g.hotspot.x,
      g.hotspot.y,
      hotspotGlow(1).radius,
      0,
      Math.PI * 2
    );
    expect(ctx.fill).toHaveBeenCalledTimes(2); // glow + white-hot core
  });
});

describe("drawHeatFlow", () => {
  it("draws chevrons below the hotspot, stronger at higher temperature", () => {
    const ctx = fakeCtx();
    const g = layerGeometry(W, H);
    drawHeatFlow(ctx, g, 1);
    expect(ctx.stroke).toHaveBeenCalledTimes(4); // one chevron per flow step
    expect(ctx.strokeStyle).toContain("255, 138, 61");
    const cold = fakeCtx();
    drawHeatFlow(cold, g, 0);
    expect(cold.strokeStyle).not.toBe(ctx.strokeStyle); // opacity scales with n
  });
});

describe("drawGauge", () => {
  it("marks the shutdown temperature at the center and labels the pointer", () => {
    const ctx = fakeCtx();
    const g = layerGeometry(W, H);
    drawGauge(ctx, g, 0.5, T_SHUTDOWN, { T: T_SHUTDOWN }, CANVAS_TEXT);
    const texts = ctx.fillText.mock.calls.map((c) => c[0]);
    expect(texts).toContain(CANVAS_TEXT.shutdown + " 125.0 °C");
    expect(texts).toContain("125.0 °C"); // pointer label at the same temperature
    expect(texts).toContain("25.0 °C"); // window lower bound (TShutdown − span)
    expect(texts).toContain("225.0 °C"); // window upper bound (TShutdown + span)
    expect(ctx.moveTo).toHaveBeenCalledWith(g.gauge.x + g.gauge.w / 2, g.gauge.y - 4);
  });

  it("labels a null steady state as RUNAWAY", () => {
    const ctx = fakeCtx();
    drawGauge(ctx, layerGeometry(W, H), 1, T_SHUTDOWN, null, CANVAS_TEXT);
    const texts = ctx.fillText.mock.calls.map((c) => c[0]);
    expect(texts).toContain(CANVAS_TEXT.runaway);
  });
});

describe("drawScene", () => {
  it("clears and draws stack, hotspot and gauge", () => {
    const ctx = fakeCtx();
    drawScene(ctx, W, H, {
      steady: { T: 350, P: 1, R: 4 },
      thresholds: { TShutdown: T_SHUTDOWN },
      labels: CANVAS_TEXT,
    });
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, W, H);
    expect(ctx.fillRect).toHaveBeenCalled(); // stack bands + contacts
    expect(ctx.arc).toHaveBeenCalled(); // hotspot glow
    expect(ctx.strokeRect).toHaveBeenCalled(); // gauge track
  });
});

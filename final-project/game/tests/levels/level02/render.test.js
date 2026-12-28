import { describe, expect, it, vi } from "vitest";
import { createArena } from "../../../js/levels/level02/arena.js";
import {
  DRIFT_PREVIEW_STEPS,
  drawArena,
  drawBalls,
  drawCannon,
  drawDriftVector,
  drawOverlay,
  drawParticles,
  driftVectorEnd,
  labelFontSize,
} from "../../../js/levels/level02/render.js";
import { OVERLAY_TEXT, STAGES } from "../../../js/levels/level02/stages.js";

const arena = createArena(510, 600);
const stage = STAGES[0];

function fakeCtx() {
  return {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    closePath: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "",
    textBaseline: "",
    globalAlpha: 1,
  };
}

describe("labelFontSize", () => {
  it("shrinks longer labels to fit the ball", () => {
    expect(labelFontSize("A")).toBe(12);
    expect(labelFontSize("↑")).toBe(12);
    expect(labelFontSize("AB")).toBe(10);
    expect(labelFontSize("↑↑")).toBe(10);
    expect(labelFontSize("+90")).toBe(9);
  });
});

describe("driftVectorEnd", () => {
  it("previews the per-step acceleration over DRIFT_PREVIEW_STEPS steps", () => {
    const end = driftVectorEnd(arena, { ax: 1, ay: -2 });
    expect(end.x).toBe(arena.cannonX + DRIFT_PREVIEW_STEPS);
    expect(end.y).toBe(arena.cannonY - 2 * DRIFT_PREVIEW_STEPS);
  });

  it("collapses to the cannon position for zero drift", () => {
    expect(driftVectorEnd(arena, { ax: 0, ay: 0 })).toEqual({
      x: arena.cannonX,
      y: arena.cannonY,
    });
  });
});

describe("drawArena", () => {
  it("strokes the wall path in the line color", () => {
    const ctx = fakeCtx();
    drawArena(ctx, arena);
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
    expect(ctx.strokeStyle).toBe("#1c3a5c");
    expect(ctx.moveTo).toHaveBeenCalledWith(arena.leftWallX, arena.topWallY);
    expect(ctx.lineTo).toHaveBeenCalledWith(arena.rightWallX, arena.floorY);
  });
});

describe("drawBalls", () => {
  it("fills with the stage color, labels, and rings locked products solid", () => {
    const ctx = fakeCtx();
    const balls = [
      { x: 100, y: 100, r: 12, type: "A", locked: false },
      { x: 200, y: 200, r: 16, type: "AB", locked: true },
    ];
    drawBalls(ctx, balls, stage);
    expect(ctx.fill).toHaveBeenCalledTimes(2);
    expect(ctx.fillText).toHaveBeenCalledWith("A", 100, 100);
    expect(ctx.fillText).toHaveBeenCalledWith("AB", 200, 200);
    expect(ctx.font).toContain("bold");
  });
});

describe("drawParticles", () => {
  it("draws the ring and the rising text, fading with life", () => {
    const ctx = fakeCtx();
    drawParticles(ctx, [{ x: 50, y: 60, radius: 16, life: 0.5, text: "+10 X", color: "#fff" }]);
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
    expect(ctx.fillText).toHaveBeenCalledWith("+10 X", 50, 50);
    expect(ctx.globalAlpha).toBe(1); // reset after drawing
  });
});

describe("drawCannon", () => {
  it("rotates the barrel and draws the base circle", () => {
    const ctx = fakeCtx();
    drawCannon(ctx, arena, -Math.PI / 2, "#ff6b6b");
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.translate).toHaveBeenCalledWith(arena.cannonX, arena.cannonY);
    expect(ctx.rotate).toHaveBeenCalledWith(-Math.PI / 2);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, -4, 30, 8);
    expect(ctx.arc).toHaveBeenCalledWith(arena.cannonX, arena.cannonY, 14, 0, Math.PI * 2);
  });
});

describe("drawDriftVector", () => {
  it("draws nothing for zero drift (stub or countermeasure-free stage)", () => {
    const ctx = fakeCtx();
    drawDriftVector(ctx, arena, { ax: 0, ay: 0 });
    expect(ctx.beginPath).not.toHaveBeenCalled();
  });

  it("draws the orange vector and arrowhead for non-zero drift", () => {
    const ctx = fakeCtx();
    drawDriftVector(ctx, arena, { ax: 0.1, ay: 0.05 });
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
    expect(ctx.fill).toHaveBeenCalledTimes(1); // arrowhead
    expect(ctx.strokeStyle).toBe("#ff8a3d");
  });
});

describe("drawOverlay", () => {
  it("veils the canvas and prints the config text", () => {
    const ctx = fakeCtx();
    drawOverlay(ctx, 510, 600, "lost", OVERLAY_TEXT.lost);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 510, 600);
    expect(ctx.fillText).toHaveBeenCalledWith(OVERLAY_TEXT.lost.title, 255, 300);
    expect(ctx.fillText).toHaveBeenCalledWith(OVERLAY_TEXT.lost.hint, 255, 355);
  });

  it("skips the quote line when the config leaves it empty", () => {
    const ctx = fakeCtx();
    drawOverlay(ctx, 510, 600, "lost", OVERLAY_TEXT.lost);
    expect(ctx.fillText).toHaveBeenCalledTimes(2); // title + hint only
  });
});

import { describe, expect, it, vi } from "vitest";
import { CANVAS_TEXT, GAME } from "../../../../js/levels/level03/v2/config.js";
import {
  cellFromPoint,
  conductanceColor,
  drawScene,
  gridGeometry,
} from "../../../../js/levels/level03/v2/render.js";

const W = 460;
const H = 460;
const N = GAME.gridN;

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
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "",
  };
}

function sceneView(overrides = {}) {
  const gs = [];
  for (let r = 0; r < N; r++) {
    const line = [];
    for (let c = 0; c < N; c++) line.push(10e-6 + (r * N + c) * 2e-6);
    gs.push(line);
  }
  return {
    gs,
    n: N,
    plus: { row: 1, col: 1 },
    minus: { row: 1, col: 4 },
    sel: { row: 1, col: 1 },
    stage: 1,
    readPath: "column",
    labels: CANVAS_TEXT,
    gMin: 10e-6,
    gMax: 100e-6,
    ...overrides,
  };
}

describe("gridGeometry", () => {
  const geom = gridGeometry(W, H, N);

  it("lays out n² cells inside the canvas", () => {
    expect(geom.cells.length).toBe(N * N);
    for (const cell of geom.cells) {
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.y).toBeGreaterThanOrEqual(0);
      expect(cell.x + cell.w).toBeLessThanOrEqual(W);
      expect(cell.y + cell.h).toBeLessThanOrEqual(H);
      expect(cell.w).toBeGreaterThan(0);
      expect(cell.h).toBe(cell.w); // square cells
    }
  });

  it("keeps a uniform gap between neighbouring cells", () => {
    const first = geom.cells[0];
    const second = geom.cells[1];
    expect(second.x - (first.x + first.w)).toBeGreaterThan(0);
    expect(second.y).toBe(first.y);
    const below = geom.cells[N];
    expect(below.y - (first.y + first.h)).toBeCloseTo(second.x - (first.x + first.w), 10);
  });
});

describe("cellFromPoint", () => {
  const geom = gridGeometry(W, H, N);

  it("maps a cell center to its row/column", () => {
    for (const cell of geom.cells) {
      const hit = cellFromPoint(cell.x + cell.w / 2, cell.y + cell.h / 2, geom);
      expect(hit).toEqual({ row: cell.row, col: cell.col });
    }
  });

  it("returns null in the margins and the gaps", () => {
    expect(cellFromPoint(2, 2, geom)).toBeNull();
    expect(cellFromPoint(W - 2, H - 2, geom)).toBeNull();
    const first = geom.cells[0];
    const second = geom.cells[1];
    const gapX = (first.x + first.w + second.x) / 2;
    expect(cellFromPoint(gapX, first.y + first.h / 2, geom)).toBeNull();
  });
});

describe("conductanceColor", () => {
  it("maps the range ends to dim blue and bright cyan", () => {
    expect(conductanceColor(10e-6, 10e-6, 100e-6)).toBe("rgb(16, 42, 66)");
    expect(conductanceColor(100e-6, 10e-6, 100e-6)).toBe("rgb(53, 224, 255)");
  });

  it("brightens monotonically and clamps outside the range", () => {
    const mid = conductanceColor(55e-6, 10e-6, 100e-6);
    expect(mid).not.toBe(conductanceColor(10e-6, 10e-6, 100e-6));
    expect(conductanceColor(0, 10e-6, 100e-6)).toBe(conductanceColor(10e-6, 10e-6, 100e-6));
    expect(conductanceColor(1, 10e-6, 100e-6)).toBe(conductanceColor(100e-6, 10e-6, 100e-6));
  });
});

describe("drawScene", () => {
  it("clears and draws every cell plus the labels", () => {
    const ctx = fakeCtx();
    drawScene(ctx, W, H, sceneView());
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, W, H);
    // 36 cell fills + half-select tints (row 1 + column 1, target counted once)
    expect(ctx.fillRect.mock.calls.length).toBeGreaterThanOrEqual(N * N);
    const texts = ctx.fillText.mock.calls.map((c) => c[0]);
    expect(texts).toContain(CANVAS_TEXT.plus);
    expect(texts).toContain(CANVAS_TEXT.minus);
    expect(texts).toContain(CANVAS_TEXT.title);
  });

  it("draws the dashed read path only from stage 3 on", () => {
    const early = fakeCtx();
    drawScene(early, W, H, sceneView({ stage: 2 }));
    expect(early.setLineDash).not.toHaveBeenCalled();
    const late = fakeCtx();
    drawScene(late, W, H, sceneView({ stage: 3 }));
    expect(late.setLineDash).toHaveBeenCalledWith([5, 4]);
  });
});

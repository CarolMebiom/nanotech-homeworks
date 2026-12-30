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
  const operations = [];
  const ctx = {
    operations,
    clearRect: vi.fn(),
    fillRect: vi.fn((...args) => {
      operations.push({ op: "fillRect", args, fillStyle: ctx.fillStyle });
    }),
    strokeRect: vi.fn((...args) => {
      operations.push({ op: "strokeRect", args, strokeStyle: ctx.strokeStyle });
    }),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn((...args) => {
      operations.push({
        op: "fillText",
        args,
        fillStyle: ctx.fillStyle,
        font: ctx.font,
        textBaseline: ctx.textBaseline,
      });
    }),
    setLineDash: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "",
    textBaseline: "alphabetic",
  };
  return ctx;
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
    // 36 cell fills, followed by half-select tints and two target badges.
    expect(ctx.fillRect.mock.calls.length).toBeGreaterThanOrEqual(N * N + 2);
    const texts = ctx.fillText.mock.calls.map((c) => c[0]);
    expect(texts).toContain(CANVAS_TEXT.plus);
    expect(texts).toContain(CANVAS_TEXT.minus);
    expect(texts).toContain(CANVAS_TEXT.title);
  });

  it("places bold target labels on independent dark badges even at high conductance", () => {
    const ctx = fakeCtx();
    const view = sceneView();
    view.gs[view.plus.row][view.plus.col] = view.gMax;
    view.gs[view.minus.row][view.minus.col] = view.gMax;
    drawScene(ctx, W, H, view);

    const badges = ctx.operations.filter(
      (op) => op.op === "fillRect" && op.fillStyle === "rgba(5, 11, 20, 0.94)"
    );
    expect(badges).toHaveLength(2);
    for (const badge of badges) {
      expect(badge.args[2]).toBe(44);
      expect(badge.args[3]).toBe(22);
    }
    for (const label of [CANVAS_TEXT.plus, CANVAS_TEXT.minus]) {
      const operation = ctx.operations.find((op) => op.op === "fillText" && op.args[0] === label);
      expect(operation.font).toBe("bold 15px monospace");
      expect(operation.textBaseline).toBe("middle");
      expect(operation.fillStyle).not.toBe("rgba(5, 11, 20, 0.94)");
    }
  });

  it("paints half-select tint after the opaque cell fills", () => {
    const ctx = fakeCtx();
    drawScene(ctx, W, H, sceneView());
    const fills = ctx.operations.filter((op) => op.op === "fillRect");
    expect(fills.slice(0, N * N).every((op) => op.fillStyle.startsWith("rgb("))).toBe(true);
    expect(fills[N * N].fillStyle).toBe("rgba(255, 138, 61, 0.10)");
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

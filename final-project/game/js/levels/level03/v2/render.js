// Level 03 v2 canvas renderer: the 6×6 memristor crossbar. Each cell is filled
// by its conductance (dim = low G, bright = high G); the two target cells carry
// G⁺/G⁻ labels and colored borders; the selected cell gets a white outline and
// its row/column a half-select tint; in stage 3 the active read path is drawn
// as a dashed line through each target cell. Thin drawing code around pure
// helpers (exported for tests); all state arrives as arguments, all text from
// config.js (CANVAS_TEXT), all physical quantities from the caller. Palette
// mirrors styles/tokens.css — canvas cannot read CSS custom properties.

const PALETTE = {
  line: "#1c3a5c",
  ink: "#d7ecff",
  dim: "#6f8cab",
  cyan: "#35e0ff",
  orange: "#ff8a3d",
  white: "#ffffff",
  halfSelect: "rgba(255, 138, 61, 0.10)",
  readPath: "rgba(53, 224, 255, 0.55)",
};

// Pure: grid geometry for a canvas of the given size — n×n square cells with
// gaps, centered, leaving a margin for labels. Returns { cells, n } where
// cells is a flat array of { row, col, x, y, w, h } in logical units.
export function gridGeometry(width, height, n) {
  const margin = 30;
  const gap = 6;
  const side = Math.min(width - 2 * margin, height - 2 * margin);
  const cell = (side - gap * (n - 1)) / n;
  const ox = (width - side) / 2;
  const oy = (height - side) / 2;
  const cells = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      cells.push({
        row: r,
        col: c,
        x: ox + c * (cell + gap),
        y: oy + r * (cell + gap),
        w: cell,
        h: cell,
      });
    }
  }
  return { cells, n };
}

// Pure: map a point (logical canvas units) to a cell, or null when outside
// every cell (gaps and margins included).
export function cellFromPoint(px, py, geom) {
  for (const cell of geom.cells) {
    if (px >= cell.x && px <= cell.x + cell.w && py >= cell.y && py <= cell.y + cell.h) {
      return { row: cell.row, col: cell.col };
    }
  }
  return null;
}

// Pure: fill color for a conductance G (S) within [gMin, gMax] — dim blue at
// the off floor, bright cyan at the on ceiling. Clamped outside the range.
export function conductanceColor(G, gMin, gMax) {
  const t = Math.min(1, Math.max(0, (G - gMin) / (gMax - gMin)));
  const r = Math.round(16 + 37 * t);
  const g = Math.round(42 + 182 * t);
  const b = Math.round(66 + 189 * t);
  return "rgb(" + r + ", " + g + ", " + b + ")";
}

// Cell rectangles for one row or column (half-select tint / read-path line).
function lineCells(geom, index, along) {
  return geom.cells.filter((cell) => (along === "row" ? cell.row : cell.col) === index);
}

// Full scene. view = { gs (n×n conductances, S), n, plus, minus, sel,
//   stage, readPath, labels, gMin, gMax }.
export function drawScene(ctx, width, height, view) {
  const geom = gridGeometry(width, height, view.n);
  ctx.clearRect(0, 0, width, height);
  ctx.font = "10px monospace";
  ctx.textAlign = "left";

  // Half-select preview: tint the selected cell's row and column (they would
  // see V/2 on a pulse).
  ctx.fillStyle = PALETTE.halfSelect;
  for (const cell of [
    ...lineCells(geom, view.sel.row, "row"),
    ...lineCells(geom, view.sel.col, "col"),
  ]) {
    ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
  }

  // Cells.
  for (const cell of geom.cells) {
    ctx.fillStyle = conductanceColor(view.gs[cell.row][cell.col], view.gMin, view.gMax);
    ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(cell.x, cell.y, cell.w, cell.h);
  }

  // Stage 3: dashed read-path line through each target cell (row or column).
  if (view.stage >= 3) {
    ctx.strokeStyle = PALETTE.readPath;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    for (const target of [view.plus, view.minus]) {
      for (const cell of lineCells(
        geom,
        view.readPath === "row" ? target.row : target.col,
        view.readPath
      )) {
        ctx.strokeRect(cell.x - 2, cell.y - 2, cell.w + 4, cell.h + 4);
      }
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
  }

  // Target cell borders + labels.
  for (const [target, color, label] of [
    [view.plus, PALETTE.cyan, view.labels.plus],
    [view.minus, PALETTE.orange, view.labels.minus],
  ]) {
    const cell = geom.cells.find((c) => c.row === target.row && c.col === target.col);
    if (!cell) continue;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(cell.x, cell.y, cell.w, cell.h);
    ctx.lineWidth = 1;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(label, cell.x + cell.w / 2, cell.y + cell.h / 2 + 3);
  }

  // Selected cell outline.
  const sel = geom.cells.find((c) => c.row === view.sel.row && c.col === view.sel.col);
  if (sel) {
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 2;
    ctx.strokeRect(sel.x - 3, sel.y - 3, sel.w + 6, sel.h + 6);
    ctx.lineWidth = 1;
  }

  // Legend: conductance scale endpoints + half-select note.
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = "left";
  ctx.fillText(view.labels.title, geom.cells[0].x, geom.cells[0].y - 10);
  ctx.textAlign = "right";
  const last = geom.cells[geom.cells.length - 1];
  ctx.fillText(view.labels.lowG + " → " + view.labels.highG, last.x + last.w, last.y + last.h + 16);
  ctx.textAlign = "left";
  ctx.fillText(view.labels.halfSelect, geom.cells[0].x, last.y + last.h + 16);
}

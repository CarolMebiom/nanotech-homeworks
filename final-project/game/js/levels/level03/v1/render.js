// Level 03 v1 canvas renderer: the GaN-on-diamond cross-section (gate/drain
// contacts, GaN layer, TBR interface, diamond substrate, base plate) with the
// hotspot glow at the drain edge of the gate, plus a temperature gauge whose
// marker sits at the protection threshold. Thin drawing code around pure
// helpers (exported for tests); all state arrives as arguments, all text from
// config.js (CANVAS_TEXT), all physical quantities from the caller. Palette
// mirrors styles/tokens.css — canvas cannot read CSS custom properties.
import { formatTempC } from "./rules.js";

// Display window half-width around the shutdown temperature (gauge + glow
// mapping). Game feel, not physics: the temperatures arrive from the caller.
export const GAUGE_SPAN_K = 100;

const PALETTE = {
  line: "#1c3a5c",
  ink: "#d7ecff",
  dim: "#6f8cab",
  green: "#4fd58a",
  orange: "#ff8a3d",
  contact: ["#9fb4c7", "#6f8cab"],
  // Band fills are [top, bottom] stops for vertical gradients.
  gan: ["rgba(53, 224, 255, 0.16)", "rgba(53, 224, 255, 0.05)"],
  tbr: ["rgba(255, 138, 61, 0.75)", "rgba(255, 138, 61, 0.45)"],
  diamond: ["rgba(53, 224, 255, 0.10)", "rgba(53, 224, 255, 0.03)"],
  base: ["rgba(111, 140, 171, 0.30)", "rgba(111, 140, 171, 0.10)"],
};

// Pure: normalized position of a temperature in the gauge window
// [TShutdown - GAUGE_SPAN_K, TShutdown + GAUGE_SPAN_K], clamped to [0, 1].
// A null temperature (no steady state — runaway) pins to 1, off the top.
export function gaugePosition(T, TShutdown) {
  if (T === null) return 1;
  const lo = TShutdown - GAUGE_SPAN_K;
  return Math.min(1, Math.max(0, (T - lo) / (2 * GAUGE_SPAN_K)));
}

// Pure: hotspot glow radius (px) and alpha from the normalized position.
export function hotspotGlow(n) {
  return { radius: 10 + 30 * n, alpha: 0.3 + 0.65 * n };
}

// Pure: cross-section geometry for a canvas of the given size, in fractions
// of width/height so any canvas size works. Bands run top to bottom; the
// hotspot sits at the drain edge of the gate on the GaN surface.
export function layerGeometry(width, height) {
  const gate = { x: width * 0.28, y: height * 0.06, w: width * 0.16, h: height * 0.07 };
  const drain = { x: width * 0.6, y: height * 0.06, w: width * 0.2, h: height * 0.07 };
  const gan = { key: "gan", y: height * 0.13, h: height * 0.17 };
  const tbr = { key: "tbr", y: gan.y + gan.h, h: Math.max(3, height * 0.015) };
  const diamond = { key: "diamond", y: tbr.y + tbr.h, h: height * 0.24 };
  const base = { key: "base", y: diamond.y + diamond.h, h: height * 0.12 };
  return {
    bands: [gan, tbr, diamond, base],
    contacts: { gate, drain },
    hotspot: { x: gate.x + gate.w, y: gan.y },
    gauge: { x: width * 0.08, y: height * 0.82, w: width * 0.84, h: height * 0.05 },
  };
}

// Layer stack + contacts + labels.
export function drawStack(ctx, width, g, labels) {
  ctx.font = "10px monospace";
  ctx.textAlign = "left";
  for (const band of g.bands) {
    const grad = ctx.createLinearGradient(0, band.y, 0, band.y + band.h);
    grad.addColorStop(0, PALETTE[band.key][0]);
    grad.addColorStop(1, PALETTE[band.key][1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, band.y, width, band.h);
    ctx.strokeStyle = PALETTE.line;
    ctx.strokeRect(0, band.y, width, band.h);
    // Thin bands (the TBR interface) get their label below the band in the
    // highlight color, so text never sits on top of the interface line.
    const thin = band.h < 14;
    ctx.fillStyle = thin ? PALETTE.orange : PALETTE.ink;
    ctx.fillText(labels[band.key], 8, thin ? band.y + band.h + 11 : band.y + band.h / 2 + 3);
  }
  for (const contact of [g.contacts.gate, g.contacts.drain]) {
    const grad = ctx.createLinearGradient(0, contact.y, 0, contact.y + contact.h);
    grad.addColorStop(0, PALETTE.contact[0]);
    grad.addColorStop(1, PALETTE.contact[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(contact.x, contact.y, contact.w, contact.h);
    ctx.strokeStyle = PALETTE.line;
    ctx.strokeRect(contact.x, contact.y, contact.w, contact.h);
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(labels.gate, g.contacts.gate.x, g.contacts.gate.y - 4);
  ctx.fillText(labels.drain, g.contacts.drain.x, g.contacts.drain.y - 4);
}

// Hotspot glow at the drain edge of the gate; intensity follows the gauge
// position (runaway = maximum glow).
export function drawHotspot(ctx, g, n) {
  const { radius, alpha } = hotspotGlow(n);
  const gradient = ctx.createRadialGradient(
    g.hotspot.x,
    g.hotspot.y,
    0,
    g.hotspot.x,
    g.hotspot.y,
    radius
  );
  gradient.addColorStop(0, `rgba(255, 138, 61, ${alpha})`);
  gradient.addColorStop(1, "rgba(255, 138, 61, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(g.hotspot.x, g.hotspot.y, radius, 0, Math.PI * 2);
  ctx.fill();
  // White-hot core: the hotspot itself, brightest at high temperature.
  const core = ctx.createRadialGradient(
    g.hotspot.x,
    g.hotspot.y,
    0,
    g.hotspot.x,
    g.hotspot.y,
    radius * 0.35
  );
  core.addColorStop(0, `rgba(255, 244, 214, ${0.25 + 0.6 * n})`);
  core.addColorStop(1, "rgba(255, 244, 214, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(g.hotspot.x, g.hotspot.y, radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

// Heat-flow chevrons below the hotspot, pointing down through the TBR
// interface into the diamond — the path the model's Rth describes. Opacity
// follows the normalized temperature (runaway = strongest flow).
export function drawHeatFlow(ctx, g, n) {
  ctx.strokeStyle = `rgba(255, 138, 61, ${0.15 + 0.5 * n})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = g.hotspot.y + 22 + i * 20;
    ctx.beginPath();
    ctx.moveTo(g.hotspot.x - 5, y);
    ctx.lineTo(g.hotspot.x, y + 6);
    ctx.lineTo(g.hotspot.x + 5, y);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}

// Temperature gauge: track, green marker at the protection threshold (center
// of the display window), orange pointer at the current temperature. A null
// steady state pins the pointer to the top and labels it RUNAWAY.
export function drawGauge(ctx, g, n, TShutdown, steady, labels) {
  const { x, y, w, h } = g.gauge;
  // Track: subtle fill, orange-tinted when there is no steady state (runaway).
  ctx.fillStyle = steady ? "rgba(28, 58, 92, 0.25)" : "rgba(255, 138, 61, 0.15)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.font = "9px monospace";
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = "left";
  ctx.fillText(labels.gauge, x, y - 8);
  // Window end ticks (display bounds derived from the shutdown temperature).
  ctx.fillText(formatTempC(TShutdown - GAUGE_SPAN_K), x + 4, y + h / 2 + 3);
  ctx.textAlign = "right";
  ctx.fillText(formatTempC(TShutdown + GAUGE_SPAN_K), x + w - 4, y + h / 2 + 3);
  ctx.textAlign = "left";
  ctx.strokeStyle = PALETTE.green;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - 4);
  ctx.lineTo(x + w / 2, y + h + 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.green;
  ctx.textAlign = "center";
  ctx.fillText(labels.shutdown + " " + formatTempC(TShutdown), x + w / 2, y - 8);
  const px = x + n * w;
  ctx.strokeStyle = PALETTE.orange;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px, y);
  ctx.lineTo(px, y + h);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = PALETTE.orange;
  ctx.font = "bold 10px monospace";
  const right = px > x + w / 2;
  ctx.textAlign = right ? "right" : "left";
  ctx.fillText(steady ? formatTempC(steady.T) : labels.runaway, px + (right ? -6 : 6), y + h + 14);
}

// Full scene. view = { steady, thresholds, labels }.
export function drawScene(ctx, width, height, view) {
  const g = layerGeometry(width, height);
  const n = gaugePosition(view.steady ? view.steady.T : null, view.thresholds.TShutdown);
  ctx.clearRect(0, 0, width, height);
  drawStack(ctx, width, g, view.labels);
  drawHotspot(ctx, g, n);
  drawHeatFlow(ctx, g, n);
  drawGauge(ctx, g, n, view.thresholds.TShutdown, view.steady, view.labels);
}

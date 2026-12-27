// Green panel rendering: incident/reflected rays, stack cross-section, and the
// live transmission spectrum. All physics numbers come from js/physics/bragg.js
// (team-owned) and from the panel status computed in win.js — this file only
// draws. Pure geometry helpers are exported for tests.
import { spectrumTransmission } from "../../../physics/bragg.js";
import { PANEL } from "./logic.js";
import { PEAK_TOLERANCE, PINNED_LOW_D2, PINNED_LOW_MATERIAL } from "../shared.js";

// wavelength (nm) -> x pixel inside the spectrum panel
export function lamToX(lam, px0, px1, lamMin, lamMax) {
  return px0 + ((lam - lamMin) / (lamMax - lamMin)) * (px1 - px0);
}

// transmission T -> y pixel (T=1 top, T=0 bottom, with padding). Out-of-range
// and non-finite values are clamped so decoy states never draw NaN.
export function spectrumY(t, py0, py1) {
  const clamped = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1;
  return py0 + 16 + (1 - clamped) * (py1 - py0 - 32);
}

// Stack cross-section, top layer first: N periods of (high layer at d1,
// pinned Al2O3 at 50 nm) on a glass substrate. Thicknesses in nm; the
// renderer scales them to pixels proportionally.
export function stackLayers(state) {
  const layers = [];
  for (let i = 0; i < state.N; i++) {
    layers.push({ kind: "high", material: state.material, thicknessNm: state.d1 });
    layers.push({ kind: "low", material: PINNED_LOW_MATERIAL, thicknessNm: PINNED_LOW_D2 });
  }
  layers.push({ kind: "substrate", material: "glass", thicknessNm: 0 });
  return layers;
}

// Ray geometry: the incident ray hits the stack top at (cx, topY), tilted
// thetaDeg away from the surface normal (vertical). The reflected ray mirrors
// it on the other side of the normal.
export function rayPoints(cx, topY, thetaDeg, len) {
  const rad = (thetaDeg * Math.PI) / 180;
  const dx = Math.sin(rad) * len;
  const dy = Math.cos(rad) * len;
  return {
    source: { x: cx - dx, y: topY - dy },
    hit: { x: cx, y: topY },
    reflected: { x: cx + dx, y: topY - dy },
  };
}

// "#rrggbb" + alpha -> "rgba(r,g,b,alpha)" for canvas fills.
export function withAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// Draws one full panel frame. state = control values, status = panelStatus()
// result (lambdaB, reflectance, solved). Never throws on decoy/invalid states.
export function drawPanel(ctx, width, height, state, status) {
  const accent = PANEL.accent;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#071019";
  ctx.fillRect(0, 0, width, height);
  ctx.font = "10px monospace";

  // --- stack cross-section (upper area) ---
  const stackTop = 64;
  const stackBottom = Math.round(height * 0.52);
  const cx = Math.round(width / 2);
  const halfStack = Math.round(width * 0.22);
  const substratePx = 14;
  const layers = stackLayers(state);
  const totalNm = state.N * (state.d1 + PINNED_LOW_D2);
  const scale = totalNm > 0 ? (stackBottom - stackTop - substratePx) / totalNm : 0;
  let y = stackTop;
  let labeledHigh = false;
  let labeledLow = false;
  for (const layer of layers) {
    const h = layer.kind === "substrate" ? substratePx : Math.max(1, layer.thicknessNm * scale);
    if (layer.kind === "high") ctx.fillStyle = withAlpha(accent, 0.28);
    else if (layer.kind === "low") ctx.fillStyle = "rgba(160,109,224,0.22)";
    else ctx.fillStyle = "rgba(111,140,171,0.35)";
    ctx.fillRect(cx - halfStack, y, halfStack * 2, h);
    ctx.strokeStyle = "rgba(28,58,92,0.9)";
    ctx.strokeRect(cx - halfStack, y, halfStack * 2, h);
    // label the first high/low layer when there is room for text
    if (h >= 9 && layer.kind === "high" && !labeledHigh) {
      ctx.fillStyle = accent;
      ctx.textAlign = "left";
      ctx.fillText(layer.material, cx + halfStack + 6, y + h / 2 + 3);
      labeledHigh = true;
    }
    if (h >= 9 && layer.kind === "low" && !labeledLow) {
      ctx.fillStyle = "#a06de0";
      ctx.textAlign = "left";
      ctx.fillText(`${layer.material} (pinned)`, cx + halfStack + 6, y + h / 2 + 3);
      labeledLow = true;
    }
    y += h;
  }
  ctx.fillStyle = "#6f8cab";
  ctx.textAlign = "center";
  ctx.fillText("glass substrate", cx, stackBottom + 13);

  // --- incident + reflected rays ---
  const len = 56;
  const pts = rayPoints(cx, stackTop, state.thetaDeg, len);
  const rad = (state.thetaDeg * Math.PI) / 180;
  // surface normal (dashed)
  ctx.strokeStyle = "rgba(111,140,171,0.5)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, Math.max(4, stackTop - len - 6));
  ctx.lineTo(cx, stackTop);
  ctx.stroke();
  ctx.setLineDash([]);
  // incident ray, panel accent color
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(pts.source.x, pts.source.y);
  ctx.lineTo(pts.hit.x, pts.hit.y);
  ctx.stroke();
  // reflected ray: brightness scales with R
  const rClamped = Number.isFinite(status.reflectance)
    ? Math.max(0, Math.min(1, status.reflectance))
    : 0;
  ctx.globalAlpha = 0.08 + 0.92 * rClamped;
  ctx.beginPath();
  ctx.moveTo(pts.hit.x, pts.hit.y);
  ctx.lineTo(pts.reflected.x, pts.reflected.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
  // θ arc between the normal and the incident ray
  if (state.thetaDeg > 0) {
    ctx.strokeStyle = withAlpha(accent, 0.7);
    ctx.beginPath();
    ctx.arc(cx, stackTop, 22, -Math.PI / 2 - rad, -Math.PI / 2);
    ctx.stroke();
    const mid = -Math.PI / 2 - rad / 2;
    ctx.fillStyle = accent;
    ctx.textAlign = "center";
    ctx.fillText("θ", cx + Math.cos(mid) * 32, stackTop + Math.sin(mid) * 32 + 3);
  }

  // --- live transmission spectrum (lower area) ---
  const [lamMin, lamMax] = PANEL.spectrumDomain;
  const px0 = 36;
  const px1 = width - 16;
  const py0 = Math.round(height * 0.6);
  const py1 = height - 26;
  ctx.strokeStyle = "#1c3a5c";
  ctx.strokeRect(px0, py0, px1 - px0, py1 - py0);
  // target band: cone peak ± tolerance
  const bandLo = PANEL.peak * (1 - PEAK_TOLERANCE);
  const bandHi = PANEL.peak * (1 + PEAK_TOLERANCE);
  const bx0 = lamToX(bandLo, px0, px1, lamMin, lamMax);
  const bx1 = lamToX(bandHi, px0, px1, lamMin, lamMax);
  ctx.fillStyle = withAlpha(accent, 0.16);
  ctx.fillRect(bx0, py0, bx1 - bx0, py1 - py0);
  ctx.strokeStyle = withAlpha(accent, 0.8);
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(lamToX(PANEL.peak, px0, px1, lamMin, lamMax), py0);
  ctx.lineTo(lamToX(PANEL.peak, px0, px1, lamMin, lamMax), py1);
  ctx.stroke();
  ctx.setLineDash([]);
  // transmission curve: Gaussian dip centered on λB(θ), depth R
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = px0; px <= px1; px += 2) {
    const lam = lamMin + ((px - px0) / (px1 - px0)) * (lamMax - lamMin);
    const t = Number.isFinite(status.lambdaB)
      ? spectrumTransmission(lam, status.lambdaB, status.reflectance)
      : 1;
    const py = spectrumY(t, py0, py1);
    if (px === px0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
  // λB marker when it falls inside the displayed domain
  if (Number.isFinite(status.lambdaB) && status.lambdaB >= lamMin && status.lambdaB <= lamMax) {
    const lx = lamToX(status.lambdaB, px0, px1, lamMin, lamMax);
    ctx.strokeStyle = withAlpha(accent, 0.9);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(lx, py0);
    ctx.lineTo(lx, py1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = accent;
    ctx.textAlign = "center";
    ctx.fillText(`λB ${status.lambdaB.toFixed(0)}`, lx, py0 + 11);
  }
  // axis labels
  ctx.fillStyle = "#6f8cab";
  ctx.textAlign = "left";
  ctx.fillText("TRANSMISSION", px0 + 6, py0 + 11);
  ctx.fillText(`${lamMin}`, px0, py1 + 13);
  ctx.textAlign = "right";
  ctx.fillText(`${lamMax} nm`, px1, py1 + 13);
  ctx.textAlign = "center";
  ctx.fillStyle = withAlpha(accent, 0.9);
  ctx.fillText(`${PANEL.peak} target`, (bx0 + bx1) / 2, py1 + 13);
}

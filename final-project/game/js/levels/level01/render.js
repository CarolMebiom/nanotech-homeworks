// Level 01 rendering: Bragg stack, signal waves, transmission spectrum.
// All physics numbers come from js/physics/bragg.js (team-owned); this file
// only draws. Pure coordinate helpers are exported for tests.
import {
  braggWavelength,
  refractiveIndex,
  spectrumTransmission,
  stackReflectance,
} from "../../physics/bragg.js";
import { PINNED_LOW_MATERIAL, STAGES, SUBSTRATE_N, isLevelComplete } from "./logic.js";

export const LAM_MIN = 400;
export const LAM_MAX = 900;
export const LAM0 = 700;

// wavelength (nm) -> x pixel inside the spectrum panel
export function lamToX(lam, px0, px1) {
  return px0 + ((lam - LAM_MIN) / (LAM_MAX - LAM_MIN)) * (px1 - px0);
}

// transmission T in [0,1] -> y pixel inside the spectrum panel
export function spectrumY(t, py0, py1) {
  return py0 + 20 + (1 - t) * (py1 - py0 - 40);
}

// Gap marker x, clamped so the label always stays inside the spectrum panel
// even when λB falls outside the [LAM_MIN, LAM_MAX] window.
export function clampGapX(gap, px0, px1) {
  const x = lamToX(gap, px0, px1);
  return Math.max(px0 + 50, Math.min(px1 - 50, x));
}

export function drawWave(ctx, x0, x1, y, amp, alpha, dir) {
  ctx.strokeStyle = `rgba(255,138,61,${alpha})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const step = 4;
  const seg = 16;
  for (let x = x0; dir > 0 ? x <= x1 : x >= x1; x += step * dir) {
    const yOff = Math.sin(((x - x0) / seg) * Math.PI * 2) * amp;
    if (x === x0) ctx.moveTo(x, y + yOff);
    else ctx.lineTo(x, y + yOff);
  }
  ctx.stroke();
}

// Draws one full frame from the full HUD params
// ({ material, d1, d2, thetaDeg, N }) and the game state (for peak markers).
// Returns the physics readout.
export function drawLevel(ctx, width, height, params, state) {
  const n1 = refractiveIndex(params.material);
  const n2 = refractiveIndex(PINNED_LOW_MATERIAL);
  const lambdaB = braggWavelength({
    n1,
    d1: params.d1,
    n2,
    d2: params.d2,
    thetaDeg: params.thetaDeg,
  });
  const R = stackReflectance({ nH: n1, nL: n2, nS: SUBSTRATE_N, N: params.N });
  const T = 1 - R;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#071019";
  ctx.fillRect(0, 0, width, height);

  // stack of N alternating high/low layer pairs; pair widths scale with d1/d2
  const sx = 70;
  const sy = 150;
  const sh = 220;
  const dTotal = params.d1 + params.d2;
  const sw = Math.min(250, params.N * 24);
  const w1 = (sw * params.d1) / dTotal / params.N;
  const w2 = (sw * params.d2) / dTotal / params.N;
  for (let i = 0; i < params.N; i++) {
    const x = sx + i * (w1 + w2);
    ctx.fillStyle = "rgba(53,224,255,0.14)";
    ctx.fillRect(x, sy, w1, sh);
    ctx.strokeStyle = "rgba(53,224,255,0.5)";
    ctx.strokeRect(x, sy, w1, sh);
    ctx.fillStyle = "rgba(160,109,224,0.14)";
    ctx.fillRect(x + w1, sy, w2, sh);
    ctx.strokeStyle = "rgba(160,109,224,0.5)";
    ctx.strokeRect(x + w1, sy, w2, sh);
  }
  ctx.fillStyle = "#6f8cab";
  ctx.font = "12px monospace";
  ctx.textAlign = "center";
  ctx.fillText(`N=${params.N}  d1=${params.d1}nm  d2=${params.d2}nm`, sx + sw / 2, sy + sh + 24);

  // waves: incident (tilted by θ), reflected, transmitted
  const amp = 16;
  const yInc = 260 - params.thetaDeg * 1.2;
  drawWave(ctx, 5, 62, yInc, amp, 0.9, 1);
  ctx.fillStyle = "#ff8a3d";
  ctx.textAlign = "left";
  ctx.fillText("HELIOS signal", 8, 30);
  ctx.fillText(`λ₀ = 700 nm  θ = ${params.thetaDeg}°`, 8, 46);
  drawWave(ctx, 66, 5, 300, amp * Math.sqrt(R), 0.45, -1);
  ctx.fillText("reflected", 8, 330);
  drawWave(ctx, sx + sw + 6, 330, 260, Math.max(1.2, amp * Math.sqrt(T)), 0.5 * T + 0.1, 1);
  if (T < 0.2) {
    ctx.fillStyle = "#4fd58a";
    ctx.fillText("SIGNAL SUPPRESSED", sx + sw + 14, 232);
  }

  // spectrum panel
  const px0 = 370;
  const px1 = 870;
  const py0 = 150;
  const py1 = 370;
  ctx.strokeStyle = "#1c3a5c";
  ctx.strokeRect(px0, py0, px1 - px0, py1 - py0);
  ctx.fillStyle = "#d7ecff";
  ctx.font = "12px monospace";
  ctx.textAlign = "left";
  ctx.fillText("TRANSMISSION SPECTRUM", px0 + 10, py0 + 18);
  ctx.fillStyle = "#6f8cab";
  ctx.textAlign = "right";
  ctx.fillText("T", px0 - 8, py0 + 10);
  ctx.textAlign = "center";
  ctx.fillText("λ (nm)", (px0 + px1) / 2, py1 + 34);
  // transmission curve from the team-owned spectrum stub
  ctx.strokeStyle = "#35e0ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = px0; px <= px1; px++) {
    const lam = LAM_MIN + ((px - px0) / (px1 - px0)) * (LAM_MAX - LAM_MIN);
    const py = spectrumY(spectrumTransmission(lam, lambdaB, R), py0, py1);
    if (px === px0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // λ0 marker
  const x0m = lamToX(LAM0, px0, px1);
  ctx.strokeStyle = "#ff8a3d";
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x0m, py0 + 26);
  ctx.lineTo(x0m, py1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ff8a3d";
  ctx.textAlign = "center";
  ctx.fillText("λ₀", x0m, py1 + 16);
  // gap marker, clamped inside the panel
  const xg = clampGapX(lambdaB, px0, px1);
  ctx.fillStyle = "rgba(53,224,255,0.9)";
  ctx.fillText(`gap: ${Math.round(lambdaB)} nm`, xg, py0 + 40);

  // cone-peak target indicators: one vertical marker per stage peak.
  // Green ✓ = suppressed, orange = current target, dim = still to come.
  if (state) {
    const done = isLevelComplete(state);
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    for (let i = 0; i < STAGES.length; i++) {
      const x = lamToX(STAGES[i].peak, px0, px1);
      const solved = state.solved[i];
      const current = !done && i === state.stageIndex;
      ctx.strokeStyle = solved ? "#4fd58a" : current ? "#ff8a3d" : "#1c3a5c";
      ctx.lineWidth = current ? 2 : 1;
      ctx.setLineDash(solved ? [] : [3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, py0 + 26);
      ctx.lineTo(x, py1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = solved ? "#4fd58a" : current ? "#ff8a3d" : "#6f8cab";
      ctx.fillText(solved ? "✓" : `${STAGES[i].peak}`, x, py1 + 16);
    }
    ctx.lineWidth = 2;
  }

  return { lambdaB, reflectance: R };
}

// rAF loop reading every HUD control via readParams; returns a stop function.
export function startRender(canvas, hud, readParams, getState) {
  const ctx = canvas.getContext("2d");
  let raf = null;
  let running = true;
  function frame() {
    if (!running) return;
    drawLevel(ctx, canvas.width, canvas.height, readParams(hud), getState ? getState() : null);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
  };
}

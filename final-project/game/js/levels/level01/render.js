// Level 01 rendering: Bragg stack, signal waves, transmission spectrum.
// All physics numbers come from js/physics/bragg.js (team-owned); this file
// only draws. Pure coordinate helpers are exported for tests.
import { gapWavelength, transmission } from "../../physics/bragg.js";

export const LAM_MIN = 400;
export const LAM_MAX = 900;
export const LAM0 = 700;
export const N_LAYERS = 8;
export const N_AVG = 1.75;

// wavelength (nm) -> x pixel inside the spectrum panel
export function lamToX(lam, px0, px1) {
  return px0 + ((lam - LAM_MIN) / (LAM_MAX - LAM_MIN)) * (px1 - px0);
}

// transmission T in [0,1] -> y pixel inside the spectrum panel
export function spectrumY(t, py0, py1) {
  return py0 + 20 + (1 - t) * (py1 - py0 - 40);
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

// Draws one full frame. Returns the physics readout for the HUD/tests.
export function drawLevel(ctx, width, height, d) {
  const gap = gapWavelength(d, N_AVG);
  const t0 = transmission(LAM0, { d_nm: d, n_eff: N_AVG });

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#071019";
  ctx.fillRect(0, 0, width, height);

  // stack of alternating layers
  const sx = 70;
  const sw = 180;
  const sy = 150;
  const sh = 220;
  for (let i = 0; i < N_LAYERS; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(53,224,255,0.14)" : "rgba(160,109,224,0.14)";
    ctx.fillRect(sx + (i * sw) / N_LAYERS, sy, sw / N_LAYERS, sh);
    ctx.strokeStyle = i % 2 === 0 ? "rgba(53,224,255,0.5)" : "rgba(160,109,224,0.5)";
    ctx.strokeRect(sx + (i * sw) / N_LAYERS, sy, sw / N_LAYERS, sh);
  }
  ctx.fillStyle = "#6f8cab";
  ctx.font = "12px monospace";
  ctx.textAlign = "center";
  ctx.fillText("alternating ε layers", sx + sw / 2, sy + sh + 24);
  ctx.fillText("d", sx + sw + 10, sy + sh / 2 - 10);

  // waves: incident, reflected, transmitted
  const amp = 16;
  drawWave(ctx, 5, 62, 260, amp, 0.9, 1);
  ctx.fillStyle = "#ff8a3d";
  ctx.textAlign = "left";
  ctx.fillText("HELIOS signal", 8, 222);
  ctx.fillText("λ₀ = 700 nm", 8, 238);
  drawWave(ctx, 66, 5, 300, amp * Math.sqrt(1 - t0), 0.45, -1);
  ctx.fillText("reflected", 8, 330);
  drawWave(ctx, sx + sw + 6, 330, 260, Math.max(1.2, amp * Math.sqrt(t0)), 0.5 * t0 + 0.1, 1);
  if (t0 < 0.2) {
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
  // transmission curve
  ctx.strokeStyle = "#35e0ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = px0; px <= px1; px++) {
    const lam = LAM_MIN + ((px - px0) / (px1 - px0)) * (LAM_MAX - LAM_MIN);
    const py = spectrumY(transmission(lam, { d_nm: d, n_eff: N_AVG }), py0, py1);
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
  // gap marker
  const xg = lamToX(gap, px0, px1);
  ctx.fillStyle = "rgba(53,224,255,0.9)";
  ctx.fillText(`gap: ${Math.round(gap)} nm`, xg, py0 + 40);

  return { gap, t0 };
}

// rAF loop reading the thickness slider; returns a stop function.
export function startRender(canvas, hud) {
  const ctx = canvas.getContext("2d");
  let raf = null;
  let running = true;
  function frame() {
    if (!running) return;
    drawLevel(ctx, canvas.width, canvas.height, Number(hud.slider.value));
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
  };
}

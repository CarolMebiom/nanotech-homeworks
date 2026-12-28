// Level 02 canvas renderer. Thin drawing code around pure helpers (exported
// for tests); all game state arrives as arguments, no story text lives here
// (overlay strings come from the stage config). Palette hex values mirror
// styles/tokens.css — canvas cannot read CSS custom properties directly.

// Mirrors styles/tokens.css (see project art direction).
const PALETTE = {
  line: "#1c3a5c", // --line: arena walls
  ink: "#d7ecff", // --ink: overlay text
  dim: "#6f8cab", // --dim: secondary text
  cyan: "#35e0ff", // --cyan: player tech (cannon)
  orange: "#ff8a3d", // --orange: HELIOS signals (drift vector, warnings)
  green: "#4fd58a", // --green: success
  veil: "rgba(5, 11, 20, 0.86)", // --bg at 86%: overlay backdrop
};

// Pure: canvas font size for a ball label — long labels shrink to fit.
export function labelFontSize(label) {
  if (label.length > 2) return 9;
  if (label.length > 1) return 10;
  return 12;
}

// How many steps ahead the drift vector previews (prototype value).
export const DRIFT_PREVIEW_STEPS = 35;

// Pure: endpoint of the HELIOS drift vector for the current aim. `accel` is
// the per-step drift acceleration from js/physics/level02.js for a shot at
// this angle; the vector previews its effect over DRIFT_PREVIEW_STEPS steps.
export function driftVectorEnd(arena, accel) {
  return {
    x: arena.cannonX + accel.ax * DRIFT_PREVIEW_STEPS,
    y: arena.cannonY + accel.ay * DRIFT_PREVIEW_STEPS,
  };
}

// Arena walls: top, sides, floor segments and the two funnel slopes around
// the drain gap (one continuous path, like the prototype).
export function drawArena(ctx, arena) {
  const [left, right] = arena.slopes;
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(arena.leftWallX, arena.topWallY);
  ctx.lineTo(arena.rightWallX, arena.topWallY);
  ctx.lineTo(arena.rightWallX, arena.floorY);
  ctx.lineTo(right.x1, right.y1);
  ctx.lineTo(right.x2, right.y2);
  ctx.moveTo(left.x2, left.y2);
  ctx.lineTo(left.x1, left.y1);
  ctx.lineTo(arena.leftWallX, arena.floorY);
  ctx.lineTo(arena.leftWallX, arena.topWallY);
  ctx.stroke();
}

// Balls: filled with their stage-config color, labeled; locked (merged)
// products get a solid white ring, flung balls a faint one.
export function drawBalls(ctx, balls, stage) {
  for (const b of balls) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = stage.colors[b.type] ?? "#ffffff";
    ctx.fill();
    ctx.strokeStyle = b.locked ? "#ffffff" : "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = b.locked ? 2 : 1;
    ctx.stroke();
    const label = stage.labels[b.type] ?? b.type;
    ctx.fillStyle = "#000000";
    ctx.font = `bold ${labelFontSize(label)}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, b.x, b.y);
  }
}

// Merge popups: expanding ring + rising score text, fading with life.
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${p.life})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(p.text, p.x, p.y - 10);
    ctx.globalAlpha = 1;
  }
}

// Cannon: barrel rotated to the aim angle + base circle in the ammo color.
export function drawCannon(ctx, arena, angle, color) {
  ctx.save();
  ctx.translate(arena.cannonX, arena.cannonY);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(0, -4, 30, 8);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(arena.cannonX, arena.cannonY, 14, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 1;
  ctx.stroke();
}

// HELIOS drift preview: orange vector from the cannon showing where the
// countermeasure will push a shot. Zero drift (stub or "none" stage) draws
// nothing — there is nothing to compensate for yet.
export function drawDriftVector(ctx, arena, accel) {
  const end = driftVectorEnd(arena, accel);
  const dx = end.x - arena.cannonX;
  const dy = end.y - arena.cannonY;
  if (Math.hypot(dx, dy) < 1) return;
  const angle = Math.atan2(dy, dx);
  ctx.beginPath();
  ctx.moveTo(arena.cannonX, arena.cannonY);
  ctx.lineTo(end.x, end.y);
  ctx.strokeStyle = PALETTE.orange;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(end.x - 10 * Math.cos(angle - 0.4), end.y - 10 * Math.sin(angle - 0.4));
  ctx.lineTo(end.x - 10 * Math.cos(angle + 0.4), end.y - 10 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fillStyle = PALETTE.orange;
  ctx.fill();
}

// End-state overlay: dark veil + status text. `overlay` is the team-editable
// text block from the stage config (OVERLAY_TEXT[status]).
export function drawOverlay(ctx, width, height, status, overlay) {
  ctx.fillStyle = PALETTE.veil;
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = status === "won" ? PALETTE.green : PALETTE.orange;
  ctx.font = "bold 20px monospace";
  ctx.fillText(overlay.title, width / 2, height / 2);
  ctx.font = "12px monospace";
  ctx.fillStyle = PALETTE.ink;
  if (overlay.quote) ctx.fillText(overlay.quote, width / 2, height / 2 + 30);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(overlay.hint, width / 2, height / 2 + 55);
}

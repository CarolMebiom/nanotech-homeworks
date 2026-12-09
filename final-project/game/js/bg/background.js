// Ambient background: the nanoparticle field and data pulses drawn on
// canvas#bg behind every screen. Pure helpers are exported for tests;
// the canvas drawing is a thin layer around them.

export function wrap01(v) {
  return ((v % 1) + 1) % 1;
}

export function makeParticle(rng = Math.random) {
  return {
    x: rng(),
    y: rng(),
    r: 0.6 + rng() * 1.8,
    vx: (rng() - 0.5) * 0.00020,
    vy: (rng() - 0.5) * 0.00015,
    orange: rng() < 0.12,
  };
}

export function makePulse(rng = Math.random) {
  return { x: rng(), y: 0.1 + rng() * 0.8, v: 0.0022 + rng() * 0.0015, orange: rng() < 0.5 };
}

export function stepParticle(p) {
  return { ...p, x: wrap01(p.x + p.vx), y: wrap01(p.y + p.vy) };
}

export function respawnPulse(p, rng = Math.random) {
  return { ...p, x: -0.1, y: 0.1 + rng() * 0.8 };
}

export function stepPulse(p, rng = Math.random) {
  const x = p.x + p.v;
  return x > 1.1 ? respawnPulse(p, rng) : { ...p, x };
}

export function startBackground(canvas, { particleCount = 70, pulseCount = 3 } = {}) {
  const ctx = canvas.getContext("2d");
  let particles = Array.from({ length: particleCount }, () => makeParticle());
  let pulses = Array.from({ length: pulseCount }, () => makePulse());

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // faint grid
    ctx.strokeStyle = "rgba(28,58,92,0.35)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // nanoparticles
    particles = particles.map(stepParticle);
    for (const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.orange ? "rgba(255,138,61,0.5)" : "rgba(53,224,255,0.45)";
      ctx.fill();
    }

    // data pulses (HELIOS traffic crossing the screen)
    pulses = pulses.map((p) => stepPulse(p));
    for (const s of pulses) {
      const px = s.x * canvas.width;
      const py = s.y * canvas.height;
      const grad = ctx.createLinearGradient(px - 160, py, px, py);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, s.orange ? "rgba(255,138,61,0.35)" : "rgba(53,224,255,0.3)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px - 160, py);
      ctx.lineTo(px, py);
      ctx.stroke();
    }

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

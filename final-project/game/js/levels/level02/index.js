// Level 02 module: the combo-pool merge game, mounted by the level screen
// shell through the registry ({ start(ctx), stop() }, ctx = { container,
// complete }). Wires the pure pieces together: stages.js (config), rules.js
// (merge/goal rules), game.js (play simulation), arena.js (motion),
// render.js (canvas), hud.js (side panel) and js/physics/level02.js
// (team-owned drift, currently a zero TODO-PHYSICS stub). The simulation runs
// on a fixed 1/60 s timestep (clock.js) inside the rAF render loop, so
// per-step constants behave identically on any display refresh rate.
//
// Start blocks use Math.random like the validated prototype (a seeded ?seed=
// RNG like level 01's is a possible follow-up).

import { driftAcceleration } from "../../physics/level02.js";
import { createArena, stepBall } from "./arena.js";
import { createClock, tickClock } from "./clock.js";
import {
  BALL_R,
  SHOT_SPEED,
  clampAimAngle,
  evaluateStatus,
  randomStartBalls,
  resolvePairs,
} from "./game.js";
import { buildHud, updateHud } from "./hud.js";
import {
  drawArena,
  drawBalls,
  drawCannon,
  drawDriftVector,
  drawOverlay,
  drawParticles,
} from "./render.js";
import { createProgress } from "./rules.js";
import { OVERLAY_TEXT, STAGES, getStage } from "./stages.js";

const CANVAS_W = 510;
const CANVAS_H = 600;
const TRANSITION_MS = 1400; // pause on the sabotage overlay between stages

let active = null;

function stopActive() {
  if (!active) return;
  active.destroy();
  active = null;
}

export default {
  start(ctx) {
    stopActive(); // defensive: never two loops at once
    ctx.container.innerHTML = "";

    const root = document.createElement("div");
    root.className = "l2-game";
    const panel = document.createElement("div");
    panel.className = "l2-panel";
    const canvas = document.createElement("canvas");
    canvas.className = "l2-canvas";
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    root.appendChild(panel);
    root.appendChild(canvas);
    ctx.container.appendChild(root);

    const arena = createArena(CANVAS_W, CANVAS_H);
    const state = {
      stageIndex: 0,
      stage: getStage(0),
      balls: [],
      particles: [],
      progress: createProgress(getStage(0)),
      shotsLeft: 0,
      score: 0,
      status: "playing",
      currentType: getStage(0).types[0],
      cannonAngle: -Math.PI / 2,
      timer: null,
      raf: 0,
      clock: createClock(),
    };

    const syncHud = () => {
      updateHud(refs, state.stage, {
        progress: state.progress,
        shotsLeft: state.shotsLeft,
        score: state.score,
        currentType: state.currentType,
      });
    };

    const selectType = (type) => {
      if (!state.stage.types.includes(type)) return;
      state.currentType = type;
      syncHud();
    };

    const refs = buildHud(panel, selectType);

    const loadStage = (index) => {
      state.stageIndex = index;
      state.stage = getStage(index);
      state.balls = randomStartBalls(state.stage, arena, Math.random);
      state.particles = [];
      state.progress = createProgress(state.stage);
      state.shotsLeft = state.stage.maxShots;
      state.status = "playing";
      state.currentType = state.stage.types[0];
      ctx.complete.disabled = true;
      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = null;
      }
      syncHud();
    };

    const shoot = () => {
      if (state.status !== "playing" || state.shotsLeft <= 0) return;
      state.shotsLeft--;
      state.balls.push({
        x: arena.cannonX,
        y: arena.cannonY,
        vx: Math.cos(state.cannonAngle) * SHOT_SPEED,
        vy: Math.sin(state.cannonAngle) * SHOT_SPEED,
        type: state.currentType,
        r: BALL_R,
        locked: false,
      });
      syncHud();
    };

    const update = () => {
      if (state.status !== "playing") return; // overlays freeze the scene
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.y -= p.vy;
        p.life -= 0.015;
        p.radius += 1.5;
        if (p.life <= 0) state.particles.splice(i, 1);
      }
      // Motion + the team-owned countermeasure drift (zero while stubbed).
      state.balls = state.balls
        .map((b) => stepBall(arena, b, driftAcceleration(b.vx, b.vy, state.stage.countermeasure)))
        .filter((b) => !b.dead);
      const resolved = resolvePairs(state.stage, state.balls, state.progress);
      state.balls = resolved.balls;
      state.progress = resolved.progress;
      state.score += resolved.gained;
      for (const popup of resolved.popups) {
        state.particles.push({ ...popup, vy: 0.5, life: 1, radius: 16 });
      }
      const next = evaluateStatus(
        state.stage,
        state.status,
        state.progress,
        state.shotsLeft,
        state.stageIndex === STAGES.length - 1
      );
      if (next !== state.status) {
        state.status = next;
        if (next === "transition") {
          state.timer = setTimeout(() => loadStage(state.stageIndex + 1), TRANSITION_MS);
        } else if (next === "won") {
          ctx.complete.disabled = false; // all three stages cleared
        }
      }
      if (resolved.gained > 0 || next !== "playing") syncHud();
    };

    const draw = () => {
      const g = canvas.getContext("2d");
      if (!g) return; // jsdom has no canvas backend; pure helpers are tested
      g.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawArena(g, arena);
      drawBalls(g, state.balls, state.stage);
      drawParticles(g, state.particles);
      drawCannon(g, arena, state.cannonAngle, state.stage.colors[state.currentType]);
      const shotVx = Math.cos(state.cannonAngle) * SHOT_SPEED;
      const shotVy = Math.sin(state.cannonAngle) * SHOT_SPEED;
      drawDriftVector(g, arena, driftAcceleration(shotVx, shotVy, state.stage.countermeasure));
      if (state.status !== "playing") {
        drawOverlay(g, CANVAS_W, CANVAS_H, state.status, OVERLAY_TEXT[state.status]);
      }
    };

    // Fixed timestep (clock.js): the simulation advances in whole 1/60 s
    // steps caught up via the accumulator; rendering happens every rAF frame.
    const loop = (now) => {
      const tick = tickClock(state.clock, now);
      state.clock = tick.clock;
      for (let i = 0; i < tick.steps; i++) update();
      draw();
      state.raf = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (CANVAS_W / rect.width);
      const my = (e.clientY - rect.top) * (CANVAS_H / rect.height);
      state.cannonAngle = clampAimAngle(Math.atan2(my - arena.cannonY, mx - arena.cannonX));
    };

    const onKey = (e) => {
      if (e.key === " ") {
        e.preventDefault();
        shoot();
      } else if (e.key === "r" || e.key === "R") {
        loadStage(state.status === "won" ? 0 : state.stageIndex); // won: full replay
      } else {
        const num = Number(e.key);
        if (Number.isInteger(num) && num >= 1 && num <= state.stage.types.length) {
          selectType(state.stage.types[num - 1]);
        }
      }
    };

    loadStage(0);
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mousedown", shoot);
    window.addEventListener("keydown", onKey);
    state.raf = requestAnimationFrame(loop);

    active = {
      destroy() {
        cancelAnimationFrame(state.raf);
        if (state.timer) clearTimeout(state.timer);
        canvas.removeEventListener("mousemove", onMove);
        canvas.removeEventListener("mousedown", shoot);
        window.removeEventListener("keydown", onKey);
        ctx.container.innerHTML = "";
      },
    };
  },
  stop: stopActive,
};

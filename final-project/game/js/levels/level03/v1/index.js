// Level 03 v1 (Thermal Lockout) playable core: mounts the control panel and
// wires the current slider + ENGAGE button to the pure rules (rules.js) and
// the team-owned physics (js/physics/level03.js — stub until L3-04, mocked in
// tests). The slider previews the steady state at the set current; ENGAGE
// commits it and the rules map the outcome onto the win window. The canvas
// cross-section (render.js) redraws on every state change; panel styling
// arrives in L3-03b. Interface: { start(ctx), stop() }, ctx = { container,
// complete }.
import { getThresholds, steadyState } from "../../../physics/level03.js";
import { CANVAS_TEXT, SLIDER } from "./config.js";
import { buildHud, updateHud } from "./hud.js";
import { drawScene } from "./render.js";
import { evaluateOutcome, nextStatus } from "./rules.js";

const CANVAS_W = 510;
const CANVAS_H = 340;

let active = null;

function stopActive() {
  if (active) {
    active.destroy();
    active = null;
  }
}

export default {
  start(ctx) {
    stopActive(); // defensive: never two cores mounted at once
    ctx.container.innerHTML = "";
    const root = document.createElement("div");
    root.className = "l3-game";
    const panel = document.createElement("div");
    panel.className = "l3-panel";
    root.appendChild(panel);
    const canvas = document.createElement("canvas");
    canvas.className = "l3-canvas";
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    root.appendChild(canvas);
    ctx.container.appendChild(root);

    const state = {
      current: SLIDER.start,
      steady: steadyState(SLIDER.start),
      status: "dialing",
      outcome: null,
    };

    const draw = () => {
      // HiDPI: size the backing store by devicePixelRatio so the canvas stays
      // crisp on retina displays; drawing stays in logical CANVAS_W×H units.
      const dpr = window.devicePixelRatio || 1;
      const bw = Math.round(CANVAS_W * dpr);
      const bh = Math.round(CANVAS_H * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw; // resizing clears the bitmap; we redraw fully below
        canvas.height = bh;
      }
      const g = canvas.getContext("2d");
      if (!g) return; // jsdom has no canvas backend; pure helpers are tested
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(g, CANVAS_W, CANVAS_H, {
        steady: state.steady,
        thresholds: getThresholds(),
        labels: CANVAS_TEXT,
      });
    };

    const sync = () => {
      updateHud(refs, { ...state, thresholds: getThresholds() });
      draw();
    };

    const reset = () => {
      state.current = SLIDER.start;
      state.steady = steadyState(state.current);
      state.status = "dialing";
      state.outcome = null;
      ctx.complete.disabled = true;
      refs.slider.value = String(SLIDER.start);
      sync();
    };

    const refs = buildHud(panel, {
      onCurrent(I) {
        if (state.status !== "dialing") return;
        state.current = I;
        state.steady = steadyState(I);
        state.outcome = null; // re-dialing dismisses the previous outcome banner
        sync();
      },
      onEngage() {
        if (state.status !== "dialing") return;
        const steady = steadyState(state.current); // recompute at commit
        const outcome = evaluateOutcome({ I: state.current, steady }, getThresholds());
        state.steady = steady;
        state.outcome = outcome;
        state.status = nextStatus(state.status, outcome);
        if (state.status === "won") ctx.complete.disabled = false;
        sync();
      },
    });

    const onKey = (e) => {
      if (e.key === "r" || e.key === "R") reset();
    };
    window.addEventListener("keydown", onKey);
    ctx.complete.disabled = true;
    sync();

    active = {
      destroy() {
        window.removeEventListener("keydown", onKey);
        ctx.container.innerHTML = "";
      },
    };
  },
  stop: stopActive,
};

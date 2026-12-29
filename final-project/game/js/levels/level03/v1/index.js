// Level 03 v1 (Thermal Lockout) playable core: mounts the control panel and
// wires the current slider + ENGAGE button to the pure rules (rules.js) and
// the team-owned physics (js/physics/level03.js — stub until L3-04, mocked in
// tests). The slider previews the steady state at the set current; ENGAGE
// commits it and the rules map the outcome onto the win window. No canvas
// yet — the renderer arrives in L3-03. Interface: { start(ctx), stop() },
// ctx = { container, complete }.
import { getThresholds, steadyState } from "../../../physics/level03.js";
import { SLIDER } from "./config.js";
import { buildHud, updateHud } from "./hud.js";
import { evaluateOutcome, nextStatus } from "./rules.js";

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
    ctx.container.appendChild(root);

    const state = {
      current: SLIDER.start,
      steady: steadyState(SLIDER.start),
      status: "dialing",
      outcome: null,
    };

    const sync = () => updateHud(refs, { ...state, thresholds: getThresholds() });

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

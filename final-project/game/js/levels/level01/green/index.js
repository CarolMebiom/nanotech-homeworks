// Green panel module: mounts one Bragg-mirror panel into a root element.
// Every mount creates its own state, PRNG stream, and DOM. Standalone mounts
// are independent; the page container can supply optional callbacks that
// coordinate the shared layer budget without sharing panel state objects.
import { mulberry32, deriveSessionSeed } from "../rng.js";
import { applyParams, randomInitialState } from "./logic.js";
import {
  applyStateToControls,
  buildPanelDom,
  readControls,
  snapD1ToWindow,
  updateHud,
  wireControls,
} from "./hud.js";
import { drawPanel } from "./render.js";
import { panelStatus } from "./win.js";

// options = { seed?, onStateChange?, onSolvedChange?, canAcceptState?, randomOptions? }.
// `seed` seeds this panel's own PRNG
// stream (the container derives one per panel from the session seed); when
// omitted, a fresh random seed is derived so standalone mounts still start
// randomized. The starting controls are randomized (shared level rule) and
// re-rolled until the start is not solved; RE-ROLL START draws the next
// start from the same stream (deterministic for a fixed seed).
export function mountPanel(root, options = {}) {
  const refs = buildPanelDom(root);
  const rng = mulberry32(options.seed ?? deriveSessionSeed());
  const drawInitialState = () => randomInitialState(rng, options.randomOptions?.() ?? {});
  let state = drawInitialState();
  applyStateToControls(refs, state);

  const refresh = () => {
    const status = updateHud(refs, state);
    const ctx = refs.canvas.getContext("2d");
    if (ctx) drawPanel(ctx, refs.canvas.width, refs.canvas.height, state, status);
    if (options.onStateChange) options.onStateChange({ ...state }, status);
    if (options.onSolvedChange) options.onSolvedChange(status.solved, { ...state }, status);
  };

  const onChange = () => {
    snapD1ToWindow(refs); // hard clamp: the thumb cannot rest outside the CAL window
    const next = applyParams(state, readControls(refs)); // rejects invalid injection
    if (next === state || (options.canAcceptState && !options.canAcceptState(next, state))) {
      // Revert both local validation failures and shared-budget rejections so
      // the controls never display a state that was not accepted.
      applyStateToControls(refs, state);
    } else {
      state = next;
    }
    refresh();
  };

  const onReroll = () => {
    state = drawInitialState(); // next start from the same stream, never solved
    applyStateToControls(refs, state);
    refresh();
  };

  wireControls(refs, onChange);
  refs.reroll.addEventListener("click", onReroll);
  refresh();

  return {
    destroy() {
      root.innerHTML = "";
    },
    getState() {
      return { ...state };
    },
    isSolved() {
      return panelStatus(state).solved;
    },
    reroll: onReroll,
  };
}

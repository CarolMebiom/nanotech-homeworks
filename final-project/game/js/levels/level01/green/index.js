// Green panel module: mounts one fully independent Bragg-mirror panel into a
// root element. Every mount creates its own state, its own PRNG stream, and
// its own DOM — panels never share mutable state, so solving or tweaking one
// panel cannot affect another. The page container (../index.js) mounts the
// panels side by side and gives each its own seed.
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

// options = { seed?, onSolvedChange? }. `seed` seeds this panel's own PRNG
// stream (the container derives one per panel from the session seed); when
// omitted, a fresh random seed is derived so standalone mounts still start
// randomized. The starting controls are randomized (shared level rule) and
// re-rolled until the start is not solved; RE-ROLL START draws the next
// start from the same stream (deterministic for a fixed seed).
export function mountPanel(root, options = {}) {
  const refs = buildPanelDom(root);
  const rng = mulberry32(options.seed ?? deriveSessionSeed());
  let state = randomInitialState(rng);
  applyStateToControls(refs, state);

  const refresh = () => {
    const status = updateHud(refs, state);
    const ctx = refs.canvas.getContext("2d");
    if (ctx) drawPanel(ctx, refs.canvas.width, refs.canvas.height, state, status);
    if (options.onSolvedChange) options.onSolvedChange(status.solved);
  };

  const onChange = () => {
    snapD1ToWindow(refs); // hard clamp: the thumb cannot rest outside the CAL window
    state = applyParams(state, readControls(refs)); // rejects invalid injection
    refresh();
  };

  const onReroll = () => {
    state = randomInitialState(rng); // next start from the same stream, never solved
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

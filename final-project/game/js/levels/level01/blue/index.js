// Blue panel module: mounts one fully independent Bragg-mirror panel into a
// root element. Every mount creates its own state and its own DOM — panels
// never share mutable state, so solving or tweaking one panel cannot affect
// another. The page container (../index.js) mounts the panels side by side.
import { applyParams, createState } from "./logic.js";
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

export function mountPanel(root, hooks = {}) {
  const refs = buildPanelDom(root);
  let state = createState();
  applyStateToControls(refs, state);

  const refresh = () => {
    const status = updateHud(refs, state);
    const ctx = refs.canvas.getContext("2d");
    if (ctx) drawPanel(ctx, refs.canvas.width, refs.canvas.height, state, status);
    if (hooks.onSolvedChange) hooks.onSolvedChange(status.solved);
  };

  const onChange = () => {
    snapD1ToWindow(refs); // hard clamp: the thumb cannot rest outside the CAL window
    state = applyParams(state, readControls(refs)); // rejects invalid injection
    refresh();
  };

  wireControls(refs, onChange);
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
  };
}

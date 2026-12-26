// Level 01 module: the registry-facing { start(ctx), stop() } interface.
import { startRender } from "./render.js";
import { createState } from "./logic.js";
import { populateMaterials, readParams, updateHud, wireControls } from "./hud.js";

let stopRender = null;

export default {
  start(ctx) {
    populateMaterials(ctx.hud.material);
    let state = createState();
    const refresh = () => {
      state = updateHud(ctx.hud, state, readParams(ctx.hud)).state;
    };
    wireControls(ctx.hud, refresh);
    refresh();
    // Canvas visuals are reworked in a follow-up PR; the old renderer keeps
    // animating off the d1 slider (ctx.hud.slider) in the meantime.
    stopRender = startRender(ctx.canvas, ctx.hud);
  },
  stop() {
    if (stopRender) stopRender();
    stopRender = null;
  },
};

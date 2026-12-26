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
    stopRender = startRender(ctx.canvas, ctx.hud, readParams, () => state);
  },
  stop() {
    if (stopRender) stopRender();
    stopRender = null;
  },
};

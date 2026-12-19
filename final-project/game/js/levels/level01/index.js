// Level 01 module: the registry-facing { start(ctx), stop() } interface.
import { startRender } from "./render.js";
import { updateHud, wireHud } from "./hud.js";

let stopRender = null;

export default {
  start(ctx) {
    stopRender = startRender(ctx.canvas, ctx.hud);
    const refresh = (d) => updateHud(ctx.hud, d);
    refresh(Number(ctx.hud.slider.value));
    wireHud(ctx.hud, refresh);
  },
  stop() {
    if (stopRender) stopRender();
    stopRender = null;
  },
};

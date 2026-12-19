// Level 01 module: the registry-facing { start(ctx), stop() } interface.
import { startRender } from "./render.js";

let stopRender = null;

export default {
  start(ctx) {
    stopRender = startRender(ctx.canvas, ctx.hud);
  },
  stop() {
    if (stopRender) stopRender();
    stopRender = null;
  },
};

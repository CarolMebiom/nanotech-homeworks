// Level 03 container: dispatches the explicitly selected 03A/03B final path.
// Registry-facing interface: { start(ctx), stop() }, where ctx contains
// { container, complete, variant }. The implementation folders retain their
// original v1/v2 names; players only ever see the canonical 03A/03B ids.
import { DEFAULT_VARIANT, parseVariant } from "./variants.js";
import v1 from "./v1/index.js";
import v2 from "./v2/index.js";

// 03A is the GaN Thermal Lockout core; 03B is the Memristor Core Override.
const VARIANTS = { "03A": v1, "03B": v2 };

let active = null;
let mountedCtx = null;

function stopActive() {
  if (active) {
    active.stop();
    active = null;
  }
  if (mountedCtx) {
    mountedCtx.container.innerHTML = "";
    mountedCtx = null;
  }
}

function showPlaceholder(ctx, variant) {
  const note = document.createElement("div");
  note.className = "under-construction";
  note.textContent = "LEVEL " + variant + " — MODULE NOT YET IMPLEMENTED";
  ctx.container.appendChild(note);
  ctx.complete.disabled = true;
}

export default {
  // `variant` and `variants` are injectable so tests can drive dispatch
  // without a browser flow or real level modules.
  start(ctx, variant = ctx.variant ?? DEFAULT_VARIANT, variants = VARIANTS) {
    stopActive(); // defensive: never two final paths mounted at once
    mountedCtx = ctx;
    ctx.container.innerHTML = "";
    const selected = parseVariant(variant);
    const mod = variants[selected] ?? null;
    if (mod) {
      active = mod;
      mod.start(ctx);
    } else {
      showPlaceholder(ctx, selected);
    }
  },
  stop: stopActive,
};

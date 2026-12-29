// Level 03 container: mission 03 has two planned versions, selected with the
// ?level3=v1|v2 flag (versions.js). The container dispatches to the selected
// version module; a version without a module yet shows a placeholder panel.
// Registry-facing interface: { start(ctx), stop() }, ctx = { container,
// complete } — the same contract as every level module.
import { parseVersion } from "./versions.js";
import v1 from "./v1/index.js";

// Version modules plug in here as they are built: v1 is the playable Thermal
// Lockout core (L3-02); the team's second version plugs v2 later. null =
// placeholder.
const VERSIONS = { v1, v2: null };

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

function showPlaceholder(ctx, version) {
  const note = document.createElement("div");
  note.className = "under-construction";
  note.textContent =
    "LEVEL 03 // VERSION " + version.toUpperCase() + " — MODULE NOT YET IMPLEMENTED";
  ctx.container.appendChild(note);
  ctx.complete.disabled = true;
}

export default {
  // `search` and `versions` are injectable so tests can drive the dispatch
  // without a browser URL or real version modules.
  start(ctx, search = window.location.search, versions = VERSIONS) {
    stopActive(); // defensive: never two versions mounted at once
    mountedCtx = ctx;
    ctx.container.innerHTML = "";
    const version = parseVersion(search);
    const mod = versions[version] ?? null;
    if (mod) {
      active = mod;
      mod.start(ctx);
    } else {
      showPlaceholder(ctx, version);
    }
  },
  stop: stopActive,
};

// Level 01 page container: a single page holding the independent Bragg-mirror
// panels side by side (they stack responsively when narrow — see
// styles/screens.css). Registry-facing { start(ctx), stop() } interface with
// ctx = { container, complete }.
//
// Panels are fully independent: no stage progression, no shared mutable
// state, no locking. The container only aggregates their solved flags to
// drive the COMPLETE MISSION button; it never reaches into a panel.
import { mountPanel as mountBlue } from "./blue/index.js";

// Panel registry for this page. The green and red panels join this list in
// follow-up PRs by mirroring js/levels/level01/blue/.
const PANEL_MOUNTS = [mountBlue];

// Pure: COMPLETE MISSION unlocks when every mounted panel is solved.
export function allPanelsSolved(flags) {
  return flags.length > 0 && flags.every(Boolean);
}

let active = null;

export default {
  start(ctx) {
    ctx.container.innerHTML = "";
    ctx.complete.disabled = true;
    const flags = PANEL_MOUNTS.map(() => false);
    const handles = PANEL_MOUNTS.map((mount, i) => {
      const slot = document.createElement("div");
      slot.className = "panel-slot";
      ctx.container.appendChild(slot);
      return mount(slot, {
        onSolvedChange(solved) {
          flags[i] = solved;
          ctx.complete.disabled = !allPanelsSolved(flags);
        },
      });
    });
    active = { handles, container: ctx.container };
  },
  stop() {
    if (!active) return;
    for (const handle of active.handles) handle.destroy();
    active.container.innerHTML = "";
    active = null;
  },
};

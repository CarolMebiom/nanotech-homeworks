// Codex screen: renders one entry per mission from the content config.
// The engine never hardcodes story text; it reads MISSIONS.
import { MISSIONS } from "../content/missions.js";
import { registerOnEnter } from "../core/scenes.js";

export function renderCodex(listEl, missions = MISSIONS) {
  listEl.innerHTML = "";
  missions.forEach((m, i) => {
    const entry = document.createElement("div");
    entry.className = "codex-entry";
    const h3 = document.createElement("h3");
    h3.textContent = `MISSION 0${i + 1}: ${m.phenomenon}`;
    const p = document.createElement("p");
    p.textContent = m.objective;
    entry.append(h3, p);
    listEl.appendChild(entry);
  });
}

registerOnEnter("codex", () => {
  renderCodex(document.getElementById("codex-list"));
});

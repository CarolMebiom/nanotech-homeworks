// Codex screen: renders one entry per playable level from the content config.
// The engine never hardcodes story text; it reads MISSIONS.
import { MISSIONS, missionLabel, playableLevels } from "../content/missions.js";
import { registerOnEnter } from "../core/scenes.js";

export function renderCodex(listEl, missions = MISSIONS) {
  listEl.innerHTML = "";
  const levels = playableLevels(missions);
  levels.forEach((m) => {
    const entry = document.createElement("div");
    entry.className = "codex-entry";
    const h3 = document.createElement("h3");
    h3.textContent = `MISSION ${missionLabel(m, m.missionIndex)}: ${m.phenomenon}`;
    const p = document.createElement("p");
    p.textContent = m.objective;
    entry.append(h3, p);
    listEl.appendChild(entry);
  });
}

registerOnEnter("codex", () => {
  renderCodex(document.getElementById("codex-list"));
});

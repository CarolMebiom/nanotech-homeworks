// Mission select: renders one card per playable level from the content config.
// Locked cards ignore clicks; unlocked cards open the briefing. 03A and 03B
// share node 03's unlock but keep independent completion status.
import { MISSIONS, missionLabel, playableLevels } from "../content/missions.js";
import { registerOnEnter, showScene } from "../core/scenes.js";
import { getProgress, missionStatus } from "../core/state.js";
import { openBriefing } from "./briefing.js";

export function renderMissions(wrap, missions, progress, onOpen) {
  wrap.innerHTML = "";
  const levels = playableLevels(missions);
  levels.forEach((m) => {
    const i = m.missionIndex;
    const st = missionStatus(progress, i, m.variant);
    const locked = st.cls === "purple";
    const card = document.createElement("div");
    card.className = "card" + (locked ? " locked" : "");

    const tag = document.createElement("span");
    tag.className = "tag cyan";
    tag.textContent = `MISSION ${missionLabel(m, i)}`;
    const h3 = document.createElement("h3");
    h3.textContent = m.codename;
    const phen = document.createElement("div");
    phen.className = "phen";
    phen.textContent = m.phenomenon;
    const status = document.createElement("div");
    status.className = "status";
    status.textContent = st.label + (st.label === "READY" ? " ▸" : "");
    status.style.color = `var(--${st.cls})`;

    card.append(tag, h3, phen, status);
    card.addEventListener("click", () => {
      if (locked) return; // locked card: do nothing
      onOpen(i, m.variant);
    });
    wrap.appendChild(card);
  });
  return levels.length;
}

export function wireMissions() {
  document.getElementById("btn-back-hub").addEventListener("click", () => showScene("hub"));
}

registerOnEnter("missions", () => {
  const progress = getProgress();
  renderMissions(document.getElementById("mission-cards"), MISSIONS, progress, openBriefing);
  document.getElementById("missions-status").textContent =
    `${progress.unlocked}/${MISSIONS.length} NODES UNLOCKED`;
});

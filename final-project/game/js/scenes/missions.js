// Mission select: renders one card per mission from the content config.
// Locked cards ignore clicks; unlocked cards open the briefing.
import { MISSIONS } from "../content/missions.js";
import { registerOnEnter, showScene } from "../core/scenes.js";
import { getProgress, missionStatus } from "../core/state.js";
import { openBriefing } from "./briefing.js";

export function renderMissions(wrap, missions, progress, onOpen) {
  wrap.innerHTML = "";
  missions.forEach((m, i) => {
    const st = missionStatus(progress, i);
    const locked = st.cls === "purple";
    const card = document.createElement("div");
    card.className = "card" + (locked ? " locked" : "");

    const tag = document.createElement("span");
    tag.className = "tag cyan";
    tag.textContent = `MISSION 0${i + 1}`;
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
      onOpen(i);
    });
    wrap.appendChild(card);
  });
  return wrap.querySelectorAll(".card").length;
}

export function wireMissions() {
  document.getElementById("btn-back-hub").addEventListener("click", () => showScene("hub"));
}

registerOnEnter("missions", () => {
  const progress = getProgress();
  renderMissions(document.getElementById("mission-cards"), MISSIONS, progress, openBriefing);
  document.getElementById("missions-status").textContent =
    `${progress.unlocked}/${MISSIONS.length} UNLOCKED`;
});

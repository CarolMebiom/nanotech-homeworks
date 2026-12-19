// Briefing screen: fills the window from the mission config.
import { MISSIONS } from "../content/missions.js";
import { showScene } from "../core/scenes.js";

let currentMission = 0;
export function getCurrentMission() {
  return currentMission;
}

export function fillBriefing(i, missions = MISSIONS) {
  const m = missions[i];
  document.getElementById("brief-header").textContent = "BRIEFING // " + m.codename;
  document.getElementById("brief-num").textContent = "0" + (i + 1);
  document.getElementById("brief-tag").textContent = m.phenomenon;
  document.getElementById("brief-title").textContent = m.title;
  document.getElementById("brief-text").textContent = m.brief;
  document.getElementById("brief-objective").textContent = "OBJECTIVE: " + m.objective;
}

export function openBriefing(i) {
  currentMission = i;
  fillBriefing(i);
  showScene("briefing");
}

export function wireBriefing() {
  document.getElementById("btn-brief-back").addEventListener("click", () => showScene("missions"));
}

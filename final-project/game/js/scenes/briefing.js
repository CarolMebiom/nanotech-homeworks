// Briefing screen: fills the window from the mission config.
import { MISSIONS, missionLabel, missionVariant } from "../content/missions.js";
import { showScene } from "../core/scenes.js";

let currentMission = 0;
let currentVariant = null;

export function getCurrentMission() {
  return currentMission;
}

export function getCurrentVariant() {
  return currentVariant;
}

export function fillBriefing(i, missions = MISSIONS, variant = null) {
  const m = missionVariant(missions[i], variant);
  document.getElementById("brief-header").textContent = "BRIEFING // " + m.codename;
  document.getElementById("brief-num").textContent = missionLabel(m, i);
  document.getElementById("brief-tag").textContent = m.phenomenon;
  document.getElementById("brief-title").textContent = m.title;
  document.getElementById("brief-text").textContent = m.brief;
  document.getElementById("brief-objective").textContent = "OBJECTIVE: " + m.objective;
}

export function openBriefing(i, variant = null) {
  const selected = missionVariant(MISSIONS[i], variant);
  currentMission = i;
  currentVariant = selected.variant ?? null;
  fillBriefing(i, MISSIONS, currentVariant);
  showScene("briefing");
}

export function wireBriefing() {
  document.getElementById("btn-brief-back").addEventListener("click", () => showScene("missions"));
}

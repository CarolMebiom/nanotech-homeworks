// Level screen shell: switches between play mode (a registered level
// module drives the canvas/HUD) and empty mode ("sector encrypted").
import { showScene } from "../core/scenes.js";
import { MISSIONS } from "../content/missions.js";
import { getLevel, levelMode } from "../levels/registry.js";
import { getCurrentMission } from "./briefing.js";

let activeLevel = null;

export function openLevel(missionIndex) {
  const mode = levelMode(missionIndex);
  document.getElementById("level-header").textContent =
    "MISSION 0" + (missionIndex + 1) + " // " + MISSIONS[missionIndex].codename;
  document.getElementById("level-play").style.display = mode === "play" ? "block" : "none";
  document.getElementById("level-empty").style.display = mode === "empty" ? "block" : "none";
  showScene("level");
  if (mode === "play") {
    activeLevel = getLevel(missionIndex);
    activeLevel.start({
      canvas: document.getElementById("game-canvas"),
      hud: {
        objective: document.getElementById("hud-objective"),
        readout: document.getElementById("hud-readout"),
        t0: document.getElementById("hud-t0"),
        slider: document.getElementById("slider-d"),
        complete: document.getElementById("btn-complete"),
      },
    });
  } else {
    stopActiveLevel();
  }
}

export function stopActiveLevel() {
  if (activeLevel) {
    activeLevel.stop();
    activeLevel = null;
  }
}

export function wireLevel() {
  document
    .getElementById("btn-launch")
    .addEventListener("click", () => openLevel(getCurrentMission()));
  document.getElementById("btn-abort").addEventListener("click", () => {
    stopActiveLevel();
    showScene("briefing");
  });
  document.getElementById("btn-empty-back").addEventListener("click", () => showScene("briefing"));
}

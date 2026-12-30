// Level screen shell: switches between play mode (a registered level
// module drives the canvas/HUD) and empty mode ("sector encrypted").
import { showScene } from "../core/scenes.js";
import { completeMission } from "../core/state.js";
import { CUTSCENES } from "../content/cutscenes.js";
import { MISSIONS, missionLabel, missionVariant } from "../content/missions.js";
import { getLevel, levelMode } from "../levels/registry.js";
import { getCurrentMission, getCurrentVariant } from "./briefing.js";
import { playCutscene } from "./cutscene.js";

let activeLevel = null;

// Pure: which epilogue cutscene follows the selected mission/variant.
export function epilogueKey(missionIndex, variant = null, missions = MISSIONS) {
  const mission = missionVariant(missions[missionIndex], variant);
  return mission.epilogue ?? "after" + missionIndex;
}

// Pure: either final branch leads to its unlocked ending; earlier missions
// return to the hub to decrypt the next node.
export function epilogueDestination(missionIndex, variant = null, missions = MISSIONS) {
  return missionVariant(missions[missionIndex], variant).ending ? "ending" : "hub";
}

// COMPLETE MISSION flow: stop the running level, record shared node progress
// and the selected variant/ending, then play this branch's epilogue.
export function finishMission() {
  const i = getCurrentMission();
  const variant = getCurrentVariant();
  const mission = missionVariant(MISSIONS[i], variant);
  stopActiveLevel();
  completeMission(i, { variant: mission.variant ?? null, ending: mission.ending ?? null });
  playCutscene(
    CUTSCENES[epilogueKey(i, variant)],
    `EPILOGUE // MISSION ${missionLabel(mission, i)} // ${mission.codename}`,
    () => showScene(epilogueDestination(i, variant))
  );
}

export function openLevel(missionIndex, variant = null) {
  stopActiveLevel();
  const mode = levelMode(missionIndex);
  const mission = missionVariant(MISSIONS[missionIndex], variant);
  document.getElementById("level-header").textContent =
    "MISSION " + missionLabel(mission, missionIndex) + " // " + mission.codename;
  document.getElementById("level-play").style.display = mode === "play" ? "block" : "none";
  document.getElementById("level-empty").style.display = mode === "empty" ? "block" : "none";
  document.getElementById("btn-complete").disabled = true;
  showScene("level");
  if (mode === "play") {
    activeLevel = getLevel(missionIndex);
    // The level module builds its own DOM inside the container; the engine
    // provides the mount point, COMPLETE button, and optional 03A/03B variant.
    activeLevel.start({
      container: document.getElementById("level-panels"),
      complete: document.getElementById("btn-complete"),
      variant: mission.variant ?? null,
    });
  }
}

export function stopActiveLevel() {
  if (activeLevel) {
    activeLevel.stop();
    activeLevel = null;
  }
}

export function wireLevel() {
  document.getElementById("btn-launch").addEventListener("click", () => {
    openLevel(getCurrentMission(), getCurrentVariant());
  });
  document.getElementById("btn-abort").addEventListener("click", () => {
    stopActiveLevel();
    showScene("briefing");
  });
  document.getElementById("btn-empty-back").addEventListener("click", () => showScene("briefing"));
  document.getElementById("btn-complete").addEventListener("click", finishMission);
}

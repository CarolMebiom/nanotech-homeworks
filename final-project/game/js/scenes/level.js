// Level screen shell: switches between play mode (a registered level
// module drives the canvas/HUD) and empty mode ("sector encrypted").
import { showScene } from "../core/scenes.js";
import { completeMission } from "../core/state.js";
import { CUTSCENES } from "../content/cutscenes.js";
import { MISSIONS } from "../content/missions.js";
import { getLevel, levelMode } from "../levels/registry.js";
import { getCurrentMission } from "./briefing.js";
import { playCutscene } from "./cutscene.js";

let activeLevel = null;

// Pure: which epilogue cutscene follows mission i ("after0", "after1", ...).
export function epilogueKey(missionIndex) {
  return "after" + missionIndex;
}

// Pure: where the epilogue leads. The final mission gets a dedicated ending
// panel; earlier missions return to the hub to decrypt the next one.
export function epilogueDestination(missionIndex, missionCount = MISSIONS.length) {
  return missionIndex === missionCount - 1 ? "ending" : "hub";
}

// COMPLETE MISSION flow: stop the running level, record progress, play the
// mission's epilogue cutscene, then land on its destination screen.
export function finishMission() {
  const i = getCurrentMission();
  stopActiveLevel();
  completeMission(i);
  playCutscene(
    CUTSCENES[epilogueKey(i)],
    `EPILOGUE // MISSION 0${i + 1} // ${MISSIONS[i].codename}`,
    () => showScene(epilogueDestination(i))
  );
}

export function openLevel(missionIndex) {
  const mode = levelMode(missionIndex);
  document.getElementById("level-header").textContent =
    "MISSION 0" + (missionIndex + 1) + " // " + MISSIONS[missionIndex].codename;
  document.getElementById("level-play").style.display = mode === "play" ? "block" : "none";
  document.getElementById("level-empty").style.display = mode === "empty" ? "block" : "none";
  document.getElementById("btn-complete").disabled = true;
  showScene("level");
  if (mode === "play") {
    activeLevel = getLevel(missionIndex);
    // The level module builds its own DOM inside the container; the engine
    // only provides the mount point and the COMPLETE MISSION button.
    activeLevel.start({
      container: document.getElementById("level-panels"),
      complete: document.getElementById("btn-complete"),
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
  document.getElementById("btn-complete").addEventListener("click", finishMission);
}

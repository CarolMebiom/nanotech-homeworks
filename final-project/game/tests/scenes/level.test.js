import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  epilogueDestination,
  epilogueKey,
  finishMission,
  openLevel,
  stopActiveLevel,
  wireLevel,
} from "../../js/scenes/level.js";
import { openBriefing } from "../../js/scenes/briefing.js";
import { advance } from "../../js/scenes/cutscene.js";
import { getProgress, isUnlocked, resetProgress } from "../../js/core/state.js";
import { LEVELS } from "../../js/levels/registry.js";

function setupDom() {
  document.body.innerHTML = `
    <div class="screen" id="screen-level"></div>
    <span id="level-header"></span>
    <div id="level-play" style="display: none">
      <div id="level-panels"></div>
      <button id="btn-complete"></button>
    </div>
    <div id="level-empty" style="display: none"></div>
  `;
}

describe("openLevel", () => {
  beforeEach(() => {
    setupDom();
    LEVELS[0] = null;
    LEVELS[1] = null;
    LEVELS[2] = null;
    stopActiveLevel();
  });

  it("shows the encrypted placeholder when the mission has no level", () => {
    openLevel(1);
    expect(document.getElementById("level-empty").style.display).toBe("block");
    expect(document.getElementById("level-play").style.display).toBe("none");
    expect(document.getElementById("level-header").textContent).toContain("FOUNDRY RAID");
    expect(document.getElementById("screen-level").classList.contains("active")).toBe(true);
  });

  it("shows play mode and starts the level module when registered", () => {
    const start = vi.fn();
    const stop = vi.fn();
    LEVELS[0] = { start, stop };
    openLevel(0);
    expect(document.getElementById("level-play").style.display).toBe("block");
    expect(document.getElementById("level-empty").style.display).toBe("none");
    expect(start).toHaveBeenCalledTimes(1);
    const ctx = start.mock.calls[0][0];
    expect(ctx.container.id).toBe("level-panels");
    expect(ctx.complete.id).toBe("btn-complete");
    stopActiveLevel();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("switching from play back to empty stops the active level", () => {
    const stop = vi.fn();
    LEVELS[0] = { start: vi.fn(), stop };
    openLevel(0);
    openLevel(1); // no level registered for mission 2
    expect(stop).toHaveBeenCalledTimes(1);
    expect(document.getElementById("level-empty").style.display).toBe("block");
  });
});

describe("epilogueKey (pure epilogue selection)", () => {
  it("maps each mission to its after<N> cutscene", () => {
    expect(epilogueKey(0)).toBe("after0");
    expect(epilogueKey(1)).toBe("after1");
    expect(epilogueKey(2)).toBe("after2");
  });
});

describe("epilogueDestination (pure post-epilogue routing)", () => {
  it("returns earlier missions to the hub and the final mission to the ending", () => {
    expect(epilogueDestination(0, 3)).toBe("hub");
    expect(epilogueDestination(1, 3)).toBe("hub");
    expect(epilogueDestination(2, 3)).toBe("ending");
  });
});

describe("finishMission (COMPLETE MISSION flow)", () => {
  function setupFlowDom() {
    document.body.innerHTML = `
      <div class="screen" id="screen-level"></div>
      <div class="screen" id="screen-briefing"></div>
      <div class="screen" id="screen-cutscene"></div>
      <div class="screen" id="screen-ending"></div>
      <div class="screen" id="screen-hub"></div>
      <span id="level-header"></span>
      <div id="level-play" style="display: none">
        <div id="level-panels"></div>
        <button id="btn-complete"></button>
      </div>
      <div id="level-empty" style="display: none"></div>
      <button id="btn-launch"></button><button id="btn-abort"></button><button id="btn-empty-back"></button>
      <span id="brief-header"></span><span id="brief-num"></span><span id="brief-tag"></span>
      <span id="brief-title"></span><span id="brief-text"></span><span id="brief-objective"></span>
      <span id="cut-header"></span><div id="cut-text"></div>
    `;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    resetProgress();
    setupFlowDom();
    LEVELS[0] = null;
    LEVELS[1] = null;
    LEVELS[2] = null;
    stopActiveLevel();
    wireLevel();
    openBriefing(0);
  });

  it("clicking COMPLETE records progress, unlocks the next mission, and plays the epilogue", () => {
    document.getElementById("btn-complete").click();
    expect(getProgress().completed[0]).toBe(true);
    expect(isUnlocked(1)).toBe(true);
    expect(isUnlocked(2)).toBe(false);
    expect(document.getElementById("screen-cutscene").classList.contains("active")).toBe(true);
    expect(document.getElementById("cut-header").textContent).toBe(
      "EPILOGUE // MISSION 01 // BLIND OPTIC"
    );
    // the epilogue content is the after0 cutscene (first line revealed on advance)
    advance();
    expect(document.getElementById("cut-text").textContent).toContain("sensor feed collapses");
    vi.useRealTimers();
  });

  it("finishing the epilogue cutscene returns to the hub", () => {
    finishMission();
    for (let i = 0; i < 20; i++) advance(); // click through every line
    expect(document.getElementById("screen-hub").classList.contains("active")).toBe(true);
    vi.useRealTimers();
  });

  it("completing the last mission keeps the unlock count capped", () => {
    openBriefing(2);
    finishMission();
    expect(getProgress().completed[2]).toBe(true);
    expect(getProgress().unlocked).toBe(3);
    expect(document.getElementById("cut-header").textContent).toContain("MISSION 03");
    vi.useRealTimers();
  });

  it("finishing the final epilogue opens the ending panel instead of the hub", () => {
    openBriefing(2);
    finishMission();
    for (let i = 0; i < 20; i++) advance(); // click through every line
    expect(document.getElementById("screen-ending").classList.contains("active")).toBe(true);
    expect(document.getElementById("screen-hub").classList.contains("active")).toBe(false);
    vi.useRealTimers();
  });
});

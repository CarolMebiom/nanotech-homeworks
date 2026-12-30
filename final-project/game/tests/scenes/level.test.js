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
import "../../js/scenes/ending.js";
import { ENDINGS } from "../../js/content/ending.js";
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

  it("passes 03B and its canonical header to the shared final container", () => {
    const start = vi.fn();
    LEVELS[2] = { start, stop: vi.fn() };
    openLevel(2, "03B");
    expect(document.getElementById("level-header").textContent).toBe("MISSION 03B // CORE ERASE");
    expect(start.mock.calls[0][0].variant).toBe("03B");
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
  it("maps regular missions and each final variant to its own cutscene", () => {
    expect(epilogueKey(0)).toBe("after0");
    expect(epilogueKey(1)).toBe("after1");
    expect(epilogueKey(2, "03A")).toBe("after2A");
    expect(epilogueKey(2, "03B")).toBe("after2B");
  });
});

describe("epilogueDestination (pure post-epilogue routing)", () => {
  it("returns regular missions to the hub and either final path to an ending", () => {
    expect(epilogueDestination(0)).toBe("hub");
    expect(epilogueDestination(1)).toBe("hub");
    expect(epilogueDestination(2, "03A")).toBe("ending");
    expect(epilogueDestination(2, "03B")).toBe("ending");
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
      <span id="ending-header"></span><span id="ending-kicker"></span><span id="ending-title"></span>
      <div id="ending-text"></div><div id="ending-footnote"></div>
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
    advance();
    expect(document.getElementById("cut-text").textContent).toContain("sensor feed collapses");
    vi.useRealTimers();
  });

  it("finishing a regular epilogue cutscene returns to the hub", () => {
    finishMission();
    for (let i = 0; i < 20; i++) advance();
    expect(document.getElementById("screen-hub").classList.contains("active")).toBe(true);
    vi.useRealTimers();
  });

  it("03A completes shared node 03, caps unlocks, and opens the sleep ending", () => {
    openBriefing(2, "03A");
    finishMission();
    expect(getProgress().completed[2]).toBe(true);
    expect(getProgress().unlocked).toBe(3);
    expect(getProgress().level3.completed).toEqual({ "03A": true, "03B": false });
    expect(getProgress().level3.lastEnding).toBe("sleep");
    expect(document.getElementById("cut-header").textContent).toContain("MISSION 03A");
    for (let i = 0; i < 20; i++) advance();
    expect(document.getElementById("screen-ending").classList.contains("active")).toBe(true);
    expect(document.getElementById("ending-title").textContent).toBe(ENDINGS.sleep.title);
    expect(document.getElementById("screen-hub").classList.contains("active")).toBe(false);
    vi.useRealTimers();
  });

  it("03B independently completes node 03 and opens the erasure ending", () => {
    openBriefing(2, "03B");
    finishMission();
    expect(getProgress().completed[2]).toBe(true);
    expect(getProgress().level3.completed).toEqual({ "03A": false, "03B": true });
    expect(getProgress().level3.lastEnding).toBe("erasure");
    expect(document.getElementById("cut-header").textContent).toContain("MISSION 03B");
    for (let i = 0; i < 20; i++) advance();
    expect(document.getElementById("screen-ending").classList.contains("active")).toBe(true);
    expect(document.getElementById("ending-title").textContent).toBe(ENDINGS.erasure.title);
    expect(document.getElementById("ending-text").textContent).toContain("electric grid");
    vi.useRealTimers();
  });
});

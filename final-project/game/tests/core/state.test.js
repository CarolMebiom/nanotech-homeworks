import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  completeMission,
  defaultProgress,
  getProgress,
  isUnlocked,
  loadProgress,
  missionStatus,
  nextUnlocked,
  resetProgress,
  saveProgress,
} from "../../js/core/state.js";

describe("nextUnlocked (pure unlock rule)", () => {
  it("completing mission 0 unlocks mission 1", () => {
    expect(nextUnlocked(1, 0)).toBe(2);
  });

  it("completing mission 1 unlocks shared final node 2 (both 03A and 03B)", () => {
    expect(nextUnlocked(2, 1)).toBe(3);
  });

  it("never exceeds the mission count", () => {
    expect(nextUnlocked(2, 2)).toBe(3);
  });

  it("never lowers the current unlock level", () => {
    expect(nextUnlocked(3, 0)).toBe(3);
  });
});

describe("state with working localStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    resetProgress();
  });

  it("starts with only mission 0 unlocked and no final variant completed", () => {
    expect(isUnlocked(0)).toBe(true);
    expect(isUnlocked(1)).toBe(false);
    expect(isUnlocked(2)).toBe(false);
    expect(getProgress().level3).toEqual({
      completed: { "03A": false, "03B": false },
      lastEnding: null,
    });
  });

  it("completeMission marks a regular mission complete and unlocks the next", () => {
    completeMission(0);
    expect(getProgress().completed[0]).toBe(true);
    expect(isUnlocked(1)).toBe(true);
    expect(isUnlocked(2)).toBe(false);
  });

  it("completeMission persists to localStorage", () => {
    completeMission(0);
    const saved = JSON.parse(localStorage.getItem("nanoKillSwitch.progress"));
    expect(saved.completed[0]).toBe(true);
    expect(saved.unlocked).toBe(2);
  });

  it("completing 03A completes shared node 03 but leaves 03B ready", () => {
    completeMission(0);
    completeMission(1);
    completeMission(2, { variant: "03A", ending: "sleep" });
    const p = getProgress();
    expect(p.completed[2]).toBe(true);
    expect(p.unlocked).toBe(3);
    expect(p.level3.completed).toEqual({ "03A": true, "03B": false });
    expect(p.level3.lastEnding).toBe("sleep");
    expect(missionStatus(p, 2, "03A")).toEqual({ label: "COMPLETE", cls: "green" });
    expect(missionStatus(p, 2, "03B")).toEqual({ label: "READY", cls: "orange" });
  });

  it("completing 03B alone also completes the game and leaves 03A ready", () => {
    completeMission(1);
    completeMission(2, { variant: "03B", ending: "erasure" });
    const p = getProgress();
    expect(p.completed[2]).toBe(true);
    expect(p.level3.completed).toEqual({ "03A": false, "03B": true });
    expect(p.level3.lastEnding).toBe("erasure");
    expect(missionStatus(p, 2, "03A")).toEqual({ label: "READY", cls: "orange" });
    expect(missionStatus(p, 2, "03B")).toEqual({ label: "COMPLETE", cls: "green" });
  });

  it("tracks both final paths and remembers the latest ending after reload", () => {
    completeMission(2, { variant: "03A", ending: "sleep" });
    completeMission(2, { variant: "03B", ending: "erasure" });
    loadProgress();
    expect(getProgress().level3).toEqual({
      completed: { "03A": true, "03B": true },
      lastEnding: "erasure",
    });
    expect(getProgress().completed[2]).toBe(true);
  });

  it("loadProgress reads back what was saved", () => {
    localStorage.setItem(
      "nanoKillSwitch.progress",
      JSON.stringify({
        unlocked: 3,
        completed: [true, true, false],
        level3: { completed: { "03A": true, "03B": false }, lastEnding: "sleep" },
      })
    );
    loadProgress();
    expect(getProgress().completed[0]).toBe(true);
    expect(getProgress().unlocked).toBe(3);
    expect(getProgress().level3.lastEnding).toBe("sleep");
    saveProgress();
    expect(JSON.parse(localStorage.getItem("nanoKillSwitch.progress")).unlocked).toBe(3);
  });

  it("migrates a legacy final completion without inventing a variant outcome", () => {
    localStorage.setItem(
      "nanoKillSwitch.progress",
      JSON.stringify({ unlocked: 3, completed: [true, true, true] })
    );
    loadProgress();
    const p = getProgress();
    expect(p.completed[2]).toBe(true);
    expect(p.level3).toEqual({
      completed: { "03A": false, "03B": false },
      lastEnding: null,
    });
    expect(missionStatus(p, 2, "03A")).toEqual({ label: "READY", cls: "orange" });
    expect(missionStatus(p, 2, "03B")).toEqual({ label: "READY", cls: "orange" });
  });

  it("loadProgress keeps defaults when nothing is saved", () => {
    loadProgress();
    expect(getProgress()).toEqual(defaultProgress());
  });

  it("resetProgress clears shared and per-variant completion", () => {
    completeMission(2, { variant: "03B", ending: "erasure" });
    resetProgress();
    expect(getProgress()).toEqual(defaultProgress());
  });
});

describe("state with broken localStorage (in-memory fallback)", () => {
  beforeEach(() => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    resetProgress();
  });

  it("loadProgress does not throw and keeps defaults", () => {
    expect(() => loadProgress()).not.toThrow();
    expect(getProgress()).toEqual(defaultProgress());
  });

  it("saveProgress does not throw and progress stays in memory", () => {
    expect(() => completeMission(0)).not.toThrow();
    expect(getProgress().completed[0]).toBe(true);
    expect(isUnlocked(1)).toBe(true);
  });

  it("final variant progress also stays in memory", () => {
    expect(() => completeMission(2, { variant: "03B", ending: "erasure" })).not.toThrow();
    expect(getProgress().level3.lastEnding).toBe("erasure");
  });

  it("resetProgress restores defaults", () => {
    completeMission(0);
    resetProgress();
    expect(getProgress()).toEqual(defaultProgress());
    vi.restoreAllMocks();
  });
});

describe("missionStatus transitions", () => {
  beforeEach(() => {
    localStorage.clear();
    resetProgress();
  });

  it("fresh progress: mission 0 READY, others LOCKED", () => {
    const p = getProgress();
    expect(missionStatus(p, 0)).toEqual({ label: "READY", cls: "orange" });
    expect(missionStatus(p, 1)).toEqual({ label: "LOCKED", cls: "purple" });
    expect(missionStatus(p, 2, "03A")).toEqual({ label: "LOCKED", cls: "purple" });
    expect(missionStatus(p, 2, "03B")).toEqual({ label: "LOCKED", cls: "purple" });
  });

  it("completing mission 0: it becomes COMPLETE and mission 1 becomes READY", () => {
    completeMission(0);
    const p = getProgress();
    expect(missionStatus(p, 0)).toEqual({ label: "COMPLETE", cls: "green" });
    expect(missionStatus(p, 1)).toEqual({ label: "READY", cls: "orange" });
    expect(missionStatus(p, 2, "03A")).toEqual({ label: "LOCKED", cls: "purple" });
  });

  it("completing all parent nodes: generic node statuses are COMPLETE", () => {
    completeMission(0);
    completeMission(1);
    completeMission(2);
    const p = getProgress();
    for (let i = 0; i < 3; i++) {
      expect(missionStatus(p, i)).toEqual({ label: "COMPLETE", cls: "green" });
    }
  });
});

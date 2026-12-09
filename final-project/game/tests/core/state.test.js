import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  completeMission,
  defaultProgress,
  getProgress,
  isUnlocked,
  loadProgress,
  nextUnlocked,
  resetProgress,
  saveProgress,
} from "../../js/core/state.js";

describe("nextUnlocked (pure unlock rule)", () => {
  it("completing mission 0 unlocks mission 1", () => {
    expect(nextUnlocked(1, 0)).toBe(2);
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

  it("starts with only mission 0 unlocked", () => {
    expect(isUnlocked(0)).toBe(true);
    expect(isUnlocked(1)).toBe(false);
    expect(isUnlocked(2)).toBe(false);
  });

  it("completeMission marks complete and unlocks the next mission", () => {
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

  it("loadProgress reads back what was saved", () => {
    localStorage.setItem(
      "nanoKillSwitch.progress",
      JSON.stringify({ unlocked: 3, completed: [true, true, false] })
    );
    loadProgress();
    expect(getProgress().completed[0]).toBe(true);
    expect(getProgress().unlocked).toBe(3);
    saveProgress();
    expect(JSON.parse(localStorage.getItem("nanoKillSwitch.progress")).unlocked).toBe(3);
  });

  it("loadProgress keeps defaults when nothing is saved", () => {
    loadProgress();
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

  it("resetProgress restores defaults", () => {
    completeMission(0);
    resetProgress();
    expect(getProgress()).toEqual(defaultProgress());
    vi.restoreAllMocks();
  });
});

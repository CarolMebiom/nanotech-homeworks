import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  blip,
  isSoundEnabled,
  loadSound,
  setSoundEnabled,
  soundLabel,
  toggleSound,
} from "../../js/core/audio.js";

describe("soundLabel (pure)", () => {
  it("labels on and off states", () => {
    expect(soundLabel(true)).toBe("SOUND: ON");
    expect(soundLabel(false)).toBe("SOUND: OFF");
  });
});

describe("sound toggle with working localStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    loadSound();
  });

  it("defaults to enabled when nothing is saved", () => {
    expect(isSoundEnabled()).toBe(true);
  });

  it("toggleSound flips the state and persists it", () => {
    expect(toggleSound()).toBe(false);
    expect(JSON.parse(localStorage.getItem("nanoKillSwitch.sound"))).toBe(false);
    expect(toggleSound()).toBe(true);
    expect(JSON.parse(localStorage.getItem("nanoKillSwitch.sound"))).toBe(true);
  });

  it("loadSound reads back a saved preference", () => {
    localStorage.setItem("nanoKillSwitch.sound", "false");
    loadSound();
    expect(isSoundEnabled()).toBe(false);
    setSoundEnabled(true);
    loadSound();
    expect(isSoundEnabled()).toBe(true);
  });
});

describe("sound toggle with broken localStorage (in-memory fallback)", () => {
  beforeEach(() => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    loadSound();
  });

  it("does not throw and defaults to enabled", () => {
    expect(isSoundEnabled()).toBe(true);
    expect(() => toggleSound()).not.toThrow();
    expect(isSoundEnabled()).toBe(false);
    vi.restoreAllMocks();
  });
});

describe("blip", () => {
  beforeEach(() => {
    localStorage.clear();
    loadSound();
  });

  it("does nothing and returns false when sound is off", () => {
    setSoundEnabled(false);
    expect(blip()).toBe(false);
  });

  it("returns false when WebAudio is unavailable (jsdom), without throwing", () => {
    expect(blip()).toBe(false); // jsdom has no AudioContext
  });

  it("plays through a mocked AudioContext when enabled", () => {
    const close = vi.fn();
    const stop = vi.fn();
    const start = vi.fn();
    const osc = {
      connect: vi.fn(() => osc),
      start,
      stop,
      type: "",
      frequency: { value: 0 },
      onended: null,
    };
    const gain = {
      connect: vi.fn(() => gain),
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    };
    const ctx = {
      createOscillator: () => osc,
      createGain: () => gain,
      currentTime: 0,
      destination: {},
      close,
    };
    vi.stubGlobal(
      "AudioContext",
      vi.fn(() => ctx)
    );
    expect(blip()).toBe(true);
    expect(start).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

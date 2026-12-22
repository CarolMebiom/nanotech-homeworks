// Sound: a tiny synthesized WebAudio blip plus a persisted on/off toggle.
// No audio assets — the blip is generated. Pure helpers are exported for tests.

const SOUND_KEY = "nanoKillSwitch.sound";

let enabled = true;

export function loadSound() {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    enabled = raw === null ? true : JSON.parse(raw);
  } catch {
    enabled = true; // storage unavailable: default to on, in-memory only
  }
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(value) {
  enabled = Boolean(value);
  try {
    localStorage.setItem(SOUND_KEY, JSON.stringify(enabled));
  } catch {
    // storage unavailable: the toggle simply stays in memory
  }
}

export function toggleSound() {
  setSoundEnabled(!enabled);
  return enabled;
}

// Pure label for the hub toggle button.
export function soundLabel(on) {
  return on ? "SOUND: ON" : "SOUND: OFF";
}

// Short UI blip. Returns false (and does nothing) when sound is off or
// WebAudio is unavailable (tests, old browsers).
export function blip(freq = 880, duration = 0.06) {
  if (!enabled) return false;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return false;
  const ctx = new AC();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.04, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
  osc.onended = () => ctx.close();
  return true;
}

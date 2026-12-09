// Game state: the single source of truth for progress.
// Persisted to localStorage; falls back to in-memory when storage is
// unavailable (private mode, sandboxed iframe, tests).

const SAVE_KEY = "nanoKillSwitch.progress";
const MISSION_COUNT = 3;

export function defaultProgress() {
  return { unlocked: 1, completed: Array(MISSION_COUNT).fill(false) };
}

// Pure rule: completing mission i unlocks mission i+1, capped at MISSION_COUNT.
export function nextUnlocked(currentUnlocked, missionIndex) {
  return Math.max(currentUnlocked, Math.min(MISSION_COUNT, missionIndex + 2));
}

let progress = defaultProgress();

export function getProgress() {
  return progress;
}

export function isUnlocked(missionIndex) {
  return missionIndex < progress.unlocked;
}

// Pure derived view of a mission card: COMPLETE / READY / LOCKED.
export function missionStatus(progress, missionIndex) {
  if (progress.completed[missionIndex]) return { label: "COMPLETE", cls: "green" };
  if (missionIndex < progress.unlocked) return { label: "READY", cls: "orange" };
  return { label: "LOCKED", cls: "purple" };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) progress = { ...defaultProgress(), ...JSON.parse(raw) };
  } catch {
    progress = defaultProgress(); // storage unavailable: keep in-memory state
  }
}

export function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch {
    // storage unavailable: progress simply stays in memory
  }
}

export function completeMission(missionIndex) {
  progress.completed[missionIndex] = true;
  progress.unlocked = nextUnlocked(progress.unlocked, missionIndex);
  saveProgress();
}

export function resetProgress() {
  progress = defaultProgress();
  saveProgress();
}

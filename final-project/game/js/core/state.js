// Game state: the single source of truth for progress.
// Persisted to localStorage; falls back to in-memory when storage is
// unavailable (private mode, sandboxed iframe, tests).

const SAVE_KEY = "nanoKillSwitch.progress";
const MISSION_COUNT = 3;
const FINAL_MISSION = 2;
const FINAL_VARIANTS = ["03A", "03B"];

export function defaultProgress() {
  return {
    unlocked: 1,
    completed: Array(MISSION_COUNT).fill(false),
    level3: {
      completed: { "03A": false, "03B": false },
      lastEnding: null,
    },
  };
}

// Pure rule: completing mission i unlocks mission i+1, capped at MISSION_COUNT.
// Both final variants share mission index 2 and therefore unlock together.
export function nextUnlocked(currentUnlocked, missionIndex) {
  return Math.max(currentUnlocked, Math.min(MISSION_COUNT, missionIndex + 2));
}

function normalizeProgress(saved) {
  const defaults = defaultProgress();
  const savedCompleted = Array.isArray(saved.completed) ? saved.completed : [];
  const savedVariants = saved.level3?.completed ?? {};
  return {
    unlocked: Math.max(
      1,
      Math.min(
        MISSION_COUNT,
        Number.isFinite(saved.unlocked) ? Math.round(saved.unlocked) : defaults.unlocked
      )
    ),
    completed: defaults.completed.map((_, i) => Boolean(savedCompleted[i])),
    level3: {
      completed: Object.fromEntries(
        FINAL_VARIANTS.map((variant) => [variant, Boolean(savedVariants[variant])])
      ),
      // Old saves cannot identify which final variant was played. Preserve the
      // shared node completion without inventing an A/B outcome for them.
      lastEnding: typeof saved.level3?.lastEnding === "string" ? saved.level3.lastEnding : null,
    },
  };
}

let progress = defaultProgress();

export function getProgress() {
  return progress;
}

export function isUnlocked(missionIndex) {
  return missionIndex < progress.unlocked;
}

// Pure derived view of a mission card: COMPLETE / READY / LOCKED. Final
// variants use their own completion flag; the parent node tracks either win.
export function missionStatus(progress, missionIndex, variant = null) {
  const variantComplete =
    missionIndex === FINAL_MISSION && variant && progress.level3?.completed?.[variant];
  if (variantComplete || (!variant && progress.completed[missionIndex])) {
    return { label: "COMPLETE", cls: "green" };
  }
  if (missionIndex < progress.unlocked) return { label: "READY", cls: "orange" };
  return { label: "LOCKED", cls: "purple" };
}

export function loadProgress() {
  progress = defaultProgress();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === "object") progress = normalizeProgress(saved);
    }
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

export function completeMission(missionIndex, { variant = null, ending = null } = {}) {
  progress.completed[missionIndex] = true;
  progress.unlocked = nextUnlocked(progress.unlocked, missionIndex);
  if (missionIndex === FINAL_MISSION && FINAL_VARIANTS.includes(variant)) {
    progress.level3.completed[variant] = true;
    if (ending) progress.level3.lastEnding = ending;
  }
  saveProgress();
}

export function resetProgress() {
  progress = defaultProgress();
  saveProgress();
}

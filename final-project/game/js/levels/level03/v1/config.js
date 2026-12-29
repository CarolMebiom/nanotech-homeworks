// Level 03 v1 "Thermal Lockout" config: team-editable text + game-feel data.
// DRAFT wording — the team finalizes story text here without touching engine
// code (same convention as js/content/missions.js).
//
// Physics boundary (hard rule): NO formulas and NO numeric physics
// coefficients in this file. Every physical quantity (thresholds,
// temperatures, powers, resistances) is imported at runtime from the
// team-owned js/physics/level03.js. Display strings may quote the model
// (like level 02's equation lines); game logic may not recompute it.
export const SLIDER = { min: 0, max: 1, step: 0.001, start: 0.5 }; // A — game feel, not physics

export const TEXT = {
  tag: "// THERMAL LOCKOUT // SAFETY CHECK",
  title: "GaN-on-Diamond Hotspot",
  objectiveSection: "OUR OBJECTIVE",
  objective:
    "Dial in the drain current and ENGAGE. Below the shutdown current HELIOS keeps running; at or above the critical current the transistor runs away and is destroyed. Win inside the window: the hotspot reaches the shutdown temperature while the current stays below critical.",
  equation: "Tj = Tb + Rth·P   P = I²·R(T)   R(T) = R0·(T/T0)^α",
  statusSection: "HELIOS STATUS",
  status: '"Push it. I dare you." — HELIOS, confident in its cooling',
  telemetryTag: "// THERMAL TELEMETRY — PREVIEW AT SET CURRENT",
  currentLabel: "Drain current I",
  engageLabel: "ENGAGE CURRENT",
  tempLabel: "Hotspot Tj",
  powerLabel: "Dissipated P",
  resistanceLabel: "Channel R(T)",
  noSteadyState: "NO STEADY STATE",
  shutdownRefLabel: "Protection trips at",
  controls: "Slider: set I · ENGAGE: commit · R: reset after a failure",
};

export const OUTCOME_TEXT = {
  running: {
    title: "HELIOS KEEPS RUNNING",
    hint: "Current below the shutdown threshold. Dial higher and engage again.",
  },
  shutdown: {
    title: "SAFE THERMAL SHUTDOWN",
    hint: "Protection tripped at the shutdown temperature. Node severed — COMPLETE MISSION unlocked.",
  },
  runaway: {
    title: "THERMAL RUNAWAY — TRANSISTOR DESTROYED",
    hint: "No steady state exists at this current. Press R to reset and retry.",
  },
};

// Canvas labels (render.js) — team-editable like all other text.
export const CANVAS_TEXT = {
  gate: "gate",
  drain: "drain",
  gan: "GaN layer",
  tbr: "TBR interface",
  diamond: "diamond substrate",
  base: "base plate",
  gauge: "hotspot Tj",
  shutdown: "SHUTDOWN",
  runaway: "RUNAWAY",
};

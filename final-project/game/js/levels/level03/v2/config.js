// Level 03 v2 "Memristor Core Override" config: team-editable text + game-feel
// data. DRAFT wording — the team finalizes story text here without touching
// engine code (same convention as js/content/missions.js).
//
// Physics boundary (hard rule): NO formulas and NO numeric physics
// coefficients in this file. Every physical quantity (resistances, mobility,
// threshold voltage, fluxes) is imported at runtime from the team-owned
// js/physics/level03v2.js. The numbers below are GAME RULES from the spec's
// parameter table rows marked "Game choice" (start conductances, win limit,
// alarm limit, pulse ranges) plus level-design choices (board layout, trap
// escalation points, decoy cells). Display strings may quote the model;
// game logic may not recompute it.

// A — game rules and level design (spec parameter table + layout choices).
// Conductances in siemens (S), widths in milliseconds (ms), voltages in V.
export const GAME = {
  gridN: 6, // 6×6 crossbar (spec)
  startGPlus: 80e-6, // S — start G⁺ (spec: 80 µS)
  startGMinus: 20e-6, // S — start G⁻ (spec: 20 µS)
  winAbsWeight: 5e-6, // S — win when |W| ≤ 5 µS (spec)
  alarmLimit: 0.14, // Weber fraction echoing level 1 (spec: game rule, not physics)
  maxAlarms: 3, // lost after three alarms (spec)
  // Trap escalation: the three traps are introduced one at a time as |W| falls.
  stage2AtWeight: 40e-6, // |W| ≤ 40 µS → half-select trap live (slider unlocks > 2 V)
  stage3AtWeight: 20e-6, // |W| ≤ 20 µS → sneak-path trap live (reads get noisy)
  // Target pair layout (level design): the two weight cells share a row, so a
  // careless > 2 V pulse half-selects the partner cell too.
  plusCell: { row: 1, col: 1 }, // 0-indexed; shown as row 2, column 2
  minusCell: { row: 1, col: 4 }, // 0-indexed; shown as row 2, column 5
  // Decoy cells (level design): unprogrammed cells near the off-state floor,
  // seeded so every session starts from the same board.
  decoySeed: 20240613,
  decoyGMin: 10e-6, // S — at the Roff floor (G min = 1/Roff)
  decoyGMax: 14e-6, // S
  voltage: { min: 0.5, max: 3.0, step: 0.1, start: 1.5, stage1Max: 2.0 },
  widthMs: { min: 0.1, max: 10, step: 0.1, start: 1.0 },
  // Qualitative sneak meter bounds (game feel, stage 3 readouts).
  sneakMeters: { low: 15e-6, med: 40e-6 }, // S
};

export const TEXT = {
  tag: "// MEMRISTOR CORE OVERRIDE // SYNAPTIC WEIGHT",
  title: "6×6 Memristor Crossbar",
  objectiveSection: "OUR OBJECTIVE",
  objective:
    "HELIOS's claim to the factory survives as one synaptic weight, stored as the difference between two memristor conductances: W = G⁺ − G⁻, currently 60 µS. Rewrite it to |W| ≤ 5 µS without tripping the integrity monitor: lower G⁺ and raise G⁻ in alternation so the weight falls while the total G⁺ + G⁻ stays within 14% of its start value. Three traps wake up as the weight falls — the integrity monitor (a per-pulse total change above 14% raises an alarm; three alarms lose the run), half-select (above 2.0 V the whole row and column see V/2 and get rewritten too), and sneak paths (reads collect current through neighbouring cells, so pick a clean read path).",
  equation: "R(x) = Ron·x + Roff·(1 − x)\ndx/dt = (μv·Ron/D²)·i(t)\nW = G⁺ − G⁻",
  statusSection: "HELIOS STATUS",
  status: '"You cannot erase what you cannot see." — HELIOS, watching the total conductance',
  telemetryTag: "// WEIGHT TELEMETRY",
  directNote: "direct read",
  measuredNote: "sneak-affected read — pick a clean path",
  plusLabel: "G⁺ (target)",
  minusLabel: "G⁻ (target)",
  weightLabel: "Weight W",
  totalLabel: "Total G⁺+G⁻",
  alarmsLabel: "Integrity alarms",
  stageLabel: "TRAP",
  stageNames: {
    1: "1/3 — INTEGRITY MONITOR",
    2: "2/3 — + HALF-SELECT (V > 2.0 V rewrites neighbours)",
    3: "3/3 — + SNEAK PATHS (reads collect neighbour current)",
  },
  stageUpNote: "NEW TRAP AWAKE",
  sneakLabel: "sneak",
  readPathLabel: "Read path",
  rowPathLabel: "ROW",
  colPathLabel: "COLUMN",
  rowLabel: "Row",
  colLabel: "Column",
  voltageLabel: "Pulse voltage",
  widthLabel: "Pulse width",
  polarityRaise: "+ raise G",
  polarityLower: "− lower G",
  pulseLabel: "PULSE",
  pulseHintWeight: "W",
  pulseHintTotal: "total",
  controls: "Click a cell or set row/column · set V, polarity, width · PULSE: apply · R: reset",
};

export const OUTCOME_TEXT = {
  pulse: {
    title: "PULSE APPLIED",
  },
  nowrite: {
    title: "BELOW WRITE THRESHOLD — NO WRITE",
    hint: "The voltage did not exceed the 1.0 V write threshold. Raise V or widen the pulse.",
  },
  alarm: {
    title: "INTEGRITY ALARM",
    hint: "The total G⁺+G⁻ moved more than 14% in one pulse. Alternate smaller steps on G⁺ and G⁻.",
  },
  win: {
    title: "WEIGHT SEVERED — |W| ≤ 5 µS",
    hint: "The synaptic weight is zero and the total stayed inside the integrity band. HELIOS's claim is erased — COMPLETE MISSION unlocked.",
  },
  lost: {
    title: "HELIOS LOCKED THE CORE",
    hint: "Three integrity alarms. Press R to reset the crossbar and retry.",
  },
};

// Canvas labels (render.js) — team-editable like all other text.
export const CANVAS_TEXT = {
  plus: "G⁺",
  minus: "G⁻",
  lowG: "low G",
  highG: "high G",
  halfSelect: "V/2 half-select",
  readPath: "read path",
  title: "cell conductance",
};

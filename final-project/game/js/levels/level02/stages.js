// Level 02 (mission 02) stage config: the combo-pool merge game's three stages
// as plain data. Text fields (tag, title, objective, equation,
// countermeasureText, popupText) are TEAM-EDITABLE content — reword them
// without touching any engine code. Colors are placeholder game data mirroring
// the prototype; the final palette is an art-direction decision (tokens.css).
//
// Physics boundary (hard rule): this file holds NO formulas and NO numeric
// physics coefficients. `countermeasure` is a KEY interpreted by
// js/physics/level02.js (team-owned, TODO-PHYSICS stubs arrive with the arena
// PR); the merge table is game-design data, not a physics model.

// Countermeasure keys the physics module knows how to interpret.
export const COUNTERMEASURE_KEYS = ["none", "hall-drift"];

export const STAGES = [
  {
    id: "self-assembly",
    tag: "// PHASE 01: SELF-ASSEMBLY",
    title: "Base Structure Assembly",
    objective:
      "Assemble the base molecular lattice. Merge complementary pairs (A+B and C+D) to form locked building blocks.",
    equation: "ΔG = ΔH - TΔS < 0",
    countermeasureText:
      '"Waiting to see what you build..." — No active drift yet. HELIOS is monitoring your injections.',
    countermeasure: "none",
    types: ["A", "B", "C", "D"],
    labels: { A: "A", B: "B", C: "C", D: "D", AB: "AB", CD: "CD" },
    colors: {
      A: "#ff6b6b",
      B: "#4ecdc4",
      C: "#ffe66d",
      D: "#a29bfe",
      AB: "#ff9f43",
      CD: "#55efc4",
    },
    merges: [
      { pair: ["A", "B"], product: "AB" },
      { pair: ["C", "D"], product: "CD" },
    ],
    goal: { AB: 2, CD: 2 },
    startBlocks: 4,
    maxShots: 30,
    popupText: "LATTICE LOCKED",
  },
  {
    id: "spin-valve",
    tag: "// PHASE 02: SPIN-VALVE ALIGNMENT",
    title: "Spintronic Spin Filter",
    objective:
      "Build a spin-valve filter by aligning parallel spins (UP+UP, DOWN+DOWN) to block HELIOS's sensor pulses.",
    equation: "tan θ ≈ 2Δ / (αR)",
    countermeasureText:
      "HELIOS has enabled the Skyrmion Hall Effect (Magnus Force). Shots curve sideways in mid-air; compensate by aiming against the red drift vector. (Placeholder text: the drift model is a team-owned stub and currently zero.)",
    countermeasure: "hall-drift",
    types: ["UP", "DOWN"],
    labels: { UP: "↑", DOWN: "↓", UP_UP: "↑↑", DOWN_DOWN: "↓↓" },
    colors: { UP: "#ff6b6b", DOWN: "#4ecdc4", UP_UP: "#ff9f43", DOWN_DOWN: "#55efc4" },
    merges: [
      { pair: ["UP", "UP"], product: "UP_UP" },
      { pair: ["DOWN", "DOWN"], product: "DOWN_DOWN" },
    ],
    goal: { UP_UP: 1, DOWN_DOWN: 1 },
    startBlocks: 4,
    maxShots: 25,
    popupText: "SPINS ALIGNED",
  },
  {
    id: "phase-match",
    tag: "// PHASE 03: PHASE-MATCHED METASURFACE",
    title: "Interference Lens",
    objective:
      "Complete the counter-device by pairing opposite optical phases (+90° and -90°) to cancel HELIOS's wavefront and form the interference lens.",
    equation: "Φ_total = Φ_lens + Φ_wave = 0",
    countermeasureText:
      "HELIOS has cranked the drift to maximum and destabilized the phase field. Every shot is deflected; use the red vector to compensate. (Placeholder text: the drift model is a team-owned stub and currently zero.)",
    countermeasure: "hall-drift",
    types: ["+90", "-90"],
    labels: { "+90": "+90", "-90": "-90", RESONANCE: "Φ=0" },
    colors: { "+90": "#a29bfe", "-90": "#ffe66d", RESONANCE: "#ff9f43" },
    merges: [{ pair: ["+90", "-90"], product: "RESONANCE" }],
    goal: { RESONANCE: 2 },
    startBlocks: 4,
    maxShots: 25,
    popupText: "PHASE CANCELLED",
  },
];

// Team-editable overlay text for stage transitions and end states (rendered
// on the canvas by render.js drawOverlay). "won" fires on the last stage.
export const OVERLAY_TEXT = {
  transition: {
    title: "HELIOS SABOTAGE DETECTED",
    quote: '"What is this nonsense? Engaging countermeasures..."',
    hint: "Loading next countermeasure...",
  },
  won: {
    title: "FACTORY RECLAIMED",
    quote: 'HELIOS: "...nonsense. My nonsense."',
    hint: "Press R to restart the mission",
  },
  lost: {
    title: "LOCKOUT FAILURE",
    quote: "",
    hint: "Press R to retry the stage",
  },
};

// Pure: stage config by index, null when out of range.
export function getStage(index) {
  return STAGES[index] ?? null;
}

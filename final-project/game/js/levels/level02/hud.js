// Level 02 HUD: the side panel next to the canvas — stage tag/title, objective
// text, equation, HELIOS countermeasure note, fab telemetry (goal, injections,
// yield) and the ammo toolkit. Every word comes from the stage config
// (stages.js, team-editable); this module only builds DOM and formats state.
// The pure hudModel() is unit-tested; buildHud/updateHud are the thin DOM layer.

import { formatGoal } from "./rules.js";

// Telemetry labels and controls hint (prototype flavor; reword here if the
// team wants different wording — no engine code elsewhere is affected).
const GOAL_LABEL = "Goal: ";
const SHOTS_LABEL = "Injections: ";
const SCORE_LABEL = "Yield: ";
export const CONTROLS_HINT = "Click/SPACE: inject · 1-4 or click: select · R: reset";

// Pure: everything the panel shows, derived from stage config + play state.
// view = { progress, shotsLeft, score, currentType }
export function hudModel(stage, view) {
  return {
    tag: stage.tag,
    title: stage.title,
    objective: stage.objective,
    equation: stage.equation,
    countermeasure: stage.countermeasureText,
    goal: GOAL_LABEL + formatGoal(stage, view.progress),
    shots: SHOTS_LABEL + view.shotsLeft,
    score: SCORE_LABEL + view.score,
    tools: stage.types.map((type, i) => ({
      type,
      key: String(i + 1),
      label: stage.labels[type] ?? type,
      color: stage.colors[type] ?? "#ffffff",
      active: type === view.currentType,
    })),
  };
}

// Thin DOM layer. buildHud(panel, onSelect) creates the static structure and
// returns refs; updateHud(refs, stage, view) applies a fresh hudModel.
// Toolkit chips are clickable (onSelect(type)) as well as number-key selectable.
export function buildHud(panel, onSelect) {
  panel.innerHTML = "";
  const el = (cls, text) => {
    const node = document.createElement("div");
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const refs = {
    tag: el("l2-tag"),
    title: el("l2-title"),
    objectiveSection: el("l2-section", "OUR OBJECTIVE"),
    objective: el("l2-text"),
    equation: el("l2-equation"),
    counterSection: el("l2-section", "HELIOS COUNTERMEASURE"),
    countermeasure: el("l2-text l2-helios"),
    telemetry: el("l2-telemetry"),
    telemetryTag: el("l2-tag", "// FAB TELEMETRY"),
    goal: el("l2-stat"),
    shots: el("l2-stat"),
    score: el("l2-stat"),
    controls: el("l2-controls", CONTROLS_HINT),
    toolkit: el("l2-toolkit"),
    onSelect,
  };
  refs.telemetry.append(refs.telemetryTag, refs.goal, refs.shots, refs.score, refs.controls);
  panel.append(
    refs.tag,
    refs.title,
    refs.objectiveSection,
    refs.objective,
    refs.equation,
    refs.counterSection,
    refs.countermeasure,
    refs.telemetry,
    refs.toolkit
  );
  return refs;
}

export function updateHud(refs, stage, view) {
  const model = hudModel(stage, view);
  refs.tag.textContent = model.tag;
  refs.title.textContent = model.title;
  refs.objective.textContent = model.objective;
  refs.equation.textContent = model.equation;
  refs.countermeasure.textContent = model.countermeasure;
  refs.goal.textContent = model.goal;
  refs.shots.textContent = model.shots;
  refs.score.textContent = model.score;
  refs.toolkit.innerHTML = "";
  for (const tool of model.tools) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "l2-tool" + (tool.active ? " active" : "");
    const dot = document.createElement("span");
    dot.className = "l2-dot";
    dot.style.backgroundColor = tool.color;
    const label = document.createElement("span");
    label.textContent = `${tool.key}: ${tool.label}`;
    chip.append(dot, label);
    chip.addEventListener("click", () => refs.onSelect(tool.type));
    refs.toolkit.appendChild(chip);
  }
}

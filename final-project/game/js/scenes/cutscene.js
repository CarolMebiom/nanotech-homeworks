// Cutscene engine: typewriter story lines on #screen-cutscene.
// The advance logic is a pure state machine (exported, unit-tested);
// the DOM/timer code is a thin layer around it.
import { showScene } from "../core/scenes.js";

// ---- pure state machine -------------------------------------------------
// machine = { lines, index, chars, phase, finished, onDone }
// phase: "typing" (line being revealed) -> "done" (line fully shown)
//        -> next line "typing" ... -> "finished" (onDone fired exactly once)

export function createMachine(lines, onDone) {
  return { lines, index: 0, chars: 0, phase: "typing", finished: false, onDone };
}

// one timer tick: reveal one more character of the current line
export function tickMachine(m) {
  if (m.phase !== "typing") return m;
  const len = m.lines[m.index][1].length;
  const chars = Math.min(m.chars + 1, len);
  return { ...m, chars, phase: chars >= len ? "done" : "typing" };
}

// one user click: reveal the rest of the current line, or advance
export function advanceMachine(m) {
  if (m.phase === "finished") return m;
  if (m.phase === "typing") {
    return { ...m, chars: m.lines[m.index][1].length, phase: "done" };
  }
  // phase === "done": advance to the next line, or finish
  const index = m.index + 1;
  if (index >= m.lines.length) {
    if (m.onDone) m.onDone();
    return { ...m, index, phase: "finished", finished: true };
  }
  return { ...m, index, chars: 0, phase: "typing" };
}

// ---- thin DOM/timer layer ------------------------------------------------

let machine = null;
let timer = null;

export function playCutscene(lines, header, onDone) {
  machine = createMachine(lines, onDone);
  document.getElementById("cut-header").textContent = header;
  document.getElementById("cut-text").innerHTML = "";
  showScene("cutscene");
  startTyping();
}

function currentLine() {
  const [kind, text] = machine.lines[machine.index];
  return { kind, shown: text.slice(0, machine.chars) };
}

function renderLine() {
  const cutText = document.getElementById("cut-text");
  cutText.innerHTML = "";
  const p = document.createElement("p");
  p.className = currentLine().kind;
  p.textContent = currentLine().shown;
  if (machine.phase === "typing") {
    const cur = document.createElement("span");
    cur.className = "cursor";
    p.appendChild(cur);
  }
  cutText.appendChild(p);
}

function startTyping() {
  clearInterval(timer);
  renderLine();
  timer = setInterval(() => {
    machine = tickMachine(machine);
    renderLine();
    if (machine.phase !== "typing") clearInterval(timer);
  }, 14);
}

export function advance() {
  if (!machine) return;
  clearInterval(timer);
  machine = advanceMachine(machine);
  if (machine.phase === "finished") return;
  if (machine.phase === "typing") startTyping();
  else renderLine();
}

// Wire the DOM controls. Called from main.js (browser only, never in tests).
export function wireCutsceneControls() {
  document.getElementById("btn-cut-advance").addEventListener("click", advance);
  document.getElementById("cut-window").addEventListener("click", (e) => {
    if (e.target.closest("#btn-cut-advance")) return;
    advance();
  });
}

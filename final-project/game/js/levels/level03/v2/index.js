// Level 03 v2 (Memristor Core Override) playable core: mounts the control
// panel and the crossbar canvas, and wires cell selection + voltage /
// polarity / width controls + PULSE to the pure rules (rules.js), the board
// model (board.js) and the team-owned physics (js/physics/level03v2.js —
// mocked in tests). One pulse per press: the target cell sees the full
// voltage, its row/column see V/2 (half-select, physics pulseCrossbar); the
// rules then raise alarms, check the win and wake the next trap. Telemetry is
// direct in stages 1–2 and sneak-affected (readCell) from stage 3 on.
// Interface: { start(ctx), stop() }, ctx = { container, complete }.
import { conductance, pulseCrossbar, readCell } from "../../../physics/level03v2.js";
import { conductanceGrid, createBoard, pairMetrics } from "./board.js";
import { CANVAS_TEXT, GAME } from "./config.js";
import { buildHud, updateHud } from "./hud.js";
import { cellFromPoint, drawScene, gridGeometry } from "./render.js";
import { alarmRaised, isWin, nextStage, nextStatus, sneakLevel } from "./rules.js";

const CANVAS_W = 460;
const CANVAS_H = 460;

let active = null;

function stopActive() {
  if (active) {
    active.destroy();
    active = null;
  }
}

export default {
  start(ctx) {
    stopActive(); // defensive: never two cores mounted at once
    ctx.container.innerHTML = "";
    const root = document.createElement("div");
    root.className = "l3-game l3v2-game";
    const panel = document.createElement("div");
    panel.className = "l3-panel l3v2-panel";
    root.appendChild(panel);
    const canvas = document.createElement("canvas");
    canvas.className = "l3-canvas l3v2-canvas";
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    root.appendChild(canvas);
    ctx.container.appendChild(root);

    const state = {
      board: createBoard(GAME),
      sel: { row: GAME.plusCell.row, col: GAME.plusCell.col },
      voltage: GAME.voltage.start,
      polarity: 1,
      widthMs: GAME.widthMs.start,
      stage: 1,
      status: "playing",
      alarms: 0,
      readPath: "column",
      outcome: null,
    };

    const draw = () => {
      // HiDPI: size the backing store by devicePixelRatio so the canvas stays
      // crisp on retina displays; drawing stays in logical CANVAS_W×H units.
      const dpr = window.devicePixelRatio || 1;
      const bw = Math.round(CANVAS_W * dpr);
      const bh = Math.round(CANVAS_H * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw; // resizing clears the bitmap; we redraw fully below
        canvas.height = bh;
      }
      const g = canvas.getContext("2d");
      if (!g) return; // jsdom has no canvas backend; pure helpers are tested
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(g, CANVAS_W, CANVAS_H, {
        gs: conductanceGrid(state.board),
        n: state.board.n,
        plus: state.board.plus,
        minus: state.board.minus,
        sel: state.sel,
        stage: state.stage,
        readPath: state.readPath,
        labels: CANVAS_TEXT,
        gMin: conductance(0),
        gMax: conductance(1),
      });
    };

    const sync = () => {
      const trueMetrics = pairMetrics(state.board);
      let telemetry;
      if (state.stage >= 3) {
        // Sneak-path trap: the readouts are measured values (readCell), not
        // the true conductances; the sneak meters show how noisy each read is.
        const Gp = readCell(
          state.board.xs,
          state.board.plus.row,
          state.board.plus.col,
          state.readPath
        );
        const Gm = readCell(
          state.board.xs,
          state.board.minus.row,
          state.board.minus.col,
          state.readPath
        );
        telemetry = {
          measured: true,
          Gp,
          Gm,
          weight: Gp - Gm,
          total: Gp + Gm,
          sneakPlus: sneakLevel(Gp - trueMetrics.Gp, GAME.sneakMeters),
          sneakMinus: sneakLevel(Gm - trueMetrics.Gm, GAME.sneakMeters),
        };
      } else {
        telemetry = { measured: false, ...trueMetrics, sneakPlus: null, sneakMinus: null };
      }
      updateHud(refs, {
        stage: state.stage,
        status: state.status,
        alarms: state.alarms,
        maxAlarms: GAME.maxAlarms,
        telemetry,
        sel: state.sel,
        voltage: state.voltage,
        voltageMax: state.stage >= 2 ? GAME.voltage.max : GAME.voltage.stage1Max,
        polarity: state.polarity,
        widthMs: state.widthMs,
        readPath: state.readPath,
        outcome: state.outcome,
      });
      draw();
    };

    const reset = () => {
      state.board = createBoard(GAME);
      state.sel = { row: GAME.plusCell.row, col: GAME.plusCell.col };
      state.voltage = GAME.voltage.start;
      state.polarity = 1;
      state.widthMs = GAME.widthMs.start;
      state.stage = 1;
      state.status = "playing";
      state.alarms = 0;
      state.readPath = "column";
      state.outcome = null;
      ctx.complete.disabled = true;
      sync();
    };

    const refs = buildHud(panel, {
      onSelect(row, col) {
        if (state.status !== "playing") return;
        state.sel = { row, col };
        sync();
      },
      onVoltage(v) {
        if (state.status !== "playing") return;
        state.voltage = v;
        sync();
      },
      onPolarity() {
        if (state.status !== "playing") return;
        state.polarity = -state.polarity;
        sync();
      },
      onWidth(ms) {
        if (state.status !== "playing") return;
        state.widthMs = ms;
        sync();
      },
      onReadPath() {
        if (state.status !== "playing") return;
        state.readPath = state.readPath === "row" ? "column" : "row";
        sync();
      },
      onPulse() {
        if (state.status !== "playing") return;
        const before = pairMetrics(state.board);
        const v = state.polarity * state.voltage;
        const dt = state.widthMs * 1e-3; // ms -> s
        const xs = pulseCrossbar(state.board.xs, state.sel.row, state.sel.col, v, dt);
        state.board = { ...state.board, xs };
        const after = pairMetrics(state.board);
        const alarm = alarmRaised(before.total, after.total, GAME.alarmLimit);
        if (alarm) state.alarms += 1;
        const win = isWin(after.weight, after.total, GAME);
        const stageBefore = state.stage;
        state.stage = nextStage(state.stage, Math.abs(after.weight), GAME);
        state.status = nextStatus(state.status, win, state.alarms, GAME.maxAlarms);
        const unchanged = after.weight === before.weight && after.total === before.total;
        state.outcome =
          state.status === "won"
            ? { kind: "win", weight: after.weight, total: after.total }
            : state.status === "lost"
              ? { kind: "lost" }
              : alarm
                ? { kind: "alarm", weight: after.weight, total: after.total }
                : unchanged
                  ? { kind: "nowrite" }
                  : {
                      kind: "pulse",
                      weight: after.weight,
                      total: after.total,
                      stageUp: state.stage > stageBefore,
                    };
        if (state.status === "won") ctx.complete.disabled = false;
        sync();
      },
    });

    const onKey = (e) => {
      if (e.key === "r" || e.key === "R") reset();
    };
    window.addEventListener("keydown", onKey);

    canvas.addEventListener("click", (e) => {
      if (state.status !== "playing") return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return; // jsdom: no layout
      const px = ((e.clientX - rect.left) * CANVAS_W) / rect.width;
      const py = ((e.clientY - rect.top) * CANVAS_H) / rect.height;
      const hit = cellFromPoint(px, py, gridGeometry(CANVAS_W, CANVAS_H, state.board.n));
      if (hit) {
        state.sel = hit;
        sync();
      }
    });

    ctx.complete.disabled = true;
    sync();

    active = {
      destroy() {
        window.removeEventListener("keydown", onKey);
        ctx.container.innerHTML = "";
      },
    };
  },
  stop: stopActive,
};

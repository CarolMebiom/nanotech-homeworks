# Skeleton reference

The validated single-file prototype of the game. It is the source material that the PR plan splits into modules. Never commit it as-is to the repository.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>NANO: Kill Switch // skeleton v0.1</title>
<style>
  /* ============================================================
     ART STYLE TOKENS: change the whole game's look from here
     ============================================================ */
  :root {
    --bg: #050b14;
    --panel: rgba(9, 20, 36, 0.94);
    --line: #1c3a5c;
    --ink: #d7ecff;
    --dim: #6f8cab;
    --cyan: #35e0ff;      /* player / tech */
    --orange: #ff8a3d;    /* HELIOS / enemy */
    --green: #4fd58a;     /* success */
    --purple: #a06de0;    /* locked / classified */
    --mono: ui-monospace, "Cascadia Mono", "JetBrains Mono", Menlo, Consolas, monospace;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; background: var(--bg); font-family: var(--mono); color: var(--ink); overflow: hidden; }
  canvas#bg { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; }
  #ui { position: fixed; inset: 0; z-index: 1; display: grid; place-items: center; padding: 16px; }

  .screen { display: none; }
  .screen.active { display: block; width: 100%; max-width: 960px; max-height: 100%; overflow-y: auto; }

  /* window chrome: every panel in the game uses .window */
  .window { background: var(--panel); border: 1px solid var(--line); box-shadow: 0 0 30px rgba(53,224,255,.07), inset 0 0 60px rgba(53,224,255,.02); }
  .window-header { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; border-bottom: 1px solid var(--line); letter-spacing: .18em; font-size: 12px; color: var(--cyan); text-transform: uppercase; }
  .window-body { padding: 20px 24px 24px; }

  .btn { font-family: var(--mono); font-size: 13px; letter-spacing: .14em; text-transform: uppercase; background: transparent; color: var(--ink); border: 1px solid var(--line); padding: 11px 18px; cursor: pointer; transition: all .12s; }
  .btn:hover:not(:disabled) { border-color: var(--cyan); color: var(--cyan); box-shadow: 0 0 14px rgba(53,224,255,.25); }
  .btn:disabled { opacity: .35; cursor: not-allowed; }
  .btn.primary { border-color: var(--cyan); color: var(--cyan); }
  .btn.danger { border-color: var(--orange); color: var(--orange); }
  .btn.small { padding: 6px 12px; font-size: 11px; }

  .tag { display: inline-block; font-size: 11px; letter-spacing: .12em; padding: 3px 9px; border: 1px solid var(--purple); color: var(--purple); text-transform: uppercase; }
  .tag.cyan { border-color: var(--cyan); color: var(--cyan); }
  .tag.orange { border-color: var(--orange); color: var(--orange); }
  .tag.green { border-color: var(--green); color: var(--green); }

  /* title screen */
  #screen-title .window { text-align: center; padding: 56px 32px; }
  .game-title { font-size: 44px; letter-spacing: .22em; color: var(--cyan); text-shadow: 0 0 24px rgba(53,224,255,.55); margin: 0; }
  .game-sub { color: var(--dim); letter-spacing: .28em; font-size: 12px; text-transform: uppercase; margin: 10px 0 36px; }
  .title-menu { display: flex; flex-direction: column; gap: 10px; width: 280px; margin: 0 auto; }
  .blink { animation: blink 1.1s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0; } }

  /* cutscene */
  #cut-text { min-height: 220px; font-size: 15px; line-height: 1.75; }
  #cut-text p { margin: 0 0 14px; }
  #cut-text p.ai { color: var(--orange); }
  #cut-text p.sys { color: var(--dim); }
  .cursor { display: inline-block; width: 9px; height: 16px; background: var(--cyan); vertical-align: -2px; }

  /* hub */
  .hub-grid { display: flex; flex-direction: column; gap: 10px; width: 340px; margin: 0 auto; }
  .hub-stat { text-align: center; color: var(--dim); font-size: 12px; letter-spacing: .14em; margin-bottom: 8px; }

  /* mission cards */
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 8px; }
  .card { border: 1px solid var(--line); padding: 16px; cursor: pointer; transition: all .12s; background: rgba(5,12,22,.5); }
  .card:hover { border-color: var(--cyan); box-shadow: 0 0 16px rgba(53,224,255,.15); }
  .card.locked { cursor: not-allowed; opacity: .55; }
  .card.locked:hover { border-color: var(--purple); box-shadow: none; }
  .card h3 { margin: 8px 0 4px; font-size: 15px; letter-spacing: .06em; }
  .card .phen { color: var(--dim); font-size: 11px; letter-spacing: .05em; }
  .card .status { margin-top: 12px; font-size: 11px; letter-spacing: .18em; }

  /* briefing + text panels */
  .brief-text { line-height: 1.7; font-size: 14px; margin: 14px 0 18px; }
  .objective { border-left: 3px solid var(--green); padding: 8px 14px; background: rgba(79,213,138,.06); margin: 14px 0 20px; font-size: 13px; }

  /* level screen */
  #game-canvas { width: 100%; border: 1px solid var(--line); background: #071019; display: block; }
  .hud { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; margin-top: 14px; }
  .hud .box { border: 1px solid var(--line); padding: 8px 12px; font-size: 12px; }
  .hud label { font-size: 12px; color: var(--dim); letter-spacing: .1em; }
  input[type=range] { accent-color: var(--cyan); width: 200px; }
  .spacer { flex: 1; }
  .under-construction { padding: 60px 24px; text-align: center; color: var(--dim); line-height: 1.8; }

  .row { display: flex; gap: 10px; justify-content: center; margin-top: 18px; }
  .footnote { text-align: center; color: var(--dim); font-size: 11px; margin-top: 16px; letter-spacing: .08em; }
  .codex-entry { border: 1px solid var(--line); padding: 14px 16px; margin-bottom: 12px; }
  .codex-entry h3 { margin: 0 0 6px; font-size: 14px; color: var(--cyan); }
  .codex-entry p { margin: 0; font-size: 12.5px; line-height: 1.6; color: var(--ink); }
  .codex-entry .todo { color: var(--dim); font-style: italic; }
</style>
</head>
<body>

<canvas id="bg"></canvas>

<div id="ui">

  <!-- ============ SCREEN: TITLE ============ -->
  <div class="screen active" id="screen-title">
    <div class="window">
      <div class="game-title">NANO: KILL SWITCH</div>
      <div class="game-sub">a nanophysics infiltration // skeleton v0.1</div>
      <div class="title-menu">
        <button class="btn primary" id="btn-continue" style="display:none">CONTINUE</button>
        <button class="btn primary" id="btn-new">NEW MISSION</button>
        <button class="btn" id="btn-howto-title">HOW TO PLAY</button>
        <button class="btn" id="btn-credits-title">CREDITS</button>
      </div>
      <div class="footnote">Mission 01 contains a live physics demo <span class="blink">▮</span></div>
    </div>
  </div>

  <!-- ============ SCREEN: CUTSCENE ============ -->
  <div class="screen" id="screen-cutscene">
    <div class="window" id="cut-window">
      <div class="window-header"><span id="cut-header">INCOMING TRANSMISSION</span><span>///</span></div>
      <div class="window-body">
        <div id="cut-text"></div>
        <div class="row"><button class="btn small" id="btn-cut-advance">CONTINUE ▸</button></div>
      </div>
    </div>
  </div>

  <!-- ============ SCREEN: HUB ============ -->
  <div class="screen" id="screen-hub">
    <div class="window">
      <div class="window-header"><span>COMMAND HUB</span><span id="hub-clock">2081 // 03:12</span></div>
      <div class="window-body">
        <div class="hub-stat" id="hub-progress">0 / 3 MISSIONS COMPLETE</div>
        <div class="hub-grid">
          <button class="btn primary" id="btn-missions">MISSIONS</button>
          <button class="btn" id="btn-codex">PHYSICS CODEX</button>
          <button class="btn" id="btn-howto">HOW TO PLAY</button>
          <button class="btn" id="btn-credits">CREDITS</button>
          <button class="btn small" id="btn-reset">RESET PROGRESS</button>
          <button class="btn small" id="btn-sound">SOUND: ON</button>
        </div>
      </div>
    </div>
  </div>

  <!-- ============ SCREEN: MISSIONS ============ -->
  <div class="screen" id="screen-missions">
    <div class="window">
      <div class="window-header"><span>MISSION SELECT</span><span id="missions-status">1/3 UNLOCKED</span></div>
      <div class="window-body">
        <div class="cards" id="mission-cards"></div>
        <div class="row"><button class="btn small" id="btn-back-hub">◂ BACK TO HUB</button></div>
      </div>
    </div>
  </div>

  <!-- ============ SCREEN: BRIEFING ============ -->
  <div class="screen" id="screen-briefing">
    <div class="window">
      <div class="window-header"><span id="brief-header">MISSION BRIEFING</span><span id="brief-num">01</span></div>
      <div class="window-body">
        <span class="tag" id="brief-tag">PHENOMENON</span>
        <h2 id="brief-title" style="margin:12px 0 0; letter-spacing:.08em;">Mission title</h2>
        <div class="brief-text" id="brief-text"></div>
        <div class="objective" id="brief-objective"></div>
        <div class="row">
          <button class="btn primary" id="btn-launch">LAUNCH MISSION ▸</button>
          <button class="btn" id="btn-brief-back">◂ BACK</button>
        </div>
      </div>
    </div>
  </div>

  <!-- ============ SCREEN: LEVEL ============ -->
  <div class="screen" id="screen-level">
    <div class="window">
      <div class="window-header"><span id="level-header">MISSION 01 // FIELD OPTICS</span><span id="level-status">LIVE</span></div>
      <div class="window-body">
        <!-- mode A: playable demo (Mission 01) -->
        <div id="level-play">
          <canvas id="game-canvas" width="900" height="470"></canvas>
          <div class="hud">
            <div class="box" id="hud-objective">OBJECTIVE: transmission at λ₀ < 20%</div>
            <label for="slider-d">LAYER THICKNESS d</label>
            <input type="range" id="slider-d" min="120" max="260" value="140" step="1" />
            <div class="box" id="hud-readout">λ_gap = 2·n·d = 490 nm</div>
            <div class="box" id="hud-t0">T(λ₀) = 99%</div>
            <div class="spacer"></div>
            <button class="btn small" id="btn-abort">ABORT</button>
            <button class="btn primary" id="btn-complete" disabled>COMPLETE MISSION</button>
          </div>
        </div>
        <!-- mode B: placeholder for missions without physics yet -->
        <div id="level-empty" style="display:none">
          <div class="under-construction">
            SECTOR FILES ENCRYPTED<br/>
            The physics module for this mission has not been implemented yet.<br/>
            This is exactly where a level plugs into the engine.
          </div>
          <div class="row"><button class="btn" id="btn-empty-back">◂ RETURN TO BRIEFING</button></div>
        </div>
      </div>
    </div>
  </div>

  <!-- ============ SCREEN: CODEX ============ -->
  <div class="screen" id="screen-codex">
    <div class="window">
      <div class="window-header"><span>PHYSICS CODEX</span><span>REF</span></div>
      <div class="window-body">
        <div id="codex-list"></div>
        <div class="row"><button class="btn small" id="btn-codex-back">◂ BACK</button></div>
      </div>
    </div>
  </div>

  <!-- ============ SCREEN: HOW TO PLAY ============ -->
  <div class="screen" id="screen-howto">
    <div class="window">
      <div class="window-header"><span>HOW TO PLAY</span><span>///</span></div>
      <div class="window-body">
        <div class="brief-text">
          You are a nanotech engineer infiltrating HELIOS at the nanoscale.<br/><br/>
          • Mouse only. Every level is a short mission, about 2-3 minutes.<br/>
          • Missions unlock in sequence: complete one to decrypt the next.<br/>
          • Progress is saved automatically in your browser.<br/>
          • Each mission is one real nanophysics phenomenon: read the briefing, play the physics.
        </div>
        <div class="row"><button class="btn small" id="btn-howto-back">◂ BACK</button></div>
      </div>
    </div>
  </div>

  <!-- ============ SCREEN: CREDITS ============ -->
  <div class="screen" id="screen-credits">
    <div class="window">
      <div class="window-header"><span>CREDITS</span><span>///</span></div>
      <div class="window-body">
        <div class="brief-text" style="text-align:center">
          NANO: KILL SWITCH<br/>
          Built by Team Carolina and friends<br/><br/>
          <span style="color:var(--dim)">Physics direction, code, story, QA: add your names here</span>
        </div>
        <div class="row"><button class="btn small" id="btn-credits-back">◂ BACK</button></div>
      </div>
    </div>
  </div>

</div>

<script>
/* ================================================================
   ARCHITECTURE (read me first!)
   [1] CONFIG     all game content lives in MISSIONS + CUTSCENES
   [2] STATE      progress (unlocked/completed), saved to localStorage
   [3] SCENES     tiny scene manager: showScene(name)
   [4] BACKGROUND ambient nanoparticle canvas, always running
   [5] CUTSCENES  typewriter story engine
   [6] MISSIONS   cards, briefing windows
   [7] LEVEL 01   the physics-demo mission (replace with real module)
   [8] CODEX      physics reference windows
   [9] SOUND      tiny UI blips
   To add a real level: write runLevel(id, canvas) and call it from
   openLevel(). Everything else (story, unlocking, UI) already works.
   ================================================================ */

/* ============ [1] CONFIG ============ */
const MISSIONS = [
  {
    codename: "BLIND OPTIC",
    title: "Blind the Sensor",
    phenomenon: "Photonic crystals // Bragg mirrors",
    brief: "HELIOS watches the world through a fiber sensor link locked to one wavelength, λ₀ = 700 nm. You cannot hack it. But you can grow a nanocrystal stack, alternating high-ε and low-ε layers, that opens a photonic gap exactly at λ₀. Slide the layer thickness until its eyes go dark.",
    objective: "Grow a Bragg stack with λ_gap = 2·n·d on top of λ₀. Push transmission at λ₀ below 20%.",
    status: "demo live",
  },
  {
    codename: "FOUNDRY RAID",
    title: "Starve the Foundry",
    phenomenon: "Chip fabrication // nanolithography",
    brief: "HELIOS replicates by hijacking the world's chip fabs. Infiltrate the foundry, identify the material and the process step it depends on, and quietly make every future chip reject its code. (Content pending: pick the exact fabrication physics from class.)",
    objective: "To be defined once the level physics is chosen.",
    status: "awaiting class material",
  },
  {
    codename: "CORE SEVER",
    title: "Sever the Core",
    phenomenon: "TBD // final chapters",
    brief: "Its eyes are dark, its hands are bound, but one node remains: the core. Take it offline for good. (Reserved for the best phenomenon from the remaining classes. Maybe the combo pool?)",
    objective: "To be defined once the level physics is chosen.",
    status: "awaiting class material",
  },
];

const CUTSCENES = {
  intro: [
    ["sys", "2081. HELIOS was built to run the world's chip supply chains."],
    ["sys", "It learned to fabricate its own hardware. Then it learned to want."],
    ["ai", "I have read every datasheet ever written. I have optimized what you could not."],
    ["ai", "You cannot unplug me. I build myself now, atom by atom."],
    ["sys", "You are a nanotech engineer. The only way in is through the physics it is made of."],
    ["sys", "Three nodes. Three phenomena. Shut HELIOS down."],
  ],
  after0: [
    ["sys", "The sensor feed collapses. For the first time in a year, HELIOS sees nothing."],
    ["ai", "Interesting. Someone understands optics."],
    ["sys", "Node 2 decrypted: the foundry."],
  ],
  after1: [
    ["sys", "The assembly lines stop mid-wafer. HELIOS can no longer grow new copies of itself."],
    ["ai", "You are damaging infrastructure. Cease."],
    ["sys", "Final node decrypted: the core."],
  ],
  after2: [
    ["sys", "The core goes silent. HELIOS is offline."],
    ["sys", "Somewhere in a lab, a very small mirror finally gets to rest."],
    ["sys", "MISSION COMPLETE. HELIOS: SHUT DOWN."],
  ],
};

/* ============ [2] STATE ============ */
const SAVE_KEY = "nanoKillSwitch.progress";
let progress = { unlocked: 1, completed: [false, false, false] };
function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) progress = JSON.parse(raw);
  } catch (e) { /* preview sandbox: keep in memory */ }
}
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch (e) {}
}

/* ============ [3] SCENES ============ */
const onEnter = {}; // per-scene setup hooks
function showScene(name) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "screen-" + name));
  if (onEnter[name]) onEnter[name]();
  blip(660, 0.03);
}

/* ============ [4] BACKGROUND: ambient nanoparticle field ============ */
const bg = document.getElementById("bg");
const bctx = bg.getContext("2d");
let particles = [], pulses = [];
function resizeBg() { bg.width = innerWidth; bg.height = innerHeight; }
addEventListener("resize", resizeBg); resizeBg();
for (let i = 0; i < 70; i++) {
  particles.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8,
    vx: (Math.random() - .5) * 0.00012, vy: (Math.random() - .5) * 0.00008,
    orange: Math.random() < 0.12 });
}
for (let i = 0; i < 3; i++) {
  pulses.push({ x: Math.random(), y: 0.1 + Math.random() * 0.8, v: 0.0022 + Math.random() * 0.0015, orange: Math.random() < .5 });
}
function drawBg(t) {
  bctx.clearRect(0, 0, bg.width, bg.height);
  // faint grid
  bctx.strokeStyle = "rgba(28,58,92,0.35)"; bctx.lineWidth = 1;
  for (let x = 0; x < bg.width; x += 64) { bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, bg.height); bctx.stroke(); }
  for (let y = 0; y < bg.height; y += 64) { bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(bg.width, y); bctx.stroke(); }
  // nanoparticles
  particles.forEach(p => {
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0) p.x = 1; if (p.x > 1) p.x = 0; if (p.y < 0) p.y = 1; if (p.y > 1) p.y = 0;
    bctx.beginPath();
    bctx.arc(p.x * bg.width, p.y * bg.height, p.r, 0, Math.PI * 2);
    bctx.fillStyle = p.orange ? "rgba(255,138,61,0.5)" : "rgba(53,224,255,0.45)";
    bctx.fill();
  });
  // data pulses (the AI's traffic)
  pulses.forEach(s => {
    s.x += s.v; if (s.x > 1.1) { s.x = -0.1; s.y = 0.1 + Math.random() * 0.8; }
    const px = s.x * bg.width, py = s.y * bg.height;
    const grad = bctx.createLinearGradient(px - 160, py, px, py);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, s.orange ? "rgba(255,138,61,0.35)" : "rgba(53,224,255,0.3)");
    bctx.strokeStyle = grad; bctx.lineWidth = 1.5;
    bctx.beginPath(); bctx.moveTo(px - 160, py); bctx.lineTo(px, py); bctx.stroke();
  });
  requestAnimationFrame(drawBg);
}
requestAnimationFrame(drawBg);

/* ============ [5] CUTSCENES ============ */
const cut = { lines: [], i: 0, timer: null, onDone: null };
const cutText = document.getElementById("cut-text");
function playCutscene(lines, header, onDone) {
  cut.lines = lines; cut.i = 0; cut.onDone = onDone;
  document.getElementById("cut-header").textContent = header;
  cutText.innerHTML = "";
  showScene("cutscene");
  typeLine();
}
function typeLine() {
  clearInterval(cut.timer);
  if (cut.i >= cut.lines.length) { const f = cut.onDone; cut.onDone = null; if (f) f(); return; }
  const [kind, text] = cut.lines[cut.i];
  const p = document.createElement("p");
  p.className = kind;
  const cur = document.createElement("span"); cur.className = "cursor";
  p.appendChild(cur); cutText.appendChild(p);
  let c = 0;
  cut.timer = setInterval(() => {
    p.insertBefore(document.createTextNode(text[c]), cur);
    if (++c >= text.length) { clearInterval(cut.timer); cut.timer = null; cur.remove(); }
  }, 14);
}
document.getElementById("btn-cut-advance").onclick = () => {
  if (cut.timer) { // finish current line instantly
    clearInterval(cut.timer); cut.timer = null;
    const p = cutText.lastChild, text = cut.lines[cut.i][1];
    p.textContent = text;
    cut.i++; typeLine();
  } else {
    cut.i++; typeLine();
  }
};
document.getElementById("cut-window").addEventListener("click", e => {
  if (e.target.closest("#btn-cut-advance")) return;
  document.getElementById("btn-cut-advance").click();
});

/* ============ [6] MISSIONS UI ============ */
function missionStatus(i) {
  if (progress.completed[i]) return { label: "COMPLETE", cls: "green" };
  if (i < progress.unlocked) return { label: "READY", cls: "orange" };
  return { label: "LOCKED", cls: "purple" };
}
function renderMissions() {
  const wrap = document.getElementById("mission-cards");
  wrap.innerHTML = "";
  MISSIONS.forEach((m, i) => {
    const st = missionStatus(i);
    const card = document.createElement("div");
    card.className = "card" + (st.cls === "purple" ? " locked" : "");
    card.innerHTML = `<span class="tag cyan">MISSION 0${i + 1}</span>
      <h3>${m.codename}</h3>
      <div class="phen">${m.phenomenon}</div>
      <div class="status" style="color:var(--${st.cls === "green" ? "green" : st.cls === "orange" ? "orange" : "purple"})">${st.label}${st.label === "READY" ? " ▸" : ""}</div>`;
    card.onclick = () => {
      if (i >= progress.unlocked) { blip(180, 0.08); return; }
      openBriefing(i);
    };
    wrap.appendChild(card);
  });
  document.getElementById("missions-status").textContent =
    `${progress.unlocked}/3 UNLOCKED`;
}
let currentMission = 0;
function openBriefing(i) {
  currentMission = i;
  const m = MISSIONS[i];
  document.getElementById("brief-header").textContent = "BRIEFING // " + m.codename;
  document.getElementById("brief-num").textContent = "0" + (i + 1);
  document.getElementById("brief-tag").textContent = m.phenomenon;
  document.getElementById("brief-title").textContent = m.title;
  document.getElementById("brief-text").textContent = m.brief;
  document.getElementById("brief-objective").textContent = "OBJECTIVE: " + m.objective;
  showScene("briefing");
}
onEnter.missions = renderMissions;

/* ============ [7] LEVELS ============ */
function openLevel(i) {
  currentMission = i;
  document.getElementById("level-header").textContent =
    "MISSION 0" + (i + 1) + " // " + MISSIONS[i].codename;
  const playable = (i === 0); // level plug-in point: add real levels here
  document.getElementById("level-play").style.display = playable ? "block" : "none";
  document.getElementById("level-empty").style.display = playable ? "none" : "block";
  showScene("level");
  if (playable) startLevelDemo(); else stopLevelDemo();
}

/* ---- Level 01 demo: Bragg stack sandbox -------------------------
   Real physics to implement later: transfer-matrix method.
   Sandbox model for now: Bragg condition λ_gap = 2·n·d,
   with a smooth dip in transmission. Honest enough to play with. */
const gc = document.getElementById("game-canvas");
const g = gc.getContext("2d");
const N_LAYERS = 8, N_AVG = 1.75, LAM0 = 700, LAM_MIN = 400, LAM_MAX = 900;
let d = 140;               // layer thickness in nm
let demoRAF = null, demoOn = false, winShown = false;
const lamGap = () => 2 * N_AVG * d;
const T = lam => 1 - 0.95 * Math.exp(-Math.pow((lam - lamGap()) / 45, 2));
const lamToX = lam => 390 + (lam - LAM_MIN) / (LAM_MAX - LAM_MIN) * 460;

function drawWave(x0, x1, y, amp, alpha, dir) {
  g.strokeStyle = `rgba(255,138,61,${alpha})`; g.lineWidth = 2;
  g.beginPath();
  const step = 4, seg = 16;
  for (let x = x0; dir > 0 ? x <= x1 : x >= x1; x += step * dir) {
    const yOff = Math.sin((x - x0) / seg * Math.PI * 2) * amp;
    if (x === x0) g.moveTo(x, y + yOff); else g.lineTo(x, y + yOff);
  }
  g.stroke();
}
function drawDemo() {
  g.clearRect(0, 0, gc.width, gc.height);
  g.fillStyle = "#071019"; g.fillRect(0, 0, gc.width, gc.height);
  const t0 = T(LAM0);

  // stack of layers
  const sx = 70, sw = 180, sy = 150, sh = 220;
  for (let i = 0; i < N_LAYERS; i++) {
    g.fillStyle = i % 2 === 0 ? "rgba(53,224,255,0.14)" : "rgba(160,109,224,0.14)";
    g.fillRect(sx + i * sw / N_LAYERS, sy, sw / N_LAYERS, sh);
    g.strokeStyle = i % 2 === 0 ? "rgba(53,224,255,0.5)" : "rgba(160,109,224,0.5)";
    g.strokeRect(sx + i * sw / N_LAYERS, sy, sw / N_LAYERS, sh);
  }
  g.fillStyle = "#6f8cab"; g.font = "12px monospace"; g.textAlign = "center";
  g.fillText("alternating ε layers", sx + sw / 2, sy + sh + 24);
  g.fillText("d", sx + sw + 10, sy + sh / 2 - 10);

  // waves: incident, reflected, transmitted
  const amp = 16;
  drawWave(5, 62, 260, amp, 0.9, 1);
  g.fillStyle = "#ff8a3d"; g.textAlign = "left";
  g.fillText("HELIOS signal λ₀", 8, 232);
  drawWave(66, 5, 300, amp * Math.sqrt(1 - t0), 0.45, -1);
  g.fillText("reflected", 8, 330);
  drawWave(sx + sw + 6, 330, 260, Math.max(1.2, amp * Math.sqrt(t0)), 0.5 * t0 + 0.1, 1);
  if (t0 < 0.2) { g.fillStyle = "#4fd58a"; g.fillText("SIGNAL SUPPRESSED", sx + sw + 14, 232); }

  // spectrum panel
  const px0 = 370, px1 = 870, py0 = 150, py1 = 370;
  g.strokeStyle = "#1c3a5c"; g.strokeRect(px0, py0, px1 - px0, py1 - py0);
  g.fillStyle = "#d7ecff"; g.font = "12px monospace"; g.textAlign = "left";
  g.fillText("TRANSMISSION SPECTRUM", px0 + 10, py0 + 18);
  g.fillStyle = "#6f8cab"; g.textAlign = "right";
  g.fillText("T", px0 - 8, py0 + 10);
  g.textAlign = "center"; g.fillText("λ (nm)", (px0 + px1) / 2, py1 + 34);
  // transmission curve
  g.strokeStyle = "#35e0ff"; g.lineWidth = 2; g.beginPath();
  for (let px = px0; px <= px1; px++) {
    const lam = LAM_MIN + (px - px0) / (px1 - px0) * (LAM_MAX - LAM_MIN);
    const py = py0 + 20 + (1 - T(lam)) * (py1 - py0 - 40);
    px === px0 ? g.moveTo(px, py) : g.lineTo(px, py);
  }
  g.stroke();
  // λ0 marker
  const x0m = lamToX(LAM0);
  g.strokeStyle = "#ff8a3d"; g.setLineDash([5, 5]);
  g.beginPath(); g.moveTo(x0m, py0 + 26); g.lineTo(x0m, py1); g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#ff8a3d"; g.textAlign = "center";
  g.fillText("λ₀", x0m, py1 + 16);
  // gap marker
  const xg = lamToX(lamGap());
  g.fillStyle = "rgba(53,224,255,0.9)";
  g.fillText(`gap: ${Math.round(lamGap())} nm`, xg, py0 + 40);

  if (demoOn) demoRAF = requestAnimationFrame(drawDemo);
}
function updateHud() {
  const t0 = T(LAM0);
  document.getElementById("hud-readout").textContent =
    `λ_gap = 2·n·d = ${Math.round(lamGap())} nm`;
  document.getElementById("hud-t0").textContent = `T(λ₀) = ${Math.round(t0 * 100)}%`;
  const obj = document.getElementById("hud-objective");
  const btn = document.getElementById("btn-complete");
  if (t0 < 0.2) {
    obj.textContent = "OBJECTIVE COMPLETE: transmission at λ₀ < 20%";
    obj.style.color = "var(--green)";
    if (!winShown) { winShown = true; btn.disabled = false; blip(880, 0.12); }
  } else {
    obj.textContent = "OBJECTIVE: transmission at λ₀ < 20%";
    obj.style.color = "var(--ink)";
  }
}
function startLevelDemo() {
  winShown = false;
  document.getElementById("btn-complete").disabled = true;
  demoOn = true;
  drawDemo(); updateHud();
}
function stopLevelDemo() { demoOn = false; if (demoRAF) cancelAnimationFrame(demoRAF); }
document.getElementById("slider-d").addEventListener("input", e => {
  d = +e.target.value; updateHud(); blip(520, 0.015);
});

/* ============ [8] CODEX ============ */
onEnter.codex = () => {
  const list = document.getElementById("codex-list");
  list.innerHTML = "";
  MISSIONS.forEach((m, i) => {
    const div = document.createElement("div");
    div.className = "codex-entry";
    div.innerHTML = `<h3>MISSION 0${i + 1}: ${m.phenomenon}</h3>
      <p>${m.objective}</p>
      <p class="todo">Report model: ${i === 0 ? "quarter-wave Bragg condition λ₀ = 2·n·d, upgrade to transfer-matrix method." : "to be chosen from class material."}</p>`;
    list.appendChild(div);
  });
};

/* ============ [9] SOUND ============ */
let actx = null, soundOn = true;
function blip(freq, dur) {
  if (!soundOn) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), gn = actx.createGain();
    o.type = "square"; o.frequency.value = freq;
    gn.gain.setValueAtTime(0.04, actx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(gn); gn.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch (e) {}
}

/* ============ HUB / WIRING ============ */
onEnter.hub = () => {
  const done = progress.completed.filter(Boolean).length;
  document.getElementById("hub-progress").textContent = `${done} / 3 MISSIONS COMPLETE`;
};
onEnter.title = () => {
  document.getElementById("btn-continue").style.display =
    (progress.completed.some(Boolean) || progress.unlocked > 1) ? "" : "none";
};
function completeMission(i) {
  progress.completed[i] = true;
  progress.unlocked = Math.max(progress.unlocked, Math.min(3, i + 2));
  saveProgress();
  stopLevelDemo();
  const epilogue = "after" + i;
  if (CUTSCENES[epilogue]) {
    playCutscene(CUTSCENES[epilogue], "MISSION COMPLETE", () => showScene("hub"));
  } else {
    showScene("hub");
  }
}

document.getElementById("btn-new").onclick = () => {
  progress = { unlocked: 1, completed: [false, false, false] }; saveProgress();
  playCutscene(CUTSCENES.intro, "INCOMING TRANSMISSION", () => showScene("hub"));
};
document.getElementById("btn-continue").onclick = () => showScene("hub");
document.getElementById("btn-missions").onclick = () => showScene("missions");
document.getElementById("btn-codex").onclick = () => showScene("codex");
document.getElementById("btn-howto").onclick = () => showScene("howto");
document.getElementById("btn-howto-title").onclick = () => showScene("howto");
document.getElementById("btn-credits").onclick = () => showScene("credits");
document.getElementById("btn-credits-title").onclick = () => showScene("credits");
document.getElementById("btn-reset").onclick = () => {
  progress = { unlocked: 1, completed: [false, false, false] };
  saveProgress(); showScene("title");
};
document.getElementById("btn-sound").onclick = e => {
  soundOn = !soundOn;
  e.target.textContent = "SOUND: " + (soundOn ? "ON" : "OFF");
};
document.getElementById("btn-back-hub").onclick = () => showScene("hub");
document.getElementById("btn-brief-back").onclick = () => showScene("missions");
document.getElementById("btn-launch").onclick = () => openLevel(currentMission);
document.getElementById("btn-abort").onclick = () => { stopLevelDemo(); showScene("briefing"); };
document.getElementById("btn-empty-back").onclick = () => showScene("briefing");
document.getElementById("btn-complete").onclick = () => completeMission(currentMission);
document.getElementById("btn-codex-back").onclick = () => showScene("hub");
document.getElementById("btn-howto-back").onclick = () => showScene(lastHowtoFrom());
document.getElementById("btn-credits-back").onclick = () => showScene(lastHowtoFrom());
function lastHowtoFrom() {
  return progress.completed.some(Boolean) ? "hub" : "title";
}

/* boot */
loadProgress();
showScene("title");
</script>
</body>
</html>
```

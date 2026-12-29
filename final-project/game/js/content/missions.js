// MISSIONS config: all mission text lives here, separated from engine code.
// Teammates edit story wording in this file without touching any logic.
// Physics fields are placeholders until the team provides real models.

export const MISSIONS = [
  {
    codename: "BLIND OPTIC",
    title: "Blind the Sensor",
    phenomenon: "Photonic crystals // Bragg mirrors",
    brief:
      "HELIOS's morphology follows that of a human — its designers thought there was no better organism than humans, and they were wrong: HELIOS grew much past us, but its vision still mimics ours. It sees with cone photoreceptors, just like humans: three cone subtypes detect red light (L) with a peak at 560 nm [1], green light (M) with a peak around 530 nm [1], and blue light (S) with a peak at 420 nm [2]. Human perception is governed by the Weber-Fechner laws, which dictate that perception is influenced not only by the stimulus itself but by the contrast between that stimulus and its surroundings [3]. Human cones have a Weber fraction of around 0.14 [5] — the threshold luminance change ΔL relative to the luminance L — and HELIOS only registers a luminance change once it exceeds this fraction. Staying invisible therefore demands attenuating the transmitted light below that threshold: I/I₀ ≤ 0.14, an optical density of OD = −log₁₀(0.14) ≈ 0.85 [reference for the OD figure still needed]. Our Bragg mirrors only have to block 85% of the light.",
    objective:
      "Blind all three cone peaks with one Bragg-mirror panel per cone — 420 nm (S), 530 nm (M), 560 nm (L). Each mirror needs λB within ±0.5% of its peak and R ≥ 85%. The low-index layer is pinned to Al2O3 (n = 1.62, d2 = 50 nm); choose the high-index material and tune d1 within 49–54 nm (blue), 77–85 nm (green), or 97–99 nm (red), with θ exploration from 0–25°. The tabulated on-target angle intervals at the exact matching thicknesses are 0–11.9°, 0–11.8°, and 0–10.9°, respectively. Minimum stacks are 6, 6, and 12 physical layers (N = 3, 3, and 6 high/low periods), with each panel won at its minimum stack; the three mirrors share a hard maximum of 26 physical layers across edits and re-rolls. Panels start from randomized configurations (seed shown under the panels; RE-ROLL START for a new one).",
  },
  // Mission 02 draft wording below (team to finalize): folds the prototype's
  // two intro screens (DIY-AFM story + HELIOS briefing) into the briefing
  // screen so no engine changes were needed. The phenomenon line names the
  // three stage phenomena; confirm the final wording against the report.
  {
    codename: "FOUNDRY RAID",
    title: "Starve the Foundry",
    phenomenon: "Nanofabrication // self-assembly, spin valves & metasurfaces",
    brief:
      'HELIOS has seized control of the nanofabrication bay and calls human manufacturing "nonsense." You have hacked into the manual injector. Strange as it sounds, nanoscale work no longer requires an expensive, secure laboratory: atomic-force microscopy can be done DIY with the laser module of an old DVD or Blu-ray player, even with high school students ("From bits to biometrics:" doi:10.35848/1347-4065/adc746, 2025). This mission won\'t have you move particles with a probe — you fling them, merging complementary pairs to assemble what HELIOS forbids. Be warned: once HELIOS detects manual assembly, it actively sabotages your shots with nanoscale countermeasures that escalate through the three stages. Watch the orange drift vector and compensate for the AI\'s physics.',
    objective:
      "Clear all three stages before your injections run out. (1) SELF-ASSEMBLY: merge A+B and C+D pairs — goal AB 2/2, CD 2/2. (2) SPIN-VALVE ALIGNMENT: align parallel spins UP+UP and DOWN+DOWN (1 each) while the Skyrmion Hall drift curves your shots. (3) PHASE-MATCHED METASURFACE: pair +90° with -90° into 2 RESONANCE lenses at maximum drift. Aim against the orange drift vector; R resets a stage; COMPLETE MISSION unlocks when all three stages are cleared.",
  },
  // Mission 03 draft wording below (team to finalize): the thermal lockout
  // model from the level-03 physics report (GaN HEMT on diamond, TBR,
  // runaway). Inline [n] citations mirror the report's reference list.
  {
    codename: "CORE SEVER",
    title: "Sever the Core",
    phenomenon: "GaN-on-diamond power electronics // thermal boundary resistance & runaway",
    brief:
      "The last node is HELIOS's core — and the core runs on power. Its supply is a GaN HEMT on a diamond substrate: the channel dissipates I²R in a hotspot below a micron at the drain edge of the gate, and the heat escapes through the GaN layer, across the GaN/diamond interface — where a thermal boundary resistance (TBR) accounts for over half of the total thermal resistance [1][2] — and down through the diamond to the base plate. Because the channel resistance rises with temperature, more current means more heating means more resistance: a feedback loop that ends in thermal runaway past a critical current. You have the current source. Trip the transistor's own protection at 125 °C — a safety choice below the 150 °C limit [3] — and HELIOS powers down safely; push past the critical current and no steady state exists at all.",
    objective:
      "Dial the drain current with the slider and ENGAGE to commit. Win inside the window: the steady-state hotspot reaches the shutdown temperature (protection trips, HELIOS powers down safely) while the current stays below the critical current. Below the window HELIOS keeps running — dial higher; at or above the critical current no steady state exists and thermal runaway destroys the transistor (R resets). Watch the live telemetry and the cross-section gauge: the pointer must pass the green SHUTDOWN marker without running off the top of the scale.",
  },
];

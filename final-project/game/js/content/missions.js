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
      "Blind all three cone peaks with one independent Bragg-mirror panel per cone — 420 nm (S), 530 nm (M), 560 nm (L). Each mirror needs its Bragg wavelength λB within ±0.5% of the panel's peak and R ≥ 85% (OD ≈ 0.85, HELIOS's Weber-fraction threshold). The low-index layer is pinned (Al2O3, d2 = 50 nm, no control); experiment with the high-index material, its thickness d1 (chamber calibration window 44–49 nm), the incidence angle θ (0–25°), and the period count N. Panels are fully independent and each starts from a randomized configuration (seed shown under the panels; RE-ROLL START for a new one).",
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
  {
    codename: "CORE SEVER",
    title: "Sever the Core",
    phenomenon: "TBD // final chapters",
    brief:
      "Its eyes are dark, its hands are bound, but one node remains: the core. Take it offline for good. (Reserved for the best phenomenon from the remaining classes.)",
    objective: "To be defined once the level physics is chosen.",
  },
];

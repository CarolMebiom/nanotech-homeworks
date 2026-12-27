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
  {
    codename: "FOUNDRY RAID",
    title: "Starve the Foundry",
    phenomenon: "Chip fabrication // nanolithography",
    brief:
      "HELIOS replicates by hijacking the world's chip fabs. Infiltrate the foundry, identify the material and the process step it depends on, and quietly make every future chip reject its code. (Content pending: pick the exact fabrication physics from class.)",
    objective: "To be defined once the level physics is chosen.",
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

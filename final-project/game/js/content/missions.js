// MISSIONS config: all mission text lives here, separated from engine code.
// Teammates edit story wording in this file without touching any logic.
// Physics fields are placeholders until the team provides real models.

export const MISSIONS = [
  {
    codename: "BLIND OPTIC",
    title: "Blind the Sensor",
    phenomenon: "Photonic crystals // Bragg mirrors",
    brief:
      "HELIOS watches the world through three cone photoreceptors tuned to 420, 530, and 560 nm — blue, green, and red. You cannot hack it. But you can grow a nanocrystal stack, alternating high-ε and low-ε layers, that opens a photonic gap at each of those wavelengths. Tune the stack until all three of its eyes go dark.",
    objective:
      "Alternating high/low-index nanolayers create a photonic stop-band when each pair's optical path matches half the target wavelength. Blind all three cone peaks — 420, 530, then 560 nm — with R ≥ 85% at each. The low-index layer thickness is pinned per stage; experiment with the high-index material, its thickness, the light angle, and the layer count.",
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

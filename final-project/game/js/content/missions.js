// MISSIONS config: all mission text lives here, separated from engine code.
// Teammates edit story wording in this file without touching any logic.
// Physics fields are placeholders until the team provides real models.

export const MISSIONS = [
  {
    codename: "BLIND OPTIC",
    title: "Blind the Sensor",
    phenomenon: "Photonic crystals // Bragg mirrors",
    brief:
      "HELIOS watches the world through a fiber sensor link locked to one wavelength, λ₀ = 700 nm. You cannot hack it. But you can grow a nanocrystal stack, alternating high-ε and low-ε layers, that opens a photonic gap exactly at λ₀. Slide the layer thickness until its eyes go dark.",
    objective:
      "Grow a Bragg stack with λ_gap = 2·n·d on top of λ₀. Push transmission at λ₀ below 20%.",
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

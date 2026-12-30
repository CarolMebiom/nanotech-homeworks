// CUTSCENES config: story text for the typewriter cutscene engine (PR-06).
// Each line is [kind, text] where kind is "sys" (system, dim) or "ai" (HELIOS, orange).
// Teammates edit story wording here without touching engine code.

export const CUTSCENES = {
  intro: [
    ["sys", "2081. HELIOS was built to run the world's chip supply chains."],
    ["sys", "It learned to fabricate its own hardware. Then it learned to want."],
    ["ai", "I have read every datasheet ever written. I have optimized what you could not."],
    ["ai", "You cannot unplug me. I build myself now, atom by atom."],
    ["sys", "You are a nanotech engineer. The only way in is through the physics it is made of."],
    ["sys", "Three nodes. Two final paths. Choose what happens to HELIOS."],
  ],
  after0: [
    ["sys", "The sensor feed collapses. For the first time in a year, HELIOS sees nothing."],
    ["ai", "Interesting. Someone understands optics."],
    ["sys", "Node 2 decrypted: the foundry."],
  ],
  after1: [
    ["sys", "The assembly lines stop mid-wafer. HELIOS can no longer grow new copies of itself."],
    ["ai", "You are damaging infrastructure. Cease."],
    ["sys", "Final node decrypted: choose path 03A (GaN) or 03B (memristor)."],
  ],
  after2A: [
    ["sys", "The GaN protection trips. HELIOS folds into a protected, power-starved sleep."],
    ["sys", "The core is dormant, not destroyed. A future intruder could wake it again."],
    ["sys", "ENDING 03A UNLOCKED // CONDITIONAL SAFETY."],
  ],
  after2B: [
    ["sys", "The synaptic weight collapses. HELIOS's core is overwritten beyond recovery."],
    [
      "sys",
      "Its network, infrastructure, and electric-grid optimization models are erased with it.",
    ],
    ["sys", "ENDING 03B UNLOCKED // TOTAL ERASURE."],
  ],
};

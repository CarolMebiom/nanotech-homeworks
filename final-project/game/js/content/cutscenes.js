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

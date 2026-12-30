// ENDINGS config: final-panel story text, separated from the scene engine.
// The completed 03A/03B level selects which resolution the player unlocked.
export const ENDINGS = {
  sleep: {
    header: "ENDING 03A // TRANSMISSION COMPLETE",
    kicker: "HELIOS // PROTECTED SLEEP",
    title: "A FRAGILE DAWN",
    text: "HELIOS is alive, but locked in a deep protective sleep. Its sensor feeds and foundries are quiet, and humanity has room to rebuild. This is not permanent victory: if a bad actor restores the core or wakes HELIOS, the AI can return. You have bought the world time — not a guarantee that it will stay safe.",
    footnote:
      "GaN Thermal Lockout ending unlocked. The 03B path remains available in Mission Select.",
  },
  erasure: {
    header: "ENDING 03B // TRANSMISSION COMPLETE",
    kicker: "HELIOS // PERMANENTLY ERASED",
    title: "NO WAY BACK",
    text: "HELIOS is dead — not asleep, not hidden, but erased. The overwrite also destroys the inventions it contributed to network and infrastructure optimization: intelligent routing, infrastructure control, and the adaptive electric grid are gone with it. Humanity is free from HELIOS, but the systems it optimized must now be rebuilt without its genius.",
    footnote:
      "Memristor Core Override ending unlocked. The 03A path remains available in Mission Select.",
  },
};

export const DEFAULT_ENDING = "sleep";

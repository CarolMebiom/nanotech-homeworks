// Level 01 HUD: live readouts, objective state, COMPLETE button enable.
import { gapWavelength, transmission } from "../../physics/bragg.js";
import { LAM0, N_AVG } from "./render.js";
import { checkWin, formatReadout, formatT0 } from "./win.js";

// Recomputes the HUD from layer thickness d (nm). Returns the readout.
export function updateHud(hud, d) {
  const gap = gapWavelength(d, N_AVG);
  const t0 = transmission(LAM0, { d_nm: d, n_eff: N_AVG });
  hud.readout.textContent = formatReadout(gap);
  hud.t0.textContent = formatT0(t0);
  const won = checkWin(t0);
  hud.objective.textContent = won
    ? "OBJECTIVE COMPLETE: transmission at λ₀ < 20%"
    : "OBJECTIVE: transmission at λ₀ < 20%";
  hud.objective.style.color = won ? "var(--green)" : "var(--ink)";
  hud.complete.disabled = !won;
  return { gap, t0, won };
}

export function wireHud(hud, onChange) {
  hud.slider.addEventListener("input", () => onChange(Number(hud.slider.value)));
}

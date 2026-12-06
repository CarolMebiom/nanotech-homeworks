# Homework 3 — Reinventing the Marble Maze with SAF Skyrmions

Everything lives in the notebook **[homework3.ipynb](homework3.ipynb)**.

A classic marble maze rebuilt at the nanoscale: a He+ ion beam patterns the effective
anisotropy `Keff` of a SAF film into walls, floor, goal dimple and deadly holes, and a
synthetic antiferromagnetic (SAF) skyrmion is the marble.

| Maze piece | He+ treatment | Keff |
|---|---|---|
| Walls | un-irradiated, high anisotropy keeps the skyrmion on the board | max (34 kJ/m³) |
| Floor | irradiated so the skyrmion moves freely | Keff/2 |
| Goal | deeper well where the marble rests; MTJ readout | Keff/4 |
| Holes | high dose, magnetically dead; skyrmion annihilates | Keff = 0 or < 0 |
| Tilt | SOT current in the Pt layer pushes the skyrmion | — |

## Run it

Open `homework3.ipynb` in Google Colab (GPU runtime), run all cells:
- cells 1–2: parameters and the **analytical phase diagram** (also runs locally, no GPU);
- cells 3–5: the **mumax3 phase diagram** — one `.mx3` per anisotropy level, Néel skyrmion
  + `minimize()` per the Week-3 lecture, then Q / radius / ⟨mz⟩ vs Keff → `out/phase_diagram.png`.

First result: the skyrmion survives only near the wall's max Keff (D/Dc = 0.93 < 1,
d ≈ 224 nm via `d ≈ 2.7·Δ/√(1−(D/Dc)²)`);
at floor Keff/2, D/Dc = 1.31 > 1 — no isolated skyrmion. The anisotropy window is narrow.

## Files

- `homework3.ipynb` — the whole project (self-contained).
- `requirements.txt` — numpy, matplotlib, pyovf.
- `out/` — analytical results (embedded in the notebook too) and, after a Colab run,
  the mumax3 `results.csv` + `phase_diagram.png`.

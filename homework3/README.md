# Homework 3 — Reinventing the Marble Maze with SAF Skyrmions

A classic marble maze rebuilt at the nanoscale: a He+ ion beam patterns the
effective anisotropy `Keff` of a SAF film into walls, floor, goal dimple and
deadly holes, and a synthetic antiferromagnetic (SAF) skyrmion is the marble.

## Marble-maze mapping

| Maze piece | Treatment | Keff |
|---|---|---|
| Walls | un-irradiated, high anisotropy keeps the skyrmion on the board | `K_EFF_WALL` = 34 kJ/m^3 (max) |
| Floor | He+ beam lowers K so the skyrmion moves freely | `K_EFF_WALL / 2` |
| Goal | deeper He+ well where the marble rests; detected with an MTJ | `K_EFF_WALL / 4` |
| Holes | high He+ dose, magnetically dead; skyrmion annihilates (MTJs on both sides detect the "loss") | `Keff = 0` or `< 0` |
| Tilt | spin-orbit torque (SOT) current in the Pt layer pushes the skyrmion | — |

Stack: Pt(3)/Co(1.58)/Ru(0.85)/Pt(0.5)/Co(1.58)/Ru(0.85)/Ta(1.5), modelled as
one effective layer with doubled `A` and `D` (see `params.py`).

## Files

- `params.py` — material constants and derived quantities (Keff, wall width,
  Dc, D/Dc, skyrmion diameter). Run `python3 params.py`.
- `analytical_phase_diagram.py` — phase diagram from the D < Dc criterion,
  no GPU needed. Run `python3 analytical_phase_diagram.py`.
- `run_phase_diagram.py` — writes one `.mx3` per Keff, runs **mumax3**, reads
  `table.txt` + the final `.ovf`, computes topological charge Q, `<mz>` and
  skyrmion radius; writes `out/results.csv` and `out/phase_diagram.png`.
- `analyze_ovf.py` — Q, skyrmion radius and phase classification from an .ovf.
- `out/` — results (analytical now; mumax3 results after running on a GPU).

## Running the mumax3 phase diagram

mumax3 needs a CUDA GPU — use Google Colab as in `spintronics/mumax3.ipynb`:

```bash
pip install numpy matplotlib pyovf
python3 run_phase_diagram.py
```

Each case initializes a Néel skyrmion (`m = NeelSkyrmion(1, -1)`) in a
1 µm disk and minimizes, exactly like step 4 of the practical lecture, with
`Ku1 = Keff` (the thin-film demagnetizing term is already subtracted in Keff).

## First result (analytical)

With `D_pair = 1.24 mJ/m^2`, the critical DMI at the wall anisotropy is
`Dc = 1.33 mJ/m^2`, so `D/Dc = 0.93` — already close to 1. Halving Keff
(floor) pushes `D/Dc` to 1.31 > 1: there is no isolated skyrmion anymore
(it expands into a stripe/spiral or annihilates). At Keff = 0 or below, the
film is in-plane/dead and the skyrmion is gone. So the anisotropy window in
which the marble exists is narrow — only the high-K walls keep a (metastable)
skyrmion. The mumax3 run confirms or refines this.

## Next steps

- Build the actual labyrinth geometry (regional `Ku1` via `SetGeom`/shapes)
  and move the skyrmion with an SOT current pulse.
- Add MTJ readout at goal and holes.

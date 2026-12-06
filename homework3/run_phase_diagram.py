#!/usr/bin/env python3
"""Phase diagram of a SAF skyrmion vs effective anisotropy Keff (mumax3 + python).

For each maze region (wall, floor, goal, K=0, K<0) this script writes one
.mumax3 script, runs mumax3, then reads table.txt and the final .ovf snapshot
to get the topological charge Q, average mz and skyrmion radius. It writes
results.csv and phase_diagram.png.

mumax3 needs a CUDA GPU, so run this where mumax3 is installed, e.g. Google
Colab as in spintronics/mumax3.ipynb:

    python3 run_phase_diagram.py            # full mumax3 phase diagram
    python3 run_phase_diagram.py --analytic # fallback: analytical estimate only
"""
import argparse
import csv
import glob
import os
import shutil
import subprocess
import sys

import numpy as np

import params
from analyze_ovf import analyze_snapshot

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")

# (label, Keff in J/m^3): the five anisotropy levels of the marble maze
CASES = [
    ("wall_Kmax", params.K_EFF_WALL),
    ("floor_Kmax2", params.K_EFF_WALL / 2),
    ("goal_Kmax4", params.K_EFF_WALL / 4),
    ("dead_K0", 0.0),
    ("negative_K", -params.K_EFF_WALL / 4),
]

GRID = 256
CELL = 4e-9          # m; wall parameter delta ~ 30 nm, so 4 nm cells resolve it
DISK = 1.0e-6        # m diameter, fits the ~200 nm skyrmion

MX3_TEMPLATE = """// homework3 phase diagram: SAF skyrmion at Keff = {keff:.6e} J/m^3 ({label})
SetGridSize({grid}, {grid}, 1)
SetCellSize({cell:.1e}, {cell:.1e}, 1e-9)
SetGeom(Circle({disk:.1e}))
Msat  = 1.43e6                  // A/m
Aex   = 32e-12                  // J/m, SAF pair (2x single layer)
Dind  = 1.24e-3                 // J/m^2, SAF pair (2x single layer)
Ku1   = {keff:.6e}              // effective anisotropy; thin-film demag already subtracted
AnisU = vector(0, 0, 1)
alpha = 0.3
m = NeelSkyrmion(1, -1)         // core down in an up background
TableAdd(ext_topologicalcharge)
TableAdd(mz)
minimize()
TableSave()
save(m)
"""


def write_mx3(label, keff):
    path = os.path.join(HERE, f"{label}.mx3")
    with open(path, "w") as f:
        f.write(MX3_TEMPLATE.format(label=label, keff=keff, grid=GRID,
                                    cell=CELL, disk=DISK))
    return path


def run_mumax(mx3_path):
    outdir = mx3_path[:-4] + ".out"
    if os.path.isdir(outdir):
        shutil.rmtree(outdir)
    subprocess.run(["mumax3", mx3_path], check=True, cwd=HERE)
    table = os.path.join(outdir, "table.txt")
    snaps = sorted(glob.glob(os.path.join(outdir, "m*.ovf")))
    if not snaps:
        raise RuntimeError(f"no .ovf snapshots in {outdir}")
    return table, snaps[-1]


def parse_table(table):
    data = np.loadtxt(table, comments="#")
    header = open(table).readline().strip("# \n").split()
    return {name: data[-1, i] for i, name in enumerate(header)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--analytic", action="store_true",
                    help="skip mumax3, only write the analytical estimate")
    args = ap.parse_args()

    os.makedirs(OUT, exist_ok=True)
    if shutil.which("mumax3") is None and not args.analytic:
        print("mumax3 not found on this machine (it needs a CUDA GPU).")
        print("Run this script in Google Colab, see spintronics/mumax3.ipynb,")
        print("or use --analytic for the analytical estimate only.")
        sys.exit(1)

    rows = []
    for label, keff in CASES:
        print(f"--- {label}: Keff = {keff:.4e} J/m^3")
        if args.analytic:
            rows.append({"label": label, "Keff": keff, "Q": np.nan,
                         "mz": np.nan, "radius_nm": np.nan, "phase": "n/a"})
            continue
        mx3 = write_mx3(label, keff)
        table, snap = run_mumax(mx3)
        stats = analyze_snapshot(snap, cell_size=(CELL, CELL))
        row = {"label": label, "Keff": keff, **stats,
               "Q_mumax": parse_table(table)["Q"]}
        rows.append(row)
        print(f"    Q = {row['Q']:+.3f}, <mz> = {row['mz']:+.3f}, "
              f"R = {row['radius_nm']:.0f} nm -> {row['phase']}")

    csv_path = os.path.join(OUT, "results.csv")
    with open(csv_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    print(f"wrote {csv_path}")

    plot(rows, os.path.join(OUT, "phase_diagram.png"))


def plot(rows, png_path):
    import matplotlib.pyplot as plt
    labels = [r["label"] for r in rows]
    keff = np.array([r["Keff"] for r in rows]) / 1e3  # kJ/m^3
    q = np.array([r["Q"] for r in rows])
    mz = np.array([r["mz"] for r in rows])
    rad = np.array([r["radius_nm"] for r in rows])
    phases = [r["phase"] for r in rows]

    fig, axes = plt.subplots(1, 3, figsize=(15, 4.5))
    x = np.arange(len(rows))
    axes[0].bar(x, q, color=["tab:blue" if p == "skyrmion" else "tab:red"
                             for p in phases])
    axes[0].axhline(-1, ls="--", c="k", lw=0.8)
    axes[0].set_ylabel("topological charge Q")
    axes[0].set_title("skyrmion present?")
    axes[1].bar(x, rad)
    axes[1].set_ylabel("skyrmion radius (nm)")
    axes[1].set_title("skyrmion size")
    axes[2].bar(x, mz)
    axes[2].set_ylabel("<mz>")
    axes[2].set_title("average magnetisation")
    for ax in axes:
        ax.set_xticks(x)
        ax.set_xticklabels([f"{l}\nK={k:.1f}" for l, k in zip(labels, keff)],
                           rotation=30, ha="right", fontsize=8)
    fig.suptitle("SAF skyrmion phase diagram vs effective anisotropy Keff "
                 "(mumax3, minimized Neel skyrmion)")
    fig.tight_layout()
    fig.savefig(png_path, dpi=150)
    print(f"wrote {png_path}")


if __name__ == "__main__":
    main()

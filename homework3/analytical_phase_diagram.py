#!/usr/bin/env python3
"""Analytical phase diagram: what happens to the SAF skyrmion at each Keff.

No GPU needed. Uses the same criteria as the write-up: an isolated skyrmion
can only exist while D < Dc = (4/pi)sqrt(A*Keff) and Keff > 0. Produces
out/analytical_results.csv and out/analytical_phase_diagram.png; compare with
the mumax3 results from run_phase_diagram.py.
"""
import csv
import math
import os

import numpy as np

import params

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")

CASES = [
    ("wall (max Keff)", params.K_EFF_WALL),
    ("floor (Keff/2)", params.K_EFF_WALL / 2),
    ("goal (Keff/4)", params.K_EFF_WALL / 4),
    ("hole (Keff=0)", 0.0),
    ("negative (Keff<0)", -params.K_EFF_WALL / 4),
]


def predict(keff):
    """Predicted state of an initialized skyrmion after relaxation."""
    if keff <= 0:
        return "no skyrmion (in-plane or magnetically dead)", math.nan, math.nan
    dc = params.d_crit(keff)
    ratio = params.D_PAIR / dc
    if ratio >= 1:
        return ("no isolated skyrmion (D > Dc: expands to stripe/spiral "
                "or annihilates)", ratio, math.inf)
    d_sk = params.skyrmion_diameter(keff)
    return "skyrmion survives (Q = -1, metastable)", ratio, d_sk


def main():
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for label, keff in CASES:
        state, ratio, d_sk = predict(keff)
        rows.append({"label": label, "Keff_J_m3": keff,
                     "Dc_mJ_m2": params.d_crit(keff) * 1e3 if keff > 0 else "",
                     "D_over_Dc": round(ratio, 3) if not math.isnan(ratio) else "",
                     "skyrmion_diameter_nm":
                     round(d_sk * 1e9) if math.isfinite(d_sk) else "inf",
                     "predicted_state": state})
        print(f"{label:22s} Keff={keff:10.3e}  D/Dc={rows[-1]['D_over_Dc']}"
              f"  d_sk={rows[-1]['skyrmion_diameter_nm']} nm")
        print(f"    -> {state}")

    csv_path = os.path.join(OUT, "analytical_results.csv")
    with open(csv_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    print(f"wrote {csv_path}")

    plot(rows, os.path.join(OUT, "analytical_phase_diagram.png"))


def plot(rows, png_path):
    import matplotlib.pyplot as plt
    labels = [r["label"] for r in rows]
    keff = np.array([r["Keff_J_m3"] for r in rows]) / 1e3
    ratio = np.array([float(r["D_over_Dc"]) if r["D_over_Dc"] != ""
                      else np.nan for r in rows])
    dsk = np.array([float(r["skyrmion_diameter_nm"])
                    if r["skyrmion_diameter_nm"] != "inf" else np.nan
                    for r in rows])
    colors = ["tab:blue" if "survives" in r["predicted_state"] else "tab:red"
              for r in rows]

    fig, axes = plt.subplots(1, 2, figsize=(12, 4.5))
    x = np.arange(len(rows))
    axes[0].bar(x, np.nan_to_num(ratio), color=colors)
    axes[0].axhline(1.0, ls="--", c="k", lw=0.8, label="D = Dc")
    axes[0].set_ylabel("D / Dc")
    axes[0].set_title("DMI vs critical value (skyrmion needs D < Dc)")
    axes[0].legend()
    axes[1].bar(x, np.nan_to_num(dsk), color=colors)
    axes[1].set_ylabel("skyrmion diameter (nm)")
    axes[1].set_title("estimated skyrmion size")
    for ax in axes:
        ax.set_xticks(x)
        ax.set_xticklabels([f"{l}\nK={k:.1f}" for l, k in zip(labels, keff)],
                           rotation=30, ha="right", fontsize=8)
    fig.suptitle("Analytical phase diagram: SAF skyrmion vs Keff "
                 "(D_pair = 1.24 mJ/m^2, A_pair = 32 pJ/m)")
    fig.tight_layout()
    fig.savefig(png_path, dpi=150)
    print(f"wrote {png_path}")


if __name__ == "__main__":
    main()

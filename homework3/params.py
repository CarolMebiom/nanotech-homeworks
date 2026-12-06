"""Material parameters and derived quantities for the SAF marble maze.

Stack: Pt(3)/Co(1.58)/Ru(0.85)/Pt(0.5)/Co(1.58)/Ru(0.85) capped with Ta(1.5).
Single-layer values approximated from the experimental section of [6]:
  K_top = 1.294 MJ/m^3, K_bottom = 1.31 MJ/m^3, A = 16 pJ/m,
  D = 0.62 mJ/m^2, Ms = 1.43 MA/m.

The SAF is modelled as one effective magnetic layer: both Co layers
contribute, so A and D are doubled (A_pair, D_pair).
"""
import math

MU0 = 4e-7 * math.pi  # vacuum permeability, H/m

# Single Co layer (from [6], approximated)
K_TOP = 1.294e6    # J/m^3, uniaxial anisotropy top Co
K_BOTTOM = 1.31e6  # J/m^3, uniaxial anisotropy bottom Co
A = 16e-12         # J/m, exchange stiffness
D = 0.62e-3        # J/m^2, interfacial DMI
MS = 1.43e6        # A/m, saturation magnetisation

# SAF pair (effective single layer)
A_PAIR = 2 * A     # 32 pJ/m
D_PAIR = 2 * D     # 1.24 mJ/m^2


def keff(k):
    """Effective anisotropy: Keff = K - mu0*Ms^2/2 (shape term of a thin film)."""
    return k - 0.5 * MU0 * MS ** 2


K_EFF_TOP = keff(K_TOP)
K_EFF_BOTTOM = keff(K_BOTTOM)

# Maze regions (He+ ion beam lowers K of the irradiated blocks)
K_EFF_WALL = K_EFF_TOP + K_EFF_BOTTOM  # walls: un-irradiated, maximum Keff
K_EFF_FLOOR = K_EFF_WALL / 2           # floor: irradiated once
K_EFF_GOAL = K_EFF_WALL / 4            # goal dimple: deeper irradiation
K_EFF_DEAD = 0.0                       # holes: high dose, magnetically dead


def wall_width(k_eff, a=A_PAIR):
    """Domain-wall width parameter delta = sqrt(A/Keff)."""
    return math.sqrt(a / k_eff)


def d_crit(k_eff, a=A_PAIR):
    """Critical DMI Dc = (4/pi)*sqrt(A*Keff)."""
    return 4 / math.pi * math.sqrt(a * k_eff)


def skyrmion_diameter(k_eff, d=D_PAIR, a=A_PAIR):
    """Estimated skyrmion diameter; infinite when D/Dc >= 1 (no isolated skyrmion)."""
    r = d / d_crit(k_eff, a)
    if r >= 1:
        return math.inf
    return 2.5 * math.sqrt(a / k_eff) * r / math.sqrt(1 - r ** 2)


def summary():
    rows = [
        ("top Co", K_TOP, K_EFF_TOP),
        ("bottom Co", K_BOTTOM, K_EFF_BOTTOM),
        ("SAF pair = maze WALL (max Keff)", K_TOP + K_BOTTOM, K_EFF_WALL),
        ("maze FLOOR (Keff/2)", None, K_EFF_FLOOR),
        ("maze GOAL (Keff/4)", None, K_EFF_GOAL),
        ("maze HOLE (Keff = 0)", None, K_EFF_DEAD),
    ]
    print(f"{'region':38s} {'K [J/m^3]':>12s} {'Keff [J/m^3]':>14s} "
          f"{'Dc [mJ/m^2]':>12s} {'D/Dc':>6s} {'d_sk [nm]':>10s}")
    for name, k, ke in rows:
        if ke > 0:
            dc = d_crit(ke)
            ratio = D_PAIR / dc
            dsk = skyrmion_diameter(ke)
            dsk_s = f"{dsk*1e9:.0f}" if math.isfinite(dsk) else "inf"
            print(f"{name:38s} {'' if k is None else format(k, '12.3e')} "
                  f"{ke:14.3e} {dc*1e3:12.3f} {ratio:6.2f} {dsk_s:>10s}")
        else:
            print(f"{name:38s} {'' if k is None else format(k, '12.3e')} "
                  f"{ke:14.3e} {'--':>12s} {'--':>6s} {'--':>10s}")
    print()
    print(f"wall width parameter delta = sqrt(A_pair/Keff_wall) = "
          f"{wall_width(K_EFF_WALL)*1e9:.1f} nm "
          f"(pi*delta = {math.pi*wall_width(K_EFF_WALL)*1e9:.0f} nm)")


if __name__ == "__main__":
    summary()

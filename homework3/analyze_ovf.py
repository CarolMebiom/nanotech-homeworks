"""Read mumax3 .ovf snapshots and extract skyrmion observables.

pyovf reads the OVF 2.0 binary; the data array has shape
(nz, ny, nx, 3) = (z, y, x, (mx, my, mz)).
"""
import numpy as np


def load_m(path):
    import pyovf
    data = pyovf.read(path).data
    if data.shape[0] != 1:
        raise ValueError(f"expected a single layer, got nz={data.shape[0]}")
    return data[0]  # (ny, nx, 3)


def topological_charge(m, cell_size):
    """Q = (1/4pi) * sum m . (dm/dx x dm/dy) dx dy over the grid."""
    dx, dy = cell_size
    mx, my, mz = m[..., 0], m[..., 1], m[..., 2]
    dmx_dx = np.gradient(mx, dx, axis=1)
    dmx_dy = np.gradient(mx, dy, axis=0)
    dmy_dx = np.gradient(my, dx, axis=1)
    dmy_dy = np.gradient(my, dy, axis=0)
    dmz_dx = np.gradient(mz, dx, axis=1)
    dmz_dy = np.gradient(mz, dy, axis=0)
    cx = dmy_dx * dmz_dy - dmz_dx * dmy_dy
    cy = dmz_dx * dmx_dy - dmx_dx * dmz_dy
    cz = dmx_dx * dmy_dy - dmy_dx * dmx_dy
    q = (mx * cx + my * cy + mz * cz) * dx * dy / (4 * np.pi)
    return float(np.sum(q))


def skyrmion_radius(m, cell_size):
    """Radius of the down-core (mz < 0) from its area: R = sqrt(A_core/pi)."""
    dx, dy = cell_size
    core_cells = int(np.sum(m[..., 2] < 0))
    if core_cells == 0:
        return 0.0
    return float(np.sqrt(core_cells * dx * dy / np.pi))


def classify(q, mz):
    """Rough phase label from topological charge and average mz."""
    if abs(q) > 0.5:
        return "skyrmion"
    if abs(mz) > 0.8:
        return "uniform (skyrmion collapsed)"
    return "in-plane / no skyrmion"


def analyze_snapshot(path, cell_size=(4e-9, 4e-9)):
    m = load_m(path)
    q = topological_charge(m, cell_size)
    mz = float(np.mean(m[..., 2]))
    radius = skyrmion_radius(m, cell_size)
    return {"Q": q, "mz": mz, "radius_nm": radius * 1e9,
            "phase": classify(q, mz)}

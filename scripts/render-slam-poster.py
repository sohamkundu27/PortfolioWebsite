#!/usr/bin/env python3
"""Render the hero/project-tile SLAM poster from the real trajectory + the
procedural point field, using an oblique look-at projection matching the
three.js hero camera's rough vantage point.

Rerun after changing the accent color:
    python3 scripts/render-slam-poster.py
"""
import json
import os
import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ACCENT = "#006EFE"  # keep in sync with --accent in src/app/globals.css

traj = np.array(json.load(open(os.path.join(ROOT, "public/data/slam-trajectory.json")))["points"])
field = np.array(json.load(open(os.path.join(ROOT, "public/data/hero-point-field.json")))["points"])


def look_at_project(points, eye, target, up, fov_deg, aspect):
    forward = target - eye
    forward = forward / np.linalg.norm(forward)
    right = np.cross(forward, up)
    right = right / np.linalg.norm(right)
    true_up = np.cross(right, forward)
    rel = points - eye
    x_cam = rel @ right
    y_cam = rel @ true_up
    z_cam = rel @ forward
    z_cam = np.clip(z_cam, 0.1, None)
    f = 1 / np.tan(np.radians(fov_deg) / 2)
    x_ndc = (x_cam / z_cam) * f / aspect
    y_ndc = (y_cam / z_cam) * f
    return x_ndc, y_ndc, z_cam


start = traj[0]
mid = traj[len(traj) // 3]
eye = start + np.array([-6, 5.5, -9])
target = mid

aspect = 1920 / 1080
xt, yt, zt = look_at_project(traj, eye, target, np.array([0, 1, 0]), 55, aspect)
xf, yf, zf = look_at_project(field, eye, target, np.array([0, 1, 0]), 55, aspect)

fig = plt.figure(figsize=(19.2, 10.8), dpi=100)
ax = fig.add_axes([0, 0, 1, 1])
ax.set_facecolor("#0A0B0C")
fig.patch.set_facecolor("#0A0B0C")
ax.axis("off")

depth_norm = (zf - zf.min()) / (zf.max() - zf.min() + 1e-6)
sizes = 2.2 + (1 - depth_norm) * 5
alphas = 0.15 + (1 - depth_norm) * 0.45
colors = np.tile(np.array([232 / 255, 230 / 255, 225 / 255]), (len(xf), 1))
ax.scatter(xf, yf * (1080 / 1920), s=sizes, c=colors, alpha=alphas, linewidths=0)

ax.plot(xt, yt * (1080 / 1920), color=ACCENT, linewidth=2.2, alpha=0.95, solid_capstyle="round")
ax.scatter(xt[::40], yt[::40] * (1080 / 1920), s=10, c=ACCENT, alpha=0.5, linewidths=0)

ax.set_xlim(-1, 1)
ax.set_ylim(-1080 / 1920, 1080 / 1920)

out_poster = os.path.join(ROOT, "public/images/hero-poster.png")
out_source = os.path.join(ROOT, "public/images/source/slam-trajectory.png")
fig.savefig(out_poster, facecolor="#0A0B0C")
fig.savefig(out_source, facecolor="#0A0B0C")
print(f"wrote {out_poster}")
print(f"wrote {out_source}")

# --- Second, distinct render for the project tile: a true top-down survey
# map (looking straight down -Y) instead of the hero's oblique flythrough, so
# the two don't show the same picture. Real path length (3.72 km, from the
# repo's own metrics.json) calibrates an honest scale bar.
x, z = traj[:, 0], traj[:, 2]
seg = np.sqrt(np.diff(x) ** 2 + np.diff(z) ** 2)
normalized_path_units = seg.sum()
REAL_PATH_KM = 3.7242
units_per_km = normalized_path_units / REAL_PATH_KM
scale_bar_km = 1.0
scale_bar_units = units_per_km * scale_bar_km

fig2 = plt.figure(figsize=(16, 10), dpi=120)
ax2 = fig2.add_axes([0, 0, 1, 1])
ax2.set_facecolor("#0A0B0C")
fig2.patch.set_facecolor("#0A0B0C")
ax2.axis("off")
ax2.set_aspect("equal")

margin = 1.6
ax2.set_xlim(x.min() - margin, x.max() + margin)
ax2.set_ylim(z.min() - margin, z.max() + margin)

# faint survey grid
grid_step = 2.0
gx0, gx1 = np.floor(ax2.get_xlim()[0] / grid_step) * grid_step, np.ceil(ax2.get_xlim()[1] / grid_step) * grid_step
gz0, gz1 = np.floor(ax2.get_ylim()[0] / grid_step) * grid_step, np.ceil(ax2.get_ylim()[1] / grid_step) * grid_step
for gx in np.arange(gx0, gx1 + grid_step, grid_step):
    ax2.plot([gx, gx], [gz0, gz1], color="#1F2327", linewidth=0.6, zorder=0)
for gz in np.arange(gz0, gz1 + grid_step, grid_step):
    ax2.plot([gx0, gx1], [gz, gz], color="#1F2327", linewidth=0.6, zorder=0)

ax2.plot(x, z, color=ACCENT, linewidth=1.6, alpha=0.95, zorder=2)
ax2.scatter(x[0], z[0], s=70, facecolors="none", edgecolors="#E8E6E1", linewidths=1.3, zorder=3)
ax2.scatter(x[-1], z[-1], s=36, color=ACCENT, zorder=3)

# scale bar, calibrated from the real 3.7242 km path length
bar_x0 = ax2.get_xlim()[0] + margin * 0.3
bar_y = ax2.get_ylim()[0] + margin * 0.5
ax2.plot([bar_x0, bar_x0 + scale_bar_units], [bar_y, bar_y], color="#8B9096", linewidth=1.2, zorder=3)
ax2.text(
    bar_x0, bar_y + 0.35, f"{scale_bar_km:.0f} KM (REAL PATH LENGTH)",
    color="#8B9096", fontsize=9, family="monospace", zorder=3,
)

out_map = os.path.join(ROOT, "public/images/source/slam-map.png")
fig2.savefig(out_map, facecolor="#0A0B0C")
print(f"wrote {out_map}")

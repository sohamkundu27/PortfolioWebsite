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

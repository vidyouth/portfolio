"""Packs the output of house.py for the site: the rooms of both shapes, and their light in one picture each for day and night.

    python scripts/artwork/finish_house.py BAKE_DIR public/house [tile size: 1024]
"""
import gzip
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
TILE = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
ORDER = ["intro", "referrai", "rectifyclip", "logpulse", "vuln-triage", "intentbridge", "floorplan-rlvr", "quill", "hackforge"]
MOST = 1.6  # the brightest light the pictures can hold; house.js multiplies by it again
SPAN = 12  # the furthest corner from the middle of a room


def calm(a, r=2, e=0.05):
    """Takes the grain of the tracing out of a picture of light, but no edges."""
    a = a.astype(np.float32)
    total, weight = np.zeros_like(a), np.zeros(a.shape[:2] + (1,), np.float32)
    grey = a.mean(-1, keepdims=True)
    for _ in range(1):
        soft = np.mean([np.roll(grey, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1)], 0)
        for y in range(-r, r + 1):
            for x in range(-r, r + 1):
                w = np.exp(-(((np.roll(soft, (y, x), (0, 1)) - soft) / (e * (0.12 + soft) * 2)) ** 2) - (x * x + y * y) / (r * r * 1.5))
                total += np.roll(a, (y, x), (0, 1)) * w
                weight += w
    return total / weight


out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(3)


def picture(tiles, name, tile):
    sheet = np.zeros((tile * 3, tile * 3, 3), np.float32)
    for i, a in enumerate(tiles):
        im = np.stack([np.asarray(Image.fromarray(a[..., c]).resize((tile, tile), Image.BOX if a.shape[0] >= tile else Image.BICUBIC)) for c in range(3)], -1)
        sheet[i // 3 * tile:(i // 3 + 1) * tile, i % 3 * tile:(i % 3 + 1) * tile] = im
    v = np.clip(sheet / MOST, 0, 1)
    v = np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055) * 255
    v += rng.uniform(-0.5, 0.5, v.shape)  # so that soft light doesn't show steps
    Image.fromarray(np.clip(v + 0.5, 0, 255)[::-1].astype(np.uint8)).save(out / name, quality=86, method=6)


for shape, tile in (("wide", TILE), ("tall", TILE // 2)):
    head, body = {}, bytearray()
    day, night = [], []
    for i, slug in enumerate(ORDER):
        z = np.load(src / f"{shape}-{slug}.npz")
        v, idx = z["vert"], z["idx"]
        n = len(v)
        if shape == "wide" and slug in ("intro", "rectifyclip", "floorplan-rlvr", "quill"):
            # what leans on a wall grows with the wall on a wider screen, or the light behind it would no longer fit
            held = (abs(v[:, 3]) > 0.99) & (abs(v[:, 0]) < 8.28)
            v[held, 3] = v[held, 0] / 8.3
        rows = np.zeros(n, dtype=[("p", "<i2", 3), ("k", "i1"), ("mat", "u1"), ("n", "i1", 3), ("part", "u1"), ("uv", "<u2", 2), ("alt", "<i2", 3), ("none", "<i2")])
        # x across, y up, z towards you
        rows["p"] = np.round(np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1) / SPAN * 32767)
        rows["k"] = np.round(v[:, 3] * 127)
        rows["n"] = np.round(np.stack([v[:, 4], v[:, 6], -v[:, 5]], 1) * 127)
        rows["alt"] = np.round(np.stack([v[:, 11], v[:, 13], -v[:, 12]], 1) / SPAN * 32767)
        rows["mat"], rows["part"] = v[:, 9], v[:, 10]
        rows["uv"][:, 0] = np.round((i % 3 + v[:, 7]) / 3 * 65535)
        rows["uv"][:, 1] = np.round((i // 3 + v[:, 8]) / 3 * 65535)
        while len(body) % 4:
            body.append(0)
        head[slug] = {"at": len(body), "verts": n, "indices": len(idx), **json.loads(str(z["names"]))}
        # the middle and the size of everything that can move: across, up, towards you
        box = []
        for part in range(head[slug]["parts"]):
            q = v[v[:, 10] == part][:, [0, 2, 1]] * (1, 1, -1)
            box.append([round(float(c), 2) for c in (*q.min(0), *q.max(0))] if len(q) else [0] * 6)
        head[slug]["box"] = box
        body += rows.tobytes() + idx.astype("<u2").tobytes()
        sky, bounce, lamp = (calm(calm(z[k])) for k in ("sky", "bounce", "lamp"))
        day.append(sky * 0.72 + bounce * 1.15)
        night.append(lamp)
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    whole = struct.pack("<I", len(h)) + h + body
    (out / f"{shape}.bin").write_bytes(whole)
    (out / f"{shape}.pack").write_bytes(gzip.compress(whole, 9, mtime=0))
    picture(day, f"{shape}-day.webp", tile)
    picture(night, f"{shape}-night.webp", tile)
for f in sorted(out.iterdir()):
    print(f.name, f.stat().st_size // 1024, "KB")

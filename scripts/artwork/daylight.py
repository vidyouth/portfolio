"""Sunlight on a plaster wall, through windows that are not in the picture. It lies behind the text of a page (house.css),
so it is soft and light: multiply it with the colour of the wall.

    python scripts/artwork/daylight.py OUT_DIR [samples]
"""
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

out = Path(sys.argv[1])
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 96
out.mkdir(parents=True, exist_ok=True)


def solid(name, verts, faces, turn=0.0):
    """`turn` swings it round an upright line, like a window in the wall beside this one."""
    c, q = math.cos(turn), math.sin(turn)
    verts = [(x * c, y + x * q, z) for x, y, z in verts] if turn else verts
    d = bpy.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    return o


def pane(x0, x1, z0, z1, y):
    return [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]


def screen(holes, y, turn=0.0, size=40):
    """A wall in front of the wall, with holes: x0, x1, z0, z1. Cut into strips around them."""
    xs = sorted({-size, size, *(v for h in holes for v in h[:2])})
    zs = sorted({-size, size, *(v for h in holes for v in h[2:])})
    v, f = [], []
    for xa, xb in zip(xs, xs[1:]):
        for za, zb in zip(zs, zs[1:]):
            if any(h[0] <= xa and xb <= h[1] and h[2] <= za and zb <= h[3] for h in holes):
                continue
            f.append(tuple(range(len(v), len(v) + 4)))
            v += pane(xa, xb, za, zb, y)
    solid("screen", v, f, turn)


def windows(rows, cols, w, h, bar, x, z, y):
    return [(x + c * (w + bar), x + c * (w + bar) + w, z + r * (h + bar), z + r * (h + bar) + h) for r in range(rows) for c in range(cols)]


def leaves(n, box, y, seed, size):
    g = random.Random(seed)
    v, f = [], []
    for _ in range(n):
        x, z = g.uniform(*box[:2]), g.gauss((box[2] + box[3]) / 2, (box[3] - box[2]) / 4)
        a, s = g.uniform(0, math.tau), size * g.uniform(0.6, 1.3)
        yy = y + g.uniform(-1.6, 1.6)
        o = len(v)
        for t in range(8):  # a pointed leaf
            u = t / 8 * math.tau
            r = (math.cos(u) * s, math.sin(u) * s * 0.34 * (1 - 0.35 * math.cos(u)))
            v.append((x + r[0] * math.cos(a) - r[1] * math.sin(a), yy + g.uniform(-0.1, 0.1), z + r[0] * math.sin(a) + r[1] * math.cos(a)))
        f.append(tuple(range(o, o + 8)))
    solid("leaves", v, f)


def picture(name, make, wide=1600, tall=2000):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising = SAMPLES, True
    s.cycles.max_bounces = 2
    s.render.resolution_x, s.render.resolution_y = wide // 2, tall // 2  # soft enough to enlarge
    s.view_settings.view_transform = "Raw"
    s.render.image_settings.file_format = "OPEN_EXR"
    s.world = bpy.data.worlds.new("sky")
    s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.0
    solid("wall", pane(-60, 60, -60, 60, 0), [(0, 1, 2, 3)])
    make()
    l = bpy.data.lights.new("sun", "SUN")
    l.energy, l.angle = math.pi, math.radians(1.5)
    o = bpy.data.objects.new("sun", l)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0.62, 1.0, -0.5)).to_track_quat("-Z", "Y")
    s.collection.objects.link(o)
    c = bpy.data.objects.new("eye", bpy.data.cameras.new("eye"))
    c.data.type, c.data.ortho_scale = "ORTHO", 10 if tall >= wide else 8
    c.location, c.rotation_euler = (0, -0.6, 0), (math.pi / 2, 0, 0)  # between the wall and everything else
    c.data.clip_start = 0.01
    s.collection.objects.link(c)
    s.camera = c
    path = out / f"{name}.exr"
    s.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(str(path))
    a = np.array(im.pixels[:], np.float32).reshape(tall // 2, wide // 2, 4)[::-1, :, 0]
    path.unlink()
    a = np.clip(a / np.percentile(a, 99.5), 0, 1)
    a = np.asarray(Image.fromarray(a).resize((wide, tall), Image.BICUBIC))
    # light that comes back from the room: a slow fall from corner to corner
    yy, xx = np.mgrid[0:1:tall * 1j, 0:1:wide * 1j]
    shade = 0.86 + 0.04 * (1 - yy) + 0.03 * xx
    v = shade + (1 - shade) * a
    # plaster
    rng = np.random.default_rng(4)
    coarse = np.asarray(Image.fromarray(rng.normal(0, 1, (tall // 60, wide // 60)).astype(np.float32)).resize((wide, tall), Image.BICUBIC))
    trowel = np.asarray(Image.fromarray(rng.normal(0, 1, (tall // 9, wide // 26)).astype(np.float32)).resize((wide, tall), Image.BICUBIC))
    v = v * (1 + 0.006 * coarse + 0.005 * trowel + rng.normal(0, 0.006, v.shape))
    Image.fromarray(np.clip(v * 255 + 0.5, 0, 255).astype(np.uint8)).save(out / f"{name}.webp", quality=72, method=6)
    print(name, (out / f"{name}.webp").stat().st_size // 1024, "KB")


def tall_window():
    screen(windows(4, 3, 1.75, 2.3, 0.16, -8.2, -1.2, -7), -9, -0.62)


def tree():
    screen([(-12, -1.2, -3, 11)], -9, -0.5)
    for n, y, seed, size in ((420, -4.5, 7, 0.3), (520, -10, 8, 0.36), (260, -17, 9, 0.6)):
        reach = -y * 0.62
        leaves(n, (-reach - 6, -reach + 5, -y * 0.5 - 1.5, -y * 0.5 + 6), y, seed, size)


def stairs():
    screen([(-10.5 + i * 0.92, -10.5 + i * 0.92 + 0.8, -2.6 + i * 0.62, 12) for i in range(11)], -8, -0.55)


picture("window", tall_window)
picture("tree", tree)
picture("stair", stairs)

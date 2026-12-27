"""Builds the eight project objects: the 3D models on the site and their studio pictures.

    python scripts/artwork/models.py export OUT_DIR           models.bin and ambient light (ao.png)
    python scripts/artwork/models.py photo OUT_DIR [slug ...] one studio picture per project
    python scripts/artwork/models.py cutout OUT_DIR           the still versions, for browsers without 3D

Each object is a small architectural model of what its project does. Units: about 2 wide,
standing on z = 0, seen from -y. Colours are the site's palette.
"""
import json
import math
import random
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

PALETTE = {"paper": "f1eee7", "ink": "20201e", "terracotta": "b94b32", "stone": "a7a69b", "sand": "d8d0c1"}
MODE, OUT = sys.argv[1], Path(sys.argv[2])
WANTED = [a for a in sys.argv[3:] if not a.startswith("--")]
DRAFT = "--draft" in sys.argv


class Form:
    """Collects flat-sided solids, sorted by colour."""

    def __init__(self):
        self.solids = []  # (colour, vertices, faces)

    def solid(self, colour, verts, faces, turn=None):
        if turn is not None:
            verts = [tuple(turn @ Vector(v)) for v in verts]
        self.solids.append((colour, verts, faces))

    def box(self, colour, x0, y0, z0, x1, y1, z1, turn=None):
        v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        self.solid(colour, v, f, turn)

    def prism(self, colour, outline, z0, z1, turn=None):
        """A flat outline, counter-clockwise, raised from z0 to z1."""
        n = len(outline)
        v = [(x, y, z0) for x, y in outline] + [(x, y, z1) for x, y in outline]
        f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
        f += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        self.solid(colour, v, f, turn)

    def beam(self, colour, a, b, w, h):
        """A straight bar between two points."""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        s = d.cross(Vector((0, 0, 1)))
        s = s.normalized() * w / 2 if s.length > 1e-4 else Vector((w / 2, 0, 0))
        u = s.cross(d).normalized() * h / 2
        v = [tuple(p + i * s + j * u) for p in (a, b) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.solid(colour, v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])


def circle(r, n=72, cx=0, cy=0):
    return [(cx + r * math.cos(i / n * math.tau), cy + r * math.sin(i / n * math.tau)) for i in range(n)]


def upright(x, y, z=0):
    """Stands a flat outline up, facing -y."""
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, "X")


def referrai():
    """A cascade: one partner feeds three, three feed nine, and the money runs down between them."""
    m = Form()
    m.box("ink", -1, -0.9, 0, 1, 0.9, 0.05)
    m.box("paper", -0.24, 0.36, 0.05, 0.24, 0.84, 1.0)
    for i in range(3):
        x = (i - 1) * 0.64
        m.box("paper", x - 0.17, -0.2, 0.05, x + 0.17, 0.14, 0.6)
        m.beam("terracotta", ((i - 1) * 0.12, 0.38, 0.97), (x, 0.1, 0.62), 0.09, 0.05)
        for k in range(3):
            xx = x + (k - 1) * 0.205
            m.box("paper", xx - 0.075, -0.8, 0.05, xx + 0.075, -0.62, 0.24 + 0.05 * ((i * 3 + k * 2) % 3))
            m.beam("terracotta", (x + (k - 1) * 0.09, -0.18, 0.585), (xx, -0.66, 0.27 + 0.05 * ((i * 3 + k * 2) % 3)), 0.045, 0.035)
    return m


def rectifyclip(lean=1):
    """A facade that leans away like a photo from the street, held in the upright frame it belongs in. Straightened, `lean` is 0."""
    m = Form()
    m.box("terracotta", -0.95, -0.62, 0, 0.95, 0.62, 0.05)
    h, n, k = 1.02, 5, 5
    wide = lambda t: 0.74 - 0.3 * t * lean  # half width at height t
    back = lambda t: 0.02 + 0.3 * t * lean
    for j in range(k + 1):  # floors
        for t0, t1 in ((j / k * 0.94, j / k * 0.94 + 0.06),):
            v = []
            for t in (t0, t1):
                for y in (0, 0.26):
                    v += [(-wide(t), back(t) + y, 0.05 + t * h), (wide(t), back(t) + y, 0.05 + t * h)]
            m.solid("paper", v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (3, 2, 6, 7), (2, 0, 4, 6), (1, 3, 7, 5)])
    for i in range(n + 1):  # walls
        a = -1 + 2 * i / n
        v = []
        for t in (0, 0.997):
            for y in (0.004, 0.256):
                for e in (-0.028, 0.028):
                    v.append((a * (wide(t) - 0.028) + e, back(t) + y, 0.05 + t * h))
        m.solid("paper", v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (3, 2, 6, 7), (2, 0, 4, 6), (1, 3, 7, 5)])
    v = [(s * wide(t) * 0.98, back(t) + y, 0.05 + t * h) for t in (0.02, 0.98) for y in (0.15, 0.22) for s in (-1, 1)]
    m.solid("ink", v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (3, 2, 6, 7), (2, 0, 4, 6), (1, 3, 7, 5)])
    for x in (-0.82, 0.82):
        m.box("ink", x - 0.023, -0.198, 0.05, x + 0.023, -0.152, 1.168)
    m.box("ink", -0.845, -0.2, 1.12, 0.845, -0.15, 1.17)
    m.box("ink", -0.845, -0.2, 0.05, 0.845, -0.15, 0.1)
    return m


def logpulse():
    """Every fin is a moment of the log. Most are quiet; the incident is the one you can't miss."""
    m = Form()
    m.box("stone", -1, -0.6, 0, 1, 0.6, 0.05)
    r = random.Random(3)
    n = 46
    for i in range(n):
        x = -0.94 + 1.88 * i / (n - 1)
        t = (x - 0.3) / 0.16
        swell = 0.86 * math.exp(-t * t) * (0.55 + 0.45 * math.cos(t * 3.4))
        z = 0.12 + 0.07 * r.random() + 0.06 * math.sin(i * 0.5) + abs(swell)
        hot = abs(x - 0.3) < 0.045
        deep = 0.34 + 0.16 * math.sin(i * 0.23 + 1)
        m.box("terracotta" if hot else "paper", x - 0.012, -deep, 0.05, x + 0.012, deep, 0.05 + z)
    return m


def vuln_triage():
    """A wall of code. One brick is unsound, and it has been found and drawn out."""
    m = Form()
    m.box("ink", -1, -0.75, 0, 1, 0.75, 0.05)
    w, d, h, g = 0.36, 0.3, 0.118, 0.012
    for z in range(6):
        for y in range(3):
            shift = 0 if (z + y) % 2 else w / 2
            for x in range(-1, 6):
                x0, x1 = -0.9 + x * w + shift, -0.9 + (x + 1) * w + shift
                x0, x1 = max(x0, -0.9), min(x1, 0.9)
                if x1 - x0 < 0.05:
                    continue
                y0 = -0.3 + y * d
                bad = z == 3 and y == 0 and x == 2
                if z == 5 and (y == 2 or x > 3) and not (x == 0):
                    continue  # the wall is unfinished at the top
                out = -0.27 if bad else 0
                m.box("terracotta" if bad else "paper", x0 + g / 2, y0 + g / 2 + out, 0.05 + z * h, x1 - g / 2, y0 + d - g / 2 + out, 0.05 + (z + 1) * h - g)
    return m


def intentbridge():
    """Loose blocks on one side, the same blocks in order on the other, and one clear span between them."""
    m = Form()
    m.box("ink", -1, -0.62, 0, -0.42, 0.62, 0.05)
    m.box("ink", 0.42, -0.62, 0, 1, 0.62, 0.05)
    r = random.Random(12)
    for i in range(9):
        s = 0.075
        x, y = -0.86 + 0.3 * (i % 3) * 0.95 + r.uniform(-0.05, 0.05), -0.48 + 0.42 * (i // 3) + r.uniform(-0.07, 0.07)
        if abs(y) < 0.24:  # the deck stands here
            continue
        turn = Matrix.Translation((x, y, 0.05 + s * 1.25)) @ Matrix.Rotation(r.uniform(0, 1.5), 4, "Z") @ Matrix.Rotation(r.uniform(-0.45, 0.45), 4, "X")
        m.box("paper", -s, -s, -s, s, s, s, turn)
        x, y = 0.55 + 0.17 * (i % 3), 0.0
        gx, gy = 0.56 + 0.17 * (i % 3), (-0.5, 0.32, 0.5)[i // 3]
        m.box("paper", gx - s * 0.92, gy - s * 0.92, 0.05, gx + s * 0.92, gy + s * 0.92, 0.05 + s * 1.84)
    # the span: a deck on one arch
    n, top, half = 28, 0.62, 0.52
    outline = [(-0.62, 0), (-half, 0)]
    outline += [(-half * math.cos(i / n * math.pi), 0.5 * math.sin(i / n * math.pi)) for i in range(1, n)]
    outline += [(half, 0), (0.62, 0), (0.62, top), (-0.62, top)]
    ys = 0.17
    # built from slices, so that every face stays flat and convex
    for i in range(n):
        a, b = (-half * math.cos(j / n * math.pi) for j in (i, i + 1))
        za, zb = (0.5 * math.sin(j / n * math.pi) for j in (i, i + 1))
        v = [(x, y, 0.05 + z) for y in (-ys, ys) for x, z in ((a, za), (b, zb), (b, top), (a, top))]
        m.solid("paper", v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3)] + ([(3, 7, 4, 0)] if i == 0 else []) + ([(1, 5, 6, 2)] if i == n - 1 else []))
    for s in (-1, 1):
        m.box("paper", min(s * half, s * 0.62), -ys, 0.05, max(s * half, s * 0.62), ys, 0.05 + top)
    m.box("terracotta", -0.98, -0.2, 0.05 + top, 0.98, 0.2, 0.05 + top + 0.05)
    for s in (-1, 1):
        m.box("paper", s * 0.86 - 0.05, -ys, 0.05, s * 0.86 + 0.05, ys, 0.05 + top)
    return m


def floorplan():
    """The plan from the poster, built. One room is the one being checked."""
    m = Form()
    m.box("ink", -1, -0.92, 0, 1, 0.92, 0.05)
    k = 1 / 158
    at = lambda x, y: ((x - 200) * k, (188 - y) * k)
    x0, y1 = at(60, 60)
    x1, y0 = at(340, 316)
    m.box("sand", x0, y0, 0.05, x1, y1, 0.07)
    a, b = at(196, 316), at(340, 212)
    m.box("terracotta", a[0], a[1], 0.07, b[0], b[1], 0.085)
    t, high = 0.042, 0.46

    def wall(xa, ya, xb, yb, h=high, t=t):
        (p, q), (r, s) = at(xa, ya), at(xb, yb)
        e = t - 0.002  # the ends
        a, b = (e, t) if ya == yb else (t, e)
        m.box("paper", min(p, r) - a, min(q, s) - b, 0.07, max(p, r) + a, max(q, s) + b, 0.07 + h)

    # no two walls share a face, or the renderer cannot tell which one to light
    for i, w in enumerate(((60, 60, 150, 60), (186, 60, 340, 60), (340, 60, 340, 120), (340, 168, 340, 316), (252, 316, 340, 316), (60, 316, 212, 316), (60, 60, 60, 220),
              (60, 262, 60, 316), (196, 60, 196, 132), (196, 172, 196, 212), (60, 172, 112, 172), (152, 172, 196, 172), (196, 212, 268, 212), (308, 212, 340, 212), (196, 212, 196, 316))):
        wall(*w, h=high - i * 0.0012, t=t - i * 0.0009)
    for w in ((150, 60, 186, 60), (340, 120, 340, 168), (60, 220, 60, 262)):  # window sills
        wall(*w, h=0.17, t=t * 0.6)
    p, q = at(72, 300)
    for i in range(6):
        m.box("paper", p + i * 0.085, q, 0.07, p + (i + 1) * 0.085, q + 0.26, 0.07 + 0.06 * (i + 1))
    return m


def quill():
    """Pages turned around one point. A single page is cited, and the pen runs through them all."""
    m = Form()
    m.prism("terracotta", circle(0.88), 0, 0.05)
    n = 25
    for i in range(n):
        t = i / (n - 1)
        a = math.radians(-34 + 96 * (t * t * (3 - 2 * t)))
        z = 0.075 + i * 0.034
        cited = i == 17
        turn = Matrix.Rotation(a, 4, "Z")
        g = 0.13 if cited else 0
        m.box("terracotta" if cited else "ink" if i in (0, n - 1) else "paper", -0.66 - g, -0.45, z, 0.66 + g, 0.45, z + 0.018, turn)
    m.beam("ink", (0.10, 0.12, 0.05), (-0.13, -0.10, 1.32), 0.035, 0.035)
    return m


def hackforge():
    """A run of gates. Work only reaches the block at the end by passing through every one."""
    m = Form()
    m.box("terracotta", -1, -0.9, 0, 1, 0.9, 0.05)
    for i in range(7):
        k = 0.8 ** i
        y, w, h, t = 0.74 - i * 0.23, 0.92 * k, 1.05 * k, 0.085 * k + 0.012
        c = "stone" if i % 2 else "paper"
        d = 0.05
        m.box(c, -w, y - d, 0.05, -w + t, y + d, 0.05 + h)
        m.box(c, w - t, y - d, 0.05, w, y + d, 0.05 + h)
        m.box(c, -w, y - d, 0.05 + h, w, y + d, 0.05 + h + t)
    m.box("ink", -0.1, -0.86, 0.05, 0.1, -0.74, 0.25)
    return m


FORMS = {"referrai": referrai, "rectifyclip": rectifyclip, "logpulse": logpulse, "vuln-triage": vuln_triage,
         "intentbridge": intentbridge, "floorplan-rlvr": floorplan, "quill": quill, "hackforge": hackforge}


def linear(hexes):
    c = [int(hexes[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def material(name, photo=False):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*linear(PALETTE[name]), 1)
    b.inputs["Roughness"].default_value = 0.62 if name == "ink" else 0.88
    if photo:
        noise, bump, at = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump"), n.new("ShaderNodeTexCoord")
        noise.inputs["Scale"].default_value = 46
        noise.inputs["Detail"].default_value = 6
        bump.inputs["Strength"].default_value = 0.14
        bump.inputs["Distance"].default_value = 0.01
        l.new(at.outputs["Object"], noise.inputs["Vector"])
        l.new(noise.outputs["Fac"], bump.inputs["Height"])
        l.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def place(form, name, photo=False):
    """Puts a form in the scene as one object."""
    colours = list(PALETTE)
    verts, faces, mats = [], [], []
    for colour, v, f in form.solids:
        o = len(verts)
        verts += v
        faces += [tuple(i + o for i in q) for q in f]
        mats += [colours.index(colour)] * len(f)
    d = bpy.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    for c in colours:
        d.materials.append(material(c, photo))
    d.polygons.foreach_set("material_index", mats)
    d.update()
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return o


def scene(samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = samples
    s.world = bpy.data.worlds.new("w")
    s.world.use_nodes = True
    return s


def export():
    """Writes geometry as small integers, and the ambient light of all eight in one picture."""
    TILE, COLS = 640, 4
    atlas = None
    head, body = {}, bytearray()
    import numpy as np

    for index, (slug, make) in enumerate(FORMS.items()):
        s = scene(96)
        s.world.light_settings.distance = 0.55
        o = place(make(), slug)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004, area_weight=0)
        bpy.ops.object.mode_set(mode="OBJECT")
        img = bpy.data.images.new("ao", TILE, TILE, float_buffer=True)
        for m in o.data.materials:
            node = m.node_tree.nodes.new("ShaderNodeTexImage")
            node.image = img
            m.node_tree.nodes.active = node
        # the ground a model stands on also takes light away from it
        s.render.bake.margin = 6
        bpy.ops.object.bake(type="AO")
        px = np.array(img.pixels[:], np.float32).reshape(TILE, TILE, 4)[..., 0]
        if atlas is None:
            atlas = np.ones((TILE * 2, TILE * COLS), np.float32)
        col, row = index % COLS, index // COLS
        atlas[row * TILE:(row + 1) * TILE, col * TILE:(col + 1) * TILE] = px
        me = o.data
        me.calc_loop_triangles()
        uv = me.uv_layers.active.data
        seen, vert, tris = {}, [], {i: [] for i in range(len(PALETTE))}
        for t in me.loop_triangles:
            n = t.normal
            for li in t.loops:
                p, q = me.vertices[me.loops[li].vertex_index].co, uv[li].uv
                key = (*(round(c * 8191) for c in p), *(round(c * 127) for c in n), round((col + q.x) / COLS * 65535), round((row + q.y) / 2 * 65535))
                if key not in seen:
                    seen[key] = len(vert)
                    vert.append(key)
                tris[t.material_index].append(seen[key])
        groups, idx = [], []
        for mi, t in tris.items():
            if t:
                groups.append([list(PALETTE)[mi], len(idx), len(t)])
                idx += t
        while len(body) % 4:
            body.append(0)
        at = len(body)
        for v in vert:
            body += struct.pack("<hhhxxbbbxHH", *v)
        head[slug] = {"at": at, "verts": len(vert), "indices": len(idx), "groups": groups, "height": round(max(v[2] for v in vert) / 8192, 4)}
        body += struct.pack(f"<{len(idx)}H", *idx)
        print(slug, len(vert), len(idx) // 3)
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "models.bin").write_bytes(struct.pack("<I", len(h)) + h + body)
    from PIL import Image

    Image.fromarray((np.clip(atlas, 0, 1) ** 0.9 * 255).astype(np.uint8)[::-1]).save(OUT / "ao.png")


FIELD = {"referrai": "terracotta", "rectifyclip": "sand", "logpulse": "ink", "vuln-triage": "stone", "intentbridge": "terracotta", "floorplan-rlvr": "paper", "quill": "sand", "hackforge": "ink"}


# Where the camera stands for each picture, what it looks at, and the lens in millimetres.
SHOTS = {
    "referrai": ((-1.25, -2.0, 0.5), (0.12, -0.1, 0.42), 42),
    "rectifyclip": ((-0.62, -1.75, 0.16), (0.02, 0.1, 0.66), 34),
    "logpulse": ((1.15, -1.75, 0.55), (0.16, 0.0, 0.42), 48),
    "vuln-triage": ((-0.95, -1.7, 0.72), (0.05, -0.3, 0.42), 50),
    "intentbridge": ((-1.7, -1.5, 0.4), (0.0, 0.0, 0.36), 38),
    "floorplan-rlvr": ((-1.0, -1.9, 1.75), (0.05, -0.02, 0.16), 48),
    "quill": ((0.75, -2.2, 1.15), (0.0, 0.0, 0.52), 44),
    "hackforge": ((0.16, -2.05, 0.3), (0.0, 0.4, 0.42), 34),
}


def cutout(slugs):
    """A model on nothing, for browsers that can't draw 3D: one, or all of them stacked."""
    s = scene(48)
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "Standard"
    s.render.film_transparent = True
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (1, 0.97, 0.92, 1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    z = 0
    for slug in reversed(slugs):
        o = place(FORMS[slug](), slug)
        tall = 1 if len(slugs) == 1 else 0.62
        o.scale.z = tall
        o.location.z = z
        z += max(v.co.z for v in o.data.vertices) * tall + 0.015
        o.rotation_euler.z = math.radians(-24 if len(slugs) == 1 else 45)
    light = bpy.data.lights.new("sun", "SUN")
    light.energy, light.angle = 2.6, math.radians(1.5)
    lo = bpy.data.objects.new("sun", light)
    lo.rotation_euler = (math.radians(50), 0, math.radians(-50))
    s.collection.objects.link(lo)
    c = bpy.data.cameras.new("cam")
    c.type = "ORTHO"
    c.ortho_scale = 2.75 if len(slugs) == 1 else z + 1.7
    co = bpy.data.objects.new("cam", c)
    co.location = (0, -8, z / 2 + 6)
    co.rotation_euler = (Vector((0, 0, z / 2)) - Vector(co.location)).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(co)
    s.camera = co
    s.render.resolution_x, s.render.resolution_y = (800, 720) if len(slugs) == 1 else (700, 1400)
    s.render.filepath = str(OUT / f"{slugs[0] if len(slugs) == 1 else 'tower'}.png")
    bpy.ops.render.render(write_still=True)


def photo(slug):
    s = scene(24 if DRAFT else 72)
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.view_settings.view_transform = "Standard"
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (1, 0.97, 0.92, 1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
    o = place(FORMS[slug](), slug, True)
    b = o.modifiers.new("edge", "BEVEL")
    b.width, b.segments, b.limit_method = 0.006, 2, "ANGLE"
    ground = bpy.data.meshes.new("ground")
    ground.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)])
    ground.materials.append(material(FIELD[slug], True))
    g = bpy.data.objects.new("ground", ground)
    s.collection.objects.link(g)
    light = bpy.data.lights.new("sun", "SUN")
    light.energy, light.angle = 3.1, math.radians(1.2)
    lo = bpy.data.objects.new("sun", light)
    lo.rotation_euler = (math.radians(54), 0, math.radians(-58))
    s.collection.objects.link(lo)
    where, target, lens = SHOTS[slug]
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    c.dof.use_dof = True
    c.dof.focus_distance = (Vector(target) - Vector(where)).length * 0.92
    c.dof.aperture_fstop = 2.6 if slug == "quill" else 1.3
    c.clip_start = 0.01
    co = bpy.data.objects.new("cam", c)
    co.location = where
    co.rotation_euler = (Vector(target) - Vector(where)).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(co)
    s.camera = co
    s.render.resolution_x, s.render.resolution_y = 1600, 1000
    s.render.resolution_percentage = 32 if DRAFT else 100
    OUT.mkdir(parents=True, exist_ok=True)
    s.render.filepath = str(OUT / f"{slug}.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    if MODE == "export":
        export()
    elif MODE == "cutout":
        for name in FORMS:
            cutout([name])
        cutout(list(FORMS))
    else:
        for name in WANTED or FORMS:
            photo(name)

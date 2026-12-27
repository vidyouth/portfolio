"""Builds the rooms of the House look and works out the light in them.

    python scripts/artwork/house.py OUT_DIR wide|tall [--size 1024] [--samples 96] [room ...]

Every room is one mesh: its walls, what stands in it and the project's object. Three pictures of light go with
it: the day (sky, and sun that bounces), and the lamps at night. The sun itself is drawn live on the site, so that
its shadows are sharp and it can move. Units: a storey with its floor is 10 high. x is across, y goes into the
room, z is up; the site turns that into its own axes. finish_house.py packs the result.
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

ARGS = sys.argv[1:]
OUT, SHAPE = Path(ARGS[0]), ARGS[1]
opt = lambda name, other: type(other)(ARGS[ARGS.index(name) + 1]) if name in ARGS else other
SIZE, SAMPLES = opt("--size", 1024), opt("--samples", 96)
ROOMS_WANTED = [a for a in ARGS[2:] if not a.startswith("--") and not a.isdigit()]
sys.argv = ["models.py", "none", str(OUT)]
sys.path.insert(0, str(Path(__file__).parent))
import models  # noqa: E402  the forms of the project objects

WIDE = SHAPE == "wide"
SLAB = 1.5 if WIDE else 2.9  # the thick floor under a room; the words of the project stand on its cut face
WALL = 0.5
W, H, D = (16.6, 10 - SLAB, 7.0) if WIDE else (4.75, 10 - SLAB, 4.4)  # inside
COLOURS = ["paper", "ink", "terracotta", "stone", "sand", "field", "cut"]
# what the light bounces off
HEX = {"paper": "f1eee7", "ink": "2b2b28", "terracotta": "b94b32", "stone": "a7a69b", "sand": "d8d0c1", "cut": "e6e1d6"}
FIELD = {"intro": "f1eee7", "referrai": "b94b32", "rectifyclip": "d8d0c1", "logpulse": "2b2b28", "vuln-triage": "a7a69b",
         "intentbridge": "b94b32", "floorplan-rlvr": "f1eee7", "quill": "d8d0c1", "hackforge": "2b2b28"}


class Room:
    """Solids with a colour, a part that can move by itself, and `k`: how a wider screen moves each corner."""

    def __init__(self):
        self.solids = []
        self.parts = 1  # part 0 is the room itself
        self.names = {"form": [0, 0], "people": []}

    def add(self, colour, verts, faces, k=0.0, part=0, soft=0.0, alt=None):
        k = k if callable(k) else (lambda v, c=k: c)
        self.solids.append((colour, [tuple(v) for v in verts], faces, [k(v) for v in verts], part, soft, [tuple(Vector(b) - Vector(a)) for a, b in zip(verts, alt or verts)]))

    def box(self, colour, x0, y0, z0, x1, y1, z1, k=0.0, part=0, soft=0.02, turn=None):
        v = [Vector((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        if turn is not None:
            v = [turn @ p for p in v]
        self.add(colour, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], k, part, soft)

    def form(self, form, x, y, z, s, k=0.0, turn=0.0, other=None, tilt=0.0):
        """Puts a project's object in the room. Every solid of it can move by itself. `other` is the shape it can turn into."""
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt, 4, "X") @ Matrix.Scale(s, 4)
        self.names["form"] = [self.parts, len(form.solids)]
        for i, (colour, verts, faces) in enumerate(form.solids):
            alt = [m @ Vector(v) for v in other.solids[i][1]] if other else None
            self.add(colour, [m @ Vector(v) for v in verts], faces, k, self.parts, 0.006 * s, alt)
            self.parts += 1

    def person(self, x, y, z, k=0.0, tall=0.95, walk=0.0, colour="ink", turn=0.0):
        """A flat figure cut from card, the way architects show how large a room is."""
        t = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Scale(tall, 4)

        part = self.parts
        self.parts += 1
        self.names["people"].append(part)

        def piece(points):
            n = len(points)
            v = [t @ Vector((px, py, pz)) for pz in (-0.018, 0.018) for px, py in points]
            f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
            self.add(colour, v, f, k, part)

        piece([(0.062 * math.cos(a / 14 * math.tau) + 0.01, 0.925 + 0.075 * math.sin(a / 14 * math.tau)) for a in range(14)])
        piece([(-0.028, 0.80), (0.04, 0.80), (0.036, 0.88), (-0.02, 0.88)])
        piece([(-0.105, 0.44), (0.1, 0.44), (0.105, 0.62), (0.125, 0.78), (0.06, 0.825), (-0.05, 0.825), (-0.115, 0.775), (-0.12, 0.6)])
        for side in (-1, 1):
            step = side * walk
            piece([(side * 0.045 - 0.045 + step * 0.5, 0.02), (side * 0.045 + 0.06 + step * 0.5, 0.0), (side * 0.045 + 0.035 + step * 0.5, 0.05), (side * 0.045 + 0.05, 0.45), (side * 0.045 - 0.055, 0.45), (side * 0.045 - 0.028 + step * 0.42, 0.08)])
        piece([(-0.125, 0.76), (-0.085, 0.77), (-0.10 - walk * 0.4, 0.42), (-0.135 - walk * 0.4, 0.42)])
        piece([(0.09, 0.77), (0.13, 0.76), (0.14 + walk * 0.4, 0.42), (0.105 + walk * 0.4, 0.42)])


def shell(r, door=None, arch=False):
    """The walls, floor and ceiling, and the cut faces of the building in front. `door` is a hole in the back wall: x0, x1, z1."""
    h = W / 2
    side = lambda v: -1.0 if v[0] < 0 else 1.0

    def quad(colour, pts, k=side):
        r.add(colour, pts, [(0, 1, 2, 3)], k)

    if door:
        x0, x1, z1, k = door
        deep = 3.4
        hold = lambda v: k
        a = [(-h, D, 0), (x0, D, 0), (x0, D, H), (-h, D, H)]
        r.add("field", a, [(0, 1, 2, 3)], lambda v: -1.0 if v[0] <= -h + 1e-6 else k)
        b = [(x1, D, 0), (h, D, 0), (h, D, H), (x1, D, H)]
        r.add("field", b, [(0, 1, 2, 3)], lambda v: 1.0 if v[0] >= h - 1e-6 else k)
        n = 24
        if arch:
            rad = (x1 - x0) / 2
            cx, base = (x0 + x1) / 2, z1 - rad
            curve = [(cx - rad * math.cos(i / n * math.pi), base + rad * math.sin(i / n * math.pi)) for i in range(n + 1)]
        else:
            curve = [(x0, z1), (x1, z1)]
        for (xa, za), (xb, zb) in zip(curve, curve[1:]):
            r.add("field", [(xa, D, za), (xb, D, zb), (xb, D, H), (xa, D, H)], [(0, 1, 2, 3)], hold)
            r.add("paper", [(xa, D, za), (xa, D + deep, za), (xb, D + deep, zb), (xb, D, zb)], [(0, 1, 2, 3)], hold)
        z = curve[0][1]
        r.add("paper", [(x0, D, 0), (x0, D + deep, 0), (x0, D + deep, z), (x0, D, z)], [(0, 1, 2, 3)], hold)
        r.add("paper", [(x1, D + deep, 0), (x1, D, 0), (x1, D, z), (x1, D + deep, z)], [(0, 1, 2, 3)], hold)
        r.add("paper", [(x0, D + deep, 0), (x1, D + deep, 0), (x1, D + deep, z1), (x0, D + deep, z1)], [(0, 1, 2, 3)], hold)
        r.add("field", [(x0, D, 0), (x1, D, 0), (x1, D + deep, 0), (x0, D + deep, 0)], [(0, 1, 2, 3)], hold)
    else:
        quad("field", [(-h, D, 0), (h, D, 0), (h, D, H), (-h, D, H)])
    quad("field", [(-h, 0, 0), (h, 0, 0), (h, D, 0), (-h, D, 0)])
    quad("field", [(-h, D, H), (h, D, H), (h, 0, H), (-h, 0, H)])
    quad("field", [(-h, 0, 0), (-h, D, 0), (-h, D, H), (-h, 0, H)])
    quad("field", [(h, D, 0), (h, 0, 0), (h, 0, H), (h, D, H)])
    # the cut through the building
    w = WALL / 2
    quad("cut", [(-h - w, 0, -SLAB), (h + w, 0, -SLAB), (h + w, 0, 0), (-h - w, 0, 0)])
    quad("cut", [(-h - w, 0, 0), (-h, 0, 0), (-h, 0, H), (-h - w, 0, H)])
    quad("cut", [(h, 0, 0), (h + w, 0, 0), (h + w, 0, H), (h, 0, H)])


def stairs(r, colour, x0, y0, y1, z0, n, run, rise, k, up=1):
    for i in range(n):
        xa, xb = x0 + up * i * run, x0 + up * (i + 1) * run
        r.box(colour, min(xa, xb), y0, z0, max(xa, xb), y1, z0 + (i + 1) * rise, k)


# where the project's object stands: x, y, size, and how a wider screen moves it
SPOT = (3.5, 3.6, 3.8, 0.42) if WIDE else (0, 2.3, 2.12, 0)


def referrai():
    r = Room()
    shell(r, (-7.0, -4.6, 5.0, -1.0) if WIDE else None)
    x, y, s, k = SPOT
    r.form(models.referrai(), x, y, 0, s, k)
    if WIDE:
        r.person(-5.6, 6.0, 0, -1, walk=0.1)
        r.person(-1.6, 3.2, 0, -0.3)
        r.person(-0.9, 0.8, 0, 0, walk=0.1)
    else:
        r.person(-1.9, 0.6, 0, 0, 0.7)
    return r


def rectifyclip():
    r = Room()
    shell(r)
    x, y, s, k = SPOT
    r.form(models.rectifyclip(), -x, y, 0, s * 1.1, -k, other=models.rectifyclip(0))
    if WIDE:
        for i in range(4):  # a row of columns at the back
            r.box("paper", 2.2 + i * 1.75, 5.4, 0, 2.55 + i * 1.75, 5.75, H, 1)
        r.person(4.6, 4.4, 0, 1, walk=0.1)
        r.person(1.5, 1.0, 0, 0.6)
    else:
        r.person(1.75, 0.6, 0, 0, 0.7)
    return r


def logpulse():
    r = Room()
    shell(r)
    x, y, s, k = SPOT
    r.form(models.logpulse(), x - (0.2 if WIDE else 0), y, 0, s * (1.3 if WIDE else 1.1), k)
    if WIDE:
        r.person(-4.6, 4.4, 0, -0.8, colour="paper")
        r.person(-3.7, 4.0, 0, -0.8, colour="paper", tall=0.88)
    else:
        r.person(-1.8, 0.55, 0, 0, 0.7, colour="paper")
    return r


def vuln_triage():
    r = Room()
    shell(r, (5.0, 7.2, 4.6, 1.0) if WIDE else None)
    x, y, s, k = SPOT
    r.form(models.vuln_triage(), -x, y, 0, s, -k)
    if WIDE:
        r.person(6.2, 6.2, 0, 1)
        r.person(1.6, 1.2, 0, 0.2, walk=0.1)
    else:
        r.person(1.85, 0.6, 0, 0, 0.7)
    return r


def intentbridge():
    r = Room()
    shell(r, (-6.9, -3.5, 5.3, -1.0) if WIDE else None, arch=True)
    x, y, s, k = SPOT
    r.form(models.intentbridge(), x - 0.2, y, 0, s * 1.12, k)
    if WIDE:
        r.person(-4.5, 5.2, 0, -1, walk=0.1)
        r.person(x - 0.6, y, 0.72 * 1.12 * s, k, walk=0.12, tall=0.85)
    else:
        r.person(0.2, 2.3, 0.72 * 1.12 * s, 0, 0.6, walk=0.12)
    return r


def floorplan():
    r = Room()
    shell(r)
    x, y, s, k = SPOT
    # the plan leans towards you on a stand, so that you can read it
    a, q = math.radians(38), s * (1.0 if WIDE else 1.02)
    rise, half = 0.92 * q * math.sin(a), 0.92 * q * math.cos(a)
    r.form(models.floorplan(), x, y, rise + 0.12, q, k, tilt=a)
    e = 0.96 * q
    v = [(x + sx * e, yy, zz) for sx in (-1, 1) for yy, zz in ((y - half, 0.0), (y + half, 0.0), (y + half, 2 * rise + 0.1), (y - half, 0.1))]
    r.add("ink", v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], k, 0, 0.02)
    if WIDE:
        stairs(r, "field", -8.3, 5.5, D, 0, 14, 0.42, 0.36, -1)
        r.person(-5.35, 6.2, 0.36 * 7, -1, walk=0.1)
        r.person(-1.2, 2.6, 0, -0.2)
    else:
        r.person(-1.95, 0.5, 0, 0, 0.7)
    return r


def quill():
    r = Room()
    shell(r)
    x, y, s, k = SPOT
    r.form(models.quill(), -x + 0.2, y, 0, s * 1.1, -k)
    if WIDE:
        g = random.Random(5)  # shelves with books
        for z in range(4):
            r.box("paper", 1.6, 5.9, 0.7 + z * 1.55, 7.6, D, 0.8 + z * 1.55, 1)
            at = 1.75
            while at < 7.3:
                w, h = g.uniform(0.09, 0.24), g.uniform(0.75, 1.2)
                if g.random() < 0.88:
                    r.box(g.choice(["paper", "ink", "stone", "paper", "terracotta", "ink"]), at, 6.1, 0.8 + z * 1.55, at + w, 6.95, 0.8 + z * 1.55 + h, 1, soft=0.01)
                at += w + 0.015 + (0.3 if g.random() < 0.08 else 0)
        for q in (1.5, 4.55, 7.6):
            r.box("paper", q - 0.05, 5.88, 0, q + 0.05, D, 6.9, 1)
        r.person(4.9, 5.2, 0, 1)
        r.person(1.5, 1.0, 0, 0.3, walk=0.1)
    else:
        r.person(1.9, 0.6, 0, 0, 0.7)
    return r


def hackforge():
    r = Room()
    shell(r)
    x, y, s, k = SPOT
    # each gate is three solids, after the ground
    f = models.hackforge()
    r.form(f, x, y + 0.1, 0, s * 1.08, k)
    if WIDE:
        r.person(-2.6, 3.0, 0, -0.4, colour="paper", walk=0.1)
        r.person(-6.4, 4.8, 0, -1, colour="paper")
    else:
        r.person(-1.9, 0.6, 0, 0, 0.7, colour="paper")
    return r


def intro():
    """The way in: a white room with a stair, where the first words stand."""
    r = Room()
    shell(r)
    if WIDE:
        # a spiral stair on the right
        cx, cy, n = 5.7, 4.0, 26
        r.add("paper", [(cx + 0.16 * math.cos(a / 16 * math.tau), cy + 0.16 * math.sin(a / 16 * math.tau), z) for z in (0, H) for a in range(16)],
              [(i, (i + 1) % 16, 16 + (i + 1) % 16, 16 + i) for i in range(16)], 1)
        for i in range(n):
            a, b = -0.6 + i * 0.3, -0.6 + i * 0.3 + 0.36
            z = 0.32 * (i + 1)
            p = [(0.12, a), (1.85, a), (1.85, (a + b) / 2), (1.85, b), (0.12, b)]
            pts = [(cx + q * math.cos(t), cy + q * math.sin(t)) for q, t in p]
            m = len(pts)
            v = [(px, py, zz) for zz in (z - 0.1, z) for px, py in pts]
            r.add("terracotta" if i == 9 else "paper", v, [tuple(range(m - 1, -1, -1)), tuple(range(m, 2 * m))] + [(j, (j + 1) % m, m + (j + 1) % m, m + j) for j in range(m)], 1, 0, 0.01)
        r.person(2.9, 2.0, 0, 0.8, walk=0.1)
    else:
        r.person(1.2, 1.6, 0, 0, 0.7, walk=0.1)
    return r


ROOMS = {"intro": intro, "referrai": referrai, "rectifyclip": rectifyclip, "logpulse": logpulse, "vuln-triage": vuln_triage,
         "intentbridge": intentbridge, "floorplan-rlvr": floorplan, "quill": quill, "hackforge": hackforge}


def material(name, hexes):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*models.linear(hexes), 1)
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Specular IOR Level"].default_value = 0.1
    return m


def build(slug):
    """The room as one Blender object, with rounded edges, and a number for the part and the stretch in every corner."""
    room = ROOMS[slug]()
    mats = [material(c, HEX.get(c, FIELD[slug])) for c in COLOURS]
    made = []
    for soft in (True, False):
        verts, faces, mat, ks, parts, alts = [], [], [], [], [], []
        width = 0.0
        for colour, v, f, k, part, s, alt in room.solids:
            if (s > 0) != soft:
                continue
            width = max(width, s)
            o = len(verts)
            verts += v
            ks += k
            alts += alt
            parts += [part] * len(v)
            faces += [tuple(i + o for i in q) for q in f]
            mat += [COLOURS.index(colour)] * len(f)
        if not verts:
            continue
        d = bpy.data.meshes.new(slug)
        d.from_pydata(verts, [], faces)
        for m in mats:
            d.materials.append(m)
        d.polygons.foreach_set("material_index", mat)
        for name, data in (("k", ks), ("part", parts)):
            d.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", [float(x) for x in data])
        d.attributes.new("alt", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", [float(c) for a in alts for c in a])
        o = bpy.data.objects.new(slug, d)
        bpy.context.scene.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o
        for q in bpy.context.selected_objects:
            q.select_set(False)
        o.select_set(True)
        if soft:
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.mesh.normals_make_consistent(inside=False)
            bpy.ops.object.mode_set(mode="OBJECT")
            b = o.modifiers.new("soft", "BEVEL")
            b.width, b.segments, b.limit_method, b.angle_limit = min(width, 0.02), 1, "ANGLE", math.radians(50)
            b.harden_normals = True
            bpy.ops.object.shade_smooth()
            bpy.ops.object.modifier_apply(modifier="soft")
        made.append(o)
    for o in made:
        o.select_set(True)
    bpy.context.view_layer.objects.active = made[-1]
    if len(made) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0022, area_weight=0)
    bpy.ops.object.mode_set(mode="OBJECT")
    return o, room.names | {"parts": room.parts}


def lamp(kind, name, energy, colour, angle=0.0, size=(1, 1)):
    l = bpy.data.lights.new(name, kind)
    l.energy, l.color = energy, colour
    if kind == "SUN":
        l.angle = angle
    else:
        l.shape, l.size, l.size_y = "RECTANGLE", *size
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    return o


def bake(slug):
    s = models.scene(SAMPLES)
    s.cycles.max_bounces, s.cycles.diffuse_bounces = 6, 6
    s.cycles.sample_clamp_indirect = 4
    o, names = build(slug)
    img = bpy.data.images.new("light", SIZE, SIZE, float_buffer=True, is_data=True)
    for m in o.data.materials:
        node = m.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = img
        m.node_tree.nodes.active = node
    s.render.bake.margin = 5
    # the sky is seen through the open front only; the ground outside sends a little back
    back = s.world.node_tree.nodes["Background"]
    back.inputs[0].default_value = (0.93, 0.97, 1.0, 1)
    sun = lamp("SUN", "sun", 3.0, (1.0, 0.93, 0.83), math.radians(0.6))
    # light travels to the right, down and into the room
    sun.rotation_mode = "QUATERNION"
    sun.rotation_quaternion = Vector((0.5, 1.0, -0.42)).to_track_quat("-Z", "Y")
    warm = lamp("AREA", "lamp", 420 if WIDE else 150, (1.0, 0.72, 0.42), size=(W * 0.6, D * 0.3))
    warm.location = (0, D * 0.5, H - 0.12)
    out = {}
    for name, sky, sunny, lit, kinds in (("sky", 1.0, False, False, {"DIRECT", "INDIRECT"}), ("bounce", 0.0, True, False, {"INDIRECT"}), ("lamp", 0.0, False, True, {"DIRECT", "INDIRECT"})):
        back.inputs[1].default_value = sky
        sun.hide_render, warm.hide_render = not sunny, not lit
        bpy.ops.object.bake(type="DIFFUSE", pass_filter=kinds)
        out[name] = np.array(img.pixels[:], np.float32).reshape(SIZE, SIZE, 4)[..., :3].astype(np.float16)
    write(slug, o, out, names)


def write(slug, o, light, names):
    me = o.data
    me.calc_loop_triangles()
    uv = me.uv_layers.active.data
    normals = me.corner_normals
    k, part, alt = me.attributes["k"].data, me.attributes["part"].data, me.attributes["alt"].data
    seen, vert, idx = {}, [], []
    for t in me.loop_triangles:
        for li in t.loops:
            vi = me.loops[li].vertex_index
            p, q, n = me.vertices[vi].co, uv[li].uv, normals[li].vector
            key = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(k[vi].value, 3), round(n.x, 2), round(n.y, 2), round(n.z, 2), round(q.x, 5), round(q.y, 5), t.material_index, int(round(part[vi].value)), *(round(c, 4) for c in alt[vi].vector))
            if key not in seen:
                seen[key] = len(vert)
                vert.append(key)
            idx.append(seen[key])
    OUT.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(OUT / f"{SHAPE}-{slug}.npz", vert=np.array(vert, np.float32), idx=np.array(idx, np.uint32), names=json.dumps(names), **light)
    print(slug, len(vert), len(idx) // 3, flush=True)


if __name__ == "__main__":
    for slug in ROOMS_WANTED or ROOMS:
        bake(slug)

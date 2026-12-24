"""Models the building, bakes its light and writes what the site loads.

    python scripts/building/build.py [room ...] [--fast]

The building is a 3 x 3 section cut open at z = 0. Every room is 16 wide, 10 high
and 11 deep, in the site's own coordinates: x right, y up, z towards the viewer.
Writes, per room, public/building/room-N.bin (geometry) and room-N.webp (light),
plus building.json. Needs: pip install bpy numpy pillow pyoidn; posters as PNG in /tmp/art.
"""
import json
import math
import struct
import sys
from pathlib import Path

import bpy  # first: it provides bmesh and mathutils
import bmesh
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image
from pyoidn import OIDN_FILTER_TYPE_RT_LIGHTMAP, denoise

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/building'
ART = Path('/tmp/art')
CW, CH, D, T = 16, 10, 11, 0.5
X, Y0, Y1 = CW / 2 - T / 2, T / 2, CH - T / 2
EYE = 16  # distance of every viewpoint from the cut
FAST = '--fast' in sys.argv
CHALK, BLUE, NIGHT, LIME, ICE = '#F3F5F8', '#1B2FE6', '#0C1230', '#D9F24A', '#AEBDF2'


class Room:
    """Collects simple solids into one mesh. `cast` marks bare concrete, which gets formwork joints."""

    def __init__(self, wall, thing):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new('col')
        self.wall, self.thing = wall, thing

    def _paint(self, faces, colour, cast):
        c = (*(int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)), 1.0 if cast else 0.0)
        for f in faces:
            for l in f.loops:
                l[self.col] = c

    def quad(self, pts, colour=None, cast=True):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        self._paint([f], colour or self.wall, cast)

    def box(self, x0, x1, y0, y1, z0, z1, ry=0, rz=0, colour=None, cast=False):
        c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        m = Matrix.Translation(c) @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1))
        before = set(self.bm.faces)
        bmesh.ops.create_cube(self.bm, size=1, matrix=m)
        self._paint([f for f in self.bm.faces if f not in before], colour or self.thing, cast)

    def cyl(self, x, z, r, y0, y1, r2=None, colour=None, n=56, cast=False):
        before = set(self.bm.faces)
        m = Matrix.Translation((x, (y0 + y1) / 2, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
        bmesh.ops.create_cone(self.bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=y1 - y0, matrix=m)
        self._paint([f for f in self.bm.faces if f not in before], colour or self.thing, cast)

    def slab(self, outline, holes, depth, m, colour=None, cast=False):
        """A flat shape with holes, given a thickness. `m` places it; the shape lies in its xy plane."""
        before = set(self.bm.faces)
        fill = []
        for z in (0, depth):
            edges = []
            for ring in (outline, *holes):
                vs = [self.bm.verts.new((x, y, z)) for x, y in ring]
                edges += [self.bm.edges.new((a, b)) for a, b in zip(vs, vs[1:] + vs[:1])]
            fill.append(edges)
            r = bmesh.ops.triangle_fill(self.bm, edges=edges, use_beauty=True, normal=(0, 0, 1 if z else -1))
        for a, b in zip(*fill):
            self.bm.faces.new((a.verts[0], a.verts[1], b.verts[1], b.verts[0]))
        new = [f for f in self.bm.faces if f not in before]
        bmesh.ops.recalc_face_normals(self.bm, faces=new)
        verts = {v for f in new for v in f.verts}
        bmesh.ops.transform(self.bm, matrix=m, verts=list(verts))
        self._paint(new, colour or self.thing, cast)

    def shell(self, roof=(), back=(), floor=CHALK):
        """Floor, ceiling, sides and back wall, with openings given as (x0, x1, a, b) or as points."""
        self.quad([(-X, Y0, 0), (X, Y0, 0), (X, Y0, -D), (-X, Y0, -D)], floor)
        self.quad([(-X, Y0, -D), (-X, Y1, -D), (-X, Y1, 0), (-X, Y0, 0)])
        self.quad([(X, Y0, 0), (X, Y1, 0), (X, Y1, -D), (X, Y0, -D)])
        box = lambda x0, x1, a, b: [(x0, a), (x1, a), (x1, b), (x0, b)]
        ring = lambda *h: box(*h) if len(h) == 4 else list(h)  # an opening is a rectangle or a list of points
        if roof:
            m = Matrix.Translation((0, Y1, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
            self.slab(ring(-X, X, -D, 0), [ring(*h) for h in roof], -T, m, self.wall, True)
        else:
            self.quad([(-X, Y1, -D), (X, Y1, -D), (X, Y1, 0), (-X, Y1, 0)])
        if back:
            self.slab(ring(-X, X, Y0, Y1), [ring(*h) for h in back], -0.6, Matrix.Translation((0, 0, -D)), self.wall, True)
        else:
            self.quad([(-X, Y0, -D), (X, Y0, -D), (X, Y1, -D), (-X, Y1, -D)])

    def person(self, x, z, y=Y0, colour=NIGHT, s=1, coat=False, turn=0):
        """A person cut out of card, as in an architect's model. 1.75 tall."""
        side = [(0.03, 0.862), (0.05, 0.842), (0.112, 0.825), (0.134, 0.785), (0.146, 0.63), (0.138, 0.478), (0.114, 0.455), (0.108, 0.52), (0.1, 0.62)]
        side += [(0.128, 0.3), (0.06, 0.285), (0.052, 0.05), (0.075, 0.0), (0.02, 0.0)] if coat else [(0.098, 0.5), (0.092, 0.28), (0.076, 0.05), (0.104, 0.012), (0.104, 0.0), (0.036, 0.0), (0.036, 0.06), (0.026, 0.3)]
        lean = lambda px, py: (px + 0.022 * math.sin(py * 5), py)
        head = [(0.066 * math.sin(a), 0.93 - 0.07 * math.cos(a)) for a in (math.radians(25 + k * 31) for k in range(11))]
        ring = [lean(*p) for p in [*head, *((-a, b) for a, b in side), *([] if coat else [(0, 0.46)]), *reversed(side)]]
        ring = [(-a, b) for a, b in ring] if turn < 0 else ring
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Y') @ Matrix.Diagonal((1.75 * s, 1.75 * s, 1, 1))
        self.slab(ring, [], 0.05, m, colour)


def arc(cx, cy, r, a0, a1, n=40):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def name():
    r = Room(CHALK, CHALK)
    r.shell(roof=[(-6.4, 0.4, 3.2, 4.4)], back=[(6.1, 7.3, 2.6, 8.8)])
    n = 15
    for i in range(n):  # one long stair up to a landing
        x = -7.2 + i * 0.72
        r.box(x, x + 0.72 if i < n - 1 else X, Y0, Y0 + 0.31 * (i + 1), -9.6, -6.2)
    r.box(-7.75, -1.2, Y0, 2.1, -6.0, -5.5)
    r.cyl(-4.9, -3.4, 0.62, Y0, Y1)
    r.cyl(0.9, -3.4, 0.62, Y0, Y1)
    r.box(-2.9, -2.4, Y0, 6.6, -8.8, -3.1)
    r.box(-X, 3.6, 7.2, 7.9, -5.1, -4.3)
    r.box(2.7, 3.2, Y0, 7.2, -6.1, -2.2)
    r.person(1.9, -7.8, Y0 + 0.31 * 13)
    r.person(5.0, -2.4, colour=BLUE)
    return r


def referrai():
    r = Room(CHALK, CHALK)
    r.shell(roof=[arc(-4.3, 3.4, 2.1, 0, 351, 39)])  # a round skylight
    r.cyl(3.0, -7.0, 3.9, Y0, 1.15, n=96)
    r.cyl(3.0, -7.0, 2.7, 1.15, 2.05, n=96)
    for x, z, w in ((0.2, -2.6, 0.45), (1.8, -4.4, 0.7), (4.4, -3.2, 0.95), (3.1, -7.2, 1.25), (6.3, -5.4, 0.6), (6.6, -1.6, 0.3), (0.0, -7.6, 0.5), (5.4, -9.3, 0.5)):
        r.cyl(x, z, w, Y0, Y1)
    r.cyl(3.0, -7.0, 3.9, 8.7, Y1, n=96)
    r.person(-2.4, -4.6, coat=True)
    r.person(-3.4, -5.0, colour=BLUE, turn=-14)
    return r


def rectifyclip():
    r = Room(BLUE, CHALK)
    r.shell(roof=[(3.4, 7.0, 1.4, 9.6)], back=[(4.8, 6.8, Y0 + 0.01, 7.6)])
    w, h, cols, rows = 11.2, 9.1, 6, 5
    holes = []
    for i in range(cols):
        for j in range(rows):
            a, b = w / cols, h / rows
            x, y = i * a + 0.42, j * b + 0.42
            holes.append([(x, y), (x + a - 0.84, y), (x + a - 0.84, y + b - 0.84), (x, y + b - 0.84)])
    m = Matrix.Translation((-X, Y0, -0.7)) @ Matrix.Rotation(math.radians(33), 4, 'Y')
    r.slab([(0, 0), (w, 0), (w, h), (0, h)], holes, -0.75, m)
    r.box(-7.75, 2.2, Y0, 0.75, -9.9, -7.2)
    for i in range(8):  # steps up to the door
        r.box(4.2 - i * 0.12, X, Y0 + i * 0.2, Y0 + 0.2 + i * 0.2, -10.9, -6.4 - i * 0.42)
    r.person(2.6, -4.0, turn=12)
    r.person(5.6, -10.2, Y0 + 1.6, coat=True)
    return r


def logpulse():
    r = Room(CHALK, CHALK)
    r.shell(back=[(x, x + 0.62, Y0 + 0.01, 8.9) for x in (-7.0, -5.6, -4.2, -2.8, -1.4)])
    n = 21
    for i in range(n):
        x = 0.0 + i * 0.36
        b = math.exp(-(((i - 12) / 2.6) ** 2))
        jig = 0.5 + 0.5 * math.sin(i * 2.4)
        z = -8.6 + 5.6 * b + 0.8 * jig
        h = 4.2 + 1.3 * jig + 4.0 * b
        r.box(x, x + 0.17, Y0, min(Y1, Y0 + h), z - 1.6, z)
    r.box(-0.4, X, Y0, 0.7, -10.4, -1.6)
    r.person(-2.6, -4.6, coat=True)
    r.person(-5.2, -6.8, turn=-10)
    return r


def vuln():
    r = Room(NIGHT, NIGHT)
    r.shell(back=[(3.4, 7.0, 6.2, 7.4)], floor=NIGHT)
    zs = [-8.8, -7.0, -8.2, -5.2, -7.6, -4.2, -6.4, -3.0, -5.6]
    ws = [6.6, 5.2, 7.6, 6.0, 6.9, 5.0, 7.9, 6.2, 7.2]
    for i, (z, w) in enumerate(zip(zs, ws)):
        y = Y0 + 0.35 + i * 1.02
        r.box(-X, -X + w, y, y + 0.52, z - 1.7, z)
    r.box(-6.3, -5.9, Y0, Y1, -10.2, -2.4)
    for i in range(14):  # a deep stair up to the window
        r.box(2.6, X, Y0, Y0 + 0.36 * (i + 1), -10.9, -3.4 - i * 0.5)
    r.person(5.0, -7.2, Y0 + 0.36 * 8, colour=CHALK)
    r.person(1.5, -3.6, colour=ICE, coat=True)
    return r


def intentbridge():
    r = Room(CHALK, CHALK)
    r.shell(back=[arc(-4.9, 7.0, 1.75, 0, 351, 39)])
    cx = 3.4
    for z, rad, w, top in ((-3.4, 3.1, 1.5, 5.6), (-8.0, 2.2, 1.6, 7.4)):
        shape = [(-X, Y0), (cx - rad, Y0), *arc(cx, Y0 + 0.9, rad, 180, 0), (cx + rad, Y0), (X, Y0), (X, top), (-X + 5.4, top)]
        if z > -5:  # the near bridge climbs in steps from the left
            steps, n = [], 11
            for i in range(n):
                x = -X + 5.4 - i * 0.55
                steps += [(x, top - i * 0.44), (x, top - (i + 1) * 0.44)] if i else [(x, top - 0.44)]
            shape = [(-X + 5.4 - (n - 1) * 0.55, Y0), *shape[1:], *steps]
        r.slab(shape, [], w, Matrix.Translation((0, 0, z - w)))
    r.person(0.6, -4.1, 5.6)
    r.person(5.6, -4.1, 5.6, colour=BLUE, coat=True)
    r.person(-3.9, -1.9, turn=10)
    return r


def floorplan():
    r = Room(ICE, CHALK)
    r.shell(back=[(2.2, 5.2, 4.6, 8.8)])
    door = lambda x, w=1.3, h=2.7: [(x, 0), (x, h), (x + w, h), (x + w, 0)]

    def wall(x, z, length, h, turn, doors=()):
        ring, at = [(0, 0)], 0
        for d in doors:
            ring += door(d)
        ring += [(length, 0), (length, h), (0, h)]
        r.slab(ring, [], 0.34, Matrix.Translation((x, Y0, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Y'))

    wall(-7.0, -2.2, 6.4, 2.9 + 0.4, 0, (3.6,))
    wall(-7.0, -4.8, 4.2, 4.9, 0, (1.1,))
    wall(-2.3, -2.0, 6.2, 5.9, 90, (2.4,))
    wall(-7.0, -7.6, 8.4, 7.4, 0, (5.6,))
    wall(-4.9, -5.0, 2.6, 6.4, 90)
    wall(1.2, -4.4, 3.4, 8.3, 90)
    for z in (-2.4, -4.9, -7.4, -9.9):  # a colonnade along the right wall
        r.box(5.9, 6.5, Y0, Y1, z - 0.6, z)
    r.person(4.4, -5.6, coat=True)
    r.person(3.1, -3.8, colour=BLUE)
    return r


def quill():
    r = Room(CHALK, CHALK)
    r.shell(back=[[(-6.9, Y0 + 0.01), (-1.9, Y0 + 0.01), *arc(-4.4, 5.2, 2.5, 0, 180, 30)]])  # a tall arch
    zs = [-2.2, -5.6, -3.4, -7.4, -6.6, -3.0, -8.4, -4.4, -4.0, -7.8, -2.6, -6.0]
    rot = [10, -14, 18, -8, 12, -20, 6, 15, -10, 20, -16, 8]
    for i, (z, a) in enumerate(zip(zs, rot)):
        c, q = i % 4, i // 4
        x, y = 0.55 + c * 1.95, 9.3 - q * 3.05
        r.box(x, x + 1.72, y - 2.85, y, z - 0.05, z + 0.05, ry=a)
        r.box(x + 0.84, x + 0.88, y, Y1, z - 0.02, z + 0.02, colour=NIGHT)
    r.box(-0.6, X, Y0, 0.85, -9.4, -1.8)
    r.person(-3.6, -4.4)
    r.person(-5.6, -7.6, coat=True, turn=-12)
    return r


def hackforge():
    r = Room(BLUE, BLUE)
    r.shell(back=[(3.0, 5.6, Y0 + 0.01, 7.4)])
    cx = -3.5
    for i in range(8):
        z = -0.9 - i * 1.22
        hw, h = 3.75 - i * 0.33, 8.8 - i * 0.78
        out = [(cx - hw - 0.36, 0), (cx - hw, 0), (cx - hw, h), (cx + hw, h), (cx + hw, 0), (cx + hw + 0.36, 0), (cx + hw + 0.36, h + 0.36), (cx - hw - 0.36, h + 0.36)]
        r.slab(out, [], 0.4, Matrix.Translation((0, Y0, z - 0.4)))
    r.person(2.3, -3.2)
    r.person(3.3, -3.9, coat=True)
    r.person(4.2, -3.1, turn=-14)
    return r


# Room, poster and the poster's rectangle on the cut: centre x, centre y, width, height.
R, L = (3.75, 5, 7.2, 9.0), (-3.75, 5, 7.2, 9.0)
WIDE = (3, 5, 10, 10)  # artwork that covers half of the room; see IN_ROOM in posters.py
ROOMS = [
    ('name', name, (-2.05, 5.3, 10.9, 10.9 * 1200 / 2000)),
    ('referrai', referrai, R),
    ('rectifyclip', rectifyclip, L),
    ('logpulse', logpulse, WIDE),
    ('vuln-triage', vuln, L),
    ('intentbridge', intentbridge, WIDE),
    ('floorplan-rlvr', floorplan, L),
    ('quill', quill, WIDE),
    ('hackforge', hackforge, L),
]


# Where the sun goes in each room, and how bright the sky is. z above 0 is sun from behind, through the openings.
FRONT = (0.52, -0.33, -0.76)
LIGHT = {
    'name': (FRONT, 0.95),
    'referrai': ((0.30, -0.70, -0.65), 1.3),
    'rectifyclip': ((-0.42, -0.62, -0.66), 0.95),
    'logpulse': ((0.34, -0.42, 0.84), 1.9),
    'vuln-triage': (FRONT, 1.5),
    'intentbridge': ((-0.60, -0.40, -0.69), 0.95),
    'floorplan-rlvr': ((0.40, -0.66, -0.63), 1.2),
    'quill': ((0.30, -0.42, 0.85), 1.9),
    'hackforge': ((0.44, -0.24, -0.86), 0.95),
}


def cell(i):
    """The route through the building: right along the top floor, back along the middle, right along the bottom."""
    row = i // 3
    c = i % 3 if row != 1 else 2 - i % 3
    return c, row


def material(img, eye, rect, art):
    m = bpy.data.materials.new('m')
    nt = m.node_tree
    N, K = nt.nodes, nt.links
    N.clear()
    out, dif = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeBsdfDiffuse')
    K.new(dif.outputs[0], out.inputs[0])
    col = N.new('ShaderNodeVertexColor')
    col.layer_name = 'col'
    if art:
        # The poster, projected from the viewpoint, so its colour bounces around the room too.
        geo, sep = N.new('ShaderNodeNewGeometry'), N.new('ShaderNodeSeparateXYZ')
        K.new(geo.outputs['Position'], sep.inputs[0])

        def f(op, a, b):
            n = N.new('ShaderNodeMath')
            n.operation = op
            for k, v in enumerate((a, b)):
                if isinstance(v, (int, float)):
                    n.inputs[k].default_value = v
                else:
                    K.new(v, n.inputs[k])
            return n.outputs[0]

        px, pz, py = sep.outputs[0], f('MULTIPLY', sep.outputs[1], -1), sep.outputs[2]
        k = f('DIVIDE', EYE, f('SUBTRACT', EYE, pz))
        u = f('DIVIDE', f('SUBTRACT', f('ADD', f('MULTIPLY', f('SUBTRACT', px, eye[0]), k), eye[0]), rect[0] - rect[2] / 2), rect[2])
        v = f('DIVIDE', f('SUBTRACT', f('ADD', f('MULTIPLY', f('SUBTRACT', py, eye[1]), k), eye[1]), rect[1] - rect[3] / 2), rect[3])
        com, tex, mix = N.new('ShaderNodeCombineXYZ'), N.new('ShaderNodeTexImage'), N.new('ShaderNodeMix')
        K.new(u, com.inputs[0])
        K.new(v, com.inputs[1])
        tex.image, tex.extension = bpy.data.images.load(str(art)), 'CLIP'
        K.new(com.outputs[0], tex.inputs[0])
        mix.data_type = 'RGBA'
        K.new(tex.outputs['Alpha'], mix.inputs['Factor'])
        K.new(col.outputs[0], mix.inputs['A'])
        K.new(tex.outputs['Color'], mix.inputs['B'])
        K.new(mix.outputs['Result'], dif.inputs[0])
    else:
        K.new(col.outputs[0], dif.inputs[0])
    t = N.new('ShaderNodeTexImage')
    t.name = 'target'
    N.active = t
    return m


TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def main():
    want = [int(a) for a in sys.argv[1:] if a.isdigit()] or range(9)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.max_bounces = sc.cycles.diffuse_bounces = 5
    world = bpy.data.worlds.new('w')
    sc.world = world
    bg = world.node_tree.nodes.get('Background') or world.node_tree.nodes.new('ShaderNodeBackground')
    if not world.node_tree.nodes.get('World Output'):
        o = world.node_tree.nodes.new('ShaderNodeOutputWorld')
        world.node_tree.links.new(bg.outputs[0], o.inputs[0])
    bg.inputs[0].default_value = (0.70, 0.82, 1.0, 1)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.color, sun.data.angle = (1.0, 0.965, 0.90), math.radians(0.9)
    sun.rotation_mode = 'QUATERNION'
    sc.collection.objects.link(sun)

    objs, meta = [], []
    for i, (slug, make, rect) in enumerate(ROOMS):
        c, row = cell(i)
        ox, oy = (c - 1) * CW, (1 - row) * CH - CH / 2
        r = make()
        bmesh.ops.triangulate(r.bm, faces=r.bm.faces)
        r.bm.transform(TO_BLENDER @ Matrix.Translation((ox, oy, 0)))
        me = bpy.data.meshes.new(slug)
        r.bm.to_mesh(me)
        ob = bpy.data.objects.new(slug, me)
        sc.collection.objects.link(ob)
        eye = (ox, oy + CH / 2)
        world_rect = (rect[0] + ox, rect[1] + oy, rect[2], rect[3])
        file = f'{slug}-room' if rect is WIDE else slug
        art = ART / f'{file}.png'
        me.materials.append(material(None, eye, world_rect, art if art.exists() else None))
        objs.append(ob)
        meta.append({'slug': slug, 'file': file, 'at': [ox, oy + CH / 2], 'art': [round(v, 4) for v in world_rect]})
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'building.json').write_text(json.dumps({'cell': [CW, CH], 'depth': D, 'wall': T, 'eye': EYE, 'rooms': meta}))

    big, small = (1024, 256) if FAST else (2048, 768)

    def bake(ob, size, passes, spp, sun_on, sky_on):
        sun.data.energy = 3.4 * math.pi if sun_on else 0
        bg.inputs[1].default_value = sky if sky_on else 0
        img = bpy.data.images.new('b', size, size, float_buffer=True)
        img.colorspace_settings.name = 'Non-Color'
        t = ob.data.materials[0].node_tree.nodes['target']
        t.image = img
        ob.data.materials[0].node_tree.nodes.active = t
        sc.cycles.samples = spp
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, margin=max(4, size // 128), margin_type='EXTEND')
        px = np.empty(size * size * 4, np.float32)
        img.pixels.foreach_get(px)
        bpy.data.images.remove(img)
        return px.reshape(size, size, 4)[..., :3]

    for i in want:
        ob = objs[i]
        way, sky = LIGHT[ROOMS[i][0]]
        sun.rotation_quaternion = (TO_BLENDER.to_3x3() @ Vector(way).normalized()).to_track_quat('-Z', 'Y')
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        ob.data.uv_layers.new(name='light')
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0035, area_weight=0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')

        direct = bake(ob, big, {'DIRECT'}, 6 if FAST else 12, True, False)
        soft = bake(ob, small, {'INDIRECT'}, 32 if FAST else 128, True, True) + bake(ob, small, {'DIRECT'}, 24 if FAST else 64, False, True)
        soft = denoise(np.ascontiguousarray(soft), hdr=True, filter_type=OIDN_FILTER_TYPE_RT_LIGHTMAP)
        up = np.stack([np.asarray(Image.fromarray(soft[..., k]).resize((big, big), Image.BICUBIC)) for k in range(3)], -1)
        light = np.clip(direct + up, 0, None)
        print(slug := ROOMS[i][0], 'light mean', light.mean((0, 1)), 'p99', np.percentile(light, 99), flush=True)
        enc = np.sqrt(np.clip(light / 5.0, 0, 1))
        Image.fromarray((enc[::-1] * 255 + 0.5).astype(np.uint8)).save(OUT / f'room-{i}.webp', quality=88, method=6)
        Image.fromarray((enc[::-1] * 255 + 0.5).astype(np.uint8)).resize((big // 2, big // 2), Image.LANCZOS).save(OUT / f'room-{i}-s.webp', quality=84, method=6)

        me = ob.data
        uv, col = me.uv_layers['light'].data, me.color_attributes['col'].data
        ox, oy = meta[i]['at']
        verts, index, seen = [], [], {}
        for poly in me.polygons:
            n = poly.normal
            nx, ny, nz = n.x, n.z, -n.y
            for li in poly.loop_indices:
                p = me.vertices[me.loops[li].vertex_index].co
                c = col[li].color_srgb
                key = struct.pack(
                    '<3hH2H4b4B',
                    *(round(v * 2000) for v in (p.x - ox, p.z - oy, -p.y)), 0,
                    *(round(min(1, max(0, v)) * 65535) for v in uv[li].uv),
                    *(round(v * 127) for v in (nx, ny, nz)), 0,
                    *(round(v * 255) for v in c[:3]), round(col[li].color[3] * 255),
                )
                if key not in seen:
                    seen[key] = len(verts)
                    verts.append(key)
                index.append(seen[key])
        data = struct.pack('<2I', len(verts), len(index)) + b''.join(verts) + struct.pack(f'<{len(index)}H', *index)
        (OUT / f'room-{i}.bin').write_bytes(data)
        print(slug, len(verts), 'verts', len(index) // 3, 'tris', len(data) // 1024, 'KB', flush=True)


main()

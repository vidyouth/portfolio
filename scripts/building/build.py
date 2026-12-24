"""Models the building, bakes its light and writes what the site loads.

    python scripts/building/build.py [room ...] [--fast]

The building is a 3 x 3 section cut open at z = 0. Every room is 16 wide, 10 high
and 11 deep, in the site's own coordinates: x right, y up, z towards the viewer.
Writes, per room, public/building/room-N.bin (geometry) and room-N.webp (light),
plus building.json. Needs: pip install bpy numpy pillow pyoidn; posters as PNG in /tmp/art.
"""
import json
import math
import random
import struct
import sys
from pathlib import Path

import bpy  # first: it provides bmesh and mathutils
import bmesh
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image
from palette import COOL, HOT, INK, LEAF, LIGHT, SOFT
from pyoidn import OIDN_FILTER_TYPE_RT_LIGHTMAP, denoise

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/building'
ART = Path('/tmp/art')
CW, CH, D, T = 16, 10, 11, 0.5
X, Y0, Y1 = CW / 2 - T / 2, T / 2, CH - T / 2
EYE = 16  # distance of every viewpoint from the cut
FAST = '--fast' in sys.argv
SKIN, HAIR, WOOD = '#A8694A', '#2A1614', '#C98F5E'
PLAIN, BOARDS, CHECKS, PLASTER = 0.0, 1 / 3, 2 / 3, 1.0  # what the page draws on a surface; see building.js


class Room:
    """Collects simple solids into one mesh. `finish` is how the page draws a surface."""

    def __init__(self, wall, thing):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new('col')
        self.wall, self.thing = wall, thing

    def _paint(self, faces, colour, finish):
        c = (*(int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)), finish)
        for f in faces:
            for l in f.loops:
                l[self.col] = c

    def quad(self, pts, colour=None, finish=PLASTER):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts])
        self._paint([f], colour or self.wall, finish)

    def box(self, x0, x1, y0, y1, z0, z1, ry=0, rz=0, colour=None, finish=PLAIN):
        c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        m = Matrix.Translation(c) @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1))
        before = set(self.bm.faces)
        bmesh.ops.create_cube(self.bm, size=1, matrix=m)
        self._paint([f for f in self.bm.faces if f not in before], colour or self.thing, finish)

    def cyl(self, x, z, r, y0, y1, r2=None, colour=None, n=56, finish=PLAIN):
        before = set(self.bm.faces)
        m = Matrix.Translation((x, (y0 + y1) / 2, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
        bmesh.ops.create_cone(self.bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=y1 - y0, matrix=m)
        self._paint([f for f in self.bm.faces if f not in before], colour or self.thing, finish)

    def slab(self, outline, holes, depth, m, colour=None, finish=PLAIN):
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
        self._paint(new, colour or self.thing, finish)

    def shell(self, roof=(), back=(), floor=LIGHT, finish=BOARDS):
        """Floor, ceiling, sides and back wall, with openings given as (x0, x1, a, b) or as points.
        In the ceiling, a and b are how far in they are."""
        self.quad([(-X, Y0, 0), (X, Y0, 0), (X, Y0, -D), (-X, Y0, -D)], floor, finish)
        self.quad([(-X, Y0, -D), (-X, Y1, -D), (-X, Y1, 0), (-X, Y0, 0)])
        self.quad([(X, Y0, 0), (X, Y1, 0), (X, Y1, -D), (X, Y0, -D)])
        box = lambda x0, x1, a, b: [(x0, a), (x1, a), (x1, b), (x0, b)]
        ring = lambda *h: box(*h) if len(h) == 4 else list(h)  # an opening is a rectangle or a list of points
        if roof:
            m = Matrix.Translation((0, Y1, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
            self.slab(ring(-X, X, -D, 0), [[(x, -z) for x, z in ring(*h)] for h in roof], -T, m, self.wall, PLASTER)
        else:
            self.quad([(-X, Y1, -D), (X, Y1, -D), (X, Y1, 0), (-X, Y1, 0)])
        if back:
            self.slab(ring(-X, X, Y0, Y1), [ring(*h) for h in back], -0.6, Matrix.Translation((0, 0, -D)), self.wall, PLASTER)
        else:
            self.quad([(-X, Y0, -D), (X, Y0, -D), (X, Y1, -D), (-X, Y1, -D)])

    # ---------- things in the rooms ----------
    def flat(self, pts, x, y, z, turn=0, colour=INK, depth=0.05, s=1.0):
        """A shape cut out of card, standing up."""
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Y') @ Matrix.Diagonal((s, s, 1, 1))
        self.slab(pts, [], depth, m, colour)

    def figure(self, x, z, y=Y0, pose='stand', top=HOT, legs=INK, turn=0, flip=False, s=2.3):
        """Somebody, cut out of coloured card limb by limb. Joints are in body heights, from the feet or the seat."""
        P = POSES[pose]
        f = -1 if flip else 1
        layer = 0.0

        def limb(points, radii, colour):
            nonlocal layer
            for (p, a), (q, b) in zip(zip(points, radii), list(zip(points, radii))[1:]):
                ring = hull([(f * (c[0] + k * math.cos(t)), c[1] + k * math.sin(t)) for c, k in ((p, a), (q, b)) for t in (i * math.pi / 9 for i in range(18))])
                m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Y') @ Matrix.Translation((0, 0, layer)) @ Matrix.Diagonal((s, s, 1, 1))
                self.slab(ring, [], 0.045, m, colour)
                layer += 0.004

        hip, neck, face = P['hip'], P['neck'], P['head']
        for side in (0, 1):
            knee, ankle, toe = P['legs'][side]
            if side:
                elbow, hand = P['arms'][0]
            else:
                elbow, hand = P['arms'][1]  # the far arm goes behind everything
                limb([neck, elbow, hand], [0.036, 0.032, 0.026], top)
                limb([hand, hand], [0.028, 0.028], SKIN)
            limb([ankle, toe], [0.026, 0.02], INK if legs != INK else LIGHT)
            limb([hip, knee, ankle], [0.066, 0.045, 0.032], legs)
        limb([hip, neck], [0.078, 0.074], top)
        up = (face[0] - neck[0], face[1] - neck[1])
        limb([neck, face], [0.03, 0.03], SKIN)
        limb([face, (face[0] + 0.012, face[1] + 0.012)], [0.056, 0.056], SKIN)
        limb([(face[0] - 0.03, face[1] + 0.02), (face[0] + 0.022, face[1] + 0.05)], [0.05, 0.038], HAIR)
        elbow, hand = P['arms'][0]
        limb([(neck[0], neck[1] - 0.02 * up[1]), elbow, hand], [0.038, 0.033, 0.027], top)
        limb([hand, hand], [0.029, 0.029], SKIN)
        return lambda px, py: (x + f * px * s * math.cos(math.radians(turn)), y + py * s, z - f * px * s * math.sin(math.radians(turn)))

    def pole(self, a, b, r=0.03, colour=WOOD, n=10):
        a, b = Vector(a), Vector(b)
        d = b - a
        before = set(self.bm.faces)
        m = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(self.bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length, matrix=m)
        self._paint([f for f in self.bm.faces if f not in before], colour, PLAIN)

    def ladder(self, x, z, h=4.2, spread=1.5, w=0.9):
        """A painter's step ladder, seen from the side."""
        for side in (-w / 2, w / 2):
            self.pole((x - spread / 2, Y0, z + side), (x, Y0 + h, z + side * 0.7), 0.05)
            self.pole((x + spread / 2, Y0, z + side), (x, Y0 + h, z + side * 0.7), 0.05)
        for i in range(1, 9):
            t = i / 9
            self.box(x - spread / 2 * (1 - t) - 0.1, x - spread / 2 * (1 - t) + 0.12, Y0 + h * t - 0.03, Y0 + h * t + 0.03, z - w / 2 * (1 - 0.3 * t), z + w / 2 * (1 - 0.3 * t), colour=WOOD)
        self.box(x - 0.22, x + 0.22, Y0 + h, Y0 + h + 0.07, z - 0.4, z + 0.4, colour=WOOD)

    def pot(self, x, z, paint=HOT, y=Y0, s=1.0):
        """A tin of paint, open."""
        self.cyl(x, z, 0.24 * s, y, y + 0.44 * s, colour=LIGHT, n=28)
        self.cyl(x, z, 0.21 * s, y + 0.44 * s, y + 0.45 * s, colour=paint, n=28)

    def roller(self, a, b, paint=HOT):
        self.pole(a, b, 0.028)
        self.pole((b[0] - 0.02, b[1], b[2] - 0.32), (b[0] - 0.02, b[1], b[2] + 0.32), 0.11, paint, 18)

    def plant(self, x, z, h=2.2, y=Y0, pot=HOT, n=9, seed=1):
        rnd = random.Random(seed)
        self.cyl(x, z, 0.26 * h ** 0.5, y, y + 0.55 * h ** 0.5, r2=0.36 * h ** 0.5, colour=pot, n=32)
        base = y + 0.5 * h ** 0.5
        for i in range(n):
            lean = (i / (n - 1) - 0.5) * 2
            length = h * (0.62 + 0.38 * (1 - abs(lean))) * rnd.uniform(0.85, 1.1)
            bend = lean * h * 0.34
            spine = [(bend * (t ** 1.7), length * t) for t in (k / 10 for k in range(11))]
            wide = lambda t: 0.17 * h ** 0.6 * math.sin(math.pi * min(1, t * 0.95 + 0.05)) ** 0.8
            left = [(px - wide(k / 10), py) for k, (px, py) in enumerate(spine)]
            right = [(px + wide(k / 10), py) for k, (px, py) in enumerate(spine)][1:-1]
            self.flat(left + right[::-1], x, base, z + rnd.uniform(-0.16, 0.16), rnd.uniform(-50, 50), LEAF if i % 3 else (COOL if LEAF == INK else LEAF), 0.03)

    def lamp(self, x, z, h=3.4, shade=SOFT):
        self.cyl(x, z, 0.42, Y0, Y0 + 0.08, colour=INK, n=36)
        self.cyl(x, z, 0.035, Y0, Y0 + h, colour=INK, n=12)
        self.cyl(x, z, 0.72, Y0 + h - 0.35, Y0 + h + 0.55, r2=0.42, colour=shade, n=40)

    def armchair(self, x, z, colour=HOT, turn=0, y=Y0):
        """Soft and round: a seat inside a curved back."""
        back = [*arc(0, 0, 0.98, 200, -20, 28), *arc(0, 0, 0.62, -20, 200, 24)]
        m = Matrix.Translation((x, y + 0.14, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Y') @ Matrix.Rotation(-math.pi / 2, 4, 'X')
        self.slab(back, [], 1.2, m, colour)
        self.cyl(x, z, 0.72, y + 0.14, y + 0.66, colour=colour, n=40)
        for a in (45, 135, 225, 315):
            q = math.radians(a)
            self.cyl(x + 0.6 * math.cos(q), z + 0.6 * math.sin(q), 0.05, y, y + 0.16, colour=INK, n=10)

    def table(self, x, z, r=0.8, h=1.1, colour=LIGHT, y=Y0):
        self.cyl(x, z, r, y + h - 0.09, y + h, colour=colour, n=48)
        self.cyl(x, z, 0.07, y, y + h - 0.09, colour=INK, n=14)
        self.cyl(x, z, r * 0.5, y, y + 0.07, colour=INK, n=36)

    def stool(self, x, z, h=0.86, colour=LEAF, y=Y0):
        self.cyl(x, z, 0.36, y + h - 0.12, y + h, colour=colour, n=36)
        for a in (30, 150, 270):
            q = math.radians(a)
            self.pole((x + 0.34 * math.cos(q), y, z + 0.34 * math.sin(q)), (x + 0.18 * math.cos(q), y + h - 0.1, z + 0.18 * math.sin(q)), 0.035)

    def books(self, x, z, n=5, y=Y0, seed=3):
        rnd = random.Random(seed)
        for i in range(n):
            h, w = rnd.uniform(0.09, 0.15), rnd.uniform(0.62, 0.8)
            self.box(x - w / 2, x + w / 2, y, y + h, z - 0.26, z + 0.26, ry=rnd.uniform(-16, 16), colour=(HOT, LIGHT, SOFT, INK, COOL)[(i + seed) % 5])
            y += h
        return y

    def rug(self, x, z, r, colour=SOFT, ring=LIGHT):
        self.cyl(x, z, r, Y0, Y0 + 0.03, colour=colour, n=72)
        self.cyl(x, z, r * 0.7, Y0, Y0 + 0.04, colour=ring, n=72)
        self.cyl(x, z, r * 0.42, Y0, Y0 + 0.05, colour=colour, n=72)

    def cat(self, x, z, y=Y0, colour=INK, flip=False, s=0.8, turn=0):
        """Sitting, looking the other way. Every room has one, and visitors can find them; see src/site/cats.js."""
        self.cat_at = [round(v, 2) for v in (x, y + 0.5 * s - CH / 2, z)]
        f = -1 if flip else 1
        body = [(-0.30, 0), (0.30, 0), (0.33, 0.1), (0.29, 0.34), (0.2, 0.55), (0.17, 0.66), (0.24, 0.76), (0.25, 0.9), (0.24, 1.08), (0.13, 0.99), (0.03, 0.99), (-0.08, 1.08), (-0.1, 0.9), (-0.09, 0.76), (-0.02, 0.66), (-0.13, 0.52), (-0.27, 0.32), (-0.34, 0.12)]
        self.flat([(f * a, b) for a, b in body][:: f], x, y, z, turn, colour, 0.08, s)
        tail = [*arc(-0.42, 0.2, 0.26, -40, -230, 16), *arc(-0.42, 0.2, 0.17, -230, -40, 16)]
        self.flat([(f * a, b) for a, b in tail][:: f], x, y, z, turn, colour, 0.06, s)


def hull(pts):
    pts = sorted(set((round(a, 5), round(b, 5)) for a, b in pts))
    out = []
    for row in (pts, pts[::-1]):
        half = []
        for p in row:
            while len(half) > 1 and (half[-1][0] - half[-2][0]) * (p[1] - half[-2][1]) - (half[-1][1] - half[-2][1]) * (p[0] - half[-2][0]) <= 0:
                half.pop()
            half.append(p)
        out += half[:-1]
    return out


# Each pose faces right. Arms: near, then far, as (elbow, hand). Legs: far, then near, as (knee, ankle, toe).
POSES = {
    'stand': dict(hip=(0, 0.5), neck=(0.005, 0.8), head=(0.02, 0.925), arms=[((-0.05, 0.65), (0.03, 0.53)), ((0.07, 0.66), (0.13, 0.56))], legs=[((0.04, 0.27), (0.05, 0.03), (0.11, 0.02)), ((-0.02, 0.27), (-0.05, 0.03), (0.02, 0.02))]),
    'paint': dict(hip=(0, 0.5), neck=(0.02, 0.8), head=(0.03, 0.93), arms=[((0.12, 0.88), (0.24, 1.0)), ((0.14, 0.76), (0.2, 0.86))], legs=[((0.08, 0.28), (0.09, 0.03), (0.15, 0.02)), ((-0.04, 0.27), (-0.1, 0.03), (-0.03, 0.02))]),
    'climb': dict(hip=(0, 0.5), neck=(0.05, 0.79), head=(0.08, 0.915), arms=[((0.14, 0.88), (0.26, 0.98)), ((0.14, 0.68), (0.24, 0.62))], legs=[((0.13, 0.36), (0.08, 0.14), (0.14, 0.13)), ((-0.01, 0.27), (-0.03, 0.03), (0.04, 0.02))]),
    'walk': dict(hip=(0, 0.5), neck=(0.03, 0.8), head=(0.05, 0.925), arms=[((-0.06, 0.66), (-0.09, 0.52)), ((0.1, 0.67), (0.18, 0.58))], legs=[((0.09, 0.29), (0.13, 0.05), (0.19, 0.06)), ((-0.03, 0.27), (-0.14, 0.07), (-0.09, 0.03))]),
    'sit': dict(hip=(0, 0.06), neck=(-0.02, 0.36), head=(0.005, 0.485), arms=[((0.03, 0.2), (0.16, 0.18)), ((0.08, 0.22), (0.18, 0.2))], legs=[((0.24, 0.09), (0.26, -0.18), (0.32, -0.19)), ((0.23, 0.06), (0.2, -0.2), (0.27, -0.21))]),
    'think': dict(hip=(0, 0.06), neck=(0.06, 0.35), head=(0.11, 0.465), arms=[((0.17, 0.2), (0.15, 0.37)), ((0.16, 0.18), (0.08, 0.14))], legs=[((0.24, 0.1), (0.24, -0.17), (0.31, -0.18)), ((0.23, 0.06), (0.18, -0.2), (0.25, -0.21))]),
    'lie': dict(hip=(0, 0.07), neck=(-0.3, 0.13), head=(-0.42, 0.19), arms=[((-0.24, 0.02), (-0.36, 0.06)), ((-0.26, 0.03), (-0.4, 0.05))], legs=[((0.22, 0.05), (0.38, 0.22), (0.4, 0.28)), ((0.23, 0.05), (0.46, 0.04), (0.48, 0.09))]),
}


def arc(cx, cy, r, a0, a1, n=40):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def arched(x, w, y0, y1):
    """An opening with a round top."""
    return [(x - w / 2, y0), (x + w / 2, y0), *arc(x, y1 - w / 2, w / 2, 0, 180, 24)]


def name():
    r = Room(SOFT, LIGHT)
    r.shell(roof=[(-6.4, 0.4, 3.2, 4.4)], back=[arched(6.3, 1.7, Y0 + 5.0, 9.0)], finish=CHECKS)
    n = 15
    for i in range(n):  # one long stair up to a landing
        x = -7.2 + i * 0.72
        r.box(x, x + 0.72 if i < n - 1 else X, Y0, Y0 + 0.31 * (i + 1), -9.6, -6.2, colour=COOL)
    r.cyl(-4.9, -3.4, 0.62, Y0, Y1)
    r.cyl(0.9, -3.4, 0.62, Y0, Y1, colour=COOL)
    r.box(-2.9, -2.4, Y0, 6.6, -8.8, -3.1)
    r.box(-X, 3.6, 7.2, 7.9, -5.1, -4.3)
    # Still painting the last letter.
    r.ladder(5.0, -2.6, 4.0)
    at = r.figure(5.62, -1.95, Y0 + 1.4, 'climb', top=HOT, legs=INK, flip=True)
    r.roller(at(0.18, 0.86), at(0.50, 1.22), HOT)
    r.pot(6.4, -1.5, HOT)
    r.pot(6.95, -1.9, INK, s=0.9)
    r.pot(3.4, -1.2, HOT, s=0.8)
    r.plant(6.6, -8.0, 2.6, Y0 + 0.31 * 15, pot=HOT)
    r.cat(2.5, -1.3, flip=True)
    return r


def referrai():
    r = Room(COOL, LIGHT)
    r.shell(roof=[arc(-4.3, 3.4, 2.1, 0, 351, 39)], back=[arched(-5.6, 2.2, 3.2, 8.4)])  # a round skylight
    r.cyl(3.0, -7.0, 3.9, Y0, 1.15, n=96)
    r.cyl(3.0, -7.0, 2.7, 1.15, 2.05, n=96)
    for x, z, w in ((0.2, -2.6, 0.45), (1.8, -4.4, 0.7), (4.4, -3.2, 0.95), (3.1, -7.2, 1.25), (6.3, -5.4, 0.6), (6.6, -1.6, 0.3), (0.0, -7.6, 0.5), (5.4, -9.3, 0.5)):
        r.cyl(x, z, w, Y0, Y1)
    # One friend tells another.
    r.rug(-3.6, -4.2, 2.5, SOFT, LIGHT)
    r.table(-3.6, -4.2, 0.75, 1.15, HOT)
    r.cyl(-3.8, -4.1, 0.09, 1.4, 1.62, colour=LIGHT, n=16)
    r.cyl(-3.4, -4.4, 0.09, 1.4, 1.62, colour=INK, n=16)
    r.stool(-5.0, -4.2, colour=INK)
    r.stool(-2.2, -4.2, colour=INK)
    r.figure(-5.0, -4.2, Y0 + 0.86, 'sit', top=HOT, legs=INK)
    r.figure(-2.2, -4.2, Y0 + 0.86, 'think', top=LEAF, legs=LIGHT, flip=True)
    r.plant(-6.9, -8.6, 3.4, pot=SOFT, n=11, seed=4)
    r.cat(-0.9, -2.9, s=0.9, flip=True)
    return r


def rectifyclip():
    r = Room(HOT, LIGHT)
    r.shell(roof=[(3.4, 7.0, 1.4, 9.6)], back=[arched(5.8, 2.2, Y0 + 0.01, 7.6)])
    # A street of houses. The front that is painted over them only stands up straight from one spot.
    for x0, x1, z, h, roof, colour in ((-X, -0.2, -8.6, 9.3, 0, LIGHT), (-X, -5.4, -4.4, 5.6, 1.5, SOFT), (-5.2, -2.7, -6.6, 7.0, 1.5, LIGHT), (-2.5, -0.5, -5.0, 4.4, 1.3, COOL), (-6.6, -4.5, -2.2, 2.6, 1.2, LIGHT)):
        front = [(x0, Y0), (x1, Y0), (x1, Y0 + h), *([((x0 + x1) / 2, Y0 + h + roof)] if roof else []), (x0, Y0 + h)]
        r.slab(front, [], 2.0, Matrix.Translation((0, 0, z - 2.0)), colour)
    for i in range(8):  # steps up to the door
        r.box(4.2 - i * 0.12, X, Y0 + i * 0.2, Y0 + 0.2 + i * 0.2, -10.9, -6.4 - i * 0.42, colour=SOFT)
    # Taking the photo.
    for a in (90, 210, 330):
        q = math.radians(a)
        r.pole((3.2 + 0.5 * math.cos(q), Y0, -2.6 + 0.5 * math.sin(q)), (3.2, Y0 + 1.35, -2.6), 0.03, INK)
    r.box(2.95, 3.5, Y0 + 1.35, Y0 + 1.75, -2.8, -2.4, colour=INK)
    r.pole((2.75, Y0 + 1.55, -2.6), (2.96, Y0 + 1.55, -2.6), 0.13, INK, 18)
    r.figure(4.1, -2.6, Y0, 'paint', top=COOL, legs=INK, flip=True)
    r.cat(6.4, -9.9, Y0 + 1.6)
    return r


def logpulse():
    r = Room(SOFT, LIGHT)
    r.shell(back=[arched(x, 0.86, Y0 + 0.9, 8.9) for x in (-6.7, -5.3, -3.9, -2.5, -1.1)])
    n = 21
    for i in range(n):
        x = 0.0 + i * 0.36
        b = math.exp(-(((i - 12) / 2.6) ** 2))
        jig = 0.5 + 0.5 * math.sin(i * 2.4)
        z = -8.6 + 5.6 * b + 0.8 * jig
        h = 4.2 + 1.3 * jig + 4.0 * b
        r.pole((x + 0.1, Y0, z - 0.8), (x + 0.1, min(Y1, Y0 + h), z - 0.8), 0.13, LIGHT, 16)
    r.box(-0.4, X, Y0, 0.7, -10.4, -1.6)
    # Listening.
    r.rug(-4.4, -4.4, 2.6, HOT, SOFT)
    r.figure(-4.2, -4.0, Y0 + 0.06, 'lie', top=COOL, legs=INK)
    r.box(-6.9, -5.9, Y0, 0.95, -3.4, -2.6, colour=INK)
    r.cyl(-6.4, -3.0, 0.34, 0.95, 1.0, colour=HOT, n=40)
    r.cat(-7.0, -1.7)
    return r


def vuln():
    r = Room(INK, INK)
    r.shell(back=[arc(5.2, 7.6, 1.2, 0, 351, 39)], floor=INK)
    r.box(3.7, 6.7, 6.1, 9.1, -D - 0.7, -D - 0.62, colour=INK)  # the only room where it is night
    r.flat([*arc(5.3, 7.6, 0.72, 60, 300), *arc(5.62, 7.6, 0.63, 278, 82)], 0, 0, -D - 0.12, colour=LIGHT)
    zs = [-8.8, -7.0, -8.2, -5.2, -7.6, -4.2, -6.4, -3.0, -5.6]
    ws = [6.6, 5.2, 7.6, 6.0, 6.9, 5.0, 7.9, 6.2, 7.2]
    for i, (z, w) in enumerate(zip(zs, ws)):
        y = Y0 + 0.35 + i * 1.02
        r.box(-X, -X + w, y, y + 0.52, z - 1.7, z)
    r.box(-6.3, -5.9, Y0, Y1, -10.2, -2.4)
    # Up late, under the moon.
    r.rug(4.4, -4.4, 2.6, SOFT, HOT)
    r.armchair(4.2, -4.6, HOT)
    r.figure(4.2, -4.0, Y0 + 0.72, 'think', top=LIGHT, legs=COOL, flip=True)
    r.lamp(6.4, -5.2, 3.6, SOFT)
    r.books(2.2, -3.6, 6)
    r.cat(5.9, -3.0, colour=SOFT, flip=True)
    return r


def intentbridge():
    r = Room(COOL, LIGHT)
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
    r.figure(-3.5, -4.1, 5.6 - 0.44 * 3, 'walk', top=HOT, legs=INK)
    r.figure(6.2, -4.1, 5.6, 'walk', top=LIGHT, legs=INK, flip=True)
    r.figure(-4.6, -1.6, Y0, 'stand', top=LEAF, legs=INK, flip=True)
    r.plant(-6.6, -2.2, 2.4, pot=HOT, seed=7)
    r.cat(-5.5, -0.9, flip=False)
    return r


def floorplan():
    r = Room(HOT, LIGHT)
    r.shell(back=[arched(3.4, 2.6, 4.2, 8.9)])
    door = lambda x, w=1.3, h=2.7: [(x, 0), *[(x + w / 2 - w / 2 * math.cos(t), h - w / 2 + w / 2 * math.sin(t)) for t in (k * math.pi / 14 for k in range(15))], (x + w, 0)]

    def wall(x, z, length, h, turn, doors=(), colour=LIGHT):
        ring = [(0, 0)]
        for d in doors:
            ring += door(d)
        ring += [(length, 0), (length, h), (0, h)]
        r.slab(ring, [], 0.34, Matrix.Translation((x, Y0, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Y'), colour)

    wall(-7.0, -2.2, 6.4, 2.9 + 0.4, 0, (3.6,))
    wall(-7.0, -4.8, 4.2, 4.9, 0, (1.1,), SOFT)
    wall(-2.3, -2.0, 6.2, 5.9, 90, (2.4,))
    wall(-7.0, -7.6, 8.4, 7.4, 0, (5.6,))
    wall(-4.9, -5.0, 2.6, 6.4, 90)
    wall(1.2, -4.4, 3.4, 8.3, 90, (), SOFT)
    # Moving in.
    r.rug(4.6, -4.6, 2.5, SOFT, LIGHT)
    r.armchair(5.6, -5.4, SOFT, -20)
    r.lamp(3.0, -6.6, 3.4, COOL)
    for x, y, z, w, turn in ((2.6, Y0, -2.0, 1.1, 8), (2.7, Y0 + 0.8, -2.0, 0.8, -12), (7.0, Y0, -2.6, 1.0, 20)):
        r.box(x - w / 2, x + w / 2, y, y + 0.8, z - w / 2, z + w / 2, ry=turn, colour=WOOD)
    r.figure(4.5, -2.4, Y0, 'walk', top=COOL, legs=INK)
    r.cat(2.7, -2.0, Y0 + 1.6, s=0.7)
    r.plant(6.9, -8.8, 3.6, pot=COOL, n=11, seed=9)
    return r


def quill():
    r = Room(SOFT, LIGHT)
    r.shell(back=[arched(-4.4, 5.0, Y0 + 0.01, 7.9)], finish=CHECKS)  # a tall arch
    zs = [-2.2, -5.6, -3.4, -7.4, -6.6, -3.0, -8.4, -4.4, -4.0, -7.8, -2.6, -6.0]
    rot = [10, -14, 18, -8, 12, -20, 6, 15, -10, 20, -16, 8]
    for i, (z, a) in enumerate(zip(zs, rot)):
        c, q = i % 4, i // 4
        x, y = 0.55 + c * 1.95, 9.3 - q * 3.05
        r.box(x, x + 1.72, y - 2.85, y, z - 0.05, z + 0.05, ry=a)
        r.box(x + 0.84, x + 0.88, y, Y1, z - 0.02, z + 0.02, colour=INK)
    r.box(-0.6, X, Y0, 0.85, -9.4, -1.8)
    # Reading, with the sources close by.
    r.armchair(-4.6, -4.4, LEAF, 0)
    r.figure(-4.6, -3.8, Y0 + 0.72, 'sit', top=HOT, legs=INK)
    r.box(-4.32, -3.9, 1.32, 1.36, -3.8, -3.4, rz=28, colour=LIGHT)
    top = r.books(-2.3, -4.0, 8, seed=2)
    r.cat(-2.3, -4.0, top, s=0.7, flip=True)
    r.books(-6.6, -3.0, 5, seed=6)
    r.lamp(-6.7, -5.6, 3.8, COOL)
    return r


def hackforge():
    r = Room(LEAF, LEAF)
    r.shell(back=[arched(4.6, 2.8, Y0 + 0.01, 7.4)], floor=LEAF)
    cx = -3.75
    for i in range(7):  # arches inside arches
        z = -0.9 - i * 1.36
        hw = 3.3 - i * 0.30
        top = Y0 + 9.0 - i * 0.62
        out = [(cx + hw + 0.34, Y0), *arc(cx, top - hw - 0.34, hw + 0.34, 0, 180, 30), (cx - hw - 0.34, Y0), (cx - hw, Y0), *arc(cx, top - hw - 0.34, hw, 180, 0, 30), (cx + hw, Y0)]
        r.slab(out, [], 0.4, Matrix.Translation((0, 0, z - 0.4)))
    # The workshop: it runs by itself while its owner has a cup of tea.
    r.table(3.4, -4.0, 1.15, 1.15, LIGHT)
    r.box(3.0, 3.75, 1.4, 1.44, -4.2, -3.7, colour=INK)
    r.box(3.0, 3.75, 1.42, 1.95, -4.26, -4.2, colour=INK)
    r.box(3.06, 3.69, 1.48, 1.9, -4.2, -4.19, colour=COOL)
    r.stool(5.2, -3.8, colour=HOT)
    r.figure(5.2, -3.8, Y0 + 0.86, 'sit', top=SOFT, legs=INK, flip=True)
    r.cyl(4.2, -3.6, 0.09, 1.4, 1.62, colour=HOT, n=16)
    r.plant(6.7, -7.6, 3.2, pot=SOFT, n=11, seed=5)
    r.cat(1.6, -2.4, colour=SOFT)
    return r


# Room, poster and the poster's rectangle on the cut: centre x, centre y, width, height.
R, L = (3.75, 5, 7.2, 9.0), (-3.75, 5, 7.2, 9.0)
WIDE = (3, 5, 10, 10)  # artwork that covers half of the room; see IN_ROOM in posters.py
ROOMS = [
    ('name', name, (-2.05, 5.15, 10.9, 10.9 * 1300 / 2000)),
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
LIGHT_IN = {
    'name': (FRONT, 1.0),
    'referrai': ((0.30, -0.70, -0.65), 1.3),
    'rectifyclip': ((-0.42, -0.62, -0.66), 1.1),
    'logpulse': ((0.34, -0.42, 0.84), 1.9),
    'vuln-triage': (FRONT, 1.5),
    'intentbridge': ((-0.60, -0.40, -0.69), 1.0),
    'floorplan-rlvr': ((0.40, -0.66, -0.63), 1.2),
    'quill': ((0.30, -0.42, 0.85), 1.9),
    'hackforge': ((0.44, -0.24, -0.86), 1.1),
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
    bg.inputs[0].default_value = (0.84, 0.91, 1.0, 1)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.color, sun.data.angle = (1.0, 0.93, 0.80), math.radians(0.9)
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
        meta.append({'slug': slug, 'file': file, 'at': [ox, oy + CH / 2], 'art': [round(v, 4) for v in world_rect], 'cat': r.cat_at})
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'building.json').write_text(json.dumps({'cell': [CW, CH], 'depth': D, 'wall': T, 'eye': EYE, 'rooms': meta}))

    if '--still' in sys.argv:
        return still(sc, sun, bg, objs, meta, want)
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
        way, sky = LIGHT_IN[ROOMS[i][0]]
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


def still(sc, sun, bg, objs, meta, want):
    """Renders rooms straight to pictures in /tmp/still, lined up and from the side, to try colours and furniture quickly."""
    Path('/tmp/still').mkdir(exist_ok=True)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = 800, 500  # quick, then denoised
    sc.cycles.samples, sc.cycles.use_denoising = 14, False
    sc.render.image_settings.file_format = 'OPEN_EXR'
    sc.view_settings.view_transform = 'Standard'
    cam.data.sensor_width = 32
    cam.data.lens = 32 * EYE / CW
    for i in want:
        way, sky = LIGHT_IN[ROOMS[i][0]]
        sun.rotation_quaternion = (TO_BLENDER.to_3x3() @ Vector(way).normalized()).to_track_quat('-Z', 'Y')
        sun.data.energy, bg.inputs[1].default_value = 3.4 * math.pi, sky
        for k, dx in enumerate((0, 5) if '--side' in sys.argv else (0,)):
            cam.location = TO_BLENDER @ Vector((meta[i]['at'][0] + dx, meta[i]['at'][1], EYE))
            cam.rotation_euler = (math.pi / 2, 0, 0)
            cam.data.shift_x = -dx / CW
            sc.render.filepath = f'/tmp/still/{i}-{k}.exr'
            bpy.ops.render.render(write_still=True)
            img = bpy.data.images.load(sc.render.filepath)
            px = np.empty(len(img.pixels), np.float32)
            img.pixels.foreach_get(px)
            c = denoise(np.ascontiguousarray(px.reshape(500, 800, -1)[::-1, :, :3]), hdr=True)
            c = 1.05 * (1 - np.exp(-1.32 * np.clip(c, 0, None)))
            c = np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
            Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f'/tmp/still/{i}-{k}.png')


main()

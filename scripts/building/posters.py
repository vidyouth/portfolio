"""Draws the eight project posters and the lettering for the first room.

    python scripts/building/posters.py

Writes public/building/art/*.svg. All type is converted to outlines, so the
posters look the same as page images and as paint inside the 3D building.
Needs: pip install fonttools brotli
Every count in the artwork is a real one from the project write-ups.
"""
import math
import random
from functools import lru_cache
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/building/art'
CHALK, BLUE, N, LIME, ICE = '#F3F5F8', '#1B2FE6', '#0C1230', '#D9F24A', '#AEBDF2'
W, H, M = 1600, 2000, 90

FONT = ROOT / 'node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2'
WEIGHT, CAP = 840, 0.686


def ntos(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


class Cut:
    """Archivo at one width, with its kerning."""

    def __init__(self, wdth):
        self.font = instantiateVariableFont(TTFont(FONT), {'wght': WEIGHT, 'wdth': wdth})
        self.glyphs, self.cmap = self.font.getGlyphSet(), self.font.getBestCmap()
        self.subs = [getattr(t, 'ExtSubTable', t) for look in self.font['GPOS'].table.LookupList.Lookup for t in look.SubTable]
        self.subs = [t for t in self.subs if t.LookupType == 2]

    def kern(self, a, b):
        for t in self.subs:
            if a not in t.Coverage.glyphs:
                continue
            if t.Format == 1:
                for r in t.PairSet[t.Coverage.glyphs.index(a)].PairValueRecord:
                    if r.SecondGlyph == b:
                        return getattr(r.Value1, 'XAdvance', 0) or 0
            else:
                r = t.Class1Record[t.ClassDef1.classDefs.get(a, 0)].Class2Record[t.ClassDef2.classDefs.get(b, 0)]
                v = getattr(r.Value1, 'XAdvance', 0) or 0
                if v:
                    return v
        return 0

    def run(self, s, track):
        x, out, prev = 0, [], None
        for ch in s:
            g = self.cmap[ord(ch)]
            if prev:
                x += self.kern(prev, g) + track * 1000
            out.append((g, x))
            x += self.glyphs[g].width
            prev = g
        bp = BoundsPen(self.glyphs)
        for g, gx in out:
            self.glyphs[g].draw(TransformPen(bp, (1, 0, 0, 1, gx, 0)))
        return out, bp.bounds


@lru_cache(None)
def cut(wdth):
    return Cut(wdth)


def text(s, x, y, width, cap, fill=N, track=-0.025, rot=0, anchor='l', colours=None):
    """Outlined text whose left (or right) baseline end is (x, y). The letters are drawn narrower
    or wider, using the font's own width axis, until the word fills `width` at capital height `cap`."""
    k = cap / (CAP * 1000)
    lo, hi = 62.0, 125.0
    for _ in range(9):
        mid = round((lo + hi) / 2, 2)
        _, b = cut(mid).run(s, track)
        lo, hi = (mid, hi) if (b[2] - b[0]) * k < width else (lo, mid)
    c = cut(mid)
    run, b = c.run(s, track)
    k = width / (b[2] - b[0])  # exact fit; only changes the size when the axis runs out
    if abs(k * CAP * 1000 / cap - 1) > 0.02:
        print(f'  {s}: capital height {k * CAP * 1000:.0f} instead of {cap}')
    t = Transform().translate(x, y).rotate(math.radians(rot)).scale(k, -k).translate(-b[0] if anchor == 'l' else -b[2], 0)
    out, starts = [], {0: fill, **(colours or {})}
    for i, (g, gx) in enumerate(run):
        if i in starts:
            pen = SVGPathPen(c.glyphs, ntos=ntos)
            out.append((starts[i], pen))
        c.glyphs[g].draw(TransformPen(pen, t.translate(gx, 0)))
    return ''.join(f'<path fill="{f}" d="{p.getCommands()}"/>' for f, p in out)


def rect(x, y, w, h, fill):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}"/>'


def circle(x, y, r, fill, stroke=None, sw=0):
    s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}"{s}/>'


def poly(pts, fill):
    return f'<path fill="{fill}" d="M{"L".join(f"{x:.1f} {y:.1f}" for x, y in pts)}Z"/>'


FULL = W - 2 * M


def referrai():
    # A coin with the partner's commission cut out of it, and the withdrawal test: three paid, two refused.
    cx, cy, r = 800, 700, 700
    a, b = math.radians(-22), math.radians(32)
    p = lambda ox, q: f'{cx + ox + r * math.cos(q):.1f} {cy + r * math.sin(q):.1f}'
    wedge = lambda ox, f: f'<path fill="{f}" d="M{cx + ox} {cy}L{p(ox, a)}A{r} {r} 0 0 1 {p(ox, b)}Z"/>'
    ring = f'M{p(0, b)}A{r} {r} 0 1 1 {p(0, a)}L{cx + 200 * math.cos(a):.1f} {cy + 200 * math.sin(a):.1f}A200 200 0 1 0 {cx + 200 * math.cos(b):.1f} {cy + 200 * math.sin(b):.1f}Z'
    o = [f'<path fill="{BLUE}" d="{ring}"/>', wedge(110, LIME)]
    for i in range(5):
        x = M + 58 + i * 138
        o.append(circle(x, 1470, 58, N) if i < 3 else circle(x, 1470, 51, 'none', N, 14))
    o.append(text('ReferrAI', M, H - M, FULL, 300, N))
    return o


def rectifyclip():
    # A tilted facade, straightened row by row.
    o = []
    rows, cols, top, bot = 7, 5, M, 1560
    rh = (bot - top) / rows
    for r in range(rows):
        t = (1 - r / (rows - 1)) ** 1.15  # 1 tilted, 0 straight
        y0 = top + r * rh

        def at(u, v):
            s = 1 - 0.55 * t * u
            return M + u * FULL * (1 - 0.26 * t), y0 + 160 * t * u + v * (rh - 36) * s + (1 - s) * rh * 0.1

        for c in range(cols):
            u0, u1 = c / cols + (0.012 if c else 0), (c + 1) / cols - (0.012 if c < cols - 1 else 0)
            hot = (r, c) in ((1, 3), (3, 1), (5, 2))
            o.append(poly([at(u0, 0), at(u1, 0), at(u1, 1), at(u0, 1)], BLUE if hot else N))
    o.append(text('RectifyCLIP', M, H - M - 50, FULL, 262, N, colours={7: BLUE}))
    return o


def logpulse(room=False):
    # Lines of a log, drawn as a pulse. One burst is the incident.
    lo, hi = (ROOM[0], ROOM[2]) if room else (0, W)
    ground = poly([(-456, ROOM[1]), (hi, ROOM[1]), (hi, ROOM[3]), (-34, ROOM[3])], N) if room else rect(0, 0, W, H, N)
    rnd = random.Random(11)
    o = [ground, text('Log', M, 520, 1060, 430, CHALK)]
    n, top, bot = 29, 730, 1410
    step = (bot - top) / n
    for i in range(n):
        d = abs(i - 16)
        w = 120 + 260 * rnd.random() ** 1.5 + 1250 * math.exp(-((d / 2.6) ** 2))
        x = max(lo, 1000 - w * (0.5 + 0.12 * rnd.random()))
        o.append(rect(x, top + i * step, min(w, hi - x), step * 0.6, LIME if d < 4 else ICE))
    o.append(text('Pulse', M, H - M, FULL, 400, CHALK))
    return o


def vuln():
    # A function in a code file. One line in it is the problem.
    o = []
    lines = [(0, 7), (1, 5), (1, 6.4), (1, 3.6), (2, 5), (2, 3.2), (1, 1.2), (1, 6), (2, 9), (2, 5.4), (1, 1.2), (1, 4.6), (0, 1.2)]
    for i, (ind, w) in enumerate(lines):
        y, x = 90 + i * 145, 600 + ind * 112
        if i == 8:
            o.append(rect(490, y - 36, W - 490, 152, LIME))
        o.append(rect(x, y, min(w * 122, W - x), 80, N if i == 8 else ICE))
    o.append(text('Vulnerability', 400, H - M, H - 2 * M, 310, CHALK, rot=-90))
    return o


def intentbridge(room=False):
    # Two sides, joined.
    cx, cy = 800, 1390
    o = [rect(0, 0, W, H, LIME)]
    if room:  # the arch grows past the poster, over the stairs and the floor
        o = [rect(-34, ROOM[1], ROOM[2] + 34, H + 222, LIME), circle(cx, cy, 1240, LIME), rect(cx - 1240, cy, 1240, ROOM[3] - cy, LIME)]
    for r, c in ((800, N), (640, LIME), (540, BLUE), (380, LIME), (280, CHALK)):
        o.append(f'<path fill="{c}" d="M{cx - r} {cy}A{r} {r} 0 0 1 {cx + r} {cy}Z"/>')
    o.append(rect(ROOM[0] if room else 0, cy - 1, ROOM[2] - ROOM[0] if room else W, 70, N))
    o.append(text('Intent', M, 440, FULL, 350, N))
    o.append(text('Bridge', M, H - M - 60, FULL, 330, N))
    return o


def floorplan():
    # A plan drawn as thick walls, the way the model writes it: closed shapes.
    o = []
    x0, y0, x1, y1, t = M, M, W - M, 1500, 76
    o.append(rect(x0, y0, 690 - x0, 740 - y0, ICE))
    o.append(rect(940, 830, x1 - 940, y1 - 830, LIME))
    walls = [
        (x0, y0, x1 - x0, t), (x0, y1 - t, 520, t), (850, y1 - t, x1 - 850, t), (x0, y0, t, y1 - y0), (x1 - t, y0, t, y1 - y0),
        (690, y0, t, 400), (690, 690, t, 196), (x0, 740, 330, t), (610, 740, 156, t),
        (940, 830, 160, t), (1330, 830, 180, t), (940, 830, t, 670),
    ]
    o += [rect(*w, BLUE) for w in walls]
    # doors: a leaf and its swing
    for px, py, r, a0, a1 in ((728, 690, 200, -90, -180), (420, 778, 190, 0, 90), (850, y1 - 38, 240, 180, 270), (1100, 868, 230, 0, -90)):
        p = lambda q: f'{px + r * math.cos(math.radians(q)):.1f} {py + r * math.sin(math.radians(q)):.1f}'
        o.append(f'<path fill="none" stroke="{BLUE}" stroke-width="16" d="M{p(a0)}A{r} {r} 0 0 {int(a1 > a0)} {p(a1)}L{px} {py}"/>')
    o.append(text('Floor plan', M, H - M - 50, FULL, 290, BLUE))
    return o


def quill(room=False):
    # Twelve passages found, four kept: the numbers Quill really uses.
    o = [rect(0, 0, W, H, BLUE)]
    if room:  # the left edge is ragged, like lines of text
        edge = [-430, -180, -330, -60, -260, -440, -120, -350]
        o = [rect(x, ROOM[1] + i * 278, ROOM[2] - x, 279, BLUE) for i, x in enumerate(edge)]
    kept = {1, 6, 7, 8}
    cw, chh, g = 332, 420, 31
    for i in range(12):
        x, y = M + i % 4 * (cw + g), M + i // 4 * (chh + g)
        on = i in kept
        o.append(rect(x, y, cw, chh, LIME if on else CHALK))
        rnd = random.Random(i + 3)
        for k in range(4):
            w = (cw - 76) * (0.5 if k == 3 else 0.8 + 0.2 * rnd.random())
            o.append(rect(x + 38, y + 50 + k * 86, w, 38, N if on else ICE))
    o.append(text('Quill', M, H - M - 30, FULL, 400, CHALK))
    return o


def hackforge():
    # Nested gates: every command passes one before it runs.
    o = []
    y, h, n = M, 1410, 12
    for i in range(0, n, 2):
        k, q = i / n, (i + 1) / n
        x0, x1, u0, u1 = M + FULL * k / 2, W - M - FULL * k / 2, M + FULL * q / 2, W - M - FULL * q / 2
        t, v, f = y + h * k, y + h * q, y + h
        o.append(poly([(x0, f), (x0, t), (x1, t), (x1, f), (u1, f), (u1, v), (u0, v), (u0, f)], CHALK))
    k = 1 - 1.6 / n
    o.append(rect(M + FULL * k / 2, y + h * k, FULL * (1 - k), h * (1 - k), LIME))
    o.append(text('HackForge', M, H - M - 50, FULL, 290, N))
    return o


def name():
    return [text('VID', 0, 651, 2000, 651, N, track=-0.03), text('YUTH', 0, 1190, 2000, 478, BLUE, track=-0.03)]


def hello():
    return [text('SAY', 14, 566, 1972, 546, N, track=-0.03), text('HELLO', 14, 1184, 1972, 546, BLUE, track=-0.03)]


# In the building these three cover half of the room, past the edges of the poster: left, top, right, bottom.
ROOM = (-478, -111, 1744, 2111)
IN_ROOM = {'logpulse': logpulse, 'intentbridge': intentbridge, 'quill': quill}

ART = {
    'referrai': (W, H, referrai), 'rectifyclip': (W, H, rectifyclip), 'logpulse': (W, H, logpulse), 'vuln-triage': (W, H, vuln),
    'intentbridge': (W, H, intentbridge), 'floorplan-rlvr': (W, H, floorplan), 'quill': (W, H, quill), 'hackforge': (W, H, hackforge),
    'name': (2000, 1200, name),
    'hello': (2000, 1200, hello),
}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (w, h, draw) in ART.items():
        (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{"".join(draw())}</svg>\n')
        print(name, (OUT / f'{name}.svg').stat().st_size)
    for name, draw in IN_ROOM.items():
        x, y, x1, y1 = ROOM
        size = f'viewBox="{x} {y} {x1 - x} {y1 - y}" width="{x1 - x}" height="{y1 - y}"'
        (OUT / f'{name}-room.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" {size}>{"".join(draw(True))}</svg>\n')

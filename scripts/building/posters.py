"""Draws the eight project posters and the lettering for the first room.

    python scripts/building/posters.py

Writes public/building/art/*.svg. All type is converted to outlines, so the
posters look the same as page images and as paint inside the 3D building.
Needs: pip install fonttools brotli
Every count in the artwork is a real one from the project write-ups.
"""
import math
import random
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

from palette import COOL, HOT, INK, LEAF, LIGHT, SOFT

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/building/art'
W, H, M = 1600, 2000, 90

FONT = TTFont(ROOT / 'node_modules/@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2')
GLYPHS, CMAP, CAP = FONT.getGlyphSet(), FONT.getBestCmap(), FONT['OS/2'].sCapHeight
PAIRS = [getattr(t, 'ExtSubTable', t) for look in FONT['GPOS'].table.LookupList.Lookup for t in look.SubTable]
PAIRS = [t for t in PAIRS if t.LookupType == 2]


def ntos(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


def kern(a, b):
    for t in PAIRS:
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


def text(s, x, y, width, fill=INK, track=-0.012, rot=0, colours=None):
    """Outlined text that starts at (x, y) on its baseline and is exactly `width` long.
    `colours` changes the colour from a letter onwards."""
    at, run, prev = 0, [], None
    for ch in s:
        g = CMAP[ord(ch)]
        if prev:
            at += kern(prev, g) + track * FONT['head'].unitsPerEm
        run.append((g, at))
        at += GLYPHS[g].width
        prev = g
    box = BoundsPen(GLYPHS)
    for g, gx in run:
        GLYPHS[g].draw(TransformPen(box, (1, 0, 0, 1, gx, 0)))
    k = width / (box.bounds[2] - box.bounds[0])
    print(f'  {s}: capitals {k * CAP:.0f} tall')
    t = Transform().translate(x, y).rotate(math.radians(rot)).scale(k, -k).translate(-box.bounds[0], 0)
    out, starts = [], {0: fill, **(colours or {})}
    for i, (g, gx) in enumerate(run):
        if i in starts:
            pen = SVGPathPen(GLYPHS, ntos=ntos)
            out.append((starts[i], pen))
        GLYPHS[g].draw(TransformPen(pen, t.translate(gx, 0)))
    return ''.join(f'<path fill="{f}" d="{p.getCommands()}"/>' for f, p in out)


def rect(x, y, w, h, fill, r=0):
    round_ = f' rx="{r:.1f}"' if r else ''
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"{round_} fill="{fill}"/>'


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
    o = [f'<path fill="{HOT}" d="{ring}"/>', wedge(110, SOFT)]
    for i in range(5):
        x = M + 62 + i * 146
        o.append(circle(x, 1520, 62, INK) if i < 3 else circle(x, 1520, 54, 'none', INK, 16))
    o.append(text('ReferrAI', M, H - M, FULL))
    return o


def rectifyclip():
    # A tilted house front, straightened row by row, with a few lights on.
    o = []
    rows, cols, top, bot = 7, 5, M, 1640
    rh = (bot - top) / rows
    for r in range(rows):
        t = (1 - r / (rows - 1)) ** 1.15  # 1 tilted, 0 straight
        y0 = top + r * rh

        def at(u, v):
            s = 1 - 0.55 * t * u
            return M + u * FULL * (1 - 0.26 * t), y0 + 160 * t * u + v * (rh - 36) * s + (1 - s) * rh * 0.1

        for c in range(cols):
            u0, u1 = c / cols + (0.012 if c else 0), (c + 1) / cols - (0.012 if c < cols - 1 else 0)
            fill = {(1, 3): SOFT, (3, 1): HOT, (5, 2): COOL, (2, 4): HOT, (6, 4): SOFT, (0, 0): COOL}.get((r, c), INK)
            o.append(poly([at(u0, 0), at(u1, 0), at(u1, 1), at(u0, 1)], fill))
    o.append(text('RectifyCLIP', M, H - M - 40, FULL, colours={7: HOT}))
    return o


def logpulse(room=False):
    # Lines of a log, drawn as a pulse. One burst is the incident.
    lo, hi = (ROOM[0], ROOM[2]) if room else (0, W)
    # In the room the night comes in as a hill, not a panel.
    o = [f'<path fill="{INK}" d="M-420 {ROOM[3]}C-420 900 -260 {ROOM[1]} 420 {ROOM[1]}H{hi}V{ROOM[3]}Z"/>' if room else rect(0, 0, W, H, INK)]
    o.append(text('Log', M, 520, 1090, SOFT))
    rnd = random.Random(11)
    n, top, bot = 25, 740, 1430
    step = (bot - top) / n
    for i in range(n):
        d = abs(i - 14)
        w = 130 + 260 * rnd.random() ** 1.5 + 1250 * math.exp(-((d / 2.4) ** 2))
        x = max(lo, 1000 - w * (0.5 + 0.12 * rnd.random()))
        o.append(rect(x, top + i * step, min(w, hi - x), step * 0.62, HOT if d < 4 else COOL, step * 0.31))
    o.append(text('Pulse', M, H - M, FULL, SOFT))
    return o


def vuln():
    # A function in a code file. One line in it is the problem.
    o = []
    lines = [(0, 7), (1, 5), (1, 6.4), (1, 3.6), (2, 5), (2, 3.2), (1, 1.2), (1, 6), (2, 9), (2, 5.4), (1, 1.2), (1, 4.6), (0, 1.2)]
    for i, (ind, w) in enumerate(lines):
        y, x = 90 + i * 145, 560 + ind * 112
        if i == 8:
            o.append(rect(450, y - 36, W - 450, 152, HOT, 76))
        o.append(rect(x, y, min(w * 122, W - 40 - x), 80, LIGHT if i == 8 else (SOFT if i in (1, 4, 9) else COOL), 40))
    o.append(text('Vulnerability', 330, H - M, H - 2 * M, LIGHT, rot=-90))
    return o


def intentbridge(room=False):
    # Two sides, joined.
    cx, cy = 800, 1390
    o = [rect(0, 0, W, H, SOFT)]
    if room:  # the arch grows past the poster, over the stairs and the floor
        o = [rect(-34, ROOM[1], ROOM[2] + 34, H + 222, SOFT), circle(cx, cy, 1240, SOFT), rect(cx - 1240, cy, 1240, ROOM[3] - cy, SOFT)]
    for r, c in ((800, HOT), (660, LIGHT), (540, LEAF), (410, COOL), (280, INK)):
        o.append(f'<path fill="{c}" d="M{cx - r} {cy}A{r} {r} 0 0 1 {cx + r} {cy}Z"/>')
    o.append(text('Intent', M, 440, FULL))
    o.append(text('Bridge', M, H - M - 90, FULL))
    return o


def floorplan():
    # A plan drawn as thick walls, the way the model writes it: closed shapes.
    o = []
    x0, y0, x1, y1, t = M, M, W - M, 1540, 76
    o.append(rect(x0, y0, x1 - x0, y1 - y0, LIGHT))
    o.append(rect(x0, y0, 690 - x0, 740 - y0, SOFT))
    o.append(rect(940, 830, x1 - 940, y1 - 830, HOT))
    walls = [
        (x0, y0, x1 - x0, t), (x0, y1 - t, 520, t), (850, y1 - t, x1 - 850, t), (x0, y0, t, y1 - y0), (x1 - t, y0, t, y1 - y0),
        (690, y0, t, 400), (690, 690, t, 126), (x0, 740, 330, t), (610, 740, 156, t),
        (940, 830, 160, t), (1330, 830, 180, t), (940, 830, t, y1 - 830),
    ]
    o += [rect(*w, INK) for w in walls]
    # doors: a leaf and its swing
    for px, py, r, a0, a1 in ((728, 690, 200, -90, -180), (420, 778, 190, 0, 90), (850, y1 - 38, 240, 180, 270), (1100, 868, 230, 0, -90)):
        p = lambda q: f'{px + r * math.cos(math.radians(q)):.1f} {py + r * math.sin(math.radians(q)):.1f}'
        o.append(f'<path fill="none" stroke="{INK}" stroke-width="16" d="M{p(a0)}A{r} {r} 0 0 {int(a1 > a0)} {p(a1)}L{px} {py}"/>')
    o.append(text('Floor plan', M, H - M - 60, FULL))
    return o


def quill(room=False):
    # Twelve passages found, four kept: the numbers Quill really uses.
    o = [rect(0, 0, W, H, HOT)]
    if room:  # the left edge is ragged, like lines of text
        edge = [-430, -180, -330, -60, -260, -440, -120, -350]
        o = [rect(x, ROOM[1] + i * 278, ROOM[2] - x + 140, 279, HOT, 139) for i, x in enumerate(edge)] + [rect(100, ROOM[1], ROOM[2] - 100, 2222, HOT)]
    kept = {1, 6, 7, 8}
    cw, chh, g = 332, 420, 31
    for i in range(12):
        x, y = M + i % 4 * (cw + g), M + i // 4 * (chh + g)
        on = i in kept
        o.append(rect(x, y, cw, chh, SOFT if on else LIGHT, 18))
        rnd = random.Random(i + 3)
        for k in range(4):
            w = (cw - 76) * (0.5 if k == 3 else 0.8 + 0.2 * rnd.random())
            o.append(rect(x + 38, y + 50 + k * 86, w, 38, INK if on else COOL, 19))
    o.append(text('Quill', M, H - M - 40, FULL, LIGHT))
    return o


def hackforge():
    # Arches inside arches: every command passes one before it runs.
    o = []
    foot, n, cx = 1590, 6, W / 2
    for i, c in enumerate((LIGHT, SOFT, LIGHT, COOL, LIGHT, HOT)):
        r = (FULL / 2) * (1 - i / n)
        top = M + r + i * 128
        o.append(f'<path fill="{c}" d="M{cx - r:.1f} {foot}V{top:.1f}A{r:.1f} {r:.1f} 0 0 1 {cx + r:.1f} {top:.1f}V{foot}Z"/>')
        if i < n - 1:
            q = r - 62
            o.append(f'<path fill="{LEAF}" d="M{cx - q:.1f} {foot}V{top:.1f}A{q:.1f} {q:.1f} 0 0 1 {cx + q:.1f} {top:.1f}V{foot}Z"/>')
    o.append(text('HackForge', M, H - M - 60, FULL, LIGHT))
    return o


def name():
    return [text('Vid', 0, 640, 1530, INK), text('yuth', 210, 1000, 1790, HOT)]


def hello():
    return [text('say', 0, 420, 1300, INK), text('hello', 120, 1080, 1880, HOT)]


# In the building these three cover half of the room, past the edges of the poster: left, top, right, bottom.
ROOM = (-478, -111, 1744, 2111)
IN_ROOM = {'logpulse': logpulse, 'intentbridge': intentbridge, 'quill': quill}

ART = {
    'referrai': (W, H, referrai), 'rectifyclip': (W, H, rectifyclip), 'logpulse': (W, H, logpulse), 'vuln-triage': (W, H, vuln),
    'intentbridge': (W, H, intentbridge), 'floorplan-rlvr': (W, H, floorplan), 'quill': (W, H, quill), 'hackforge': (W, H, hackforge),
    'name': (2000, 1300, name),
    'hello': (2000, 1300, hello),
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

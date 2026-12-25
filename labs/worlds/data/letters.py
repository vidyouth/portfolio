"""Writes letters.json: Anybody Black's capitals as flat outlines, each stretched to a 1 by 1 box, with its natural width.
   python3 data/letters.py ../../node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
font = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 900, 'wdth': 100})
glyphs, cmap, out = font.getGlyphSet(), font.getBestCmap(), {}

def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

for ch in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
    pen, box = DecomposingRecordingPen(glyphs), BoundsPen(glyphs)
    glyphs[cmap[ord(ch)]].draw(pen); glyphs[cmap[ord(ch)]].draw(box)
    x0, y0, x1, y1 = box.bounds
    rings, at = [], None
    for op, a in pen.value:
        if op == 'moveTo': rings.append([a[0]]); at = a[0]
        elif op == 'lineTo':
            # long straight sides get extra points so that they can bend too
            n = max(1, round(max(abs(a[0][0] - at[0]), abs(a[0][1] - at[1])) / 90))
            rings[-1] += [lerp(at, a[0], i / n) for i in range(1, n + 1)]; at = a[0]
        elif op == 'qCurveTo':
            pts = list(a)
            for i in range(len(pts) - 1):
                end = pts[i + 1] if i == len(pts) - 2 else lerp(pts[i], pts[i + 1], .5)
                rings[-1] += [lerp(lerp(at, pts[i], t / 4), lerp(pts[i], end, t / 4), t / 4) for t in range(1, 5)]; at = end
        elif op == 'closePath':
            a, b = at, rings[-1][0]; n = max(1, round(max(abs(a[0] - b[0]), abs(a[1] - b[1])) / 90))
            rings[-1] += [lerp(a, b, i / n) for i in range(1, n)]
    out[ch] = {'w': round((x1 - x0) / 1000, 3), 'r': [[round(v, 3) for x, y in ring for v in ((x - x0) / (x1 - x0), 1 - (y - y0) / (y1 - y0))] for ring in rings]}
json.dump(out, open(__file__.replace('.py', '.json'), 'w'), separators=(',', ':'))

"""Writes src/storm/glyphs.json: the capitals of Anybody Black at its narrowest and
widest, point for point, so the page can draw any width in between by interpolation.
Run once after changing the letters: python scripts/build-glyphs.py <anybody .woff2>"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

TEXT = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?!.%&/"

def master(path, width):
    font = instantiateVariableFont(TTFont(path), {"wght": 900, "wdth": width}, overlap=0)
    glyphs, cmap, out = font.getGlyphSet(), font.getBestCmap(), {}
    for ch in TEXT:
        pen = DecomposingRecordingPen(glyphs)
        glyphs[cmap[ord(ch)]].draw(pen)
        ops, pts = "", []
        for op, args in pen.value:
            if op == "qCurveTo":  # split implied points into plain quadratics
                for i in range(len(args) - 1):
                    c = args[i]
                    e = args[i + 1] if i == len(args) - 2 else ((c[0] + args[i + 1][0]) / 2, (c[1] + args[i + 1][1]) / 2)
                    ops += "Q"; pts += [c, e]
            elif op == "moveTo": ops += "M"; pts += args
            elif op == "lineTo": ops += "L"; pts += args
            elif op == "curveTo": ops += "C"; pts += args
            elif op == "closePath": ops += "Z"
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        # Every letter is stored in a unit box: the layout stretches it to its tile.
        out[ch] = (ops, [v for x, y in pts for v in (round((x - x0) / (x1 - x0) * 1000), round((y1 - y) / (y1 - y0) * 1000))], round((x1 - x0) / (y1 - y0), 3))
    return out

narrow, wide = master(sys.argv[1], 50), master(sys.argv[1], 150)
data = {}
for ch in TEXT:
    (o1, a, r1), (o2, b, r2) = narrow[ch], wide[ch]
    assert o1 == o2, ch
    data[ch] = {"o": o1, "a": a, "b": b, "r": [r1, r2]}
json.dump(data, open("src/storm/glyphs.json", "w"), separators=(",", ":"))
print({k: v["r"] for k, v in data.items()})

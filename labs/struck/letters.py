"""Outlines of the name in Heros Bold, as flat path commands in units of cap height. Usage: letters.py font out.json"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
font = TTFont(sys.argv[1]); gs = font.getGlyphSet(); cmap = font.getBestCmap()
cap = font['OS/2'].sCapHeight or 720
out = {}
for ch in 'VIDYUTH':
    g = cmap[ord(ch)]; pen = DecomposingRecordingPen(gs); gs[g].draw(pen)
    out[ch] = {'w': gs[g].width / cap, 'p': [[op, *[round(v / cap, 4) for pt in args for v in pt]] for op, args in pen.value]}
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'))

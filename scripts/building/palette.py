"""The colours of the building. src/styles/site.css and src/site/rooms.js use the same ones."""
import json
import os

COLOURS = {'ink': '#3D1235', 'light': '#FFF4EC', 'soft': '#F6B3C4', 'hot': '#F2452D', 'cool': '#A9D3F0', 'leaf': '#1F7F5C'}
COLOURS.update(json.loads(os.environ.get('PALETTE', '{}')))  # to compare others: PALETTE='{"hot": "#DB1F3B"}'
INK, LIGHT, SOFT, HOT, COOL, LEAF = (COLOURS[k] for k in ('ink', 'light', 'soft', 'hot', 'cool', 'leaf'))

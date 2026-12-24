"""Turns the rendered PNGs into the site's pictures: contrast, film grain and two WebP sizes.

    python scripts/artwork/finish.py IN_DIR public/art
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)
for f in sorted(src.glob("*.png")):
    im = Image.open(f).convert("RGB")
    grey = f.stem != "sculpture"
    if grey:
        im = ImageOps.autocontrast(im.convert("L"), cutoff=(1, 0.5))
        a = np.asarray(im, np.float32) / 255
        # black prints as the site's ink and white as its paper
        ink, paper = np.array([24, 24, 22]), np.array([243, 240, 233])
        a = (ink + (paper - ink) * a[..., None]).astype(np.float32)
    else:
        a = np.asarray(im, np.float32)
    a += rng.normal(0, 5.5 if grey else 2.5, a.shape[:2])[..., None]
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    for w in (800, 1400):
        k = min(w, im.width)
        im.resize((k, im.height * k // im.width), Image.LANCZOS).save(out / f"{f.stem}-{w}.webp", quality=72, method=6)

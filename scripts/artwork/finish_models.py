"""Turns the output of models.py into the site's files.

    python scripts/artwork/finish_models.py EXPORT_DIR CUTOUT_DIR PHOTO_DIR public/models
"""
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

exported, cutouts, photos, out = map(Path, sys.argv[1:5])
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)

if exported.exists():
    shutil.copy(exported / "models.bin", out / "models.bin")
    Image.open(exported / "ao.png").convert("L").convert("RGB").save(out / "light.webp", quality=62, method=6)
for f in sorted(cutouts.glob("*.png")):
    Image.open(f).save(out / f"{f.stem}.webp", quality=74, method=6)
for f in sorted(photos.glob("*.png")):
    a = np.asarray(Image.open(f).convert("RGB"), np.float32)
    a += rng.normal(0, 3.2, a.shape[:2])[..., None]  # film grain
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    for w in (800, 1600):
        im.resize((w, im.height * w // im.width), Image.LANCZOS).save(out / f"{f.stem}-{w}.webp", quality=70, method=6)

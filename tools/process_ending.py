"""Final card frames: art/raw/Final_new_1..3.png -> art/processed/ending_1..3.png (640x360).

The three AI frames differ slightly everywhere, which would make the room shimmer when they
are cycled. So frames 2 and 3 keep only their characters (inside CHARS, with a soft edge) and
take the rest of the room from frame 1.

(art/raw/Final_1..3.png are the first version, now unused.)

Run: python tools/process_ending.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "art" / "raw"
OUT = ROOT / "art" / "processed"
SIZE = (640, 360)
CHARS = (170, 96, 472, 252)  # x0, y0, x1, y1 in 640x360: Snowy, Diana, Stefan, Magpie
FEATHER = 6  # px of soft edge around CHARS


def main():
    frames = [
        Image.open(RAW / f"Final_new_{i}.png").convert("RGB").resize(SIZE, Image.Resampling.LANCZOS)
        for i in (1, 2, 3)
    ]
    mask = Image.new("L", SIZE, 0)
    mask.paste(255, CHARS)
    mask = mask.filter(ImageFilter.GaussianBlur(FEATHER / 2))
    a = np.asarray(mask, dtype=np.float32)[..., None] / 255.0
    base = np.asarray(frames[0], dtype=np.float32)
    for i, im in enumerate(frames, 1):
        px = np.asarray(im, dtype=np.float32)
        out = px if i == 1 else px * a + base * (1 - a)
        Image.fromarray(out.round().astype(np.uint8)).save(OUT / f"ending_{i}.png", optimize=True)
        print(f"Final_new_{i}.png -> ending_{i}.png")


if __name__ == "__main__":
    main()

"""Turn the AI-generated backgrounds in art/raw/ into game-ready pixel art in art/processed/.

How to run (from the project folder):
    python tools/process_art.py            # process every image listed in JOBS
    python tools/process_art.py canal      # process only the jobs whose output name contains "canal"

What it does, per image:
1. Downscale to the exact game size with LANCZOS. The sources are ~4x upscaled "fake" pixel
   art; LANCZOS keeps outlines and small lights sharper than area averaging (BOX).
2. Remove the baked-in snowflakes from the sky (animated snow is drawn in code instead).
   Only small, isolated, whitish dots on a smooth blue/purple background are replaced by the
   local median, and only in the top `sky_h` rows, so roofs, windows and lights are untouched.
3. Optional palette reduction (PALETTE_COLOURS > 0). Off by default: in tests it dulled the
   warm window glow and Christmas lights without making the image noticeably crisper.

To add a new background: put the source in art/raw/ and add a line to JOBS.
Game resolution is 640x360.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "art" / "raw"
OUT = ROOT / "art" / "processed"

PALETTE_COLOURS = 0  # 0 = keep full colour; e.g. 256 to reduce to an adaptive palette

# (source file, output file, output width, output height, sky height in output pixels)
# sky_h = how many rows from the top may contain sky; 0 disables snowflake removal.
JOBS = [
    ("canal_single_v1.png", "title_bg.png", 640, 360, 62),
    ("canal_panorama_v1.png", "canal.png", 1280, 360, 60),
    ("boss_arena_v2.png", "arena.png", 640, 360, 60),
    ("gift_shop_interior_v1.png", "gift_shop.png", 640, 360, 0),
    # Same shop after the Magpie smashes the window (swapped in during the crash).
    ("Christmas_shop_Shattered.png", "gift_shop_shattered.png", 640, 360, 0),
    ("bike_street_tall_v1.png", "bike_street.png", 640, 1138, 50),
    # Not fitted to 640 wide: scaled by ~0.186 so the entrance door, stools and tables match the
    # gift shop interior's scale (door frame 322 raw px -> 58 px in gift_shop.png).
    ("kibbeling_shop_v1.png", "kibbeling_shop.png", 268, 536, 0),
    # Steeper top-down version of the boss arena (deeper walkable floor).
    ("Boss_Fight_Scene_Wide.png", "arena_wide.png", 640, 360, 60),
]


def window_sum(a, r):
    """Sum of `a` over a (2r+1)x(2r+1) window around every pixel (edges padded)."""
    m = np.pad(a, r, mode="edge")
    c = np.pad(m.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    k = 2 * r + 1
    return c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]


def remove_sky_snow(img, sky_h):
    if sky_h <= 0:
        return img
    arr = np.asarray(img).astype(np.int16)
    med = np.asarray(img.filter(ImageFilter.MedianFilter(7))).astype(np.int16)
    lum = arr.mean(2)
    lum_med = med.mean(2)

    # Whitish/bluish dots clearly brighter than their surroundings (not yellow lights).
    bright = ((lum - lum_med) > 18) & (arr[..., 2] >= arr[..., 0] - 5)
    # Background is sky: blue/purple, not too light, and smooth (low local variance).
    var = window_sum(lum_med * lum_med, 4) / 81.0 - (window_sum(lum_med, 4) / 81.0) ** 2
    sky = (med[..., 2] > med[..., 0] + 10) & (med[..., 2] > med[..., 1]) & (lum_med < 140) & (var < 30)
    # Small and isolated: few bright pixels nearby.
    isolated = window_sum(bright.astype(np.float64), 3) <= 12

    mask = bright & sky & isolated
    # Also catch the soft 1-pixel halo around each dot.
    halo = (window_sum(mask.astype(np.float64), 1) > 0) & sky & ((lum - lum_med) > 6)
    mask |= halo
    mask[sky_h:, :] = False

    out = arr.copy()
    out[mask] = med[mask]
    return Image.fromarray(out.astype(np.uint8))


def process(src, dst, w, h, sky_h):
    img = Image.open(RAW / src).convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
    img = remove_sky_snow(img, sky_h)
    if PALETTE_COLOURS:
        img = img.quantize(colors=PALETTE_COLOURS, method=Image.Quantize.MAXCOVERAGE,
                           dither=Image.Dither.NONE).convert("RGB")
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(OUT / dst, optimize=True)
    print(f"{src} -> {dst} {img.size}")


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else ""
    for job in JOBS:
        if only in job[1]:
            process(*job)


if __name__ == "__main__":
    main()

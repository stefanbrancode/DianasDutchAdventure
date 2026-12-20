"""Turn the big AI portraits into small, matching dialogue portraits.

    python tools/process_portraits.py

Reads the originals from art/raw/portraits/, removes their plain background (flood fill from the
edges), puts every portrait on the same dark background and saves a small square PNG per
portrait key in art/portraits/ (the keys used in src/data/portraits.js and dialogue.js).
To add or replace a portrait: drop the original in art/raw/portraits/, add it to MAP, run this.
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "raw" / "portraits"
OUT = ROOT / "art" / "portraits"

SIZE = 72  # = PORTRAIT_SIZE: the game draws at 640x360, so more pixels would not show
WORK = 4 * 72  # background removal runs at this size (fast, and smooths JPEG noise)
BG = (30, 36, 62)  # Diana's original background colour, used for everyone
TOLERANCE = 38  # how far from the edge colour a pixel may be and still count as background

# portrait key -> original file
MAP = {
    "diana_normal": "Diana_Avatar_Normal.jpeg",
    "diana_angry": "Diana_Avatar_Angry.jpeg",
    "diana_happy": "Diana_Avatar_Happy.jpeg",
    "stefan_normal": "Stefan_Avatar_Normal.png",
    "stefan_taped": "Stefan_Avatar_Blushing.png",  # blushing, hand over his mouth
    "snowy_chef": "Snowy_Chef.png",
    "snowy_plain": "Snowy_Normal.png",
    "snowy_bad_moustache": "Snowy_bad_moustache.png",  # fake moustache: disguise in the shop
    "magpie_normal": "Magpie_normal.png",
    "magpie_angry": "Magpie_angry.png",
    "magpie_bitterballen": "Magpie_bitterballen.png",
}


def cut_out(im):
    """RGBA image with the background (connected to the edges) made transparent."""
    if im.mode == "RGBA" and im.getchannel("A").getextrema()[0] == 0:
        return im  # already transparent
    rgb = im.convert("RGB")
    marker = (255, 0, 254)
    filled = rgb.copy()
    w, h = filled.size
    edge = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)]
    edge += [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    for p in edge:
        if filled.getpixel(p) != marker:
            ImageDraw.floodfill(filled, p, marker, thresh=TOLERANCE)
    out = rgb.convert("RGBA")
    px, fpx = out.load(), filled.load()
    for y in range(h):
        for x in range(w):
            if fpx[x, y] == marker:
                px[x, y] = (0, 0, 0, 0)
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for key, name in MAP.items():
        src = SRC / name
        if not src.exists():
            print("missing", src)
            continue
        im = Image.open(src)
        side = min(im.size)  # centre square crop
        left, top = (im.width - side) // 2, (im.height - side) // 2
        im = im.crop((left, top, left + side, top + side)).resize((WORK, WORK), Image.LANCZOS)
        fg = cut_out(im)
        card = Image.new("RGBA", (WORK, WORK), BG + (255,))
        card.alpha_composite(fg)
        card.convert("RGB").resize((SIZE, SIZE), Image.LANCZOS).save(OUT / f"{key}.png", optimize=True)
        print("saved", key)


if __name__ == "__main__":
    main()

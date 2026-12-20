"""Make the bike street twice as long: art/processed/bike_street.png -> bike_street_long.png.

Top to bottom: houses + goal sidewalk, the traffic part (10 lanes), a snowy island, the same
traffic part again, the start sidewalk + gift shop. The numbers match STREET_LONG in
src/data/layout.js, which builds the lane rows for the long image.

Run after tools/process_art.py:  python tools/make_long_street.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "processed" / "bike_street.png"
DST = ROOT / "art" / "processed" / "bike_street_long.png"

TRAFFIC = (262, 1000)  # y range of the 10 traffic lanes (goal sidewalk above, start sidewalk below)
ISLAND = (555, 592)  # y range of a snowy island, copied in as the resting spot between the halves


def main():
    im = Image.open(SRC).convert("RGB")
    w, h = im.size
    top = im.crop((0, 0, w, TRAFFIC[1]))  # houses, goal sidewalk, traffic (first half)
    island = im.crop((0, ISLAND[0], w, ISLAND[1]))
    traffic = im.crop((0, TRAFFIC[0], w, TRAFFIC[1]))
    bottom = im.crop((0, TRAFFIC[1], w, h))  # start sidewalk + gift shop
    parts = [top, island, traffic, bottom]
    out = Image.new("RGB", (w, sum(p.height for p in parts)))
    y = 0
    for p in parts:
        out.paste(p, (0, y))
        y += p.height
    out.save(DST, optimize=True)
    print(f"{SRC.name} -> {DST.name} {out.size}")


if __name__ == "__main__":
    main()

"""Draw the launcher icon (a pixel-art Christmas tree with a star) and save tools/icon.ico.

    python tools/make_icon.py

The tree is drawn on a 16x16 grid and scaled up with nearest-neighbour, so every size stays crisp.
"""

from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent / "icon.ico"
SIZES = [16, 24, 32, 48, 64, 128, 256]

COLORS = {
    "Y": (255, 214, 64, 255),   # star
    "y": (255, 246, 170, 255),  # star highlight
    "G": (58, 163, 82, 255),    # tree
    "L": (104, 205, 110, 255),  # tree highlight
    "D": (30, 102, 58, 255),    # tree outline / shade
    "R": (232, 56, 72, 255),    # red bauble
    "P": (255, 128, 190, 255),  # pink bauble
    "B": (90, 170, 255, 255),   # blue bauble
    "T": (138, 84, 44, 255),    # trunk
    "t": (96, 56, 28, 255),     # trunk shade
}

GRID = [
    ".......yY.......",
    "......YyYY......",
    ".......YY.......",
    ".......DD.......",
    "......DLGD......",
    ".....DLGRGD.....",
    "....DDDGGDDD....",
    "......DLGD......",
    ".....DLPGGBD....",
    "....DLGGGGGGD...",
    "...DDDRDDDPDDD..",
    "....DLGGGBGGD...",
    "...DLGPGGGGRGD..",
    "..DDDDDDDDDDDDD.",
    "......TTtt......",
    "......TTtt......",
]


def base_image():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, row in enumerate(GRID):
        assert len(row) == 16, (y, row)
        for x, ch in enumerate(row):
            if ch != ".":
                img.putpixel((x, y), COLORS[ch])
    return img


def main():
    base = base_image()
    images = [base.resize((s, s), Image.NEAREST) for s in SIZES]
    largest = images[-1]
    largest.save(OUT, format="ICO", sizes=[(s, s) for s in SIZES], append_images=images[:-1])
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()

"""Build the offline Windows .exe: dist/Diana's Christmas Adventure.exe

    python -m pip install --user pyinstaller    # once
    python tools/build_exe.py

Re-run it after changing game files: it always bundles the current files.
Build scratch files go to build/ and the finished exe to dist/ (both git-ignored).
"""

import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "tools"
NAME = "Diana's Christmas Adventure"

# What the game loads at runtime (index.html, src/, lib/, assets/, art/processed/, art/portraits/).
# art/raw/ holds the large originals and is not needed. Folders listed in OPTIONAL are added only if
# they exist (e.g. if the music ends up in its own top-level folder).
RUNTIME = ["index.html", "src", "lib", "assets", "art/processed", "art/portraits"]
OPTIONAL = ["music", "audio", "sounds"]


def main():
    icon = TOOLS / "icon.ico"
    if not icon.exists():
        subprocess.run([sys.executable, str(TOOLS / "make_icon.py")], check=True)

    data = []
    for rel in RUNTIME + [p for p in OPTIONAL if (ROOT / p).exists()]:
        src = ROOT / rel
        if not src.exists():
            sys.exit(f"missing runtime file or folder: {rel}")
        dest = "." if src.is_file() else rel
        data += ["--add-data", f"{src}{os.pathsep}{dest}"]

    build = ROOT / "build"
    cmd = [
        sys.executable, "-m", "PyInstaller",
        "--onefile", "--noconsole", "--clean", "--noconfirm",
        "--name", NAME,
        "--icon", str(icon),
        "--distpath", str(ROOT / "dist"),
        "--workpath", str(build / "work"),
        "--specpath", str(build),
        *data,
        str(TOOLS / "launcher.py"),
    ]
    subprocess.run(cmd, check=True, cwd=ROOT)
    exe = ROOT / "dist" / f"{NAME}.exe"
    print(f"\nBuilt {exe} ({exe.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()

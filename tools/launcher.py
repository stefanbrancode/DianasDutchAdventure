"""Offline launcher for Diana's Christmas Adventure (the program inside the .exe).

    python tools/launcher.py        # also works as a plain script, serving the repo folder

It serves the game folder on http://127.0.0.1:8642/ and opens it in Microsoft Edge as an app window
with its own profile. When that Edge window is closed, the server stops and the launcher exits.

The port is fixed on purpose: the game keeps its checkpoints in localStorage, which belongs to one
origin (host + port). A different port would mean an empty save.

If Edge is not installed, the default browser is opened instead and a small window keeps the server
running until it is closed. Errors go to %LOCALAPPDATA%\\DianasChristmasAdventure\\launcher.log.
"""

import functools
import http.server
import logging
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

PORT = 8642
URL = f"http://127.0.0.1:{PORT}/"
TITLE = "Diana's Christmas Adventure"
APP_DIR = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "DianasChristmasAdventure"
PROFILE_DIR = APP_DIR / "EdgeProfile"
LOG_FILE = APP_DIR / "launcher.log"

if getattr(sys, "frozen", False):
    GAME_DIR = Path(sys._MEIPASS)  # PyInstaller unpacks the bundled game files here
else:
    GAME_DIR = Path(__file__).resolve().parent.parent

log = logging.getLogger("launcher")


def setup_logging():
    APP_DIR.mkdir(parents=True, exist_ok=True)
    try:
        if LOG_FILE.stat().st_size > 1_000_000:
            LOG_FILE.unlink()
    except OSError:
        pass
    handler = logging.FileHandler(LOG_FILE, encoding="utf-8")
    handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    log.addHandler(handler)
    log.setLevel(logging.INFO)
    # With --noconsole there is no stdout/stderr; send stray prints to the log instead of nowhere.
    if sys.stdout is None or sys.stderr is None:
        stream = open(LOG_FILE, "a", encoding="utf-8", buffering=1)
        sys.stdout = sys.stdout or stream
        sys.stderr = sys.stderr or stream


class Handler(http.server.SimpleHTTPRequestHandler):
    # Same as tools/serve.py: the Windows registry sometimes has wrong MIME types for .js,
    # which breaks module scripts. Audio types are listed for the music.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".json": "application/json",
        ".png": "image/png",
        ".ttf": "font/ttf",
        ".html": "text/html",
        ".mp3": "audio/mpeg",
        ".ogg": "audio/ogg",
        ".wav": "audio/wav",
        ".m4a": "audio/mp4",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    # On Windows SO_REUSEADDR lets two servers share a port; we want the second one to fail instead.
    allow_reuse_address = False
    daemon_threads = True

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def handle_error(self, request, client_address):
        exc = sys.exc_info()[1]
        if not isinstance(exc, ConnectionError):  # the browser dropping a connection is normal
            log.exception("request from %s failed", client_address)


def start_server():
    """Return a running server, or None if the port is already taken."""
    try:
        server = Server(("127.0.0.1", PORT), functools.partial(Handler, directory=str(GAME_DIR)))
    except OSError as e:
        log.info("port %d is in use (%s)", PORT, e)
        return None
    threading.Thread(target=server.serve_forever, daemon=True).start()
    log.info("serving %s at %s", GAME_DIR, URL)
    return server


def game_already_running():
    try:
        with urllib.request.urlopen(URL, timeout=2) as r:
            return TITLE.encode() in r.read(4096)
    except Exception:
        return False


def find_edge():
    candidates = []
    for var in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
        base = os.environ.get(var)
        if base:
            candidates.append(Path(base) / "Microsoft" / "Edge" / "Application" / "msedge.exe")
    try:
        import winreg
        key_path = r"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe"
        for root in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
            try:
                with winreg.OpenKey(root, key_path) as key:
                    candidates.append(Path(winreg.QueryValue(key, None)))
            except OSError:
                pass
    except ImportError:
        pass
    for path in candidates:
        if path.is_file():
            return path
    return None


def edge_args(edge):
    return [
        str(edge),
        f"--app={URL}",
        f"--user-data-dir={PROFILE_DIR}",
        "--no-first-run",
        "--no-default-browser-check",
        "--autoplay-policy=no-user-gesture-required",
        "--window-size=1280,760",
        "--disable-background-mode",  # don't keep running in the tray after the window is closed
    ]


def profile_in_use():
    """Edge holds an exclusive lock on <profile>/lockfile while any window of that profile is open.

    This catches the case where msedge.exe hands the request to an Edge that is already running
    with our profile and exits at once.
    """
    lock = PROFILE_DIR / "lockfile"
    if not lock.exists():
        return False
    try:
        os.close(os.open(lock, os.O_RDONLY))
        return False  # left over from a crash, nobody holds it
    except PermissionError:
        return True
    except OSError:
        return False


def run_with_edge(edge):
    PROFILE_DIR.mkdir(parents=True, exist_ok=True)
    for attempt in (1, 2):
        started = time.monotonic()
        proc = subprocess.Popen(edge_args(edge), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        log.info("started Edge pid %d", proc.pid)
        # Wait until the Edge process we started has exited and no Edge holds our profile any more.
        while proc.poll() is None or profile_in_use():
            time.sleep(0.5)
        seconds = time.monotonic() - started
        log.info("Edge closed after %.0f s (exit code %s)", seconds, proc.returncode)
        # Edge sometimes quits by itself a few seconds after starting (seen on a managed work laptop
        # while it was setting up the profile). Nobody closes the game that fast: open it once more.
        if seconds > 10:
            break


def run_with_default_browser():
    import tkinter as tk

    webbrowser.open(URL)
    root = tk.Tk()
    root.title(TITLE)
    root.resizable(False, False)
    tk.Label(root, text=f"The game is running at\n{URL}\n\nClose this window to quit.",
             padx=30, pady=20, font=("Segoe UI", 11)).pack()
    link = tk.Button(root, text="Open the game again", command=lambda: webbrowser.open(URL))
    link.pack(pady=(0, 16))
    root.mainloop()


def show_error(message):
    try:
        import tkinter as tk
        from tkinter import messagebox
        root = tk.Tk()
        root.withdraw()
        messagebox.showerror(TITLE, message)
        root.destroy()
    except Exception:
        pass


def main():
    setup_logging()
    log.info("launcher start, frozen=%s", getattr(sys, "frozen", False))
    edge = find_edge()
    server = start_server()
    if server is None:
        if game_already_running():
            # The game is already open: just open another window onto the same server and origin.
            if edge:
                subprocess.Popen(edge_args(edge), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                webbrowser.open(URL)
        else:
            show_error(f"Port {PORT} is used by another program, so the game cannot start.\n"
                       f"Details: {LOG_FILE}")
        return
    try:
        if edge:
            run_with_edge(edge)
        else:
            log.info("Edge not found, using the default browser")
            run_with_default_browser()
    finally:
        server.shutdown()
        server.server_close()
        log.info("server stopped")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        log.exception("launcher crashed")
        show_error(f"Something went wrong. Details: {LOG_FILE}")
        sys.exit(1)

"""Serve the game folder on http://localhost and open it in the browser.

    python tools/serve.py                 # first free port from 8123, opens the browser
    python tools/serve.py 8200 --no-browser

Browsers block ES modules from file://, so the game needs a small local web server.
Caching is disabled so a refresh always shows the latest files.
"""

import functools
import http.server
import socket
import sys
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows registry MIME types are sometimes wrong for .js, which breaks module scripts.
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
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # keep the console quiet


def free_port(start):
    for port in range(start, start + 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise SystemExit("No free port found")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    port = free_port(int(args[0]) if args else 8123)
    url = f"http://localhost:{port}/"
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(ROOT)))
    print(f"Game running at {url}  (close this window to stop)")
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

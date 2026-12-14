"""Minimal Chrome DevTools Protocol driver for headless Edge (no external packages).

usage: python cdp.py plan.json
plan: {"url": "...", "steps": [ {"wait": ms}, {"press": "Enter"}, {"down": "ArrowRight"}, {"up": "ArrowRight"},
                                 {"shot": "name"}, {"eval": "js expr"} ]}
"""
import base64, json, os, socket, struct, subprocess, sys, time, urllib.request

SP = os.path.dirname(os.path.abspath(__file__))
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PORT = int(os.environ.get("CDP_PORT", "9334"))  # set CDP_PORT to run several browsers at once

KEYS = {
    "ArrowLeft": ("ArrowLeft", 37), "ArrowRight": ("ArrowRight", 39), "ArrowUp": ("ArrowUp", 38),
    "ArrowDown": ("ArrowDown", 40), "Enter": ("Enter", 13), "Space": (" ", 32), "Escape": ("Escape", 27),
    "Backspace": ("Backspace", 8), "ShiftLeft": ("Shift", 16), "F9": ("F9", 120),
}
for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
    KEYS["Key" + c] = (c.lower(), ord(c))


class WS:
    def __init__(self, url):
        assert url.startswith("ws://")
        hostport, path = url[5:].split("/", 1)
        host, port = hostport.split(":")
        self.s = socket.create_connection((host, int(port)))
        key = base64.b64encode(os.urandom(16)).decode()
        req = (f"GET /{path} HTTP/1.1\r\nHost: {hostport}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
               f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n")
        self.s.sendall(req.encode())
        resp = b""
        while b"\r\n\r\n" not in resp:
            resp += self.s.recv(1)
        assert b"101" in resp.split(b"\r\n")[0], resp
        self.buf = b""

    def send(self, text):
        data = text.encode()
        hdr = bytearray([0x81])
        n = len(data)
        if n < 126:
            hdr.append(0x80 | n)
        elif n < 65536:
            hdr.append(0x80 | 126); hdr += struct.pack(">H", n)
        else:
            hdr.append(0x80 | 127); hdr += struct.pack(">Q", n)
        mask = os.urandom(4)
        hdr += mask
        self.s.sendall(bytes(hdr) + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.s.recv(1 << 16)
            if not chunk:
                raise EOFError
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def recv(self):
        msg = b""
        while True:
            b1, b2 = self._read(2)
            fin, op = b1 & 0x80, b1 & 0x0F
            n = b2 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._read(8))[0]
            payload = self._read(n)
            if op == 8:
                raise EOFError
            if op in (9, 10):
                continue
            msg += payload
            if fin:
                return msg.decode("utf-8", "replace")


class CDP:
    def __init__(self, ws):
        self.ws, self.id, self.events = ws, 0, []

    def call(self, method, **params):
        self.id += 1
        my = self.id
        self.ws.send(json.dumps({"id": my, "method": method, "params": params}))
        while True:
            m = json.loads(self.ws.recv())
            if m.get("id") == my:
                if "error" in m:
                    raise RuntimeError(m["error"])
                return m.get("result", {})
            self.events.append(m)


def log_events(events):
    for m in events:
        meth = m.get("method")
        p = m.get("params", {})
        if meth == "Runtime.consoleAPICalled":
            args = " ".join(str(a.get("value", a.get("description", ""))) for a in p.get("args", []))
            print(f"  [console.{p.get('type')}] {args}")
        elif meth == "Runtime.exceptionThrown":
            d = p.get("exceptionDetails", {})
            print(f"  [EXCEPTION] {d.get('text')} {d.get('exception', {}).get('description', '')} @ {d.get('url')}:{d.get('lineNumber')}")
        elif meth == "Log.entryAdded":
            e = p.get("entry", {})
            print(f"  [log.{e.get('level')}] {e.get('text')} {e.get('url', '')}")
    events.clear()


def main():
    plan = json.load(open(sys.argv[1]))
    prof = os.path.join(SP, "edge-cdp-profile" + ("" if PORT == 9334 else f"-{PORT}"))
    proc = subprocess.Popen([EDGE, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={prof}",
                             "--window-size=1280,720", "--autoplay-policy=no-user-gesture-required",
                             "--no-first-run", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        targets = None
        for _ in range(100):
            try:
                targets = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list", timeout=1))
                if any(t["type"] == "page" for t in targets):
                    break
            except Exception:
                pass
            time.sleep(0.2)
        page = next(t for t in targets if t["type"] == "page")
        cdp = CDP(WS(page["webSocketDebuggerUrl"]))
        cdp.call("Runtime.enable"); cdp.call("Log.enable"); cdp.call("Page.enable")
        cdp.call("Emulation.setDeviceMetricsOverride", width=1280, height=720, deviceScaleFactor=1, mobile=False)
        if plan.get("clearStorage"):
            cdp.call("Page.navigate", url=plan["url"].split("index.html")[0] + "index.html")
            time.sleep(1.0)
            cdp.call("Runtime.evaluate", expression="localStorage.clear()")
        cdp.call("Page.navigate", url=plan["url"])
        print("navigated", plan["url"])
        expanded = []
        for step in plan["steps"]:
            if "repeat" in step:
                for _ in range(step["repeat"]):
                    expanded.append({"press": step["press"]})
                    expanded.append({"wait": step.get("gap", 200)})
            else:
                expanded.append(step)
        for step in expanded:
            if "wait" in step:
                end = time.time() + step["wait"] / 1000
                while time.time() < end:
                    cdp.call("Runtime.evaluate", expression="1")
                    time.sleep(0.05)
            elif "press" in step or "down" in step or "up" in step:
                code = step.get("press") or step.get("down") or step.get("up")
                key, vk = KEYS[code]
                types = ["keyDown", "keyUp"] if "press" in step else (["keyDown"] if "down" in step else ["keyUp"])
                for t in types:
                    params = dict(type=t, code=code, key=key, windowsVirtualKeyCode=vk, nativeVirtualKeyCode=vk)
                    if t == "keyDown" and len(key) == 1:
                        params["text"] = key
                    cdp.call("Input.dispatchKeyEvent", **params)
                    if "press" in step:
                        time.sleep(0.06)
            elif "shot" in step:
                data = cdp.call("Page.captureScreenshot", format="png")["data"]
                path = os.path.join(SP, os.environ.get("SHOTDIR", "shots"), step["shot"] + ".png")
                os.makedirs(os.path.dirname(path), exist_ok=True)
                open(path, "wb").write(base64.b64decode(data))
                print("shot", path)
            elif "eval" in step:
                r = cdp.call("Runtime.evaluate", expression=step["eval"], returnByValue=True)
                print("eval", step["eval"][:60], "=>", json.dumps(r.get("result", {}).get("value")))
            log_events(cdp.events)
        log_events(cdp.events)
    finally:
        try:  # the launcher may hand off to a separate browser process: close the browser itself
            ver = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version", timeout=2))
            CDP(WS(ver["webSocketDebuggerUrl"])).ws.send(json.dumps({"id": 1, "method": "Browser.close"}))
            time.sleep(1.0)
        except Exception:
            pass
        proc.kill()
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


if __name__ == "__main__":
    main()

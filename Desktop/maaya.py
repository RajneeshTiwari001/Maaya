"""Local launcher for the shared Maaya dashboard. Python 3.10+, standard library."""
import argparse
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import sqlite3
import sys
import threading
import time
import webbrowser

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # Also works with Python's isolated mode (-I).
from foreground import detect

WEB = HERE.parent / "Web"
TYPES = {"/style.css": "text/css", "/app.js": "text/javascript",
         "/engine.js": "text/javascript", "/Maaya.png": "image/png"}
MAX_BODY = 8 * 1024 * 1024


def data_dir():
    if sys.platform == "win32":
        return Path(os.environ["LOCALAPPDATA"]) / "Maaya"
    return Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share") / "maaya"


@contextmanager
def exclusive(folder):
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    with (folder / "instance.lock").open("a+b") as lock:
        try:
            if os.name == "nt":
                import msvcrt
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise SystemExit("Maaya is already running or the data folder is locked.") from exc
        yield


class Tracker:
    def __init__(self, folder, source):
        self.folder, self.source = folder, source
        self.lock = threading.RLock()
        self.db = sqlite3.connect(folder / "maaya.sqlite3", check_same_thread=False)
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS activity (
              id INTEGER PRIMARY KEY, app TEXT, name TEXT, start_ms INTEGER, end_ms INTEGER);
            CREATE TABLE IF NOT EXISTS planner (
              id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL, version INTEGER NOT NULL);
            INSERT OR IGNORE INTO planner VALUES (1, '{}', 0);
        """)
        body, self.version = self.db.execute("SELECT body,version FROM planner").fetchone()
        self.prefs = json.loads(body)
        self.paused, self.current, self.last = True, None, None
        self.app, self.idle, self.error = "", 0, ""
        self.manual_name = ""
        self.stopping = threading.Event()

    def flush(self):
        if self.current:
            app, name, start, end = self.current
            if end > start:
                with self.db:
                    self.db.execute("INSERT INTO activity(app,name,start_ms,end_ms) VALUES (?,?,?,?)",
                                    self.current)
            self.current = None

    def tick(self, timestamp=None):
        with self.lock:
            now = int(time.time() * 1000) if timestamp is None else timestamp
            if self.paused:
                return
            try:
                if self.source:
                    name, idle = self.source.sample()
                    name = name.strip()[:128]
                    app = "app:" + name.casefold()
                    if idle >= self.prefs.get("idle", 120):
                        app, name = "maaya.idle", "Idle"
                else:
                    name, idle = self.manual_name, 0
                    app = "manual:" + name.casefold()
            except OSError:
                self.flush()
                self.source, self.paused, self.app, self.idle = None, True, "", 0
                self.error = "Automatic tracking unavailable. Start a manual activity instead."
                return
            if not name or app in self.prefs.get("exclude", []):
                app, name = "", ""
            # Do not bill sleep, clock jumps, or long sampling gaps to the previous app.
            if self.current:
                if 0 <= now - self.last <= 5000:
                    self.current[3] = now
                else:
                    self.flush()
            if self.current and (app != self.current[0] or now - self.current[2] >= 60000):
                self.flush()
            if app and not self.current:
                self.current = [app, name, now, now]
            self.last, self.app, self.idle = now, name or "Unrecorded", int(idle)

    def snapshot(self, after):
        rows = self.db.execute("SELECT * FROM activity WHERE id>? ORDER BY id LIMIT 2001",
                               (after,)).fetchall()
        return dict(events=rows[:2000], more=len(rows)>2000,
                    live=[0, *self.current] if self.current else [], visible=True,
                    idle=self.idle, app=self.app, paused=self.paused, error=self.error,
                    manual=not self.source, platform=self.source.label if self.source else "Manual",
                    status="Paused" if self.paused else "Tracking",
                    notificationStatus="In-app reminders while the dashboard is open.")

    def backup(self):
        self.flush()
        dest = self.folder / "Backups"
        dest.mkdir(exist_ok=True, mode=0o700)
        path = dest / (time.strftime("Maaya-%Y%m%d-%H%M%S-") + secrets.token_hex(3) + ".sqlite3")
        target = sqlite3.connect(path)
        try:
            self.db.backup(target)
        finally:
            target.close()
        return path.name

    def request(self, msg):
        with self.lock:
            op = msg["op"]
            if op == "ready":
                return dict(prefs=self.prefs, version=self.version)
            if op == "save":
                if msg["version"] != self.version:
                    return {"conflict": True}
                prefs = msg["prefs"]
                if not (isinstance(prefs, dict) and isinstance(prefs.get("goals"), list)
                        and isinstance(prefs.get("exclude"), list)
                        and isinstance(prefs.get("idle"), int) and 30 <= prefs["idle"] <= 900):
                    raise ValueError("Invalid planner")
                body = json.dumps(prefs, ensure_ascii=False, allow_nan=False)
                with self.db:
                    self.db.execute("UPDATE planner SET body=?,version=version+1 WHERE id=1", (body,))
                self.prefs, self.version = prefs, self.version + 1
                return {"version": self.version}
            if op == "pause":
                if self.paused:
                    if not self.source:
                        label = str(msg.get("label", "")).strip()
                        if not 1 <= len(label) <= 80:
                            raise ValueError("Missing activity")
                        self.manual_name = label
                    self.paused, self.error = False, ""
                    self.tick()
                else:
                    self.tick()
                    self.flush()
                    self.app, self.idle, self.paused = "", 0, True
            elif op == "backup":
                return {"file": self.backup()}
            elif op == "quit":
                self.tick()
                self.flush()
                self.paused = True
                self.stopping.set()
                return {}
            elif op != "snapshot":
                raise ValueError("Unknown operation")
            return self.snapshot(int(msg["after"]))


def dashboard():
    html = (WEB / "index.html").read_text(encoding="utf-8")
    # Leave the signed native build and its offline content policy untouched.
    return (html.replace("connect-src 'none'", "connect-src 'self'")
            .replace(' file:', '')
            .replace('<script src="app.js">', '<script src="bridge.js"></script><script src="app.js">')
            .encode())


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Never log tokens or planner contents.

    def setup(self):
        super().setup()
        self.connection.settimeout(5)

    def respond(self, status, body=b"", content_type="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") != self.server.host:
            return self.respond(403)
        if self.path == "/":
            return self.respond(200, dashboard(), "text/html; charset=utf-8")
        if self.path == "/bridge.js":
            return self.respond(200, (HERE / "bridge.js").read_bytes(), "text/javascript")
        if self.path in TYPES:
            return self.respond(200, (WEB / self.path[1:]).read_bytes(), TYPES[self.path])
        self.respond(404)

    def do_POST(self):
        if (self.path != "/api" or self.headers.get("Host") != self.server.host
                or self.headers.get("Origin") != "http://" + self.server.host
                or self.headers.get_content_type() != "application/json"
                or not secrets.compare_digest(self.headers.get("Authorization", "").encode(),
                                              self.server.auth)):
            return self.respond(403)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 0 < n <= MAX_BODY:
                return self.respond(413)
            result = self.server.tracker.request(json.loads(self.rfile.read(n)))
            self.respond(200, json.dumps(result).encode())
        except (ValueError, KeyError, TypeError, OverflowError, RecursionError):
            self.respond(400)
        except (sqlite3.Error, OSError):
            self.respond(500)


def main():
    parser = argparse.ArgumentParser(description="Maaya desktop dashboard")
    parser.add_argument("--manual", action="store_true", help="Disable foreground app detection")
    parser.add_argument("--no-browser", action="store_true", help="Print the local link only")
    args = parser.parse_args()
    folder = data_dir()
    with exclusive(folder), ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        tracker = server.tracker = Tracker(folder, detect(args.manual))
        server.host = "127.0.0.1:%d" % server.server_port
        token = secrets.token_urlsafe(32)
        server.auth = ("Bearer " + token).encode()
        url = "http://" + server.host + "/#" + token
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            print("Maaya | Tracking starts paused. Use Quit in the dashboard or Ctrl+C here.")
            print("Private link for this session only. Do not share it.", flush=True)
            print(url, flush=True)
            if not args.no_browser:
                webbrowser.open(url)
            while not tracker.stopping.wait(1):
                tracker.tick()
        except KeyboardInterrupt:
            pass
        finally:
            server.shutdown()
            with tracker.lock:
                tracker.tick()
                tracker.flush()
                tracker.db.close()


if __name__ == "__main__":
    main()

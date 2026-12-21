"""Run with python3 Tests/desktop.py. Temporary data only. Node 20+ for UI smoke test."""
import ctypes as c
import http.client
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "Desktop"))
import maaya
import foreground


class Source:
    label = "Test"
    result = ("Editor", 0)

    def sample(self):
        return self.result


class Desktop(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory(prefix="Maaya test ")
        self.addCleanup(directory.cleanup)
        self.folder = Path(directory.name)

    def test_record(self):
        source = Source()
        t = maaya.Tracker(self.folder, source)
        self.addCleanup(t.db.close)
        t.tick(0)
        self.assertIsNone(t.current)
        t.paused = False
        t.tick(0)
        for second in range(1, 62):
            t.tick(second*1000)
        source.result = ("Browser", 1)
        t.tick(62000)
        source.result = ("Browser", 121)
        t.tick(63000)
        t.tick(64000)
        t.tick(90000)  # gap
        t.prefs["exclude"] = ["app:browser"]
        source.result = ("Browser", 1)
        t.tick(91000)
        t.tick(92000)
        t.flush()
        rows = t.snapshot(0)["events"]
        self.assertEqual([(r[1],r[4]-r[3]) for r in rows],
                         [("app:editor",60000),("app:editor",2000),("app:browser",1000),
                          ("maaya.idle",1000),("maaya.idle",1000)])
        self.assertEqual(t.snapshot(3)["events"], rows[3:])
        source.sample = lambda: (_ for _ in ()).throw(OSError())
        t.tick(93000)
        self.assertTrue(t.paused and t.snapshot(0)["manual"])

    def test_windows_adapter(self):
        win = foreground.Windows.__new__(foreground.Windows)
        win.last = lambda p: setattr(p._obj, "tick", 0xffffffff-999) or True
        win.tick = lambda: 2000
        win.foreground = lambda: 88
        win.pid = lambda hwnd, pid: setattr(pid._obj,"value",91) or 1
        win.open = lambda *args: 12
        win.path = lambda h, flags, buf, size: setattr(buf,"value",r"C:\Users\private\Code.exe") or 1
        closed = []
        win.close = closed.append
        self.assertEqual(win.sample(), ("Code",3))
        win.path = lambda *a: 0
        self.assertEqual(win.sample(), ("",3))
        self.assertEqual(closed,[12,12])

    def test_linux_adapter(self):
        with patch.dict(os.environ, {"DISPLAY":":0", "XDG_SESSION_TYPE":"wayland"}), patch.object(sys, "platform","linux"):
            self.assertIsNone(foreground.detect(False))
        x = foreground.X11.__new__(foreground.X11)
        x.display, x.root, x.active = 12, 13, 14
        x.saver = lambda d,r,p: setattr(p._obj, "idle", 13200) or 1
        memory = [c.c_ulong(1234), c.create_string_buffer(b"browser\0Firefox\0")]
        def read(d,window,atom,offset,length,delete,kind,actual,fmt,count,left,raw):
            idx = int(window==1234)
            raw._obj.value = c.addressof(memory[idx])
            actual._obj.value, fmt._obj.value = kind, (8 if idx else 32)
            count._obj.value = 16 if idx else 1
            return 0
        x.read, x.free = read, lambda p: 0
        self.assertEqual(x.sample(), ("Firefox",13.2))

    def launch(self):
        env = dict(os.environ, LOCALAPPDATA=str(self.folder), XDG_DATA_HOME=str(self.folder))
        cmd = [sys.executable, "-I", str(ROOT / "Desktop/maaya.py"), "--manual","--no-browser"]
        if sys.platform.startswith("linux"):
            cmd = ["bash", str(ROOT / "start-linux.sh"), "--manual", "--no-browser"]
        proc = subprocess.Popen(cmd, cwd=self.folder, env=env, stdout=subprocess.PIPE, text=True)
        self.addCleanup(proc.stdout.close)
        self.addCleanup(proc.wait)
        self.addCleanup(proc.kill)
        proc.stdout.readline()
        proc.stdout.readline()
        self.url = urlsplit(proc.stdout.readline().strip())
        self.assertEqual(self.url.hostname, "127.0.0.1")
        self.headers = {"Origin":"http://"+self.url.netloc, "Authorization":"Bearer "+self.url.fragment,
                        "Content-Type":"application/json"}
        return proc

    def request(self, msg=None, path="/api", status=200, **headers):
        conn = http.client.HTTPConnection(self.url.netloc,timeout=5)
        try:
            if msg is None:
                conn.request("GET", path, headers=headers)
            else:
                conn.request("POST",path,json.dumps(msg),{**self.headers,**headers})
            res = conn.getresponse()
            self.assertEqual(res.status,status)
            body = res.read()
            return json.loads(body) if body and msg else body
        finally:
            conn.close()

    def test_launcher(self):
        proc = self.launch()
        self.request(path="/../README.md",status=404)
        self.request(path="/",Host="other.test",status=403)
        self.request({"op":"ready"},Authorization="",status=403)
        self.request({"op":"ready"},Origin="https://example.com",status=403)
        self.assertIn(b"bridge.js",self.request(path="/"))
        for path in ["app.js","bridge.js","engine.js","style.css","Maaya.png"]:
            self.assertGreater(len(self.request(path="/"+path)),100)
        self.assertEqual(self.request({"op":"ready"})["version"],0)
        self.request({"op":"save","prefs":{},"version":0},status=400)
        subprocess.run(["node",str(ROOT/"Tests/desktop-ui.cjs")],
                       input=self.url.geturl(),text=True,check=True,timeout=20)
        self.assertEqual(self.request({"op":"ready"})["prefs"]["goals"][0]["title"], "Study")
        self.assertTrue(self.request({"op":"save","version":0})["conflict"])
        snap = self.request({"op":"pause","label":"Editing","after":0})
        self.assertTrue(snap["manual"] and not snap["paused"])
        time.sleep(1.1)
        snap = self.request({"op":"pause","after":0})
        self.assertTrue(snap["paused"])
        self.assertEqual(snap["events"][-1][1],"manual:editing")
        backup = self.request({"op":"backup"})["file"]
        db = sqlite3.connect(next(self.folder.rglob(backup)))
        self.assertEqual(db.execute("PRAGMA integrity_check").fetchone(), ("ok",))
        self.assertTrue(db.execute("SELECT count(*) FROM activity").fetchone()[0])
        db.close()
        self.request({"op":"quit"})
        self.assertEqual(proc.wait(timeout=5),0)
        proc = self.launch()
        self.assertTrue(self.request({"op":"ready"})["prefs"]["goals"][0]["done"])
        self.assertEqual(self.request({"op":"snapshot","after":0})["events"],snap["events"])
        self.request({"op":"quit"})
        self.assertEqual(proc.wait(timeout=5),0)


if __name__ == "__main__":
    unittest.main(verbosity=2)

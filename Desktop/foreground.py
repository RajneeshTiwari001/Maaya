"""Foreground application and idle time only. No window titles or input content."""
import ctypes as c
import os
from pathlib import PureWindowsPath
import sys


def function(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.argtypes, fn.restype = args, result
    return fn


class LastInput(c.Structure):
    _fields_ = [("size", c.c_uint32), ("tick", c.c_uint32)]


class Windows:
    label = "Windows"

    def __init__(self):
        user, kernel = c.WinDLL("user32"), c.WinDLL("kernel32")
        ptr, uint = c.c_void_p, c.c_uint32
        self.foreground = function(user, "GetForegroundWindow", ptr)
        self.pid = function(user, "GetWindowThreadProcessId", uint, ptr, c.POINTER(uint))
        self.last = function(user, "GetLastInputInfo", c.c_int, c.POINTER(LastInput))
        self.tick = function(kernel, "GetTickCount", uint)
        self.open = function(kernel, "OpenProcess", ptr, uint, c.c_int, uint)
        self.path = function(kernel, "QueryFullProcessImageNameW", c.c_int,
                             ptr, uint, c.c_wchar_p, c.POINTER(uint))
        self.close = function(kernel, "CloseHandle", c.c_int, ptr)

    def sample(self):
        last = LastInput(c.sizeof(LastInput), 0)
        if not self.last(c.byref(last)):
            raise OSError("Idle time unavailable")
        idle = ((self.tick() - last.tick) & 0xffffffff) / 1000
        hwnd = self.foreground()
        pid = c.c_uint32()
        if hwnd and self.pid(hwnd, c.byref(pid)) and pid.value:
            handle = self.open(0x1000, False, pid.value)  # PROCESS_QUERY_LIMITED_INFORMATION
            if handle:
                try:
                    size = c.c_uint32(32768)
                    buf = c.create_unicode_buffer(size.value)
                    if self.path(handle, 0, buf, c.byref(size)):
                        return PureWindowsPath(buf.value).stem, idle
                finally:
                    self.close(handle)
        return "", idle


class SaverInfo(c.Structure):
    _fields_ = [("window", c.c_ulong), ("state", c.c_int), ("kind", c.c_int),
                ("until", c.c_ulong), ("idle", c.c_ulong), ("mask", c.c_ulong)]


class X11:
    label = "Linux X11"

    def __init__(self):
        x, ss = c.CDLL("libX11.so.6"), c.CDLL("libXss.so.1")
        ptr, ul, integer = c.c_void_p, c.c_ulong, c.c_int
        function(x, "XInitThreads", integer)()
        self.display = function(x, "XOpenDisplay", ptr, c.c_char_p)(None)
        if not self.display:
            raise OSError("Display unavailable")
        # A window may disappear between reading the active ID and WM_CLASS.
        self.ignore = c.CFUNCTYPE(integer, ptr, ptr)(lambda *_: 0)
        function(x, "XSetErrorHandler", ptr, ptr)(self.ignore)
        self.root = function(x, "XDefaultRootWindow", ul, ptr)(self.display)
        atom = function(x, "XInternAtom", ul, ptr, c.c_char_p, integer)
        self.active = atom(self.display, b"_NET_ACTIVE_WINDOW", True)
        if not self.active:
            raise OSError("Window manager does not expose active window")
        self.read = function(x, "XGetWindowProperty", integer, ptr, ul, ul,
                             c.c_long, c.c_long, integer, ul, c.POINTER(ul),
                             c.POINTER(integer), c.POINTER(ul), c.POINTER(ul), c.POINTER(ptr))
        self.free = function(x, "XFree", integer, ptr)
        self.saver = function(ss, "XScreenSaverQueryInfo", integer, ptr, ul,
                              c.POINTER(SaverInfo))

    def prop(self, window, atom, kind, bits):
        actual, fmt, count, left, raw = c.c_ulong(), c.c_int(), c.c_ulong(), c.c_ulong(), c.c_void_p()
        rc = self.read(self.display, window, atom, 0, 256, False, kind,
                       c.byref(actual), c.byref(fmt), c.byref(count), c.byref(left), c.byref(raw))
        try:
            if rc or not raw or actual.value != kind or fmt.value != bits or not count.value:
                return None
            if bits == 32:  # Xlib returns an array of native longs for format 32.
                return c.cast(raw, c.POINTER(c.c_ulong))[0]
            return c.string_at(raw, count.value)
        finally:
            if raw:
                self.free(raw)

    def sample(self):
        info = SaverInfo()
        if not self.saver(self.display, self.root, c.byref(info)):
            raise OSError("XScreenSaver idle time unavailable")
        window = self.prop(self.root, self.active, 33, 32)  # XA_WINDOW
        raw = self.prop(window, 67, 31, 8) if window else None  # WM_CLASS, XA_STRING
        fields = (raw or b"").rstrip(b"\0").split(b"\0")
        return fields[-1].decode("utf-8", "replace"), info.idle / 1000


def detect(manual):
    if manual:
        return None
    try:
        if sys.platform == "win32":
            return Windows()
        if (sys.platform.startswith("linux") and os.environ.get("DISPLAY")
                and os.environ.get("XDG_SESSION_TYPE", "").lower() != "wayland"
                and not os.environ.get("WAYLAND_DISPLAY")):
            return X11()
    except (OSError, AttributeError):
        pass
    return None

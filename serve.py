#!/usr/bin/env python3
"""
شغّل الموقع محليًا.  Run this site locally.

    python serve.py              # يفتح المتصفح لوحده
    python serve.py 9000         # منفذ تاني
    python serve.py --no-browser

مفيش أي تنصيب - مكتبة بايثون القياسية بس.
No pip install needed - standard library only.

حطّه جنب index.html وشغّله.
"""
import http.server
import os
import re
import socket
import socketserver
import subprocess
import sys
import threading
import urllib.parse
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))

TYPES = {
    ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
    ".pdf": "application/pdf", ".m4a": "audio/mp4", ".mp3": "audio/mpeg",
    ".txt": "text/plain; charset=utf-8", ".cpp": "text/plain; charset=utf-8",
    ".zip": "application/zip", ".ico": "image/x-icon",
}


class H(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "dsa-local/1.0"

    def log_message(self, *a):
        pass                                   # متسيّبش الترمنال يزن

    # ------------------------------------------------------------- helpers
    def resolve(self, path):
        p = urllib.parse.unquote(urllib.parse.urlparse(path).path)
        p = p.lstrip("/")
        if p in ("", "/"):
            p = "index.html"
        full = os.path.normpath(os.path.join(ROOT, p))
        if not full.startswith(ROOT):          # ما يخرجش بره المجلد
            return None
        if os.path.isdir(full):
            full = os.path.join(full, "index.html")
        if not os.path.isfile(full) and not os.path.splitext(full)[1]:
            full += ".html"                    # /lecture-1  ->  lecture-1.html
        return full

    def head(self, ctype, length, extra=()):
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(length))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache")
        for k, v in extra:
            self.send_header(k, v)
        self.end_headers()

    # ------------------------------------------------------------- serving
    def do_HEAD(self):
        self.go(False)

    def do_GET(self):
        self.go(True)

    def go(self, body):
        full = self.resolve(self.path)
        if not full or not os.path.isfile(full):
            page = os.path.join(ROOT, "404.html")
            data = (open(page, "rb").read() if os.path.isfile(page)
                    else b"<h1 style='font-family:sans-serif'>404</h1>")
            self.send_response(404)
            self.head("text/html; charset=utf-8", len(data))
            if body:
                self.wfile.write(data)
            return

        size = os.path.getsize(full)
        ctype = TYPES.get(os.path.splitext(full)[1].lower(),
                          "application/octet-stream")

        # Range -> لازم عشان عرض الـ PDF جوّه الصفحة يشتغل
        rng = self.headers.get("Range")
        start, end = 0, size - 1
        partial = False
        if rng:
            m = re.match(r"bytes=(\d*)-(\d*)", rng.strip())
            if m:
                a, b = m.group(1), m.group(2)
                if a:
                    start = int(a)
                    end = int(b) if b else size - 1
                elif b:
                    start = max(0, size - int(b))
                if start <= end < size:
                    partial = True

        if partial:
            self.send_response(206)
            self.head(ctype, end - start + 1,
                      [("Content-Range", "bytes %d-%d/%d" % (start, end, size))])
        else:
            start, end = 0, size - 1
            self.send_response(200)
            self.head(ctype, size)

        if not body:
            return
        try:
            with open(full, "rb") as f:
                f.seek(start)
                left = end - start + 1
                while left > 0:
                    chunk = f.read(min(1 << 16, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def free_port(start):
    for p in range(start, start + 40):
        with socket.socket() as s:
            try:
                s.bind(("0.0.0.0", p))
                return p
            except OSError:
                continue
    return start


def main():
    args = [a for a in sys.argv[1:] if a != "--no-browser"]
    want_browser = "--no-browser" not in sys.argv
    port = free_port(int(args[0]) if args and args[0].isdigit() else 8080)

    if not os.path.isfile(os.path.join(ROOT, "index.html")):
        print("\n  ✗ مفيش index.html في:\n    %s\n" % ROOT)
        print("  حطّ serve.py جنب index.html وشغّله تاني.\n")
        sys.exit(1)

    n = sum(len(f) for _, _, f in os.walk(ROOT))
    url = "http://localhost:%d/" % port

    print("")
    print("  ╭─────────────────────────────────────────────╮")
    print("  │  Data Structures & Algorithms               │")
    print("  ╰─────────────────────────────────────────────╯")
    print("")
    print("    %s" % url)
    print("")
    print("    %d ملف  ·  اقفله بـ Ctrl+C" % n)
    print("")

    if want_browser:
        def open_it():
            for cmd in (["xdg-open", url], ["gio", "open", url]):
                try:
                    subprocess.Popen(cmd, stdout=subprocess.DEVNULL,
                                     stderr=subprocess.DEVNULL)
                    return
                except FileNotFoundError:
                    continue
            try:
                webbrowser.open(url)
            except Exception:
                pass
        threading.Timer(0.6, open_it).start()

    try:
        Server(("0.0.0.0", port), H).serve_forever()
    except KeyboardInterrupt:
        print("\n  اتقفل.\n")


if __name__ == "__main__":
    main()

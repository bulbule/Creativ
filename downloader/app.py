import base64, ipaddress, json, os, secrets, shutil, socket, sys, threading, uuid, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, urlparse

import yt_dlp

PORT = 8765
HERE = Path(__file__).resolve().parent
OUT = Path.home() / "Downloads" / "Downloader-Sosmed"
SITES = ("youtube.com", "youtu.be", "facebook.com", "fb.watch", "instagram.com", "tiktok.com")
JOBS = {}
WIFI = "--wifi" in sys.argv  # boleh dibuka dari perangkat lain di WiFi yang sama
PIN = f"{secrets.randbelow(10**6):06d}"  # baru setiap kali dijalankan
FAILS = {}

# winget kadang belum masuk PATH sampai Windows di-restart
links = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Links"
if links.is_dir():
    os.environ["PATH"] += os.pathsep + str(links)


def allowed(url):
    p = urlparse(url)
    host = (p.hostname or "").lower()
    return p.scheme in ("http", "https") and any(host == s or host.endswith("." + s) for s in SITES)


def options(job, mode, quality, editing, firefox):
    def progress(d):
        if d["status"] == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate")
            pct = f" {d['downloaded_bytes'] * 100 / total:.0f}%" if total else ""
            job["status"] = "Mengunduh" + pct
        elif d["status"] == "finished":
            job["status"] = "Memproses file..."

    o = {
        "outtmpl": str(OUT / "%(title).80B [%(id)s] %(format_id)s.%(ext)s"),
        "noplaylist": True,
        "windowsfilenames": True,
        "progress_hooks": [progress],
        "quiet": True,
        "noprogress": True,
    }
    if firefox:
        o["cookiesfrombrowser"] = ("firefox",)
    if mode == "mp3":
        o["format"] = "ba/b"
        o["outtmpl"] = str(OUT / "%(title).80B [%(id)s].%(ext)s")
        o["postprocessors"] = [{"key": "FFmpegExtractAudio", "preferredcodec": "mp3", "preferredquality": "320"}]
    else:
        # "res" = sisi terpendek, jadi video vertikal (Reels/TikTok) tetap benar
        res = "res" if quality == "max" else f"res:{int(quality)}"
        o["format"] = "bv*+ba/b"
        o["format_sort"] = (["vcodec:h264", res, "acodec:m4a"] if editing else [res, "fps"])
        o["merge_output_format"] = "mp4"
        o["postprocessors"] = [{"key": "FFmpegVideoRemuxer", "preferedformat": "mp4"}]
    return o


def run(job, url, mode, quality, editing, firefox):
    try:
        OUT.mkdir(parents=True, exist_ok=True)
        with yt_dlp.YoutubeDL(options(job, mode, quality, editing, firefox)) as y:
            info = y.extract_info(url, download=True)
        files = [d.get("filepath") for d in info.get("requested_downloads", [])]
        job["paths"] = [f for f in files if f]
        job["files"] = [Path(f).name for f in job["paths"]]
        height = info.get("height")
        width = info.get("width")
        size = f" ({width}x{height})" if mode == "mp4" and width and height else ""
        job["status"] = "Selesai" + size + ": " + ", ".join(Path(f).name for f in files if f)
    except Exception as e:
        job["status"] = "Gagal: " + str(e)[:400]
    job["done"] = True


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def local(self):
        host = self.headers.get("Host", "").rsplit(":", 1)[0]
        if host == "localhost" or host.endswith(".ts.net"):
            return True
        try:
            ip = ipaddress.ip_address(host)
        except ValueError:
            return False  # nama domain lain ditolak
        return ip.is_loopback or (WIFI and ip.is_private)

    def authorized(self):
        if ipaddress.ip_address(self.client_address[0]).is_loopback:
            return True  # dari laptop sendiri (termasuk lewat Tailscale)
        client = self.client_address[0]
        given = self.headers.get("Authorization", "")
        if FAILS.get(client, 0) < 5 and given.startswith("Basic "):
            try:
                password = base64.b64decode(given[6:]).decode().partition(":")[2]
            except ValueError:
                password = ""
            if secrets.compare_digest(password.encode(), PIN.encode()):
                return True
            FAILS[client] = FAILS.get(client, 0) + 1
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="Downloader - password = PIN"')
        self.send_header("Content-Length", "0")
        self.end_headers()
        return False

    def do_GET(self):
        if not self.local():
            return self.send(403, {})
        if not self.authorized():
            return
        if self.path == "/":
            return self.send(200, (HERE / "index.html").read_bytes(), "text/html; charset=utf-8")
        if self.path.startswith("/file/"):
            return self.send_download(self.path.removeprefix("/file/"))
        job = JOBS.get(self.path.removeprefix("/job/"))
        public = {k: v for k, v in (job or {}).items() if k != "paths"}
        self.send(200 if job else 404, public)

    def send_download(self, jid):
        # hanya file hasil download dari sesi ini, bukan sembarang file di laptop
        paths = JOBS.get(jid, {}).get("paths")
        if not paths or not Path(paths[0]).is_file():
            return self.send(404, {})
        f = Path(paths[0])
        self.send_response(200)
        self.send_header("Content-Type", "application/octet-stream")
        self.send_header("Content-Length", str(f.stat().st_size))
        self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + quote(f.name))
        self.end_headers()
        with f.open("rb") as src:
            shutil.copyfileobj(src, self.wfile)

    def do_POST(self):
        # header khusus: web lain tidak bisa diam-diam menyuruh app ini
        if not self.local() or self.headers.get("X-App") != "1":
            return self.send(403, {})
        if not self.authorized():
            return
        if self.path == "/folder":
            OUT.mkdir(parents=True, exist_ok=True)
            if hasattr(os, "startfile"):
                os.startfile(OUT)
            return self.send(200, {})
        b = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        url = b.get("url", "").strip()
        if not allowed(url):
            return self.send(400, {"error": "Link harus dari YouTube, Facebook, Instagram, atau TikTok."})
        if not shutil.which("ffmpeg"):
            return self.send(400, {"error": "ffmpeg belum ada. Jalankan 1-INSTALL.bat lalu restart laptop."})
        jid = uuid.uuid4().hex
        JOBS[jid] = {"status": "Mengambil info...", "done": False}
        args = (JOBS[jid], url, b.get("mode"), b.get("quality", "max"), bool(b.get("editing")), bool(b.get("firefox")))
        threading.Thread(target=run, args=args, daemon=True).start()
        self.send(200, {"id": jid})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0" if WIFI else "127.0.0.1", PORT), Handler)
    print(f"Jalan di http://127.0.0.1:{PORT}  (jangan tutup jendela ini)")
    if WIFI:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            try:
                s.connect(("10.255.255.255", 1))
                ip = s.getsockname()[0]
            except OSError:
                ip = "(cek IP laptop pakai ipconfig)"
        print(f"\nDARI HP (WiFi sama): http://{ip}:{PORT}\nUsername: bebas   Password/PIN: {PIN}\n")
    threading.Timer(1, webbrowser.open, [f"http://127.0.0.1:{PORT}"]).start()
    server.serve_forever()

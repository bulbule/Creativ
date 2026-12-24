"""Editor video keberangkatan. Jalan lokal di laptop: http://127.0.0.1:8766"""
import json, os, re, shutil, sys, threading, time, traceback, uuid, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import capcut
import engine

PORT = 8766
ROOT = Path.home() / "Videos" / "Malika-Editor"  # semua video ada di sini, bukan di repo
JOB = {"status": "", "busy": False}
STATE = {"dir": None, "project": None}
LOCK = threading.Lock()
VIDEO = (".mov", ".mp4", ".m4v")
AUDIO = (".mp3", ".m4a", ".wav", ".aac")


def new_project():
    d = ROOT / time.strftime("%Y-%m-%d_%H%M%S")
    (d / "klip").mkdir(parents=True, exist_ok=True)
    STATE.update(dir=d, project={"date": "", "tl": "", "music": "", "clips": [], "timeline": []})


def sources():
    """Video baru di folder WhatsApp dan lagu di folder Downloads, supaya tidak perlu pilih file satu-satu."""
    base = Path(os.environ.get("LOCALAPPDATA", "")) / "Packages"
    newest = time.time() - 4 * 86400
    videos = [f for f in base.glob("*WhatsAppDesktop*/LocalState/sessions/*/transfers/*/*")
              if f.suffix.lower() in VIDEO and f.stat().st_mtime > newest]
    music = [f for d in ("Downloads/Downloader-Sosmed", "Downloads") for f in (Path.home() / d).glob("*.mp3")]
    music.sort(key=lambda f: -f.stat().st_mtime)
    return sorted(videos, key=lambda f: f.name), music[:30]


def take(video_names, music_name, date, tl):
    videos, music = sources()
    chosen = [f for f in videos if f.name in video_names]
    for n, f in enumerate(chosen, 1):
        JOB["status"] = f"Salin video {n}/{len(chosen)}"
        shutil.copy2(f, STATE["dir"] / "klip" / f.name)
    song = next((f for f in music if f.name == music_name), None)
    if song:
        shutil.copy2(song, STATE["dir"] / ("lagu" + song.suffix))
    make_draft(date, tl)


def save():
    (STATE["dir"] / "proyek.json").write_text(json.dumps(STATE["project"], indent=1), encoding="utf-8")


def make_draft(date, tl):
    p, d = STATE["project"], STATE["dir"]
    p["date"], p["tl"] = date, tl
    files = sorted(f for f in (d / "klip").iterdir() if f.suffix.lower() in VIDEO)
    if not files:
        raise RuntimeError("Belum ada video.")
    clips, nosub = [], False
    cache_file = ROOT / "subtitle-cache.json"  # hasil dengar disimpan supaya ulang draf cepat
    cache = json.loads(cache_file.read_text(encoding="utf-8")) if cache_file.is_file() else {}
    for n, f in enumerate(files, 1):
        JOB["status"] = f"Baca video {n}/{len(files)} (subtitle butuh waktu)"
        info = engine.probe(f)
        key = f"{f.name}|{f.stat().st_size}"
        words = cache.get(key) if info["audio"] else []
        if words is None:
            words = engine.transcribe(f)
            if words is not None:
                cache[key] = words
                cache_file.write_text(json.dumps(cache), encoding="utf-8")
        nosub = nosub or words is None
        words = words or []
        cid = f"c{n}"
        engine.thumb(f, info["dur"] / 2, d / f"{cid}.jpg")
        role = engine.classify(info["dur"], words)
        gain = engine.voice_gain(f) if info["audio"] and role != "momen" else 1.0
        clips.append({**info, "id": cid, "gain": gain, "name": f.name, "path": str(f), "words": words,
                      "role": role})
    music = next((str(f) for f in sorted(d.iterdir()) if f.suffix.lower() in AUDIO), "")
    JOB["status"] = "Cari beat lagu"
    grid = engine.beats(music) if music else []
    p.update(clips=clips, music=music, music_dur=engine.probe(music)["dur"] if music else 0, timeline=engine.build(clips, grid))
    by_id = {c["id"]: c for c in clips}
    for seg in p["timeline"]:
        seg["subs"] = engine.chunk_subs([w for w in by_id[seg["clip"]]["words"] if seg["start"] <= w[0] < seg["start"] + seg["dur"]]) \
            if seg["role"] in ("testimoni", "penutup") else []
    names = [n.strip() for n in re.split(r"[,\n]", tl) if n.strip()]
    talks = [s for s in p["timeline"] if s["role"] == "testimoni"]
    if len(names) == 1 and talks:  # satu TL: awal sambutan terakhir
        next(s for s in talks if s["clip"] == talks[-1]["clip"])["label"] = names[0] if ":" in names[0] else "Tour Leader: " + names[0]
    elif names:  # beberapa TL: hanya dipasang kalau namanya disebut di klip, sisanya dipilih sendiri
        for name in names:
            seg = next((s for s in talks if not s.get("label") and engine.match_name(names, by_id[s["clip"]]["words"]) == name), None)
            if seg:
                seg["label"] = "Tour Leader: " + name
    save()
    note = " Mesin subtitle belum terpasang, subtitle kosong." if nosub else ""
    JOB["status"] = "Draf siap, silakan cek." + note


def start_job(fn):
    with LOCK:
        if JOB["busy"]:
            return False
        JOB.update(busy=True, status="Mulai...")

    def work():
        try:
            fn()
        except Exception as e:
            traceback.print_exc()
            JOB["status"] = "Gagal: " + str(e)[:600]
        JOB["busy"] = False

    threading.Thread(target=work, daemon=True).start()
    return True


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, ctype="application/json", extra=()):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        for k, v in extra:
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def local(self):
        return self.headers.get("Host", "").rsplit(":", 1)[0] in ("127.0.0.1", "localhost")

    def do_GET(self):
        if not self.local():
            return self.send(403, {})
        u = urlparse(self.path)
        if u.path == "/":
            return self.send(200, (engine.HERE / "index.html").read_bytes(), "text/html; charset=utf-8")
        if u.path == "/state":
            return self.send(200, {"job": JOB, "project": STATE["project"]})
        if u.path == "/sources":
            videos, music = sources()
            return self.send(200, {"videos": [{"name": f.name, "mb": round(f.stat().st_size / 1e6)} for f in videos],
                                   "music": [f.name for f in music]})
        m = re.fullmatch(r"/(thumb|out)/(c\d+\.jpg|draf\.mp4|final\.mp4)", u.path)
        f = STATE["dir"] / m.group(2) if m else None
        if not f or not f.is_file():
            return self.send(404, {})
        ctype = "image/jpeg" if f.suffix == ".jpg" else "video/mp4"
        size, start, end, code = f.stat().st_size, 0, None, 200
        r = re.match(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        if r:
            start, code = int(r.group(1)), 206
            end = int(r.group(2)) if r.group(2) else None
        end = min(size - 1, end if end is not None else size - 1)
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        if code == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        with f.open("rb") as src:
            src.seek(start)
            left = end - start + 1
            try:
                while left > 0:
                    chunk = src.read(min(1 << 20, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass

    def do_POST(self):
        # header khusus: web lain tidak bisa diam-diam menyuruh app ini
        if not self.local() or self.headers.get("X-App") != "1":
            return self.send(403, {})
        u = urlparse(self.path)
        length = int(self.headers.get("Content-Length", 0))
        if JOB["busy"]:
            return self.send(409, {"error": "Masih ada proses jalan."})
        if u.path == "/new":
            new_project()
            return self.send(200, {})
        if u.path == "/upload":
            name = re.sub(r"[^\w. -]", "_", Path(parse_qs(u.query).get("name", ["file"])[0]).name)
            ext = Path(name).suffix.lower()
            if ext not in VIDEO + AUDIO:
                return self.send(400, {"error": "Format tidak didukung: " + name})
            dest = STATE["dir"] / ("klip" if ext in VIDEO else "") / name
            if ext in AUDIO:
                for old in STATE["dir"].iterdir():
                    if old.suffix.lower() in AUDIO:
                        old.unlink()
            with dest.open("wb") as out:
                while length > 0:
                    chunk = self.rfile.read(min(1 << 20, length))
                    if not chunk:
                        break
                    out.write(chunk)
                    length -= len(chunk)
            return self.send(200, {})
        b = json.loads(self.rfile.read(length) or b"{}")
        if u.path == "/draft":
            start_job(lambda: make_draft(b.get("date", ""), b.get("tl", "")))
            return self.send(200, {})
        if u.path == "/take":  # nama dicocokkan dengan daftar, bukan path bebas
            new_project()
            start_job(lambda: take(set(b.get("videos", [])), b.get("music", ""), b.get("date", ""), b.get("tl", "")))
            return self.send(200, {})
        if u.path in ("/render", "/capcut"):
            p = STATE["project"]
            ids = {c["id"] for c in p["clips"]}
            p["timeline"] = [s for s in b.get("timeline", []) if s.get("clip") in ids]
            p["date"] = b.get("date", p["date"])
            save()
            if u.path == "/capcut":
                def send_capcut():
                    JOB["status"] = "Bikin project CapCut..."
                    name = capcut.export(p, "Keberangkatan " + (p["date"].split("|")[0].strip() or time.strftime("%d-%m-%Y")))
                    JOB["status"] = f'Selesai. Tutup lalu buka lagi CapCut, cari project "{name}".'

                start_job(send_capcut)
                return self.send(200, {})
            final = bool(b.get("final"))
            out = STATE["dir"] / ("final.mp4" if final else "draf.mp4")

            def work():
                secs = engine.render(p, out, final, lambda s: JOB.update(status=s))
                JOB["status"] = f"Selesai ({secs:.0f} detik): {out}"

            start_job(work)
            return self.send(200, {})
        self.send(404, {})


if __name__ == "__main__":
    new_project()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Jalan di http://127.0.0.1:{PORT}  (jangan tutup jendela ini)")
    print("Font judul:", engine.FONT_TITLE)
    if "--diam" not in sys.argv:
        threading.Timer(1, webbrowser.open, [f"http://127.0.0.1:{PORT}"]).start()
    server.serve_forever()

"""Mesin edit: analisa klip, deteksi beat, susun timeline, render pakai ffmpeg."""
import json, os, shutil, subprocess, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
FPS = 30
WATERMARK = "@malikahajiumroh"
BLUE = (38, 34, 200)

links = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Links"
if links.is_dir():
    os.environ["PATH"] += os.pathsep + str(links)


def run(cmd, **kw):
    p = subprocess.run(cmd, capture_output=True, **kw)
    if p.returncode:
        raise RuntimeError(p.stderr.decode(errors="replace")[-600:])
    return p.stdout


def probe(path):
    j = json.loads(run(["ffprobe", "-v", "error", "-of", "json", "-show_streams", "-show_format", str(path)]))
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None)
    w, h = (v["width"], v["height"]) if v else (0, 0)
    rot = 0
    for d in (v or {}).get("side_data_list", []):
        rot = d.get("rotation", rot)
    if abs(int(rot)) % 180 == 90:
        w, h = h, w
    return {
        "dur": float(j["format"].get("duration", 0)),
        "w": w, "h": h,
        "audio": any(s["codec_type"] == "audio" for s in j["streams"]),
        "hdr": (v or {}).get("color_transfer") in ("arib-std-b67", "smpte2084"),
        "time": j["format"].get("tags", {}).get("creation_time", ""),
    }


def thumb(path, at, out):
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{at:.2f}", "-i", str(path), "-frames:v", "1", "-vf", "scale=180:-2", str(out)])


# ---------- subtitle ----------
_model = None


def transcribe(path):
    """Kembalikan daftar kata [(mulai, selesai, teks)], atau None kalau mesin subtitle tidak ada."""
    global _model
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return None
    if _model is None:
        _model = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="cpu", compute_type="int8")
    segs, _ = _model.transcribe(str(path), language="id", word_timestamps=True, vad_filter=True,
                                condition_on_previous_text=False,
                                initial_prompt="Testimoni jamaah umroh Malika Travel. Alhamdulillah, Malika berkah.")
    return [(w.start, w.end, w.word.strip()) for s in segs for w in (s.words or [])]


def chunk_subs(words, size=6):
    subs, cur = [], []
    for w in words:
        if cur and (len(cur) >= size or w[0] - cur[-1][1] > 0.6):
            subs.append(cur)
            cur = []
        cur.append(w)
    if cur:
        subs.append(cur)
    return [{"s": round(c[0][0], 2), "e": round(c[-1][1], 2), "t": " ".join(x[2] for x in c)} for c in subs]


def classify(dur, words):
    """momen / testimoni / penutup dari ucapan di klip."""
    if not words:
        return "momen"
    text = " ".join(w[2] for w in words).lower()
    if text.count("berkah") >= 2 and dur < 30:
        return "penutup"
    talk = sum(e - s for s, e, _ in words)
    return "testimoni" if len(words) >= 8 and talk / max(dur, 1) > 0.3 else "momen"


# ---------- beat ----------
def beats(path):
    sr, hop, size = 22050, 512, 1024
    raw = run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"])
    x = np.frombuffer(raw, np.float32)
    if len(x) < sr * 3:
        return []
    frames = np.lib.stride_tricks.sliding_window_view(x, size)[::hop]
    mag = np.log1p(np.abs(np.fft.rfft(frames * np.hanning(size), axis=1)))
    env = np.maximum(np.diff(mag, axis=0), 0).sum(axis=1)
    env = env - env.mean()
    rate = sr / hop
    lo, hi = int(rate * 60 / 180), int(rate * 60 / 70)
    ac = [float(np.dot(env[:-lag], env[lag:])) for lag in range(lo, hi)]
    best = lo + int(np.argmax(ac))
    # cari tempo pecahan + fase yang paling pas dengan hentakan
    top = (-1e18, best, 0.0)
    for period in np.linspace(best - 0.6, best + 0.6, 49):
        for phase in np.arange(0, period, 1.0):
            idx = np.arange(phase, len(env) - 1, period).astype(int)
            score = env[idx].mean()
            if score > top[0]:
                top = (score, period, phase)
    _, period, phase = top
    return [float((i + 1) / rate) for i in np.arange(phase, len(env), period)]


# ---------- susun timeline ----------
def snap(t, grid, minimum):
    """Waktu potong pertama di grid beat yang >= t + minimum."""
    for b in grid:
        if b >= t + minimum - 0.05:
            return b
    return t + minimum


def build(clips, grid):
    ordered = sorted(clips, key=lambda c: (c["time"], c["name"]))
    kinds = {k: [c for c in ordered if c["role"] == k] for k in ("momen", "testimoni", "penutup")}
    moments, talks, ends = kinds["momen"], kinds["testimoni"], kinds["penutup"]
    order = []
    if moments:
        order.append((moments[0], "opening", 4.0))
    rest = moments[1:]
    every = max(3, len(rest) // (len(talks) + 1)) if talks else 0
    pending = list(talks)
    for i, c in enumerate(rest, 1):
        order.append((c, "momen", 1.8))
        if pending and i % every == 0:
            order.append((pending.pop(0), "testimoni", 0))
    order += [(c, "testimoni", 0) for c in pending]
    order += [(c, "penutup", 0) for c in ends]

    timeline, t = [], 0.0
    for c, role, want in order:
        if role in ("testimoni", "penutup") and c["words"]:
            start = max(0, c["words"][0][0] - 0.3)
            want = min(c["dur"], c["words"][-1][1] + 0.5) - start
        else:
            want = want or min(c["dur"], 10)
            start = max(0, min(c["dur"] * 0.2, c["dur"] - want))
        end = snap(t, grid, want) if role in ("momen", "opening") else t + want
        length = min(end - t, c["dur"] - start)
        if length < 0.3:
            continue
        timeline.append({"clip": c["id"], "role": role, "start": round(start, 2), "dur": round(length, 2)})
        t += length
    return timeline


# ---------- gambar tulisan ----------
def find_font(names):
    dirs = [HERE / "fonts", Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft/Windows/Fonts",
            Path("C:/Windows/Fonts"), Path("/usr/share/fonts")]
    for name in names:
        for d in dirs:
            if d.is_dir():
                for f in sorted(d.rglob("*")):
                    if f.suffix.lower() in (".ttf", ".otf", ".ttc") and name in f.name.lower().replace(" ", ""):
                        return str(f)
    return None


FONT_TITLE = find_font(["galliard", "garamond", "gara.", "georgia", "dejavuserif."])
FONT_ITALIC = find_font(["galliarditalic", "galliard-italic", "garamonditalic", "garait", "georgiai", "dejavuserif-italic", "dejavuserifcondensed-italic"])
FONT_TEXT = find_font(["segoeui.", "arial.", "dejavusans."])


def font(path, size):
    return ImageFont.truetype(path or FONT_TITLE, size) if (path or FONT_TITLE) else ImageFont.load_default(size)


def shadow_text(img, items):
    """items: (teks, font, y_tengah). Tulisan putih + bayangan hitam tipis."""
    W = img.width
    sh = Image.new("RGBA", img.size)
    d = ImageDraw.Draw(sh)
    for text, f, y in items:
        d.text((W / 2 + 2, y + 4), text, font=f, fill=(0, 0, 0, 170), anchor="mm")
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(img)
    for text, f, y in items:
        d.text((W / 2, y), text, font=f, fill="white", anchor="mm")


def fit(text, path, size, width):
    f = font(path, size)
    while f.getlength(text) > width and size > 20:
        size -= 4
        f = font(path, size)
    return f


def base_layer(role, date, W=1080, H=1920):
    img = Image.new("RGBA", (W, H))
    top = 0.45 if role == "opening" else 0.72
    alpha = np.clip((np.linspace(0, 1, H) - top) / (1 - top), 0, 1) * (235 if role == "opening" else 150)
    grad = np.zeros((H, W, 4), np.uint8)
    grad[..., :3] = BLUE
    grad[..., 3] = alpha[:, None].astype(np.uint8)
    img.alpha_composite(Image.fromarray(grad, "RGBA"))
    items = [(WATERMARK, font(FONT_TEXT, 26), 1845)]
    if role == "opening":
        items += [("Keberangkatan Jamaah", font(FONT_ITALIC, 62), 745),
                  ("Umroh", fit("Umroh", FONT_TITLE, 330, 980), 940),
                  ("Malika Travel", fit("Malika Travel", FONT_TITLE, 108, 900), 1105),
                  (date, fit(date, FONT_TEXT, 36, 900), 1195)]
    shadow_text(img, items)
    return img


def text_layer(text, y, size, W=1080, H=1920):
    img = Image.new("RGBA", (W, H))
    f = font(FONT_TEXT, size)
    lines, cur = [], ""
    for word in text.split():
        if cur and f.getlength(cur + " " + word) > 900:
            lines.append(cur)
            cur = word
        else:
            cur = (cur + " " + word).strip()
    lines.append(cur)
    shadow_text(img, [(l, f, y + i * size * 1.3) for i, l in enumerate(lines)])
    return img


# ---------- render ----------
def render_segment(seg, clip, project, size, out, work):
    W, H = size
    start, dur, role = float(seg["start"]), float(seg["dur"]), seg["role"]
    frames = max(1, round(dur * FPS))
    dur = frames / FPS
    layers = [(base_layer(role, project["date"]), None)]
    if seg.get("label"):
        layers.append((text_layer(seg["label"], 1520, 52), None))
    if role in ("testimoni", "penutup"):
        for sub in seg.get("subs", []):
            a, b = sub["s"] - start, sub["e"] - start + 0.15
            if b > 0 and a < dur and sub["t"].strip():
                layers.append((text_layer(sub["t"], 1330, 44), (max(a, 0), min(b, dur))))

    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{dur + 0.5:.3f}", "-i", clip["path"]]
    for i, (img, _) in enumerate(layers):
        p = work / f"layer{i}.png"
        img.resize(size, Image.LANCZOS).save(p)
        cmd += ["-i", str(p)]

    pre = ""
    if clip["hdr"]:  # video HDR iPhone supaya tidak pucat
        pre = ("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable,"
               "zscale=t=bt709:m=bt709:r=tv,format=yuv420p,")
    if clip["w"] > clip["h"]:  # video landscape (foto bareng) diberi bingkai hitam
        fill = f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2"
    else:
        fill = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
    chain = f"[0:v]{pre}{fill},setsar=1,fps={FPS},tpad=stop_mode=clone:stop_duration=1[v0]"
    for i, (_, when) in enumerate(layers):
        en = f":enable='between(t,{when[0]:.2f},{when[1]:.2f})'" if when else ""
        chain += f";[v{i}][{i + 1}:v]overlay=0:0{en}[v{i + 1}]"

    talk = role in ("testimoni", "penutup") and clip["audio"]
    if talk:
        chain += ";[0:a]aresample=48000,aformat=channel_layouts=stereo,apad[a]"
    else:
        chain += ";anullsrc=r=48000:cl=stereo[a]"
    cmd += ["-filter_complex", chain, "-map", f"[v{len(layers)}]", "-map", "[a]",
            "-frames:v", str(frames), "-t", f"{dur:.4f}",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
            "-c:a", "pcm_s16le", str(out)]
    run(cmd)
    return dur, talk


def render(project, out, final, progress=lambda s: None):
    size = (1080, 1920) if final else (540, 960)
    clips = {c["id"]: c for c in project["clips"]}
    work = out.parent / "_tmp"
    shutil.rmtree(work, ignore_errors=True)
    work.mkdir(parents=True)
    parts, talk_ranges, t = [], [], 0.0
    total = len(project["timeline"])
    for n, seg in enumerate(project["timeline"], 1):
        progress(f"Render potongan {n}/{total}")
        part = work / f"{n:03d}.mkv"
        dur, talk = render_segment(seg, clips[seg["clip"]], project, size, part, work)
        if talk:
            talk_ranges.append((t, t + dur))
        t += dur
        parts.append(part)
    if not parts:
        raise RuntimeError("Timeline kosong.")
    (work / "list.txt").write_text("".join(f"file '{p.name}'\n" for p in parts), encoding="utf-8")
    progress("Gabung dan pasang lagu")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(work / "list.txt")]
    if project.get("music"):
        duck = "+".join(f"between(t,{a:.2f},{b:.2f})" for a, b in talk_ranges) or "0"
        cmd += ["-stream_loop", "-1", "-i", project["music"], "-filter_complex",
                f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume='if(gt({duck},0),0.14,0.9)':eval=frame,"
                f"afade=t=out:st={max(t - 2, 0):.2f}:d=2[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]",
                "-map", "0:v", "-map", "[a]"]
    cmd += ["-t", f"{t:.3f}", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out)]
    run(cmd)
    shutil.rmtree(work, ignore_errors=True)
    return t

"""Mesin edit: analisa klip, deteksi beat, susun timeline, render pakai ffmpeg."""
import json, os, re, shutil, subprocess, sys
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


def voice_gain(path):
    """Pengali volume supaya suara testimoni yang pelan tetap jelas (1 sampai 4,5 kali)."""
    p = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-vn", "-af", "volumedetect", "-f", "null", "-"], capture_output=True)
    m = re.search(rb"mean_volume: (-?[\d.]+) dB", p.stderr)
    return round(min(4.5, max(1.0, 10 ** ((-18 - float(m.group(1))) / 20))), 2) if m else 1.0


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
    # suara dibaca lewat ffmpeg, supaya tidak tergantung versi PyAV
    raw = run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"])
    audio = np.frombuffer(raw, np.float32)
    if len(audio) < 16000:
        return []
    segs, _ = _model.transcribe(audio, language="id", word_timestamps=True, vad_filter=True,
                                condition_on_previous_text=False,
                                initial_prompt="Testimoni jamaah umroh Malika Travel. Alhamdulillah, Malika berkah.")
    return [(float(w.start), float(w.end), w.word.strip()) for s in segs for w in (s.words or [])]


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


def match_name(names, words):
    """Nama TL yang disebut di klip ini, None kalau tidak ada atau meragukan."""
    said = {re.sub(r"[^a-z]", "", w[2].lower()) for w in words}
    skip = {"habib", "ustadz", "ustad", "ust", "kh", "kyai", "haji", "ali", "muhammad", "ahmad"}
    hits = [n for n in names if any(len(t) > 3 and t not in skip and t in said for t in re.findall(r"[a-z]+", n.lower()))]
    return hits[0] if len(hits) == 1 else None


def spoken(c):
    """Bagian klip yang ada omongannya [(mulai, lama)], jeda diam lebih dari 1,5 detik dibuang."""
    if not c["words"]:
        return [(0, min(c["dur"], 10))]
    parts, first, last = [], c["words"][0][0], c["words"][0][1]
    for a, b, _ in c["words"][1:]:
        if a - last > 1.5:
            parts.append((first, last))
            first = a
        last = b
    parts.append((first, last))
    return [(max(0, a - 0.3), min(c["dur"], b + 0.5) - max(0, a - 0.3)) for a, b in parts]


def build(clips, grid):
    """Alur sama dengan template CapCut: opening, momen, testimoni ditutupi momen, sambutan TL, foto bareng."""
    ordered = sorted(clips, key=lambda c: (c["time"], c["name"]))
    moments, talks, ends = ([c for c in ordered if c["role"] == k] for k in ("momen", "testimoni", "penutup"))
    if len(moments) > 22:  # bahan banyak: ambil merata dari awal sampai akhir, sisanya tetap bisa ditambah manual
        moments = [moments[round(i * (len(moments) - 1) / 21)] for i in range(22)]
    # tiap testimoni panjang dapat satu momen penutup gambar; sisakan minimal separuh momen untuk montage
    need = [c for c in talks if max(n for _, n in spoken(c)) > 7]
    spare = min(len(need), max(0, (len(moments) - 2) // 2))
    covers = {c["id"]: m for c, m in zip(need[-spare:], moments[-spare:])} if spare else {}
    if spare:
        moments = moments[:-spare]
    # TL = testimoni terpanjang, ditaruh paling akhir sebelum penutup
    leader = max(talks, key=lambda c: sum(n for _, n in spoken(c))) if talks else None
    talks = [c for c in talks if c is not leader]
    lead_in = moments[-2:] if talks and len(moments) >= 6 else []
    if lead_in:
        moments = moments[:-2]
    order = [(c, "momen") for c in moments] + [(c, "testimoni") for c in talks]
    order += [(c, "momen") for c in lead_in] + ([(leader, "testimoni")] if leader else [])
    order += [(c, "penutup") for c in ends]
    if moments:
        order[0] = (moments[0], "opening")

    timeline, t, n = [], 0.0, 0
    for c, role in order:
        if role in ("testimoni", "penutup"):
            parts = spoken(c)
        else:
            want = 3.6 if role == "opening" else (1.1, 1.8, 1.4, 2.0)[n % 4]
            n += 1
            start = max(0, min(c["dur"] * 0.2, c["dur"] - want))
            parts = [(start, min(snap(t, grid, want) - t, c["dur"] - start))]
        for start, length in parts:
            if length < 0.3:
                continue
            seg = {"clip": c["id"], "role": role, "start": round(start, 2), "dur": round(length, 2)}
            if c["id"] in covers and length > 7:
                m = covers.pop(c["id"])
                seg["cover"] = {"clip": m["id"], "at": 4.0, "dur": round(min(2.9, m["dur"]), 2)}
            if role == "testimoni" and timeline and not any(x["role"] == "testimoni" for x in timeline):
                timeline[-1]["fade_out"] = seg["fade_in"] = True
            timeline.append(seg)
            t += length
    return timeline


# ---------- gambar tulisan ----------
def find_font(names):
    dirs = [HERE / "fonts", HERE / "font-gratis", Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft/Windows/Fonts",
            Path("C:/Windows/Fonts"), Path("/usr/share/fonts")]
    for name in names:
        for d in dirs:
            if d.is_dir():
                for f in sorted(d.rglob("*")):
                    if f.suffix.lower() in (".ttf", ".otf", ".ttc") and name in f.name.lower().replace(" ", ""):
                        return str(f)
    return None


FONT_TITLE = find_font(["galliard", "librecaslon", "georgia.", "dejavuserif."])
FONT_ITALIC = find_font(["scholar", "instrumentserif", "georgiai", "dejavuserif."])
FONT_TEXT = find_font(["figtree", "segoeui.", "arial.", "dejavusans."])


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


def by_width(text, path, width, biggest):
    """Font dengan ukuran yang membuat teks selebar width (ukuran diambil dari template)."""
    return font(path, min(biggest, int(200 * width / max(font(path, 200).getlength(text), 1))))


def base_layer(role, W=1080, H=1920):
    img = Image.new("RGBA", (W, H))
    y = np.linspace(0, 1, H)
    if role in ("testimoni", "penutup"):
        color, top, strong = (0, 0, 0), 0.68, 140
    else:
        color, top, strong = BLUE, 0.45 if role == "opening" else 0.6, 185 if role == "opening" else 120
    grad = np.zeros((H, W, 4), np.uint8)
    grad[..., :3] = color
    grad[..., 3] = (np.clip((y - top) / (1 - top), 0, 1) * strong)[:, None].astype(np.uint8)
    img.alpha_composite(Image.fromarray(grad, "RGBA"))
    mark = Image.new("RGBA", (W, H))
    ImageDraw.Draw(mark).text((W / 2, 1846), WATERMARK, font=by_width(WATERMARK, FONT_TEXT, 270, 40),
                              fill=(255, 255, 255, 120), anchor="mm")
    img.alpha_composite(mark)
    return img


def title_layer(date, W=1080, H=1920):
    # bayangan hitam tipis di tengah layar supaya judul jelas
    img = Image.new("RGBA", (W, H))
    y = np.linspace(0, 1, H)
    dark = np.zeros((H, W, 4), np.uint8)
    dark[..., 3] = (np.exp(-((y - 0.48) / 0.2) ** 2) * 95)[:, None].astype(np.uint8)
    img.alpha_composite(Image.fromarray(dark, "RGBA"))
    small = "Keberangkatan Jamaah"
    shadow_text(img, [(small, by_width(small, FONT_ITALIC, 690, 140), 750),
                      ("Umroh", by_width("Umroh", FONT_TITLE, 960, 400), 925),
                      ("Malika Travel", by_width("Malika Travel", FONT_TITLE, 655, 160), 1112),
                      (date, by_width(date, FONT_TEXT, 440, 38), 1204)])
    return img


def name_layer(label, W=1080, H=1920):
    role, _, name = label.rpartition(":")
    img = Image.new("RGBA", (W, H))
    items = [(name.strip(), by_width(name.strip(), FONT_TITLE, 860, 68), 1690)]
    if role.strip():
        items.append((role.strip(), font(FONT_TEXT, 34), 1625))
    shadow_text(img, items)
    return img


def sub_layer(text, W=1080, H=1920):
    img = Image.new("RGBA", (W, H))
    f = font(FONT_TEXT, 38)
    lines, cur = [], ""
    for word in text.split():
        if cur and f.getlength(cur + " " + word) > 640:
            lines.append(cur)
            cur = word
        else:
            cur = (cur + " " + word).strip()
    lines.append(cur)
    shadow_text(img, [(l, f, 1480 + i * 48) for i, l in enumerate(lines)])
    return img


# ---------- render ----------
def video_chain(clip, W, H):
    pre = ""
    if clip["hdr"]:  # video HDR iPhone supaya tidak pucat
        pre = ("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable,"
               "zscale=t=bt709:m=bt709:r=tv,format=yuv420p,")
    if clip["w"] > clip["h"]:  # video landscape (foto bareng) diberi bingkai hitam
        fill = f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2"
    else:
        fill = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
    return f"{pre}{fill},setsar=1,eq=saturation=1.1:contrast=1.03,fps={FPS}"


def render_segment(seg, clip, project, size, out, work, clips):
    W, H = size
    start, role = float(seg["start"]), seg["role"]
    frames = max(1, round(float(seg["dur"]) * FPS))
    dur = frames / FPS
    talk = role in ("testimoni", "penutup")
    layers = [(base_layer(role), 0, dur, 0)]  # gambar, mulai, selesai, lama fade
    if role == "opening":
        layers.append((title_layer(project["date"]), min(1.0, dur / 4), dur, 0.36))
    if seg.get("label"):
        layers.append((name_layer(seg["label"]), min(1.2, dur / 4), min(4.4, dur), 0.36))
    for sub in seg.get("subs", []) if talk else []:
        a, b = max(sub["s"] - start, 0), min(sub["e"] - start + 0.15, dur)
        if b > a and sub["t"].strip():
            layers.append((sub_layer(sub["t"]), a, b, 0))

    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{dur + 0.5:.3f}", "-i", clip["path"]]
    chain = f"[0:v]{video_chain(clip, W, H)},tpad=stop_mode=clone:stop_duration=1[v0]"
    last, n = "v0", 1
    cover = seg.get("cover") or {}
    extra = clips.get(cover.get("clip"))
    if talk and extra:  # gambar momen menutupi testimoni, suara tetap jalan
        at = max(0.0, float(cover["at"]))
        length = min(float(cover["dur"]), extra["dur"], dur - at)
        if length > 0.3:
            skip = max(0, min(extra["dur"] * 0.2, extra["dur"] - length))
            cmd += ["-ss", f"{skip:.3f}", "-t", f"{length:.3f}", "-i", extra["path"]]
            chain += (f";[1:v]{video_chain(extra, W, H)},setpts=PTS-STARTPTS+{at:.3f}/TB[c]"
                      f";[v0][c]overlay=0:0:eof_action=pass[vc]")
            last, n = "vc", 2
    for i, (img, a, b, fade) in enumerate(layers):
        p = work / f"layer{i}.png"
        img.resize(size, Image.LANCZOS).save(p)
        if fade:
            cmd += ["-loop", "1", "-framerate", str(FPS), "-t", f"{dur:.3f}"]
            chain += (f";[{n}:v]format=rgba,fade=in:st={a:.2f}:d={fade}:alpha=1,"
                      f"fade=out:st={max(a, b - fade):.2f}:d={fade}:alpha=1[l{i}]")
            src = f"[l{i}]"
        else:
            src = f"[{n}:v]"
        cmd += ["-i", str(p)]
        chain += f";[{last}]{src}overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[o{i}]"
        last, n = f"o{i}", n + 1
    tail = ["format=yuv420p"]
    if seg.get("fade_in"):
        tail.append("fade=in:st=0:d=0.23")
    if seg.get("fade_out"):
        tail.append(f"fade=out:st={max(0, dur - 0.23):.2f}:d=0.23")
    chain += f";[{last}]{','.join(tail)}[v]"

    talk = talk and clip["audio"]
    if talk:  # suara orang diratakan supaya yang pelan tetap terdengar
        chain += ";[0:a]loudnorm=I=-16:TP=-2:LRA=9,aresample=48000,aformat=channel_layouts=stereo,apad[a]"
    else:
        chain += ";anullsrc=r=48000:cl=stereo[a]"
    cmd += ["-filter_complex", chain, "-map", "[v]", "-map", "[a]",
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
    if total:
        project["timeline"][-1]["fade_out"] = True
    for n, seg in enumerate(project["timeline"], 1):
        progress(f"Render potongan {n}/{total}")
        part = work / f"{n:03d}.mkv"
        dur, talk = render_segment(seg, clips[seg["clip"]], project, size, part, work, clips)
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

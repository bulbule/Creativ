"""Tulis timeline jadi project CapCut, memakai project template di laptop ini sebagai cetakan.

Font, filter, efek, dan posisi tulisan semuanya datang dari template milik user, tidak ada yang disimpan di repo.
"""
import copy, json, os, re, shutil, time, uuid
from pathlib import Path

DRAFTS = Path(os.environ.get("LOCALAPPDATA", "")) / "CapCut/User Data/Projects/com.lveditor.draft"
TEMPLATE = os.environ.get("CAPCUT_TEMPLATE", "Tamplate Umroh Salin")
US = 1_000_000


def new_id():
    return str(uuid.uuid4()).upper()


def slash(p):
    return str(p).replace("\\", "/")


def set_text(mat, text):
    """Ganti isi tulisan, gaya huruf pertama dipakai untuk semuanya."""
    content = json.loads(mat["content"])
    style = content["styles"][0]
    # panjang dihitung per UTF-16 seperti CapCut
    style["range"] = [0, len(text.encode("utf-16-le")) // 2]
    content.update(text=text, styles=[style])
    mat["content"] = json.dumps(content, ensure_ascii=False)
    mat["base_content"] = ""
    mat["recognize_text"] = text if mat.get("type") == "subtitle" else ""
    empty = {"start_time": [], "end_time": [], "text": []}
    mat["words"], mat["current_words"] = dict(empty), dict(empty)


class Writer:
    def __init__(self, template, black):
        self.t = template
        self.black = black
        self.index = {x["id"]: (kind, x) for kind, items in template["materials"].items() if isinstance(items, list)
                      for x in items if isinstance(x, dict) and "id" in x}
        self.mats = {k: ([] if isinstance(v, list) else v) for k, v in template["materials"].items()}
        self.tracks = []
        self.find_prototypes()

    def mat(self, seg):
        return self.index.get(seg["material_id"], ("", {}))[1]

    def text_of(self, seg):
        return json.loads(self.mat(seg)["content"])["text"].strip()

    def find_prototypes(self):
        by_type = {}
        for tr in self.t["tracks"]:
            by_type.setdefault(tr["type"], []).append(tr)
        videos = by_type["video"]
        self.main = next(s for s in videos[0]["segments"][1:] if self.mat(s).get("type") == "video")
        photos = [s for tr in videos[1:] for s in tr["segments"] if self.mat(s).get("type") == "photo"]
        photos.sort(key=lambda s: s["target_timerange"]["start"])
        self.shade_open, self.shade_talk = photos[0], photos[1]
        self.music = next(s for s in by_type["audio"][0]["segments"])
        self.filters = [s for tr in by_type.get("filter", []) for s in tr["segments"]]
        texts = [s for tr in by_type["text"] for s in tr["segments"]]
        plain = [s for s in texts if self.mat(s).get("type") != "subtitle"]
        self.sub = next(s for s in texts if self.mat(s).get("type") == "subtitle")
        self.mark = next(s for s in plain if self.text_of(s).startswith("@"))
        self.titles = [s for s in plain if s["target_timerange"]["start"] < 4 * US and s is not self.mark]
        self.names = [s for s in plain if s not in self.titles and s is not self.mark]

    def clone(self, proto, start, dur, source=None, keep_keyframes=False):
        seg = copy.deepcopy(proto)
        kind, mat = self.index[proto["material_id"]]
        mat = copy.deepcopy(mat)
        mat["id"] = new_id()
        self.mats[kind].append(mat)
        refs = []
        for ref in proto["extra_material_refs"]:
            if ref in self.index and self.index[ref][0] not in ("audio_fades", "audio_track_indexes", "time_marks"):
                k, extra = self.index[ref]
                extra = copy.deepcopy(extra)
                extra["id"] = new_id()
                self.mats[k].append(extra)
                refs.append(extra["id"])
        seg.update(id=new_id(), material_id=mat["id"], extra_material_refs=refs, group_id="",
                   target_timerange={"start": round(start * US), "duration": round(dur * US)})
        if source is not None:
            seg["source_timerange"] = {"start": round(source * US), "duration": round(dur * US)}
        if not keep_keyframes:
            seg["common_keyframes"] = []
        return seg, mat

    def track(self, kind, segs, flag=0, base=0):
        if not segs:
            return
        n = len(self.tracks)
        for s in segs:
            s["track_render_index"] = n
            s["render_index"] = base + n if base or n else 0
        self.tracks.append({"id": new_id(), "type": kind, "segments": segs, "flag": flag, "attribute": 0,
                            "name": "", "is_default_name": True})

    def video(self, clip, start, dur, source, volume):
        seg, mat = self.clone(self.main, start, dur, source)
        mat.update(path=slash(clip["path"]), material_name=clip["name"], width=clip["w"], height=clip["h"],
                   duration=round(clip["dur"] * US), has_audio=clip["audio"], media_path="", unique_id="",
                   local_id="", local_material_id="", audio_fade=None)
        # portrait memenuhi layar, landscape (foto bareng) tetap utuh dengan bingkai hitam
        scale = 1.0
        if clip["h"] >= clip["w"]:
            ratio = (clip["w"] / clip["h"]) / (9 / 16)
            scale = max(ratio, 1 / ratio)
        seg["clip"] = {"scale": {"x": scale, "y": scale}, "rotation": 0.0, "transform": {"x": 0.0, "y": 0.0},
                       "flip": {"vertical": False, "horizontal": False}, "alpha": 1.0}
        seg["uniform_scale"] = {"on": True, "value": scale}
        seg["volume"] = volume
        seg["last_nonzero_volume"] = volume or 1.0
        return seg

    def shade(self, proto, start, dur):
        seg, mat = self.clone(proto, start, dur, 0)
        mat["path"] = slash(self.black)
        if mat.get("matting"):
            mat["matting"]["path"] = ""
        return seg

    def build(self, project):
        clips = {c["id"]: c for c in project["clips"]}
        main, over, shades, subs, names, talks = [], [], [], [], [], []
        t = 0.0
        for seg in project["timeline"]:
            clip, start = clips[seg["clip"]], float(seg["start"])
            dur = round(float(seg["dur"]) * 30) / 30
            talk = seg["role"] in ("testimoni", "penutup")
            main.append(self.video(clip, t, dur, start, clip.get("gain", 1.0) if talk and clip["audio"] else 0.0))
            cover = seg.get("cover") or {}
            if talk and cover.get("clip") in clips:
                extra, at = clips[cover["clip"]], max(0.0, float(cover["at"]))
                length = min(float(cover["dur"]), extra["dur"], dur - at)
                if length > 0.3:
                    skip = max(0, min(extra["dur"] * 0.2, extra["dur"] - length))
                    over.append(self.video(extra, t + at, length, skip, 0.0))
            if talk and talks and abs(talks[-1][1] - t) < 0.05:
                talks[-1] = (talks[-1][0], t + dur)  # testimoni berurutan: lagu tetap pelan
            elif talk:
                talks.append((t, t + dur))
            if seg["role"] == "testimoni":
                shades.append(self.shade(self.shade_talk, t, dur))
            for s in seg.get("subs", []) if talk else []:
                a, b = max(s["s"] - start, 0), min(s["e"] - start + 0.1, dur)
                if subs:  # subtitle tidak boleh tumpang tindih di satu track
                    prev = subs[-1]["target_timerange"]
                    a = max(a, (prev["start"] + prev["duration"]) / US - t)
                if b - a > 0.1 and s["t"].strip():
                    c, mat = self.clone(self.sub, t + a, b - a)
                    set_text(mat, s["t"].strip())
                    mat["group_id"] = mat["recognize_task_id"] = ""
                    subs.append(c)
            if seg.get("label") and self.names:
                role, _, name = seg["label"].rpartition(":")
                a, b = min(1.2, dur / 4), min(4.4, dur)
                for proto in self.names:
                    text = (role.strip() or "Tour Leader") if self.text_of(proto).lower() == "tour leader" else name.strip()
                    c, mat = self.clone(proto, t + a, b - a)
                    set_text(mat, text)
                    names.append(c)
            t += dur
        total = t

        self.track("video", main)
        if project.get("music"):
            self.track("audio", self.music_segments(project, total, talks))
        self.track("video", over, 2)
        opening = next((s for s in project["timeline"] if s["role"] == "opening"), None)
        length = float(opening["dur"]) if opening else 0
        if opening:
            a = min(0.6, length / 4)
            shades.insert(0, self.shade(self.shade_open, a, length - a))
        self.track("video", shades, 2)
        self.track("filter", [self.clone(f, 0, total)[0] for f in self.filters[:1]], 0, 7000)
        for proto in self.titles if opening else []:
            a = min(1.0, length / 4)
            c, mat = self.clone(proto, a, length - a)
            if re.search(r"\d", self.text_of(proto)):
                set_text(mat, project["date"])
            self.track("text", [c], 0, 14000)
        self.track("text", [self.clone(self.mark, 0, total)[0]], 0, 14000)
        for c in names:
            self.track("text", [c], 0, 14000)
        self.track("text", subs, 1, 14000)

        now = time.time_ns() // 1000
        d = copy.deepcopy(self.t)
        d.update(id=new_id(), name="", duration=round(total * US), create_time=now, update_time=now, cover=None,
                 static_cover_image_path="", tracks=self.tracks, materials=self.mats, relationships=[],
                 group_container=None, time_marks=None)
        d["config"] = {**d["config"], "subtitle_recognition_id": "", "lyrics_recognition_id": ""}
        for key in ("subtitle_taskinfo", "lyrics_taskinfo"):
            if key in d["config"]:
                d["config"][key] = []
        return d

    def music_segments(self, project, total, talks):
        length = project["music_dur"]
        out, t = [], 0.0
        while t < total - 0.05:
            dur = min(length, total - t)
            seg, mat = self.clone(self.music, t, dur, 0)
            mat.update(path=slash(project["music"]), name=Path(project["music"]).name, duration=round(length * US),
                       music_id="", local_material_id="", unique_id="")
            points = []
            for a, b in talks:  # lagu pelan waktu orang bicara
                points += [(a - 0.6, 1.0), (a, 0.13), (b - 0.3, 0.13), (b + 0.5, 1.0)]
            points += [(total - 1.5, None), (total, 0.0)]
            clean = []
            for p, v in points:
                if clean and p <= clean[-1][0]:  # dua testimoni berdempetan: tetap pelan
                    clean = [x for x in clean if x[0] < p - 0.01 and not (x[1] == 1.0 and x[0] > p - 1.2)]
                v = clean[-1][1] if v is None and clean else (1.0 if v is None else v)
                clean.append((p, v))
            keys = [(p - t, v) for p, v in clean if 0 <= p - t <= dur]
            seg["volume"] = seg["last_nonzero_volume"] = 1.0
            seg["common_keyframes"] = [{
                "id": new_id(), "material_id": "", "property_type": "KFTypeVolume",
                "keyframe_list": [{"id": new_id(), "curveType": "Line", "time_offset": round(p * US),
                                   "left_control": {"x": 0.0, "y": 0.0}, "right_control": {"x": 0.0, "y": 0.0},
                                   "values": [v], "string_value": "", "graphID": ""} for p, v in keys]}] if keys else []
            out.append(seg)
            t += dur
        return out


def make_meta(meta, name, root, content):
    now = time.time_ns() // 1000
    meta = copy.deepcopy(meta)
    folder = f"{slash(root)}/{name}"
    meta.update(draft_id=new_id(), draft_name=name, draft_fold_path=folder, draft_root_path=slash(root),
                tm_draft_create=now, tm_draft_modified=now, tm_duration=content["duration"], draft_cover="draft_cover.jpg",
                draft_timeline_materials_size_=0)
    for key in list(meta):  # jangan menempel ke project cloud / template lama
        if key.startswith(("cloud_", "tm_draft_cloud", "draft_cloud")):
            meta[key] = {str: "", bool: False, int: 0}.get(type(meta[key]), meta[key])
    meta["draft_materials"] = [{"type": x["type"], "value": []} for x in meta.get("draft_materials", [])]
    return meta


def export(project, name):
    """Buat project baru di CapCut. Project lain tidak disentuh."""
    src = DRAFTS / TEMPLATE
    if not (src / "draft_content.json").is_file():
        raise RuntimeError(f'Project CapCut "{TEMPLATE}" tidak ketemu di laptop ini.')
    try:
        template = json.loads((src / "draft_content.json").read_text(encoding="utf-8"))
    except ValueError:
        raise RuntimeError("Isi project template tidak bisa dibaca (mungkin format CapCut berubah).")
    meta = json.loads((src / "draft_meta_info.json").read_text(encoding="utf-8"))
    installed = sorted((DRAFTS.parents[2] / "Apps").glob("*/Resources/Font/SystemFont/en.ttf"), key=lambda p: p.stat().st_mtime)
    if installed:  # path font bawaan memuat nomor versi CapCut, samakan dengan yang terpasang
        raw = json.dumps(template, ensure_ascii=False)
        template = json.loads(re.sub(r"[A-Za-z]:/[^\"\\]*?/CapCut/Apps/[\d.]+/Resources/Font/SystemFont/en\.ttf", slash(installed[-1]), raw))
    base, n = re.sub(r'[\\/:*?"<>|]', "-", name).strip(" .") or "Keberangkatan", 1
    name = base
    while (DRAFTS / name).exists():
        n += 1
        name = f"{base} ({n})"
    dest = DRAFTS / name
    black = dest / "video" / "hitam.jpg"
    content = Writer(template, black).build(project)
    black.parent.mkdir(parents=True)
    from PIL import Image
    Image.new("RGB", (1920, 1080)).save(black)
    if project["clips"]:
        first = Path(project["clips"][0]["path"]).parent.parent / f"{project['timeline'][0]['clip']}.jpg"
        if first.is_file():
            shutil.copy(first, dest / "draft_cover.jpg")
    (dest / "draft_meta_info.json").write_text(json.dumps(make_meta(meta, name, DRAFTS, content), ensure_ascii=False), encoding="utf-8")
    (dest / "draft_content.json").write_text(json.dumps(content, ensure_ascii=False), encoding="utf-8")
    return name

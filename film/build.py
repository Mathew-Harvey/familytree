#!/usr/bin/env python3
"""Build the film "Where you come from" from film/script.json.

    node film/graphics.mjs              # captions, panels, cards, maps (Playwright)
    python3 film/build.py --plan        # print the timeline and the length, render nothing
    python3 film/build.py               # render every chapter to film/build/chapters/
    python3 film/build.py --only atlantic,leaving
    python3 film/build.py --publish     # web copies to assets/film/, subtitles, poster, data/film.json

Pictures come from assets/images (credited in assets/credits.json), the clips from assets/films
(AI, labelled as the site labels them), the music from film/build/music (Chopin, Musopen, CC0:
see film/README.md for where to get it). With a narration file for a beat at
film/build/voice/<chapter>-<beat>.wav the beat is spoken, its words become subtitles, and it
lasts as long as the voice needs; without one the words are shown on screen.

Needs ffmpeg, numpy and OpenCV (pip install opencv-python-headless).
"""
import argparse
import json
import math
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
BUILD = HERE / "build"
GFX = BUILD / "gfx"
MUSIC = BUILD / "music"
VOICE = BUILD / "voice"
OUT = BUILD / "chapters"
W, H, FPS, SR = 1920, 1080, 24, 48000
XF = 12  # frames of crossfade between beats (half a second)

SCRIPT = json.loads((HERE / "script.json").read_text())
MANIFEST = json.loads((GFX / "manifest.json").read_text()) if (GFX / "manifest.json").exists() else {"maps": {}}


# ---------- timing ----------

def words(text):
    return len((text or "").split())


def read_time(text, minimum=5.5, maximum=12.5):
    """Seconds to read a line on screen, at an unhurried pace."""
    return max(minimum, min(maximum, words(text) / 2.75 + 2.0))


def media_duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout.strip()
    return float(out or 0)


def voice_file(ci, bi):
    path = VOICE / f"{ci:02d}-{bi:02d}.wav"
    return path if path.exists() else None


def beat_duration(ci, bi, beat):
    voice = voice_file(ci, bi)
    spoken = media_duration(voice) + 1.4 if voice else 0
    t = beat["t"]
    if t == "clip":
        return media_duration(ROOT / "assets/films" / f"{beat['id']}.mp4") + 0.5
    if t == "split":
        return max(read_time(beat.get("text"), 7), spoken)
    if t == "card":
        return 5.0
    if t == "credits":
        return beat.get("dur", 36)
    if t in ("text", "title"):
        return max(beat.get("dur", 5), spoken)
    if t == "record":
        base = 4.0 + sum(words(line) for line in beat["lines"]) / 4.0 + (words(beat.get("text")) / 2.6 if beat.get("text") else 0)
        return max(min(base, 13), spoken)
    if t == "map":
        return max(read_time(beat.get("text"), 7.5, 13), spoken)
    if t == "grid":
        return max(read_time(beat.get("text"), 7, 11), spoken)
    return max(read_time(beat.get("text")), spoken)


def plan():
    total = 0.0
    rows = []
    for ci, chapter in enumerate(SCRIPT["chapters"]):
        durs = [beat_duration(ci, bi, beat) for bi, beat in enumerate(chapter["beats"])]
        length = sum(durs) - XF / FPS * (len(durs) - 1)
        rows.append((chapter["id"], length, durs))
        total += length
    return total, rows


# ---------- pictures ----------

def load_rgba(path):
    image = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if image is None:
        raise SystemExit(f"missing {path}")
    if image.ndim == 2:  # a greyscale picture
        image = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
    if image.shape[2] == 3:
        image = np.dstack([image, np.full(image.shape[:2], 255, np.uint8)])
    return image


class Overlay:
    """An RGBA layer composited onto frames, only over its non-transparent box, with an opacity."""

    def __init__(self, path):
        rgba = load_rgba(path)
        alpha = rgba[:, :, 3]
        ys, xs = np.nonzero(alpha > 2)
        if len(xs) == 0:
            self.box = None
            return
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        self.box = (y0, y1, x0, x1)
        self.a = (alpha[y0:y1, x0:x1].astype(np.float32) / 255.0)[:, :, None]
        self.c = rgba[y0:y1, x0:x1, :3].astype(np.float32)

    def apply(self, frame, opacity=1.0):
        if self.box is None or opacity <= 0:
            return frame
        y0, y1, x0, x1 = self.box
        region = frame[y0:y1, x0:x1].astype(np.float32)
        a = self.a * opacity
        frame[y0:y1, x0:x1] = (region * (1 - a) + self.c * a).astype(np.uint8)
        return frame


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def fade_in_out(t, dur, fin=0.6, fout=0.5, delay=0.0):
    if t < delay:
        return 0.0
    return min(ease((t - delay) / fin) if fin else 1.0, ease((dur - t) / fout) if fout else 1.0)


def grade(frame):
    """A warm, gentle grade and a vignette, the same on every picture."""
    return (frame.astype(np.float32) * VIGNETTE).clip(0, 255).astype(np.uint8)


def _vignette():
    y, x = np.ogrid[0:H, 0:W]
    d = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    v = 1.0 - 0.32 * np.clip(d - 0.35, 0, 1) ** 1.6
    warm = np.array([0.97, 1.0, 1.03], np.float32)  # BGR: a touch warmer
    return (v[:, :, None] * warm).astype(np.float32)


VIGNETTE = _vignette()


def cover(image, width, height):
    h, w = image.shape[:2]
    s = max(width / w, height / h)
    resized = cv2.resize(image, (math.ceil(w * s), math.ceil(h * s)), interpolation=cv2.INTER_CUBIC if s > 1 else cv2.INTER_AREA)
    y = (resized.shape[0] - height) // 2
    x = (resized.shape[1] - width) // 2
    return resized[y:y + height, x:x + width]


def blurred_backdrop(image, darken=0.42):
    back = cover(image[:, :, :3], W, H)
    back = cv2.GaussianBlur(back, (0, 0), 28)
    return (back.astype(np.float32) * darken).astype(np.uint8)


def still_canvas(path):
    """A picture laid out for the screen: large pictures fill it; small or tall ones sit as a print on a blurred backdrop.
    Returned 10% bigger than the screen, so the camera can move inside it."""
    image = load_rgba(path)[:, :, :3]
    h, w = image.shape[:2]
    big_w, big_h = int(W * 1.1), int(H * 1.1)
    if w >= 1150 and w / h >= 1.25:
        return cover(image, big_w, big_h), True
    canvas = cv2.resize(blurred_backdrop(image), (big_w, big_h))
    s = min(1240 * 1.1 / w, 620 * 1.1 / h, 1.75)
    fw, fh = int(w * s), int(h * s)
    fg = cv2.resize(image, (fw, fh), interpolation=cv2.INTER_CUBIC if s > 1 else cv2.INTER_AREA)
    pad = 12
    x = (big_w - fw) // 2
    y = int(big_h * 0.39 - fh / 2)
    shadow = np.zeros((big_h, big_w), np.float32)
    shadow[y - pad + 18:y + fh + pad + 18, x - pad + 6:x + fw + pad + 6] = 1
    shadow = cv2.GaussianBlur(shadow, (0, 0), 24)[:, :, None]
    canvas = (canvas.astype(np.float32) * (1 - 0.6 * shadow)).astype(np.uint8)
    canvas[y - pad:y + fh + pad, x - pad:x + fw + pad] = (236, 228, 214)
    canvas[y:y + fh, x:x + fw] = fg
    return canvas, False


def camera(canvas, t, dur, move="in", focus=(0.5, 0.5)):
    """Ken Burns: a slow zoom and drift inside the canvas, with sub-pixel smoothness."""
    ch, cw = canvas.shape[:2]
    p = ease(t / dur) * 0.85 + (t / dur) * 0.15
    base = W / cw
    z0, z1 = {"in": (1.0, 1.08), "out": (1.08, 1.0)}.get(move, (1.04, 1.04))
    z = z0 + (z1 - z0) * p
    s = base * z
    vw, vh = W / s, H / s
    fx, fy = focus
    cx, cy = cw * 0.5 + (fx - 0.5) * (cw - vw) * p, ch * 0.5 + (fy - 0.5) * (ch - vh) * p
    span_x, span_y = (cw - vw) / 2, (ch - vh) / 2
    if move == "left":
        cx = cw / 2 + span_x * (0.9 - 1.8 * p)
    elif move == "right":
        cx = cw / 2 - span_x * (0.9 - 1.8 * p)
    elif move == "up":
        cy = ch / 2 + span_y * (0.9 - 1.8 * p)
    m = np.float32([[s, 0, W / 2 - cx * s], [0, s, H / 2 - cy * s]])
    return cv2.warpAffine(canvas, m, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


def zoom_static(image, t, dur, z1=1.035):
    p = ease(t / dur)
    s = 1 + (z1 - 1) * p
    m = np.float32([[s, 0, W / 2 * (1 - s)], [0, s, H / 2 * (1 - s)]])
    return cv2.warpAffine(image, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


# ---------- clips ----------

def clip_frames(path, size):
    """Decoded frames of a clip at the film's rate, scaled square to `size`."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={FPS},scale={size}:{size}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    data = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = len(data) // (size * size * 3)
    return np.frombuffer(data, np.uint8)[: n * size * size * 3].reshape(n, size, size, 3)


def rounded_mask(size, radius):
    mask = np.zeros((size, size), np.uint8)
    cv2.rectangle(mask, (radius, 0), (size - radius, size), 255, -1)
    cv2.rectangle(mask, (0, radius), (size, size - radius), 255, -1)
    for cx, cy in ((radius, radius), (size - radius, radius), (radius, size - radius), (size - radius, size - radius)):
        cv2.circle(mask, (cx, cy), radius, 255, -1, cv2.LINE_AA)
    return (mask.astype(np.float32) / 255)[:, :, None]


def audio_of(path, start=0.0, length=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", str(path)]
    if length:
        cmd += ["-t", str(length)]
    cmd += ["-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    data = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(data, np.float32).reshape(-1, 2).copy()


# ---------- maps ----------

def arc_points(a, b, lift=0.22, n=90):
    (x0, y0), (x1, y1) = a, b
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    dx, dy = x1 - x0, y1 - y0
    dist = math.hypot(dx, dy)
    cx, cy = mx - dy / max(dist, 1) * dist * lift * (1 if dx >= 0 else -1), my - abs(dx) / max(dist, 1) * dist * lift
    ts = np.linspace(0, 1, n)
    xs = (1 - ts) ** 2 * x0 + 2 * (1 - ts) * ts * cx + ts ** 2 * x1
    ys = (1 - ts) ** 2 * y0 + 2 * (1 - ts) * ts * cy + ts ** 2 * y1
    return np.stack([xs, ys], 1)


GOLD = (112, 200, 246)  # BGR
CREAM = (224, 243, 255)


def draw_map(base, labels, beat, xy, t, dur):
    frame = base.copy()
    places = [pid for pid in beat.get("places", []) if pid in xy]
    shift = 4  # sub-pixel drawing
    k = 1 << shift
    # Routes draw themselves between 1.2 s and 4.2 s.
    for i, route in enumerate(beat.get("routes", [])):
        a, b = route[0], route[1]
        style = route[2] if len(route) > 2 else "solid"
        if a not in xy or b not in xy:
            continue
        pts = arc_points(xy[a], xy[b], lift=0.18 if beat["view"] == "world" else 0.25)
        p = ease((t - beat.get("route_start", 1.2) - i * beat.get("route_gap", 0.9)) / 2.6)
        if p <= 0:
            continue
        m = max(2, int(len(pts) * p))
        seg = (pts[:m] * k).astype(np.int32)
        if style == "story":  # a family story, not a record: dots
            for j in range(0, m, 3):
                cv2.circle(frame, (int(seg[j][0]), int(seg[j][1])), 4 * k, GOLD, -1, cv2.LINE_AA, shift)
        else:
            cv2.polylines(frame, [seg], False, (60, 120, 170), 9, cv2.LINE_AA, shift)
            cv2.polylines(frame, [seg], False, GOLD, 4, cv2.LINE_AA, shift)
        head = pts[m - 1]
        cv2.circle(frame, (int(head[0] * k), int(head[1] * k)), 7 * k, CREAM, -1, cv2.LINE_AA, shift)
    # Places light up one after another.
    for i, pid in enumerate(places):
        p = ease((t - 0.3 - i * beat.get("stagger", 0.12)) / 0.5)
        if p <= 0:
            continue
        x, y = xy[pid]
        r = (9 if beat["view"] != "world" else 6) * p
        if pid == beat.get("glow"):
            pulse = 0.5 + 0.5 * math.sin(t * 2.4)
            ring = int((18 + 14 * pulse) * k)
            overlay = frame.copy()
            cv2.circle(overlay, (int(x * k), int(y * k)), ring, GOLD, -1, cv2.LINE_AA, shift)
            frame = cv2.addWeighted(overlay, 0.25 * p, frame, 1 - 0.25 * p, 0)
            r *= 1.5
        cv2.circle(frame, (int(x * k), int(y * k)), int((r + 3) * k), (30, 40, 50), -1, cv2.LINE_AA, shift)
        cv2.circle(frame, (int(x * k), int(y * k)), int(r * k), GOLD if pid == beat.get("glow") else CREAM, -1, cv2.LINE_AA, shift)
    frame = labels.apply(frame, fade_in_out(t, dur, 0.8, 0.4, 0.8))
    # The camera drifts a little towards the place that matters.
    g = xy.get(beat.get("glow")) or (W / 2, H / 2)
    p = ease(t / dur)
    world = beat["view"] == "world"
    s = 1 + (0.025 if world else 0.07) * p
    tx = (W / 2 - g[0]) * (0.04 if world else 0.25) * p
    ty = (H / 2 - g[1]) * (0.04 if world else 0.25) * p
    m = np.float32([[s, 0, W / 2 * (1 - s) + tx], [0, s, H / 2 * (1 - s) + ty]])
    return cv2.warpAffine(frame, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


# ---------- beats ----------

def render_beat(ci, bi, beat, dur, voiced):
    """Yield the beat's frames; also return the sound events it adds: (offset seconds, samples, kind)."""
    key = f"{ci:02d}-{bi:02d}"
    t_frames = int(round(dur * FPS))
    events = []
    t = beat["t"]
    cap_path = GFX / f"{key}-cap.png"
    caption = Overlay(cap_path) if cap_path.exists() and not voiced else None
    frames = None
    if t == "still":
        canvas, full = still_canvas(ROOT / "assets/images" / beat["img"])
        move = beat.get("move") or ("in" if (bi % 2 == 0) else "out")
        focus = tuple(beat.get("focus", (0.5, 0.45)))

        def gen():
            for f in range(t_frames):
                tt = f / FPS
                frame = grade(camera(canvas, tt, dur, move if full else "in", focus))
                if caption:
                    caption.apply(frame, fade_in_out(tt, dur, 0.7, 0.45, 0.5))
                yield frame
        frames = gen()
    elif t in ("card", "record", "text", "title"):
        image = load_rgba(GFX / f"{key}-{t}.png")[:, :, :3]

        def gen():
            for f in range(t_frames):
                tt = f / FPS
                yield zoom_static(image, tt, dur, 1.03 if t != "text" else 1.02)
        frames = gen()
    elif t == "credits":
        roll = load_rgba(GFX / "credits.png")[:, :, :3]
        travel = max(0, roll.shape[0] - H)

        def gen():
            for f in range(t_frames):
                tt = f / FPS
                y = travel * ease(min(1, max(0, (tt - 1.5) / (dur - 4.0))))
                m = np.float32([[1, 0, 0], [0, 1, -y]])
                yield cv2.warpAffine(roll, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(5, 7, 11))
        frames = gen()
    elif t == "grid":
        image = load_rgba(GFX / f"{key}-grid.png")[:, :, :3]

        def gen():
            for f in range(t_frames):
                tt = f / FPS
                frame = zoom_static(image, tt, dur, 1.05)
                if caption:
                    caption.apply(frame, fade_in_out(tt, dur, 0.7, 0.45, 0.6))
                yield frame
        frames = gen()
    elif t == "map":
        base = load_rgba(GFX / f"{key}-map.png")[:, :, :3]
        labels = Overlay(GFX / f"{key}-labels.png")
        xy = {k: tuple(v) for k, v in MANIFEST["maps"][key].items()}

        def gen():
            for f in range(t_frames):
                tt = f / FPS
                frame = draw_map(base, labels, beat, xy, tt, dur)
                if caption:
                    caption.apply(frame, fade_in_out(tt, dur, 0.7, 0.45, 1.2))
                yield frame
        frames = gen()
    elif t == "clip":
        path = ROOT / "assets/films" / f"{beat['id']}.mp4"
        size = 920
        clip = clip_frames(path, size)
        first = cv2.resize(clip[0], (720, 720))
        back = blurred_backdrop(first, 0.30)
        # A warm darkening on the right, under the panel.
        ramp = np.clip((np.arange(W) - 900) / 600, 0, 1).astype(np.float32)[None, :, None]
        back = (back.astype(np.float32) * (1 - 0.45 * ramp)).astype(np.uint8)
        panel = Overlay(GFX / f"{key}-panel.png")
        mask = rounded_mask(size, 26)
        x0, y0 = 150, (H - size) // 2
        shadow = np.zeros((H, W), np.float32)
        shadow[y0 + 22:y0 + size + 22, x0 + 8:x0 + size + 8] = 1
        shadow = cv2.GaussianBlur(shadow, (0, 0), 30)[:, :, None]
        back = (back.astype(np.float32) * (1 - 0.55 * shadow)).astype(np.uint8)
        events.append((0.0, audio_of(path), "voice"))

        def gen():
            for f in range(t_frames):
                tt = f / FPS
                frame = back.copy()
                src = clip[min(f, len(clip) - 1)].astype(np.float32)
                region = frame[y0:y0 + size, x0:x0 + size].astype(np.float32)
                frame[y0:y0 + size, x0:x0 + size] = (region * (1 - mask) + src * mask).astype(np.uint8)
                panel.apply(frame, fade_in_out(tt, dur, 0.6, 0.4, 0.3))
                yield frame
        frames = gen()
    elif t == "split":
        a, b = beat["ids"]
        size = 700
        ca = clip_frames(ROOT / "assets/films" / f"{a}.mp4", size)
        cb = clip_frames(ROOT / "assets/films" / f"{b}.mp4", size)
        back = np.full((H, W, 3), (10, 14, 20), np.uint8)
        labels = Overlay(GFX / f"{key}-labels.png")
        mask = rounded_mask(size, 22)

        def gen():
            for f in range(t_frames):
                tt = f / FPS
                frame = back.copy()
                for clip, x in ((ca, 200), (cb, W - 200 - size)):
                    src = clip[min(f, len(clip) - 1)].astype(np.float32)
                    region = frame[30:30 + size, x:x + size].astype(np.float32)
                    frame[30:30 + size, x:x + size] = (region * (1 - mask) + src * mask).astype(np.uint8)
                labels.apply(frame, fade_in_out(tt, dur, 0.6, 0.4, 0.4))
                if caption:
                    caption.apply(frame, fade_in_out(tt, dur, 0.7, 0.45, 1.6))
                yield frame
        frames = gen()
    else:
        raise SystemExit(f"unknown beat type {t}")
    voice = voice_file(ci, bi)
    if voice:
        events.append((0.6, audio_of(voice), "narration"))
    return frames, events


# ---------- sound ----------

def box(x, k):
    """A moving average of k samples along the first axis (a cheap low-pass)."""
    k = max(1, int(k))
    c = np.cumsum(np.concatenate([np.zeros((1,) + x.shape[1:], x.dtype), x]), 0)
    y = (c[k:] - c[:-k]) / k
    pad = np.repeat(y[-1:], len(x) - len(y), 0)
    return np.concatenate([y, pad])


def ambience(kind, seconds, seed):
    n = int(seconds * SR)
    rng = np.random.default_rng(seed)
    if kind in ("sea", "harbour"):
        shore = audio_of(ROOT / "assets/audio/shore.mp3")
        fade = int(1.5 * SR)
        out = np.zeros((n + len(shore), 2), np.float32)
        ramp = np.linspace(0, 1, fade, dtype=np.float32)[:, None]
        piece = shore.copy()
        piece[:fade] *= ramp
        piece[-fade:] *= ramp[::-1]
        pos = 0
        while pos < n:
            out[pos:pos + len(piece)] += piece
            pos += len(piece) - fade
        return out[:n] * 0.32
    white = rng.standard_normal((n, 2)).astype(np.float32)
    if kind == "wind":
        sig = box(box(white, 160), 160)
        sig /= np.abs(sig).max() + 1e-9
        lfo = 0.55 + 0.45 * np.sin(np.linspace(0, seconds * 2 * math.pi / 9, n, dtype=np.float32))[:, None]
        return sig * lfo * 0.09
    if kind == "river":
        sig = white - box(white, 12)
        sig = box(sig, 3)
        sig /= np.abs(sig).max() + 1e-9
        lfo = 0.8 + 0.2 * np.sin(np.linspace(0, seconds * 2 * math.pi / 5, n, dtype=np.float32))[:, None]
        return sig * lfo * 0.035
    return np.zeros((n, 2), np.float32)


def envelope(n, events, attack=0.35, release=0.8):
    """1 where nothing speaks; lower under speech, with smooth edges (for the music and the ambience)."""
    env = np.ones((n, 1), np.float32)
    for start, samples, kind in events:
        if kind not in ("voice", "narration"):
            continue
        a = int(max(0, start - attack) * SR)
        b = int(min(n, (start + len(samples) / SR + release) * SR))
        env[a:b] = np.minimum(env[a:b], 0.32 if kind == "voice" else 0.42)
    return box(env, 0.4 * SR)


def mix_chapter(ci, chapter, length, events):
    n = int(length * SR) + SR
    music = np.zeros((n, 2), np.float32)
    spec = chapter.get("music")
    if spec and (MUSIC / spec["file"]).exists():
        piece = audio_of(MUSIC / spec["file"], spec.get("start", 0), length + 1)
        gain = 10 ** (spec.get("gain", -16) / 20)
        piece = piece[:n] * gain * 2.2
        music[: len(piece)] = piece
        fade_in, fade_out = int(1.5 * SR), int(2.5 * SR)
        music[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
        end = int(length * SR)
        music[end - fade_out:end] *= np.linspace(1, 0, fade_out)[:, None]
        music[end:] = 0
    amb = ambience(chapter.get("ambience", ""), n / SR, ci)[:n]
    amb[: int(1 * SR)] *= np.linspace(0, 1, int(1 * SR))[:, None]
    env = envelope(n, events)
    out = music * env + amb * (0.55 + 0.45 * env)
    for start, samples, kind in events:
        a = int(start * SR)
        b = min(n, a + len(samples))
        s = samples[: b - a].copy()
        peak = np.abs(s).max() + 1e-9
        s *= (0.72 / peak) if kind == "voice" else (0.8 / peak)
        edge = min(int(0.04 * SR), len(s) // 4)
        if edge:
            s[:edge] *= np.linspace(0, 1, edge)[:, None]
            s[-edge:] *= np.linspace(1, 0, edge)[:, None]
        out[a:b] += s
    out = np.tanh(out * 1.1) * 0.95
    return out[: int(length * SR)]


# ---------- a chapter ----------

def render_chapter(ci):
    chapter = SCRIPT["chapters"][ci]
    OUT.mkdir(parents=True, exist_ok=True)
    video_path = OUT / f"{ci:02d}-{chapter['id']}.video.mp4"
    beats = chapter["beats"]
    durs = [beat_duration(ci, bi, beat) for bi, beat in enumerate(beats)]
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(video_path)], stdin=subprocess.PIPE)
    events = []
    cues = []
    tail = []  # the previous beat's last frames, blended into this beat's first
    clock = 0

    def write(frame):
        nonlocal clock
        enc.stdin.write(frame.tobytes())
        clock += 1

    for bi, beat in enumerate(beats):
        voiced = voice_file(ci, bi) is not None
        frames, beat_events = render_beat(ci, bi, beat, durs[bi], voiced)
        total = int(round(durs[bi] * FPS))
        last_beat = bi == len(beats) - 1
        start = clock / FPS
        events += [(start + off, samples, kind) for off, samples, kind in beat_events]
        text = beat.get("say") if beat["t"] == "clip" else beat.get("text")
        if beat["t"] == "record" and not beat.get("text"):
            text = "; ".join(beat["lines"])
        if text:
            cues.append((start + (0.3 if beat["t"] == "clip" else 0.5), start + durs[bi] - 0.3, (f"{beat['name']}: " if beat["t"] == "clip" else "") + text))
        new_tail = []
        for n, frame in enumerate(frames):
            if bi == 0 and n < XF:
                frame = (frame.astype(np.float32) * ease((n + 1) / XF)).astype(np.uint8)
            if last_beat and n >= total - XF:
                frame = (frame.astype(np.float32) * ease((total - n) / XF)).astype(np.uint8)
            if n < len(tail):
                w = ease((n + 1) / (len(tail) + 1))
                frame = cv2.addWeighted(frame, w, tail[n], 1 - w, 0)
            if not last_beat and n >= total - XF:
                new_tail.append(frame)
            else:
                write(frame)
        tail = new_tail
    enc.stdin.close()
    enc.wait()
    length = clock / FPS
    audio = mix_chapter(ci, chapter, length, events)
    wav = OUT / f"{ci:02d}-{chapter['id']}.wav"
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(wav)], input=pcm.tobytes(), check=True)
    final = OUT / f"{ci:02d}-{chapter['id']}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video_path), "-i", str(wav), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-af", f"afade=t=out:st={max(0, length - 0.8):.3f}:d=0.8", "-shortest", str(final)], check=True)
    (OUT / f"{ci:02d}-{chapter['id']}.cues.json").write_text(json.dumps({"length": length, "cues": cues}, indent=1))
    video_path.unlink()
    return chapter["id"], length


def vtt_time(t):
    h, rem = divmod(max(0.0, t), 3600)
    m, sec = divmod(rem, 60)
    return f"{int(h):02d}:{int(m):02d}:{sec:06.3f}"


def publish():
    """Web copies of the chapters (720p), their subtitles, a poster and data/film.json; and the whole film in one file."""
    target = ROOT / "assets/film"
    target.mkdir(parents=True, exist_ok=True)
    chapters = []
    parts = []
    for ci, chapter in enumerate(SCRIPT["chapters"]):
        src = OUT / f"{ci:02d}-{chapter['id']}.mp4"
        if not src.exists():
            raise SystemExit(f"render {chapter['id']} first")
        parts.append(src)
        name = f"{ci:02d}-{chapter['id']}"
        web = target / f"{name}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", "scale=1280:720:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "24",
                        "-profile:v", "high", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "128k",
                        "-movflags", "+faststart", str(web)], check=True)
        cues = json.loads((OUT / f"{name}.cues.json").read_text())
        lines = ["WEBVTT", ""]
        for i, (a, b, text) in enumerate(cues["cues"], 1):
            lines += [str(i), f"{vtt_time(a)} --> {vtt_time(b)}", text, ""]
        (target / f"{name}.vtt").write_text("\n".join(lines))
        chapters.append({
            "title": chapter["title"], "years": chapter.get("years", ""), "place": chapter.get("place", ""),
            "file": f"assets/film/{name}.mp4", "subtitles": f"assets/film/{name}.vtt", "duration": round(media_duration(web), 2),
        })
        print("web copy", web.name, f"{web.stat().st_size / 1e6:.1f} MB", flush=True)
    # The poster: the title card.
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "31", "-i", str(OUT / f"00-{SCRIPT['chapters'][0]['id']}.mp4"), "-frames:v", "1",
                    "-vf", "scale=1280:720", "-q:v", "3", str(target / "poster.jpg")], check=True)
    # The whole film in one file, for keeping: in film/build, not the website.
    listing = BUILD / "parts.txt"
    listing.write_text("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(BUILD / "where-you-come-from-1080p.mp4")], check=True)
    film = {
        "title": SCRIPT["title"],
        "lede": "Fifteen minutes, from the oldest names in a Kentish parish to Elodie in Mandurah: the oyster town, the labourers of the downs, the fishermen of Teignmouth, the Glenns of the Salmon River, the Welsh border, and the journeys that brought them together.",
        "poster": "assets/film/poster.jpg",
        "chapters": chapters,
        "about": [
            "Made in December 2026 from the family file kept for Elodie and the research behind it. Every line keeps the file's certainty: where the film says probably, or the family says, so does the record.",
            "The people who speak are short clips made with an AI video model, as everywhere on this site: those from a family photo began from a photograph, with words the family gave; the rest are imagined from the record and are not likenesses. None of the voices are their own.",
            "The pictures are archive photographs, prints and paintings of the places, not of the family; each is credited at the end of the film and under Picture credits. The maps are drawn from Natural Earth. The music is Chopin, recorded by Musopen and released into the public domain. The sea is a recording by Ganesh Mohan T (CC BY-SA 4.0).",
            "The words are on the screen. A narrated version needs a voice: film/README.md says how to add one.",
        ],
        "credits": [
            "Script and edit: made with Claude (Anthropic) from the family file, December 2026",
            "Clips: Google Gemini Omni Flash, from family photos and from the record",
            "Music: Frédéric Chopin, Nocturnes, Preludes and Mazurkas, recorded by Musopen (CC0)",
            "Sea: 'Sea waves', Ganesh Mohan T, Wikimedia Commons (CC BY-SA 4.0)",
            "Maps: Natural Earth (public domain), via world-atlas; lakes © OpenStreetMap contributors (ODbL)",
            "Type: Fraunces, Source Serif 4, Libre Franklin (SIL Open Font License)",
            "Pictures: listed at the end of the film and on the Picture credits page",
        ],
    }
    (ROOT / "data/film.json").write_text(json.dumps(film, indent=2, ensure_ascii=False) + "\n")
    print("wrote data/film.json")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--plan", action="store_true")
    parser.add_argument("--only", default="")
    parser.add_argument("--jobs", type=int, default=3)
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    if args.publish:
        return publish()
    total, rows = plan()
    for cid, length, durs in rows:
        print(f"{cid:16s} {length / 60:5.2f} min  {len(durs)} beats")
    print(f"{'total':16s} {total / 60:5.2f} min")
    if args.plan:
        return
    wanted = [i for i, c in enumerate(SCRIPT["chapters"]) if not args.only or c["id"] in args.only.split(",")]
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        for cid, length in pool.map(render_chapter, wanted):
            print(f"rendered {cid}: {length:.1f} s", flush=True)


if __name__ == "__main__":
    main()

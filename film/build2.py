#!/usr/bin/env python3
"""Build version 2 of "Where you come from" from film/script-v2.json (see film/PLAN.md).

    node film/graphics.mjs --script script-v2.json   the stills and overlays (film/build/gfx2/)
    python3 film/build2.py --plan                     each chapter's length, from the voice files
    python3 film/build2.py [--only a,b] [--jobs 3]    film/build/chapters2/*.mp4 (1920 x 1080, 24 fps)
    python3 film/build2.py --publish                  assets/film/, data/film.json, the whole film in one file

Material it uses, all made by film/gen.mjs and film/voice.mjs:
  film/build/voice/<ch>-<beat>.wav (and -after.wav)    the narrator; without one, the words are shown
  film/build/motion/<shot>.mp4                          motion shots; without one, a dark card and a warning
  film/build/illustrations/<shot>.(png|jpg)             illustrations
  film/build/music/<cue>.mp3                            the music; else the chapter's Chopin fallback
The family's clips are assets/films/<id>.mp4, as on the site.
"""
import argparse
import json
import math
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import (W, H, FPS, SR, XF, ROOT, BUILD, Overlay, ambience, audio_of, blurred_backdrop, box, camera,  # noqa: E402
                   clip_frames, draw_map, ease, fade_in_out, grade, load_rgba, media_duration, rounded_mask,
                   still_canvas, vtt_time, zoom_static)

HERE = Path(__file__).resolve().parent
GFX = BUILD / "gfx2"
VOICE = BUILD / "voice"
MOTION = BUILD / "motion"
ILLUS = BUILD / "illustrations"
MUSIC = BUILD / "music"
OUT = BUILD / "chapters2"
SCRIPT = json.loads((HERE / "script-v2.json").read_text())
MANIFEST = json.loads((GFX / "manifest.json").read_text()) if (GFX / "manifest.json").exists() else {"maps": {}}
LEAD, TAIL = 0.4, 0.6          # seconds before the voice starts in a beat, and after it ends
CHORUS_EACH = 2.0              # seconds of each roll-call clip
NARRATION_TEMPO = 1.0           # >1 faster, <1 slower (atempo keeps the pitch)


# ---------- material ----------

def voice(ci, bi, after=False):
    path = VOICE / f"{ci:02d}-{bi:02d}{'-after' if after else ''}.wav"
    return path if path.exists() else None


def voice_len(path):
    return media_duration(path) / NARRATION_TEMPO if path else 0.0


def motion_file(shot):
    path = MOTION / f"{shot}.mp4"
    return path if path.exists() else None


def illus_file(shot):
    for ext in ("png", "jpg"):
        path = ILLUS / f"{shot}.{ext}"
        if path.exists():
            return path
    return None


def speech_bounds(path):
    """Where speech starts and ends in a clip, from ffmpeg's silence detection."""
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", str(path), "-af", "silencedetect=noise=-32dB:d=0.25", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    total = media_duration(path)
    starts = [float(x.split("silence_start: ")[1].split()[0]) for x in out.splitlines() if "silence_start" in x]
    ends = [float(x.split("silence_end: ")[1].split()[0]) for x in out.splitlines() if "silence_end" in x]
    onset = ends[0] if starts and starts[0] < 0.05 and ends else 0.0
    # The last silence that runs to the end of the clip marks the end of speech.
    finish = total
    if starts and (len(ends) < len(starts) or (ends and ends[-1] > total - 0.1)):
        finish = starts[-1]
    return max(0.0, onset), min(total, max(finish, onset + 1.0))


def clip_len(id_):
    path = ROOT / "assets/films" / f"{id_}.mp4"
    _, end = speech_bounds(path)
    return max(4.0, min(media_duration(path), end + 0.6))


def words(text):
    return len((text or "").replace("[pause]", "").split())


def read_time(text, lo=5.5, hi=13.0):
    return max(lo, min(hi, words(text) / 2.75 + 2.0))


# ---------- timing ----------

def beat_duration(ci, bi, beat):
    t = beat["t"]
    hold = beat.get("hold", 0)
    v = voice(ci, bi)
    spoken = LEAD + voice_len(v) + TAIL + hold if v else 0.0
    shown = read_time(beat.get("vo")) + hold if beat.get("vo") and not v else 0.0
    if t == "clip":
        after = voice(ci, bi, True)
        extra = (0.3 + voice_len(after) + TAIL) if after else (read_time(beat.get("vo_after"), 4, 9) if beat.get("vo_after") else 0)
        return clip_len(beat["id"]) + extra + hold
    if t == "split":
        if beat.get("silent"):  # two clips side by side, muted, under a line of narration
            return max(6.0, spoken)
        return sum(clip_len(i) for i in beat["ids"]) + 0.8
    if t == "chorus":
        return len(beat["ids"]) * CHORUS_EACH + 1.4
    if t == "card":
        return 4.5
    if t in ("text", "title", "silence", "credits"):
        return max(beat.get("dur", 5), spoken)
    if t == "motion":
        return max(8.0 if not beat.get("vo") else 6.0, spoken, shown, 8.0 if hold else 0)
    if t in ("record", "notice"):
        base = 3.0 + sum(words(line) for line in beat["lines"]) / 5.0 + min(hold, 2)
        return max(base if not beat.get("vo") else 0, spoken, shown, 5.0)
    if t == "map":
        return max(7.0, spoken, shown, 5.0 + hold)
    if t == "grid":
        return max(7.0, spoken, shown)
    return max(5.5, spoken, shown, hold + 4.0)  # still, illustration


def plan():
    rows, total = [], 0.0
    for ci, chapter in enumerate(SCRIPT["chapters"]):
        durs = [beat_duration(ci, bi, beat) for bi, beat in enumerate(chapter["beats"])]
        length = sum(durs) - XF / FPS * (len(durs) - 1)
        rows.append((chapter["id"], length, durs))
        total += length
    return total, rows


# ---------- pictures ----------

def card_frame(text_png):
    return load_rgba(text_png)[:, :, :3]


def motion_frames(path, total_frames):
    """The motion shot at 1920 x 1080, slowed (frame blending) to fill up to 1.5 times its length,
    then held on its last frame with a slow push, so a long line of narration has a picture under it."""
    src = cv2.VideoCapture(str(path))
    frames = []
    while True:
        ok, frame = src.read()
        if not ok:
            break
        if frame.shape[1] != W:
            frame = cv2.resize(frame, (W, H), interpolation=cv2.INTER_CUBIC)
        frames.append(frame)
    src.release()
    n = len(frames)
    if not n:
        return None
    stretch = min(1.5, max(1.0, total_frames / n))
    played = int(n * stretch)
    for f in range(total_frames):
        if f < played:
            pos = f / stretch
            i = int(pos)
            a = pos - i
            frame = frames[min(i, n - 1)] if a < 0.02 or i + 1 >= n else cv2.addWeighted(frames[i], 1 - a, frames[i + 1], a, 0)
            yield frame
        else:
            # Hold the last frame, pushing in slowly.
            p = (f - played) / max(1, total_frames - played)
            s = 1 + 0.06 * ease(p)
            m = np.float32([[s, 0, W / 2 * (1 - s)], [0, s, H / 2 * (1 - s)]])
            yield cv2.warpAffine(frames[-1], m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def dark_card(message):
    frame = np.full((H, W, 3), (14, 10, 8), np.uint8)
    cv2.putText(frame, message, (120, H // 2), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (90, 110, 130), 2, cv2.LINE_AA)
    return frame


# ---------- beats ----------

def render_beat(ci, bi, beat, dur, last):
    key = f"{ci:02d}-{bi:02d}"
    n_frames = int(round(dur * FPS))
    t = beat["t"]
    events = []
    v = voice(ci, bi)
    if v:
        events.append((LEAD, tempo(audio_of(v)), "narration"))
    cap = GFX / f"{key}-cap.png"
    caption = Overlay(cap) if cap.exists() and not v and beat.get("vo") else None
    credit = Overlay(GFX / f"{key}-credit.png") if (GFX / f"{key}-credit.png").exists() and v else None
    pill = Overlay(GFX / f"{key}-pill.png") if (GFX / f"{key}-pill.png").exists() else None

    def with_overlays(frame, tt, delay=0.5):
        if caption:
            caption.apply(frame, fade_in_out(tt, dur, 0.7, 0.45, delay))
        if credit:
            credit.apply(frame, fade_in_out(tt, dur, 0.8, 0.5, 1.0))
        if pill:
            pill.apply(frame, fade_in_out(tt, dur, 0.6, 0.4, 0.4))
        return frame

    if t in ("still", "illustration"):
        path = ROOT / "assets/images" / beat["img"] if t == "still" else illus_file(beat["shot"])
        if path is None:
            print(f"  missing illustration {beat['shot']}", flush=True)
            frames = (dark_card(f"illustration {beat['shot']} missing") for _ in range(n_frames))
        else:
            canvas, full = still_canvas(path)
            move = beat.get("move") or ("in" if bi % 2 == 0 else "out")
            over = Overlay(GFX / f"{key}-recordover.png") if (GFX / f"{key}-recordover.png").exists() else None
            # `then`: a second picture dissolves in when the narrator reaches `at` (a share of the spoken line).
            then = beat.get("then") if t == "still" else None
            if then:
                canvas2, full2 = still_canvas(ROOT / "assets/images" / then["img"])
                move2 = then.get("move") or ("out" if move == "in" else "in")
                switch = LEAD + then["at"] * voice_len(v) if v else dur * then["at"]
                credit2 = Overlay(GFX / f"{key}-credit2.png") if v and (GFX / f"{key}-credit2.png").exists() else None

            def gen():
                for f in range(n_frames):
                    tt = f / FPS
                    if not then:
                        frame = with_overlays(grade(camera(canvas, tt, dur, move if full else "in", tuple(beat.get("focus", (0.5, 0.45))))), tt)
                    else:
                        w = min(1.0, max(0.0, (tt - switch) / 1.2))
                        a = grade(camera(canvas, min(tt, switch + 1.2), switch + 1.2, move if full else "in", tuple(beat.get("focus", (0.5, 0.45))))) if w < 1 else None
                        b = grade(camera(canvas2, max(0.0, tt - switch), dur - switch, move2 if full2 else "in", tuple(then.get("focus", (0.5, 0.45))))) if w > 0 else None
                        frame = a if b is None else b if a is None else cv2.addWeighted(b, ease(w), a, 1 - ease(w), 0)
                        if caption:
                            caption.apply(frame, fade_in_out(tt, dur, 0.7, 0.45, 0.5))
                        if credit:
                            credit.apply(frame, fade_in_out(tt, switch + 0.6, 0.8, 0.5, 1.0))
                        if credit2:
                            credit2.apply(frame, fade_in_out(tt - switch, dur - switch, 0.8, 0.5, 0.6))
                        if pill:
                            pill.apply(frame, fade_in_out(tt, dur, 0.6, 0.4, 0.4))
                    if over:
                        over.apply(frame, fade_in_out(tt, dur, 0.9, 0.5, dur * 0.35))
                    yield frame
            frames = gen()
    elif t == "motion":
        path = motion_file(beat["shot"])
        if path is None:
            print(f"  missing motion {beat['shot']}", flush=True)
            frames = (dark_card(f"motion {beat['shot']} missing") for _ in range(n_frames))
        else:
            src = motion_frames(path, n_frames)

            def gen():
                for f, frame in enumerate(src):
                    yield with_overlays(grade(frame), f / FPS)
            frames = gen()
    elif t == "record" and beat.get("then") and motion_file(beat["then"]):
        # The card first; part way through the narration it dissolves into a motion shot.
        image = card_frame(GFX / f"{key}-record.png")
        switch = int(n_frames * beat.get("at", 0.45))
        fade = int(1.2 * FPS)
        after = motion_frames(motion_file(beat["then"]), n_frames - switch + fade)

        def gen():
            for f in range(n_frames):
                tt = f / FPS
                card = zoom_static(image, tt, dur, 1.03)
                if f < switch - fade:
                    yield card
                    continue
                moving = grade(next(after))
                w = ease(min(1.0, (f - (switch - fade)) / fade))
                frame = cv2.addWeighted(moving, w, card, 1 - w, 0)
                if pill:
                    pill.apply(frame, w)
                yield frame
        frames = gen()
    elif t in ("card", "record", "text", "title", "notice"):
        name = {"card": "card", "record": "record", "text": "text", "title": "title", "notice": "notice"}[t]
        image = card_frame(GFX / f"{key}-{name}.png")
        frames = (zoom_static(image, f / FPS, dur, 1.03 if t != "text" else 1.02) for f in range(n_frames))
    elif t == "silence":
        base = last if last is not None else np.zeros((H, W, 3), np.uint8)
        frames = (zoom_static(base, f / FPS, dur, 1.015) for f in range(n_frames))
    elif t == "grid":
        image = card_frame(GFX / f"{key}-grid.png")
        frames = (with_overlays(zoom_static(image, f / FPS, dur, 1.05), f / FPS, 0.6) for f in range(n_frames))
    elif t == "map":
        base = load_rgba(GFX / f"{key}-map.png")[:, :, :3]
        labels = Overlay(GFX / f"{key}-labels.png")
        xy = {k: tuple(p) for k, p in MANIFEST["maps"][key].items()}
        # The places light up across the first half of the narration, in the order the script names them;
        # the routes follow, one after another, so a long line has something moving under it.
        places = [p for p in beat.get("places", []) if p in xy]
        timed = dict(beat, stagger=max(0.12, dur * 0.45 / max(1, len(places))),
                     route_start=min(dur * 0.35, 1.2 + dur * 0.25), route_gap=max(0.9, dur * 0.4 / max(1, len(beat.get("routes", [])))))
        frames = (with_overlays(draw_map(base, labels, timed, xy, f / FPS, dur), f / FPS, 1.2) for f in range(n_frames))
    elif t == "clip":
        frames, clip_events = clip_beat(ci, bi, beat, key, dur, n_frames)
        events += clip_events
    elif t == "split":
        frames, clip_events = split_beat(beat, key, dur, n_frames)
        events += clip_events
    elif t == "chorus":
        frames, clip_events = chorus_beat(beat, key, dur, n_frames)
        events += clip_events
    elif t == "credits":
        roll = load_rgba(GFX / "credits.png")[:, :, :3]
        travel = max(0, roll.shape[0] - H)

        def gen():
            for f in range(n_frames):
                tt = f / FPS
                y = travel * min(1, max(0, (tt - 2.0) / (dur - 5.0)))
                m = np.float32([[1, 0, 0], [0, 1, -y]])
                yield cv2.warpAffine(roll, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(5, 7, 11))
        frames = gen()
    else:
        raise SystemExit(f"unknown beat type {t}")
    return frames, events


def tempo(samples):
    if abs(NARRATION_TEMPO - 1.0) < 0.01:
        return samples
    raw = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
    out = subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", f"atempo={NARRATION_TEMPO}",
                          "-f", "f32le", "-ar", str(SR), "-ac", "2", "-"], input=raw, capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).reshape(-1, 2).copy()


def framed(back, src, mask, x0, y0, size, dim=1.0):
    region = back[y0:y0 + size, x0:x0 + size].astype(np.float32)
    s = src.astype(np.float32) * dim
    back[y0:y0 + size, x0:x0 + size] = (region * (1 - mask) + s * mask).astype(np.uint8)
    return back


def clip_beat(ci, bi, beat, key, dur, n_frames):
    path = ROOT / "assets/films" / f"{beat['id']}.mp4"
    size = 920
    clip = clip_frames(path, size)
    length = clip_len(beat["id"])
    first = cv2.resize(clip[0], (720, 720))
    back = blurred_backdrop(first, 0.30)
    ramp = np.clip((np.arange(W) - 900) / 600, 0, 1).astype(np.float32)[None, :, None]
    back = (back.astype(np.float32) * (1 - 0.45 * ramp)).astype(np.uint8)
    panel = Overlay(GFX / f"{key}-panel.png")
    mask = rounded_mask(size, 26)
    x0, y0 = 150, (H - size) // 2
    shadow = np.zeros((H, W), np.float32)
    shadow[y0 + 22:y0 + size + 22, x0 + 8:x0 + size + 8] = 1
    back = (back.astype(np.float32) * (1 - 0.55 * cv2.GaussianBlur(shadow, (0, 0), 30)[:, :, None])).astype(np.uint8)
    audio = audio_of(path)[: int(length * SR)]
    events = [(0.0, audio, "voice")]
    after = voice(ci, bi, True)
    if after:
        events.append((length + 0.3, tempo(audio_of(after)), "narration"))
    play = int(length * FPS)

    def gen():
        for f in range(n_frames):
            tt = f / FPS
            frame = back.copy()
            src = clip[min(f, play - 1, len(clip) - 1)]
            frame = framed(frame, src, mask, x0, y0, size)
            if f >= play:  # a slow push on the held frame while the narrator speaks after it
                p = (f - play) / max(1, n_frames - play)
                s = 1 + 0.03 * ease(p)
                frame = cv2.warpAffine(frame, np.float32([[s, 0, W / 2 * (1 - s)], [0, s, H / 2 * (1 - s)]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            panel.apply(frame, fade_in_out(tt, dur, 0.6, 0.4, 0.3))
            yield frame
    return gen(), events


SPLIT_Y = 120  # the pair sits in the middle of the frame, names under them (graphics.mjs puts them at 832)


def split_beat(beat, key, dur, n_frames):
    a, b = beat["ids"]
    size = 700
    clips = [clip_frames(ROOT / "assets/films" / f"{i}.mp4", size) for i in (a, b)]
    lens = [clip_len(i) for i in (a, b)]
    back = np.full((H, W, 3), (10, 14, 20), np.uint8)
    labels = Overlay(GFX / f"{key}-labels.png")
    mask = rounded_mask(size, 22)
    xs = (200, W - 200 - size)
    if beat.get("silent"):
        # Both play at once, muted, at full light, while the narrator speaks over them.
        def quiet():
            for f in range(n_frames):
                frame = back.copy()
                for clip, x in zip(clips, xs):
                    frame = framed(frame, clip[min(f, len(clip) - 1)], mask, x, SPLIT_Y, size, 1.0)
                labels.apply(frame, fade_in_out(f / FPS, dur, 0.6, 0.4, 0.4))
                yield frame
        return quiet(), []
    events = [(0.2, audio_of(ROOT / "assets/films" / f"{a}.mp4")[: int(lens[0] * SR)], "voice"),
              (0.2 + lens[0] + 0.3, audio_of(ROOT / "assets/films" / f"{b}.mp4")[: int(lens[1] * SR)], "voice")]
    switch = int((0.2 + lens[0] + 0.3) * FPS)

    def gen():
        for f in range(n_frames):
            tt = f / FPS
            frame = back.copy()
            # The one speaking plays at full light; the other waits, dimmed.
            fa = min(max(0, f - int(0.2 * FPS)), len(clips[0]) - 1) if f < switch else min(int(lens[0] * FPS), len(clips[0]) - 1)
            fb = 0 if f < switch else min(f - switch, len(clips[1]) - 1)
            frame = framed(frame, clips[0][fa], mask, xs[0], SPLIT_Y, size, 1.0 if f < switch else 0.55)
            frame = framed(frame, clips[1][fb], mask, xs[1], SPLIT_Y, size, 0.55 if f < switch else 1.0)
            labels.apply(frame, fade_in_out(tt, dur, 0.6, 0.4, 0.4))
            yield frame
    return gen(), events


def chorus_beat(beat, key, dur, n_frames):
    ids = beat["ids"]
    size, gap_x, gap_y, cols = 300, 46, 96, 5
    left = (W - (cols * size + (cols - 1) * gap_x)) // 2
    top = 120
    labels = Overlay(GFX / f"{key}-labels.png")
    mask = rounded_mask(size, 20)
    parts = []
    events = []
    for i, id_ in enumerate(ids):
        path = ROOT / "assets/films" / f"{id_}.mp4"
        onset, _ = speech_bounds(path)
        frames = clip_frames(path, size)
        start = max(0, int((onset - 0.1) * FPS))
        parts.append((frames, start))
        audio = audio_of(path)
        a = int(max(0, onset - 0.1) * SR)
        seg = audio[a:a + int(CHORUS_EACH * SR)].copy()
        fade = int(0.12 * SR)
        seg[-fade:] *= np.linspace(1, 0, fade)[:, None]
        events.append((0.6 + i * CHORUS_EACH, seg, "voice"))
    back = np.full((H, W, 3), (10, 12, 16), np.uint8)

    def gen():
        for f in range(n_frames):
            tt = f / FPS
            frame = back.copy()
            speaking = int((tt - 0.6) // CHORUS_EACH) if tt >= 0.6 else -1
            for i, (frames, start) in enumerate(parts):
                x = left + (i % cols) * (size + gap_x)
                y = top + (i // cols) * (size + gap_y)
                if i < speaking:
                    src, dim = frames[min(start + int(CHORUS_EACH * FPS), len(frames) - 1)], 0.8
                elif i == speaking:
                    src, dim = frames[min(start + int((tt - 0.6 - i * CHORUS_EACH) * FPS), len(frames) - 1)], 1.0
                else:
                    src, dim = frames[start], 0.28
                frame = framed(frame, src, mask, x, y, size, dim)
            labels.apply(frame, fade_in_out(tt, dur, 0.6, 0.4, 0.3))
            yield frame
    return gen(), events


# ---------- sound ----------

def music_for(chapter, length):
    m = chapter.get("music") or {}
    path = None
    for candidate in (MUSIC / f"{m.get('cue')}.mp3", MUSIC / f"{m.get('cue')}.wav", MUSIC / str(m.get("fallback"))):
        if m and candidate.exists():
            path = candidate
            break
    n = int(length * SR) + SR
    if not path:
        return np.zeros((n, 2), np.float32), "none"
    piece = audio_of(path)
    # Loop with a three-second crossfade if the cue is shorter than the chapter.
    fade = 3 * SR
    while len(piece) < n:
        ramp = np.linspace(0, 1, fade, dtype=np.float32)[:, None]
        tail = piece[-fade:] * (1 - ramp) + piece[:fade] * ramp
        piece = np.concatenate([piece[:-fade], tail, piece[fade:]])
    piece = piece[:n]
    rms = np.sqrt(np.mean(piece[: min(len(piece), 60 * SR)] ** 2)) + 1e-9
    piece = piece * (0.08 / rms) * 10 ** ((m.get("gain", -16) + 16) / 20)
    return piece.astype(np.float32), path.name


def pool_sound(seconds):
    n = int(seconds * SR)
    shore = audio_of(ROOT / "assets/audio/shore.mp3")
    reps = int(math.ceil(n / len(shore))) + 1
    water = box(np.tile(shore, (reps, 1))[:n], 30) * 0.5
    rng = np.random.default_rng(7)
    clicks = np.zeros((n, 2), np.float32)
    t = 0.8
    while t < seconds:
        i = int(t * SR)
        burst = rng.standard_normal(int(0.03 * SR)).astype(np.float32) * np.exp(-np.linspace(0, 6, int(0.03 * SR)))
        clicks[i:i + len(burst)] += (box(burst[:, None], 4) * 0.25)[: max(0, n - i)]
        t += rng.uniform(1.8, 3.0)
    beep = np.zeros((n, 2), np.float32)
    b0 = int(2.6 * SR)
    tt = np.arange(int(0.32 * SR)) / SR
    tone = (np.sin(2 * math.pi * 1000 * tt) * 0.22 * np.minimum(1, np.minimum(tt / 0.01, (0.32 - tt) / 0.02))).astype(np.float32)
    beep[b0:b0 + len(tone)] = tone[:, None]
    return water + clicks + beep


def envelope(n, events, music_off_at=None):
    env = np.ones((n, 1), np.float32)
    for start, samples, kind in events:
        a = int(max(0, start - 0.35) * SR)
        b = int(min(n, (start + len(samples) / SR + 0.8) * SR))
        env[a:b] = np.minimum(env[a:b], 0.30 if kind == "voice" else 0.36)
    env = box(env, 0.4 * SR)
    if music_off_at is not None:
        a = int(max(0, music_off_at - 1.5) * SR)
        b = int(music_off_at * SR)
        env[a:b] *= np.linspace(1, 0, max(1, b - a), dtype=np.float32)[:, None]
        env[b:] = 0
    return env


def mix(ci, chapter, length, events, music_off_at):
    n = int(length * SR) + SR
    music, used = music_for(chapter, length)
    fade_in, fade_out = int(1.5 * SR), int(2.5 * SR)
    music[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
    end = int(length * SR)
    music[end - fade_out:end] *= np.linspace(1, 0, fade_out)[:, None]
    music[end:] = 0
    kind = chapter.get("ambience", "")
    if kind == "pool-then-sea":
        pool = pool_sound(n / SR)
        sea = ambience("sea", n / SR, ci)[:n]
        x = np.clip((np.arange(n) / SR - 6.0) / 6.0, 0, 1).astype(np.float32)[:, None]
        amb = pool * (1 - x) + sea * x
    else:
        amb = ambience(kind, n / SR, ci)[:n]
    amb[: SR] *= np.linspace(0, 1, SR)[:, None]
    env = envelope(n, events, music_off_at)
    out = music * env + amb * (0.6 + 0.4 * env)
    for start, samples, k in events:
        a = int(start * SR)
        b = min(n, a + len(samples))
        s = samples[: b - a].copy()
        peak = np.abs(s).max() + 1e-9
        s *= (0.70 / peak) if k == "voice" else (0.85 / peak)
        edge = min(int(0.03 * SR), len(s) // 4)
        if edge:
            s[:edge] *= np.linspace(0, 1, edge)[:, None]
            s[-edge:] *= np.linspace(1, 0, edge)[:, None]
        out[a:b] += s
    return (np.tanh(out * 1.05) * 0.95)[: int(length * SR)], used


# ---------- a chapter ----------

def render_chapter(ci):
    chapter = SCRIPT["chapters"][ci]
    OUT.mkdir(parents=True, exist_ok=True)
    name = f"{ci:02d}-{chapter['id']}"
    video_path = OUT / f"{name}.video.mp4"
    beats = chapter["beats"]
    durs = [beat_duration(ci, bi, beat) for bi, beat in enumerate(beats)]
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(video_path)],
                           stdin=subprocess.PIPE)
    events, cues, tail, clock = [], [], [], 0
    last = None
    music_off_at = None

    def write(frame):
        nonlocal clock, last
        enc.stdin.write(frame.tobytes())
        clock += 1
        last = frame

    for bi, beat in enumerate(beats):
        start = clock / FPS
        if beat.get("music") == "out" and music_off_at is None:
            music_off_at = start
        frames, beat_events = render_beat(ci, bi, beat, durs[bi], last)
        events += [(start + off, samples, kind) for off, samples, kind in beat_events]
        if beat.get("vo"):
            v = voice(ci, bi)
            cues.append((start + LEAD, start + LEAD + (voice_len(v) if v else durs[bi] - 1), beat["vo"].replace("[pause]", "").replace("  ", " ")))
        if beat["t"] == "clip":
            say = beat.get("line") if beat.get("make") else None
            cues.append((start + 0.2, start + clip_len(beat["id"]), f"{beat['name']}{': ' + say if say else ''}"))
            if beat.get("vo_after"):
                after = voice(ci, bi, True)
                a = start + clip_len(beat["id"]) + 0.3
                cues.append((a, a + (voice_len(after) if after else 4), beat["vo_after"]))
        total = int(round(durs[bi] * FPS))
        last_beat = bi == len(beats) - 1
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
    audio, used = mix(ci, chapter, length, events, music_off_at)
    wav = OUT / f"{name}.wav"
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(wav)], input=pcm.tobytes(), check=True)
    final = OUT / f"{name}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video_path), "-i", str(wav), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-af", f"afade=t=out:st={max(0, length - 0.8):.3f}:d=0.8", "-shortest", str(final)], check=True)
    (OUT / f"{name}.cues.json").write_text(json.dumps({"length": length, "cues": cues, "music": used}, indent=1))
    video_path.unlink()
    return chapter["id"], length, used


def publish():
    target = ROOT / "assets/film"
    target.mkdir(parents=True, exist_ok=True)
    for old in target.glob("*.mp4"):
        old.unlink()
    for old in target.glob("*.vtt"):
        old.unlink()
    chapters, parts = [], []
    for ci, chapter in enumerate(SCRIPT["chapters"]):
        name = f"{ci:02d}-{chapter['id']}"
        src = OUT / f"{name}.mp4"
        if not src.exists():
            raise SystemExit(f"render {chapter['id']} first")
        parts.append(src)
        web = target / f"{name}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", "scale=1280:720:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "23",
                        "-profile:v", "high", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "128k",
                        "-movflags", "+faststart", str(web)], check=True)
        cues = json.loads((OUT / f"{name}.cues.json").read_text())
        lines = ["WEBVTT", ""]
        for i, (a, b, text) in enumerate(cues["cues"], 1):
            lines += [str(i), f"{vtt_time(a)} --> {vtt_time(b)}", text, ""]
        (target / f"{name}.vtt").write_text("\n".join(lines))
        chapters.append({"title": chapter["title"], "years": chapter.get("years", ""), "place": chapter.get("place", ""),
                         "file": f"assets/film/{name}.mp4", "subtitles": f"assets/film/{name}.vtt", "duration": round(media_duration(web), 2)})
        print("web copy", web.name, f"{web.stat().st_size / 1e6:.1f} MB", flush=True)
    title_at = 0
    first = SCRIPT["chapters"][0]["beats"]
    durs = [beat_duration(0, bi, b) for bi, b in enumerate(first)]
    title_at = sum(durs[:-1]) - XF / FPS * (len(durs) - 1) + 2.5
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{title_at:.2f}", "-i", str(OUT / f"00-{SCRIPT['chapters'][0]['id']}.mp4"), "-frames:v", "1",
                    "-vf", "scale=1280:720", "-q:v", "3", str(target / "poster.jpg")], check=True)
    listing = BUILD / "parts2.txt"
    listing.write_text("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(BUILD / "where-you-come-from-v2-1080p.mp4")], check=True)
    total = sum(c["duration"] for c in chapters)
    film = {
        "title": SCRIPT["title"], "version": 2,
        "lede": f"{round(total / 60)} minutes, told to Elodie: a relay across water, from a clerk's pen at Blean in 1780 to the channel at Mandurah. The oyster town, the downs, the fishermen of Teignmouth, the undertaker who became a historian, the Glenns of the Salmon River, Rhoda on the Welsh border, the voyage to New Zealand, and where the lines meet.",
        "poster": "assets/film/poster.jpg",
        "chapters": chapters,
        "about": [
            "Made in December 2026 from the family file kept for Elodie and the research behind it. Every line of the narration keeps the record's certainty: where the film says perhaps, probably, or the family says, so does the record. The script, with the record behind each line, is film/SCRIPT.md in the site's repository.",
            "The narrator is a synthetic voice (Google Gemini text-to-speech). The people who speak are short clips made with an AI video model, as everywhere on this site: those from a family photo began from a photograph, with words the family gave; the rest are imagined from the record and are not likenesses. None of the voices are their own.",
            "The moving shots, the illustrations and the music were made for the film by Google's Gemini and Lyria models, to the briefs in the script. Each moving shot and illustration is labelled on screen. The archive pictures are of the places, not the family, and are credited at the end and under Picture credits.",
        ],
        "credits": [
            "Script and edit: made with Claude (Anthropic) from the family file, December 2026",
            "Narrator: Google Gemini text-to-speech, voice Aoede",
            "Clips, motion shots and illustrations: Google Gemini Omni Flash and Gemini image models",
            "Music: Google Lyria, composed to brief",
            "Sea: 'Sea waves', Ganesh Mohan T, Wikimedia Commons (CC BY-SA 4.0)",
            "Maps: Natural Earth (public domain), via world-atlas; lakes © OpenStreetMap contributors (ODbL)",
            "Type: Fraunces, Source Serif 4, Libre Franklin (SIL Open Font License)",
            "Pictures: listed at the end of the film and on the Picture credits page",
        ],
    }
    (ROOT / "data/film.json").write_text(json.dumps(film, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote data/film.json ({total / 60:.2f} min)")
    download_copy()


DOWNLOAD = "assets/film/where-you-come-from.mp4"


def download_copy():
    """The whole film in one file for the Film page's download button: 960 x 540, two-pass, sized to stay
    under GitHub's 100 MB file limit (scripts/validate.mjs allows 95 MB)."""
    master = BUILD / "where-you-come-from-v2-1080p.mp4"
    if not master.exists():
        raise SystemExit("publish first: the 1080p master is missing")
    target = ROOT / DOWNLOAD
    seconds = media_duration(master)
    audio_k = 96
    video_k = int((88 * 1024 * 1024 * 8 / seconds) / 1000) - audio_k  # about 88 MiB in all
    log = BUILD / "download-2pass"
    common = ["-vf", "scale=960:540:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-b:v", f"{video_k}k",
              "-maxrate", f"{video_k * 2}k", "-bufsize", f"{video_k * 4}k", "-profile:v", "high", "-pix_fmt", "yuv420p",
              "-passlogfile", str(log)]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(master), *common, "-pass", "1", "-an", "-f", "mp4", "/dev/null"], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(master), *common, "-pass", "2",
                    "-c:a", "aac", "-b:a", f"{audio_k}k", "-ar", "48000", "-movflags", "+faststart", str(target)], check=True)
    for leftover in BUILD.glob("download-2pass*"):
        leftover.unlink()
    size = target.stat().st_size
    film_path = ROOT / "data/film.json"
    film = json.loads(film_path.read_text())
    film["download"] = DOWNLOAD
    film["downloadNote"] = f"One file, {size / 1e6:.0f} MB, 960 × 540"
    film_path.write_text(json.dumps(film, indent=2, ensure_ascii=False) + "\n")
    print(f"download copy {target.name} {size / 1e6:.1f} MB at {video_k} kb/s video", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--plan", action="store_true")
    parser.add_argument("--only", default="")
    parser.add_argument("--jobs", type=int, default=3)
    parser.add_argument("--publish", action="store_true")
    parser.add_argument("--download", action="store_true", help="only remake the one-file download from the 1080p master")
    args = parser.parse_args()
    if args.publish:
        return publish()
    if args.download:
        return download_copy()
    total, rows = plan()
    for cid, length, durs in rows:
        print(f"{cid:20s} {length / 60:5.2f} min  {len(durs)} beats")
    print(f"{'total':20s} {total / 60:5.2f} min")
    if args.plan:
        return
    wanted = [i for i, c in enumerate(SCRIPT["chapters"]) if not args.only or c["id"] in args.only.split(",")]
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        for cid, length, used in pool.map(render_chapter, wanted):
            print(f"rendered {cid}: {length:.1f} s, music {used}", flush=True)


if __name__ == "__main__":
    main()

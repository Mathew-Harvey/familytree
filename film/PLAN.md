# Production plan: "Where you come from", the polished film

**Built 11 December 2026.** What happened, against the plan below:
- Prices measured in step 0: narrator ≈ $0.007 a line (pro voice); music ≈ $0.04 a cue of about two minutes (Lyria 3.5 returns MP3); motion ≈ $0.74 a shot at 720p, $1.11 at 1080p (69,504 tokens); illustrations ≈ $0.05. So every motion shot was made at 1080p.
- Narrator: Gemini picked voice **Aoede** (Australian, warmest, the only one to say Mandurah right) from Sulafat, Aoede, Kore and Leda. The first direction ("unhurried") read at 117 words a minute and sounded flat; "a natural, easy conversational pace" fixed it. A dash replaces "…" for a pause. A line that begins like an instruction ("Start where the writing starts") was dropped by the voice until the words were sent as quoted text to read. Every line was transcribed and compared with the script; three were retaken.
- Clips: eight remade with the film's lines (`data/clip-lines.json`); Matthew Glenn needed a second take to sound Irish.
- Extra shot M22 (an empty pool at dawn) opens the film instead of black.
- Illustrations I2 and I4 were retaken to hide faces.
- Cut for length: the smugglers still, Mercy's clip, the Redbank still, the second undertaker print, the separate Welsh hills beat (Rhoda's census card now dissolves into it). The film runs about 18¾ minutes with credits: the narration alone is about 12 minutes at a warm pace.
- The final map no longer draws Christchurch to Vancouver: the record does not say anyone made that journey.
- Spent, by the ledger in `film/build/spend.json` (estimates from token counts): about $37 of the $90.

**Polish pass, 11 December 2026.**
- Mat: Elodie trains in the afternoon after school, not the morning. The opening line, the pool (M22) and the Mandurah channel (M1) were remade in late-afternoon light.
- Two music cues were remade after review: `theme-full` had drums and a choir, and `leaving-strings` cut off.
- Gemini watched the whole cut (`film/build/watch-film.mjs`). Most of its notes were wrong when checked: it heard "dead silence" where the music plays at −20 to −26 dB, said the Glenn roll-call voices all speak at once (they speak one at a time), and said the ship shot had no narration (it has). It also wanted Lyminge said "Lim-ing" and Bekesbourne "Bakes-born", against the pronunciations below; those were kept. Two notes were right and were fixed:
  - The Singapore route was dashed while the narrator calls it a dotted line. Story routes are now drawn as dots.
  - The film never said how David and Karen came together before "David and Karen's son". A new beat (6.2) shows their two family clips side by side, muted, while the narrator says: "How David and Karen met, no record says. Ask them: that story is theirs to tell." No record of their meeting is used, so none is invented.

For the session that builds it. Written 11 December 2026 after the first (words-on-screen) version shipped. The script is `film/script-v2.json`; `film/SCRIPT.md` and `film/narration.txt` are generated from it by `python3 film/script-doc.py`. Nothing here waits on new photos or footage from the family: the film is made from the family's existing clips, the archive pictures already on the site, and what the Gemini credit generates.

## What is being made

A 15½-minute film (plus a one-minute credit roll), 1920 × 1080, 24 fps, stereo, with:

- **a narrator** speaking the 1,690 words of `narration.txt` (46 lines), as a letter to Elodie;
- **21 motion shots** (AI video, 8 s each, no faces, labelled "Motion · AI"), 4 of them at 1080p;
- **5 illustrations** (AI images, labelled "Illustration · AI");
- **25 clip appearances** of the family's own AI clips, 8 of them newly made with lines written for the film;
- **7 music cues** generated to brief (Lyria), with the public-domain Chopin recordings already in `film/build/music/` as fallback;
- record cards, a death notice read verbatim, maps with routes, two silences;
- subtitles (`.vtt`), a poster, `data/film.json`, and the Film page on the site, as now.

The spine, the rules and every line's basis are in `SCRIPT.md`. Read it first.

## Budget: $90, in the order to spend it

Spend cheap-and-certain first; test each kind once before committing; keep a ledger. Stop everything at $85 spent and finish with what is in hand (every part has a fallback).

| Step | What | Model | Rate used here | Est. | Cap |
| --- | --- | --- | --- | --- | --- |
| 0 | Credit check and price tests: one text call, one narrator line, one 8-s motion shot at 720p, one at 1080p, one illustration, one 30-s music cue | see below | measured from `usageMetadata` | $4 | $5 |
| 1 | Narrator: 46 lines, 4 voices tried on the test line, retakes for wrong numbers | `gemini-2.5-pro-preview-tts` (fallback `gemini-3.8-flash-tts`) | ~25 audio tokens/s (measured 11 Dec); list ≈ $20 per M audio tokens → ≈ $0.35 for 11 min | $1 | $3 |
| 2 | Music: 7 cues, 2–4 min each | `lyria-3.5` (fallback `lyria-3-pro-preview`; fallback Chopin) | **unknown: measure in step 0** | $6 | $12 |
| 3 | Motion shots: 17 at 720p, 4 at 1080p, one retake allowed each | `gemini-omni-1.2-flash` (the interactions API, as `scripts/make-clips.mjs`) | measured on this project: ≈ 43,500 video tokens per 8 s at 720p, ≈ $16 per M tokens with the checks → ≈ $0.80 a take; assume 2× for 1080p | $27 | $32 |
| 4 | Illustrations: 5, one retake each | `gemini-3.1-flash-image` (or `gemini-nano-banana-3`) | **unknown: measure in step 0**; likely cents each | $1 | $3 |
| 5 | New and remade clips: 8 lines, one retake each | `gemini-omni-1.2-flash` via `scripts/make-clips.mjs --frugal` | ≈ $0.80 a take | $11 | $14 |
| 6 | Checks: transcribe each narration line and each new clip; watch each motion shot for faces, text, anachronisms | `gemini-3.1-flash-lite` or whatever `scripts/clip-check.mjs` uses | cents | $2 | $4 |
| | **Total** | | | **$52** | **$73** |
| 7 | Reserve, spent only if steps 0–6 come in under: second takes of the four 1080p shots; the optional shots listed at the end | | | up to $17 | to $90 |

Rates marked **unknown** must be measured with one call before any batch. The `usageMetadata` of every response gives token counts; the AI Studio billing page gives the dollar rate. Keep the ledger as `film/build/spend.json`: `[{"step": 3, "what": "M7", "model": "...", "tokens": 46336, "usd": 0.74, "ok": true}]`, appended after every call, with a running total printed. Treat a **402** as final: stop, do not retry.

## Step 0: tests (do these first, in this order)

1. `curl` the models list with the proxy key (as in this session: `-H "x-goog-api-key: dummy"`) to confirm the credit is live.
2. Narrator test: the `narrator.test_line` from `script-v2.json`, once with each of the four voices, with `narrator.direction` prefixed. Listen to all four. Choose the warmest, least "announcer" one; a British or Australian colour is right for this family. Note tokens per second of audio.
3. Music test: one call to `lyria-3.5` with the `theme-piano` prompt and `responseModalities: ["AUDIO"]`. Note: length of the clip returned, format (`inlineData.mimeType`), tokens. If a call returns under 60 s of music, plan to generate two or three per cue and crossfade; if the price per cue is over $2, use the Chopin fallbacks and skip step 2.
4. Motion test: shot **M7** (Beaumaris, a safe pastoral subject) at 720p through the interactions API exactly as `scripts/make-clips.mjs` does (`POST /v1beta/interactions`, `background: true`, `response_format: {type: video, aspect_ratio "16:9", resolution "720p", duration "8s"}`, poll until `model_output`). Then the same at 1080p. Note tokens for each. Watch both.
5. Illustration test: **I1** with `gemini-3.1-flash-image`, asking for a 16:9 image; note tokens and whether the model writes legible text (it must not, except the word "Harvey" in I5).

## Step 1: the narrator

```bash
NODE_USE_ENV_PROXY=1 node film/voice.mjs --script script-v2.json --voice <chosen> --model gemini-2.5-pro-preview-tts
```

- Writes `film/build/voice/<chapter>-<beat>.wav` and `<chapter>-<beat>-after.wav`. 46 files.
- The direction in `script-v2.json` is sent before every line. Add this pronunciation note to it before running: *Womenswold is "WIM-ins-wold"; Teignmouth "TIN-muth"; Beaumaris "bew-MARR-iss"; Lyminge "LIM-inj"; Llandyssil "hlan-DUSS-il" (Welsh ll); Bolbro "BOL-bro"; Quispamsis "kwis-PAM-sis"; Chipman "CHIP-man"; Subiaco "soo-bee-AH-ko"; Mandurah "MAN-jer-ah"; Camburn "CAM-burn"; Drayson "DRAY-son".*
- Check: transcribe each WAV with the text model (as `scripts/clip-check.mjs` does for clips) and diff against `narration.txt` ignoring punctuation. Retake any line with a wrong or missing word; a wrong number is a hard fail. Listen to the Mary notice (05-07) and the last line (06-09) yourself.
- Keep the WAVs out of git (`film/build/` is ignored).

## Step 2: the music

Seven cues, prompts in each chapter's `music.prompt`: `theme-piano` (prologue and credits), `kent-fiddle`, `devon-concertina`, `whitstable-piano`, `atlantic-fiddle`, `leaving-strings`, `theme-full`. Save as `film/build/music/<cue>.mp3` (or `.wav`). The theme must be the same melody in `theme-piano` and `theme-full`: generate `theme-piano` first, then ask for `theme-full` *as a development of that theme* and attach the first cue's audio as input if the API allows it; if it does not, accept two related moods rather than one melody, and say so in the credits ("music generated to brief"). If a cue comes back shorter than its chapter, loop it with a 3-s crossfade in `build.py` (add a `loop` flag) rather than paying for more. If Lyria is refused, expensive or poor, the fallbacks named in `script-v2.json` are already in `film/build/music/`.

## Step 3: the motion shots

21 prompts, in `script-v2.json` as `prompt` on each `motion` beat (`shot` M1–M21; `res: "1080p"` on M1, M11, M17, M20, M21 — M21 is used twice). Save as `film/build/motion/<shot>.mp4`. Rules:

- Ask for 8 s, 16:9, no audio needed (the film's sound is its own). If the API returns audio, it is dropped.
- Every prompt says "no faces" or "seen from behind"; if a take shows a face, a readable sign, a modern object (car, wire, plastic), or text, retake once with the same prompt plus "no people". If the retake fails too, use the archive still the beat would otherwise fall back to (`build.py` falls back to the next `still` or to a blurred backdrop; see Step 6).
- M10 (the red sky over Canterbury) may be refused as "war". If so, the alternative prompt is: *"Night on an empty shingle beach in Kent, 1942; the sea dark and calm; far on the horizon a dull orange glow under low cloud; no flames, no aircraft, no people."* If that is refused, use `canterbury-cathedral-bomb-site-1942.jpg` as a still.
- M16 (the cookhouse) must show no insignia; "no badges or signs" is in the prompt.
- Watch every take (three frames and the clip itself). The watcher prompt from `scripts/clip-check.mjs` works: anachronisms, faces, writing, warped objects.

## Step 4: the illustrations

Five prompts (`illustration` beats, `shot` I1–I5). 16:9, at least 1920 × 1080 (upscale with Lanczos if the model gives less). Save as `film/build/illustrations/<shot>.jpg`. Only I5 may contain a word ("Harvey"); any other legible text is a retake. Illustrations are shown as framed prints with a slow push, like the small archive pictures, and carry the pill "Illustration · AI".

## Step 5: new and remade clips

Eight people get a line written for the film (listed under each chapter in `SCRIPT.md`, with the accent and the record behind the line): I46 and I44 (the two Elizabeth Kemps), I41 William Camburn, I64 Rebecca Nathan, I18 Julia Camburn, I85 Matthew Glenn (Irish), I121 Rhoda Owen (her old clip is cut short), I5 Brian Bishop (English, not New Zealand). Put each line into `data/clip-lines.json` (replacing the old line) with its accent, then:

```bash
NODE_USE_ENV_PROXY=1 node scripts/make-clips.mjs --frugal --include-recent --only I46,I44,I41,I64,I18,I85,I121,I5
```

This remakes the site's clip for each of them too (the new lines are better grounded than the old ones, so that is wanted). Watch each take: words right, period right, accent close enough after one retake. Run `node scripts/clip-posters.mjs` afterwards for the Deep time stills, and `node scripts/validate.mjs`.

## Step 6: build changes (code, no credit)

`film/build.py` and `film/graphics.mjs` read version-1 scripts. Teach them version 2 (keep version 1 working for the file that is live):

- **Beat types.** `motion` (full-frame mp4 from `film/build/motion/<shot>.mp4`, decoded like a clip, scaled to 1920 × 1080, with the "Motion · AI" pill top right; `reuse: true` plays the same file again; if the file is missing, fall back to the previous `still` or a dark card and warn); `illustration` (a framed print from `film/build/illustrations/`, pill "Illustration · AI", with an optional `record` overlay drawn by graphics.mjs); `chorus` (each id cut to `each` seconds starting 0.3 s in, side by side in a 5 × 2 grid that fills as they speak, music up); `notice` (a record card in the style of a newspaper death notice, serif, wider measure, read verbatim); `silence` (hold the last frame or black for `dur`, with only the named `sound`).
- **Voice.** A beat with `vo` and a file `film/build/voice/<ci>-<bi>.wav` is spoken: the beat lasts `max(visual length, voice length + 1.0 + hold)`. `vo_after` plays once the clip has ended, over a hold on the clip's last frame (`<ci>-<bi>-after.wav`). Music ducks under the voice as now (`envelope()`); ambience ducks less. If a voice file is missing the words are shown as captions, as in version 1, so a partial run still plays.
- **Clips** are trimmed to the end of speech + 0.6 s (find it with `ffmpeg -af silencedetect` on the clip's audio), so nobody stands waving in silence; minimum 4 s.
- **Music** per chapter from `music.cue` (`film/build/music/<cue>.*`), else `music.fallback`; `loop: true` loops with a crossfade; a beat with `music: "out"` fades the music over 1.5 s before it and `music: "none"` keeps it off until the next chapter. Chapter cues crossfade 2 s across the chapter cut.
- **Ambience.** `pool-then-sea` for the prologue: a synthesised pool (water from `shore.mp3` low-passed, a lane-rope knock every 2–3 s made from a filtered click, one 1 kHz starter beep of 0.3 s at 2.5 s), crossfading to the sea by the title. The same pool sound returns under M21 at the end.
- **Labels.** `graphics.mjs` already draws the pill for grids and splits; add "Motion · AI" and "Illustration · AI" pills (top right, 16 px, as the grid's), the `notice` card style, the `wales` and `ontario` map views (box `[-5.5, 51.3, -2.0, 53.5]` for Wales; Ontario exists), and the `stayner`/`kingston`/`llandyssil`/`hay`/`shrewsbury`/`nova-scotia` places (add Llandyssil 52.5428, −3.2036; Hay 52.0742, −3.1260; Shrewsbury 52.7073, −2.7553).
- **Length.** `python3 film/build.py --plan --script script-v2.json` must print about 15:30 before credits. If it is over 16:00, shorten `hold`s first, then trim clip tails to +0.4 s, and only then cut a beat (candidates, in order: 1.11 the undertaker etching, 2.7 M6, 4.7 the Redbank still).
- **Credits.** Add sections for motion shots and illustrations (model, "generated to the prompts in film/script-v2.json"), music (Lyria, or Chopin/Musopen), the narrator ("a synthetic voice, Google Gemini, voice <name>"), and keep the line that every AI image is labelled.
- `--publish` as now; `data/film.json` gets `"version": 2` and the new `about` text (the narration is spoken; the music was generated; the Chopin credit only if any fallback was used).

## Step 7: checks before publishing

1. Contact sheet of every chapter (`sheet.sh` style, a frame every 7 s); look at every frame for: a face in a motion shot or illustration, legible text, a modern object, a caption over a label, a clip cut mid-word.
2. Every number and date in `narration.txt` against the Basis column of `SCRIPT.md` (they were checked on 11 Dec; re-check anything you changed).
3. Loudness: narration about −18 dB mean, music under it at −28 to −30, the Mary notice followed by true silence, then her clip with no music.
4. Subtitles: every spoken line present, within 0.5 s.
5. `node scripts/validate.mjs`, `node js/selfcheck.mjs`; the Film page in a headless browser; total length.
6. Commit `assets/film/`, `data/film.json`, `data/clip-lines.json`, any remade `assets/films/*.mp4` and posters; push the branch and main. Keep `film/build/where-you-come-from-1080p.mp4` and send it to Mat (it is not committed).

## Pronunciations and spellings the narrator must get right

Womenswold, Lyminge, Woodnesborough (WOONZ-bruh), Bekesbourne (BEEKS-born), Howletts, Seasalter, Blean, Teignmouth, Beaumaris, Sidmouth, Salcombe Regis, Totnes, Chipman, Quispamsis, Fredericton, Llandyssil, Bolbro, Forden, Hay-on-Wye, Subiaco, Mandurah, Camburn, Drayson, Jenner, Nathan (NAY-thun), Carlin, Regan (REE-gan).

## Optional shots, only if the reserve allows (in this order)

1. **M22** A swimming pool at dawn, lane ropes, empty, steam on the water (for the prologue, under the beep).
2. **M23** The marsh at Seasalter at night, a lantern on the shingle, a rowing boat (for 1.6, in place of the smugglers etching).
3. **M24** Partridge Island in the fog, Saint John harbour, 1840s, a ship at anchor (for 4.3's second half).
4. **M25** Inside the Swindon railway works, 1912, steam and iron, backs of men (for 4.16).
5. **M26** A tug meeting a liner off Lyttelton Heads, 1966 (a second angle for 5.5).

## What is deliberately not in the film

- The living beyond their own clips and shared birthplaces: no invented scenes of them, no ages, no addresses.
- Singapore as a place: only a dotted line on the map, because it is a family story.
- Emma's, Jenny's and Peigi's families: living, and the record holds only names.
- Phil Harvey's and Charlotte Nathan's clips, cut for time (both are on the site).
- The Muybridge carpenter photographs (a naked model): replaced by engravings on 11 Dec.
- Any claim that Elodie met Mary Regan: the record does not say.

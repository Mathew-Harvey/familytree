# The film: "Where you come from"

**The film on the site is version 2 (11 December 2026): narrated, scored, with motion shots and illustrations. Its script is `film/script-v2.json` (readable as `film/SCRIPT.md`, made by `python3 film/script-doc.py`); `film/PLAN.md` says how it was made and what it cost. To rebuild it: `node film/gen.mjs …` and `node film/voice.mjs` for the generated material (kept in `film/build/`, not committed), `node film/graphics.mjs --script script-v2.json`, then `python3 film/build2.py` and `python3 film/build2.py --publish`. Publishing also writes the whole film as one file for the Film page's download link, `assets/film/where-you-come-from.mp4` (960 × 540, sized under GitHub's 100 MB limit); `python3 film/build2.py --download` remakes only that file. What follows describes version 1 (`film/script.json`, `film/build.py`), the words-on-screen film it replaced; `build2.py` reuses its helpers.**

A film of about fifteen minutes for Elodie: where her family came from, from the oldest names in a Kentish parish to Mandurah now. The site plays it on its Film page (`#/film`), chapter by chapter, from `assets/film/` and `data/film.json`.

## What it is made of

- **The script**, `film/script.json`: nine chapters and the credits. Each chapter is a list of beats: a picture with a line of the story (`still`), a clip of one of the family (`clip`), a record transcribed onto a card (`record`), a map (`map`), a grid of faces (`grid`), two clips side by side (`split`), a chapter card, a line of text, or the title. Every line keeps the family file's certainty, as the rest of the site does: "probably", "the family says", "a guess". Kinship words are Elodie's ("your great-grandfather").
- **Pictures**: `assets/images/`, credited in `assets/credits.json`. Large ones fill the screen with a slow camera move; small or tall ones are shown as a print on a blurred backdrop.
- **Clips**: `assets/films/<id>.mp4`, the AI clips the site already shows, labelled the same way ("From a family photo · AI", "Imagined · AI · not a likeness"). The words under each name are what the clip says, from `docs/clip-audit.json` for the older clips and `data/clip-lines.json` for the newer ones.
- **Music**: Chopin, recorded by Musopen and released as CC0, from the Internet Archive item `musopen-chopin`. Download the pieces named in `script.json` into `film/build/music/` with the file names used there (letters and digits only).
- **Sea**: `assets/audio/shore.mp3` (CC BY-SA 4.0, see `assets/CREDITS.md`). Wind and river are made from noise.
- **Maps**: Natural Earth through the `world-atlas` package; lakes from OpenStreetMap (© OpenStreetMap contributors, ODbL) through `@geo-maps/earth-lakes-10m`.
- **Type**: Fraunces, Source Serif 4 and Libre Franklin, through `@fontsource`.

## How to build it

```bash
cd film && npm install && cd ..
pip install opencv-python-headless numpy
node film/graphics.mjs                 # captions, name panels, cards, records, maps, credits (Playwright)
python3 film/build.py --plan           # the length of each chapter, nothing rendered
python3 film/build.py --jobs 3         # renders film/build/chapters/*.mp4 at 1920 × 1080, 24 fps
python3 film/build.py --publish        # 720p copies, subtitles and poster in assets/film/, data/film.json,
                                       # and the whole film in one file at film/build/where-you-come-from-1080p.mp4
```

Change a line in `script.json`, run the four commands again, commit `assets/film/` and `data/film.json`. `film/build/` is not committed. `node scripts/validate.mjs` checks that every chapter file is there and none is over 95 MB.

## A narrator's voice

As made in December 2026, the story is told in words on the screen, because the Gemini credit for a voice had run out. To have it spoken: put one WAV file per beat at `film/build/voice/<chapter>-<beat>.wav` (chapter and beat numbered from 00, as in `film/build/gfx/`). A beat with a voice file is spoken instead of shown, lasts as long as the voice needs, and keeps its words as subtitles; the music dips under it. Any text-to-speech will do. With Gemini credit, `NODE_USE_ENV_PROXY=1 node film/voice.mjs` makes them all with `gemini-3.8-flash-tts` (about 1,600 words, a few dollars at most; `--voice` picks another of Gemini's voices, `--only 01-02` redoes one). Then `python3 film/build.py` and `--publish` again.

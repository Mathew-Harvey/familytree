# Working on this site with Grok (or anyone else)

This file is the contract between the research side (Grok, pushing findings on feature branches) and the site. Keep to it and a branch merges cleanly; the checks in `.github/workflows/check.yml` run on every push and pull request.

## What the site reads

| File | What it is | Who edits it |
| --- | --- | --- |
| `data/tree-public.ged` | The redacted GEDCOM 5.5.1. **The only source of people, links, dates and places.** | Research. Generated from the private tree by `make_public.py`; never hand-edit a living person back in. |
| `data/people-public.md` | One written entry per person. Headings are the given name, or the full name for the dead. | Research. |
| `data/open-questions-public.md` | What is not settled. | Research. |
| `data/eras.json` | The nine stops of the walk back through time. | Either side. |
| `data/trades.json` | The occupations: a working day, pay, risks, who held them. | Either side. |
| `data/common-work.json` | The work common for a man or a woman in a place and period, with a basis. The AI clip prompts use it when the record gives a person no work of their own. | Either side. |
| `data/lives/<id>.json` | Per-person "Life and times": known facts, labelled inferences, an imagined scene, dated world events, quotes, pictures, films. | Either side. |
| `data/lives/index.json` | The list of life files. Add the id when you add a file. | Whoever adds a life. |
| `data/imagined.json` | Optional AI-generated clips, keyed by id without `@`: imagined from the record, or made from a family photo (`kind: "photo"`, for the living too). | Whoever makes a clip. |
| `js/worlds.js` | Place chapters (Perth and Mandurah, Whitstable, Womenswold, Teignmouth, Sidmouth, the Welsh border, Swindon, Chipman and the Salmon River, Ontario, Christchurch and the rest). | Site. Propose text changes in a PR; the structure is code. |
| `data/stories.json` | Written stories, one or more per line of the family. Every sentence from the file, with its certainty. | Either side. |
| `assets/images/` + `assets/credits.json` + `assets/CREDITS.md` | Every picture and its licence. | Whoever adds a picture. |

The browser reads all of these at load time. There is no build step. Push a data change and the site shows it.

## The rules that keep the site honest

1. **Nobody is added in code.** If a person is not in the GEDCOM, they are not on the site. Add them to the private tree, regenerate the public GEDCOM, push that.
2. **Living people are given name only.** The parser enforces it. A life file for a living person fails validation.
3. **Three words for facts: confirmed, probable, guess.** They are read from the GEDCOM notes and citations (see README). Use the same three words in `known[]` of a life file.
4. **Inferences are never facts.** Anything you reason from the time, the place or the trade goes in `inferred[]`, with a `basis` that says why, and a confidence of `likely`, `possible` or `family story`. The site labels every one. To move a line from `inferred` to `known`, you need a source, and the GEDCOM should carry it too.
5. **Pictures must be free.** Public domain, Public Domain Mark, CC0, CC BY or CC BY-SA, with the source page in `credits.json`. Wellcome Collection (IIIF), the Rijksmuseum (via Europeana), Wikimedia Commons, the Library of Congress and Archives New Zealand are good sources. Resize to at most 1600 px on the long side.
6. **Films are embedded, never copied.** Give a YouTube id (British Pathé, British Movietone, Archives New Zealand, AP Archive, Huntley Film Archives all publish there) or an archive.org identifier. Check the id embeds: `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json` returns 200 for a live video.
7. **Say what a picture is not.** A photograph of a town is never described as a photograph of this family.

## How to add things

### A new fact about a person
Edit the private tree, regenerate `data/tree-public.ged` and `data/people-public.md`, and update `known[]` in `data/lives/<id>.json` if there is one. Run the checks.

### A new person's life and times
Copy an existing file in `data/lives/`, name it by the GEDCOM id without `@` (`I41.json` for `@I41@`), add the id to `data/lives/index.json`. Fill `known[]` only from records. Put everything else in `inferred[]`. Write the `vignette` last, from those two lists only, and keep its `note` saying it is imagined.

### A new trade
Add an object to `data/trades.json`. `recordedFor` is for people whose OCCU line or note names the trade. `inferredFor` is for people where the trade is an inference; say why in their life file.

### A new era, or changing one
Edit `data/eras.json`. Eras are listed newest first, must not overlap, and each has a palette: `colour`, `kodachrome`, `silver`, `sepia` or `engraving`. The palette drives the picture treatment, the page colour and the ambience.

### A new picture
Put the JPEG in `assets/images/`, add an entry to `assets/credits.json` (file, title, caption, creator, license, licenseUrl, source, page, width, height) and a matching section to `assets/CREDITS.md`. The validator fails on a picture without a credit, or a credit without a picture. Then run `python3 scripts/thumbs.py` (it needs Pillow): it writes the small copy in `assets/thumbs/` that the home page tiles, trade cards and Deep time lights load. Without it the page still works, using the full picture, and the validator warns.

### A picture's year and caption
`credits.json` entries may carry `year` (a number, the year the picture shows or was made; an estimate is fine) and a short `caption` that names the place. The life films use both: a picture is offered for a birth, marriage or death only if its year is near the event and its caption or file name names the place. A picture with no year is treated as belonging to its era list in `data/eras.json`. Name the town or district: a caption that names only a county or a country (Kent, England, Ontario, Canada) is used only for the world shots of someone who lived there, within 25 years of the year spoken. A caption that says where a picture is not ("Not Devon; ...") does not count as naming that place.

### An AI clip for a person
Run `node scripts/video-prompts.mjs` and use the prompt in `docs/video-prompts.md` for that person. Keep the clip to ten seconds, 720 × 720, under 1.6 MB (the ffmpeg line in the prompt does this), and put it at `assets/films/<id>.mp4`. Then add to `data/imagined.json`:

```json
"I39": { "video": "assets/films/I39.mp4", "note": "Imagined by an AI video model from the record and a period picture. Not a likeness.", "credit": "Made with <tool>, <month year>. Start frame: <picture title>, <licence>." }
```

The note must say the clip is imagined. None for a person who died as a child.

A clip made from a family photo of the person (living or dead) carries `"kind": "photo"`, and its note says it was made from a family photo; the site labels it "From a family photo · AI". The family's words, not the record's, are spoken in it, and its job is one the family gave. The photos themselves never go in the repository. A living person's clip plays in the same film screen as everyone else's: it is their whole film. The validator checks all of this.

What an imagined clip's person says can be written for them in `data/clip-lines.json` (a line, its source and basis): `video-prompts.mjs` uses it in place of the line it would make. Keep it true to the record, at most 18 words, and spoken at the clip's year. The accent is by where they grew up, not where they died; for the living, ask the family. A video model asked for no accent picks one from the face, often American.

`scripts/make-clips.mjs` and `scripts/make-photo-clips.mjs` make up to three takes of each clip, keeping the first whose words, accent and look pass (`scripts/clip-check.mjs`: a warped hand alone does not fail a take, nor, for an imagined clip, an accent that is close; a photo clip stops after two takes with the same wrong accent). Each clip is asked for only as long as its line needs (6, 8 or 10 seconds), since a clip is billed by its length, and `--redo <ids>` makes a clip again from scratch. Both scripts then make the clip's still (`scripts/clip-posters.mjs`): a Gemini model picks the frame with the hand up in the wave and the face clear, saved as `assets/films/posters/<id>-<hash>.jpg` and set as the entry's `poster`. Deep time shows it inside the person's light, with a play button, and the film screen shows it until the clip loads. For a clip added any other way, run `node scripts/clip-posters.mjs <id>`; the validator warns of a clip with no still. Afterwards run `node scripts/clip-audit.mjs`: it lists who has no clip and why, and transcribes, hears and watches every clip into `docs/clip-audit.md`.

### A new place chapter
Add a chapter object in `js/worlds.js` and, if a GEDCOM place string should attach to it, add a gazetteer entry in `js/gedcom.js`. This is code, so open a pull request rather than pushing to `main`.

## Branches and merging

- Work on a branch named `grok/<topic>` (or `research/<topic>`). Push it. Open a pull request against `main`.
- The check workflow runs `node js/selfcheck.mjs` and `node scripts/validate.mjs`. Green means the data is consistent with the site; it does not mean the history is right.
- Keep data changes and code changes in separate pull requests where you can. Data merges are routine. Code merges get a look.
- If `selfcheck.mjs` fails on counts (`people 99`, `families 34`, `sources 41` at the time of writing), update those numbers in the same pull request as the GEDCOM change; they are there to catch an accidental drop of a person.
- `main` deploys to GitHub Pages. If the deploy workflow fails with "Ensure GitHub Pages has been enabled", set **Settings → Pages → Source** to **GitHub Actions** once; the workflow now also tries to enable it itself.

## What is covered so far

- Life files exist for every deceased direct ancestor in the file (42 at the time of writing). People with no dates and no facts (for example the Harvey siblings known only from a census list) have none; add one when a record gives something to say.
- Trades: mariner, carpenter, builder-undertaker, farmer, service-cook, chef-lecturer, historian, fisherman, fish-dealer, farm-labourer, bricklayer, nurse, nb-settler. Reuse an id before inventing one.
- The tree page (`#/tree`) is a full-screen canvas. Everything on it comes from the GEDCOM; the only data it reads from this layer is the era palette of each birth year and the life headline in the side drawer.

## Run the checks locally

```bash
node js/selfcheck.mjs
node scripts/validate.mjs
```

To look at the site: `python3 -m http.server 8765` in the repository folder, then open `http://localhost:8765/`.

## Research leads the site would use

Things that would turn an inference into a fact, in rough order of value:

- The 1807 Whitstable baptism of William Camburn (settles which James was his father).
- Parish registers for Whitstable, Seasalter, Blean and Harbledown before 1837 (every date before William is currently from WikiTree).
- Thomas Philip Harvey's parents (Bridge district, 1882) and his occupation in the 1911 census.
- Julia Camburn's death.
- Brian Bishop's RAF service record (trade, stations, Christmas Island, Singapore), and a Christchurch Polytechnic staff listing.
- When and how the Bishops came to New Zealand (passenger lists, electoral rolls).
- The Wallace Harvey collection, CCA-U467: a catalogue of its contents, and any account books of the Camburn firm.

## Views added 9 December 2026
- `#/people` is a card wall (`renderPeople`/`wirePeople` in js/main.js). Cards read kinship from `js/kinship.js`, trades from data/trades.json, headlines from data/lives. No person is typed in.
- `#/fan` and `#/fan/<focusId>/<selectedId>` draw the ancestor fan (`js/fan.js`). Colour modes: era of birth, region of birth (`REGIONS` in js/fan.js: add a test pattern there if a new place does not match), and fact count.
- Kinship labels ("Aunt", "4× great-grandfather", "Emma's husband") are computed from GEDCOM links only, relative to the root. They appear on the wall, the tree drawer, living tree cards and person pages.
- The home page lists anniversaries from fully dated facts within three days of today.
- `#/constellation` and `#/constellation/<id>` are Deep time (`js/constellation.js`). It reads only the GEDCOM: depth from the earliest birth, baptism or christening year, position seeded by birthplace region. Nothing to add by hand.
- Where a family's CHIL line says `PEDI adopted` and another says `PEDI birth`, the fan offers both lines and kinship labels the birth line "Birth …". Keep PEDI on both families so this keeps working.
- `scripts/validate.mjs` warns when someone is marked Living but is a parent of someone born before 1920, or a child of a marriage before 1900. Check the record if you see it.
- Every person with a dated fact has a ten-second life film (`js/lifefilm.js`) on their page and in Deep time. Nothing to add by hand: the film reads the GEDCOM, kinship, the life file and the credits. Better pictures with a `year` and a place in the caption make better films; run `node scripts/films-report.mjs` to see the shots chosen.
- Leads found on the open web while building are recorded in data/open-questions-public.md under "Leads noted while building the site" and as `inferred[]` entries with a basis; they are never written as facts.

# Ten-second video prompts

One prompt for each of the 100 people in the file who have died and whom the record can date. Made by `node scripts/video-prompts.mjs` from the same facts as the site's own films; run it again after the GEDCOM changes. Living people get a clip from a family photo (`scripts/make-photo-clips.mjs`); the 10 with no photo get an imagined one, from the `LIVING` table, at the family's wish, and the other 23 none here. 3 more are held back and left out of the list to make, each with its reason: a clip from a family photo already exists, or the record cannot carry a clip.

How to use them:

1. In Google Flow choose **Text to Video**, **Veo 3 (Quality)**, **landscape 16:9**, and paste a prompt. The person is kept in the centre because the site crops each clip to its circle. All the prompts, ready to paste one after another, are in `docs/flow-prompts.txt`.
2. Keep a clip only if it fits the record: the right century, place and kind of clothes, and the right name spoken. Nothing in a clip is evidence.
3. Download it and rename it to the record id shown with its prompt, such as `I39.mp4`.
4. Compress it with the `ffmpeg` line, save it under `assets/films/`, and add the `data/imagined.json` entry. Run `node scripts/validate.mjs`. Or send the renamed clips to Claude in zips of 30 MB or less (see the top of `docs/flow-prompts.txt`).
5. The site then plays the clip in place of the person's own film, labelled **Imagined · AI · not a likeness**, with a button back to the film. **Voice** turns its sound on.

A living person's imagined clip says only their given name and what the tree shows of them. For someone within living memory, ask the family first.

What each person says they did comes only from their own record (the `RECORD` table in `scripts/video-prompts.mjs`, which cites it). Where the record gives no work, they say instead what work was common in their place and time, from `data/common-work.json`, and that work is shown in the background, never on them. Run `node scripts/video-prompts.mjs --lines` to see every line with its source or basis; `docs/clip-review.md` is the review of the spoken jobs, and `docs/history-review.md` the review of dress, setting, look, sound and accent by date (December 2026).

## Brian Bishop (1936–2010)

Great-grandfather of Elodie. Record id `@I5@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Brian Bishop.
- I was born on 24 February 1936.
- The file guesses I was a cook/chef in the air force, then a chef lecturer. _(a guess in the file)_
- I died in Christchurch on 16 August 2010, in my seventies.
- I'm Elodie's great-grandfather.

Start frame (optional, for image-to-video): `assets/images/christchurch-high-street-1970.jpg`: High Street, Christchurch, 1970. wilford peloquin. Wikimedia Commons. CC BY 2.0.

**Prompt**

> An ordinary man of the 1970s waves and introduces himself in Christchurch, in about 1975.
>
> Subject: an ordinary man, about 39 years old, in a chef's white jacket and checked trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a street in Christchurch, New Zealand, the Port Hills behind.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a plain English accent from Kent in the south-east of England (he grew up in England and came to New Zealand as a grown man), not a New Zealand accent, he says: "Hello. I'm Brian Bishop, a chef. Mary and I came out to New Zealand in the sixties." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a 1960s or 1970s Super 8 colour home movie: warm, slightly faded colour, soft grain. Clothes, buildings and objects true to the 1970s.
>
> Audio: his voice, with a plain English accent from Kent in the south-east of England (he grew up in England and came to New Zealand as a grown man); the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I5.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I5.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I5.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I5": { "video": "assets/films/I5.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Mary Regan (1937–2026)

Great-grandmother of Elodie. Record id `@I6@`.

**Not in the list to make: A clip made from a family photo is already on the site (data/imagined.json), so no imagined clip is needed.**

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Mary Regan.
- I was born in the Totnes district, Devon, between October and December 1937.
- My world: Britain joins the EEC, 1973.
- I died in Christchurch on 31 October 2026, in my eighties.
- I'm Elodie's great-grandmother.

---

## Phil Harvey (Deceased · date not recorded)

Great-uncle of Elodie. Record id `@I7@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Phil Harvey.
- The file keeps no dates for me. My father Wallace was born in Whitstable, Kent, in 1906.
- My world: the First World War, 1914–18.
- My world: the General Strike, 1926.
- I'm Elodie's great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1960s waves and introduces himself in Whitstable, in about 1965.
>
> Subject: an ordinary man, about 30 years old, in a sports jacket, a pullover, an open-necked shirt and grey trousers, his hair short. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with him: oyster boats laid up on the shingle and a building site on the edge of town.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Hello. I'm Phil Harvey, Wallace's son. The big freeze of sixty-three ruined Whitstable's oyster beds." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a 1960s or 1970s Super 8 colour home movie: warm, slightly faded colour, soft grain. Clothes, buildings and objects true to the 1960s.
>
> Audio: his voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I7.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I7.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I7.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I7": { "video": "assets/films/I7.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Wallace Harvey (1906–2000)

Great-grandfather of Elodie. Record id `@I14@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Wallace Harvey.
- I was born in Whitstable, Kent, in 1906.
- I was probably a carpenter, builder and undertaker, then a local historian. _(probable)_
- I died in the Kent and Canterbury Hospital, Canterbury, on 2 November 2000, in my nineties.
- I'm Elodie's great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1950s waves and introduces himself in Whitstable, in about 1950.
>
> Subject: an ordinary man, about 44 years old, in shirt sleeves, a waistcoat and a tie. He wears a carpenter's apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a builder's yard in a back street of Whitstable, Kent: stacked timber, a workbench, weatherboard and brick houses behind.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Hello. I'm Wallace Harvey, builder and undertaker, like my grandfather, and Steward of the Manor of Whitstable." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain. Clothes, buildings and objects true to the 1950s.
>
> Audio: his voice, with a broad Kentish country accent; the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I14.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I14.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I14.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I14": { "video": "assets/films/I14.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Florence Josephine Harvey (1910–1993)

Great-grandmother of Elodie. Record id `@I15@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Florence Josephine Harvey.
- I was born on 7 June 1910.
- My world: the North Sea flood, 1953.
- I died in the Canterbury district, Kent, in 1993, in my eighties.
- I'm Elodie's great-grandmother.

Start frame (optional, for image-to-video): `assets/images/canterbury-cathedral-bomb-site-1942.jpg`: Canterbury Cathedral seen across a bomb site, 1942. Dennis Flanders. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary woman of the 1940s waves and introduces herself in Whitstable, in about 1940.
>
> Subject: an ordinary woman, about 30 years old, in a plain knee-length dress, a cardigan, and a headscarf over rolled hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: a row of small shops and women queueing with baskets.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a plain south-east English accent of Surrey and Kent, not a polished or RP voice, she says: "Hello. I'm Florence Josephine Harvey, Wallace's wife. Our Phil watches the planes fighting over Whitstable." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1940s.
>
> Audio: her voice, with a plain south-east English accent of Surrey and Kent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I15.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I15.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I15.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I15": { "video": "assets/films/I15.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Thomas Philip Harvey (1882–1925)

Great-great-grandfather of Elodie. Record id `@I17@`.

What the site's film says, from the record:
- Hello. I'm Thomas Philip Harvey.
- I was probably born in the Bridge district, east of Canterbury, Kent, in 1882. _(probable)_
- I probably married Julia Camburn in Blean, Kent, in September 1905. _(probable)_
- I died in the Eastry district, Kent, on 6 February 1925, in my forties.
- I'm Elodie's great-great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1910s waves and introduces himself in Whitstable, in about 1912.
>
> Subject: an ordinary man, about 30 years old, in a cloth cap, a jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with him: oyster yawls in the bay and boats on the slipway of a boatyard.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Hello. I'm Thomas Philip Harvey, a farm labourer's son from the downs, married to a Whitstable builder's daughter." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1910s.
>
> Audio: his voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I17.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I17.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I17.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I17": { "video": "assets/films/I17.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Julia Camburn (born 1876)

Great-great-grandmother of Elodie. Record id `@I18@`.

What the site's film says, from the record:
- Hello. I'm Julia Camburn.
- I was probably born in Whitstable, in the Blean district, Kent, in 1876. _(probable)_
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- I probably married Thomas Philip Harvey in Blean, Kent, in September 1905. _(probable)_
- I'm Elodie's great-great-grandmother.

Start frame (optional, for image-to-video): `assets/images/whitstable-dredging-1891.jpg`: A Whitstable oyster dredger at work, drawn in 1891. Bashford Dean. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary woman of the decade 1900-1909 waves and introduces herself in Whitstable, in about 1906.
>
> Subject: an ordinary woman, about 30 years old, in a high-collared blouse, a long dark skirt, an apron, and a wide-brimmed straw hat over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: women at cottage doors and a line of washing between weatherboard houses.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Hello. I'm Julia Camburn, now Mrs Harvey. Our baby is Wallace, like my father, the builder." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the decade 1900-1909.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I18.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I18.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I18.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I18": { "video": "assets/films/I18.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Glenn Robert Stevens (1945–2022)

Grandfather of Elodie. Record id `@I21@`.

**Not in the list to make: A clip made from a family photo is already on the site (data/imagined.json), so no imagined clip is needed.**

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Glenn Robert Stevens.
- I was born in Windsor, Ontario, on 7 July 1945.
- I was probably a data centre security. _(probable)_
- I died on 20 September 2022, in my seventies.
- I'm Elodie's grandfather.

---

## Ernest C Holmes (No dates in the file)

Great-great-grandfather of Elodie. Record id `@I32@`.

What the site's film says, from the record:
- Hello. I'm Ernest C Holmes.
- I probably married Charlotte L M Nathan in Newton Abbot, Devon, in December 1924. _(probable)_
- My world: the Second World War, 1939–45.
- My world: National Service, 1949–1960.
- I'm Elodie's great-great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1920s waves and introduces himself in Newton Abbot, in about 1924.
>
> Subject: an ordinary man, about 24 years old, in a flat cap, a jacket and waistcoat, a shirt with collar and tie, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a market-town street in Newton Abbot, Devon. In the background, not with him: a railway yard with a steam engine and the engine sheds.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Hello. I'm Ernest Holmes, a bricklayer's son from Exeter, and I'm to marry Charlotte Nathan." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement. Clothes, buildings and objects true to the 1920s.
>
> Audio: his voice, with a broad Devon accent; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I32.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I32.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I32.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I32": { "video": "assets/films/I32.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Charlotte L M Nathan (No dates in the file)

Great-great-grandmother of Elodie. Record id `@I33@`.

What the site's film says, from the record:
- Hello. I'm Charlotte L M Nathan.
- I probably married Ernest C Holmes in Newton Abbot, Devon, in December 1924. _(probable)_
- My world: the Second World War, 1939–45.
- My world: National Service, 1949–1960.
- I'm Elodie's great-great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1920s waves and introduces herself in Teignmouth, in about 1924.
>
> Subject: an ordinary woman, about 23 years old, in a cloche hat and a loose, low-waisted dress below the knee. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the beach at Teignmouth, Devon, with fishing boats on the sand and the red sandstone Ness behind. In the background, not with her: a seafront of hotels and boarding houses.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, she says: "Hello. I'm Charlotte Nathan, a Teignmouth fisherman's daughter. My mother came here from Wales." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement. Clothes, buildings and objects true to the 1920s.
>
> Audio: her voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I33.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I33.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I33.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I33": { "video": "assets/films/I33.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## [Unknown] Bishop (Deceased · date not recorded)

Great-great-grandfather of Elodie. Record id `@I37@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. The file keeps my surname, Bishop, and not my first name.
- My son Brian was born on 24 February 1936.
- My world: the Second World War, 1939–45.
- My world: the Salk polio vaccine, 1955.
- I'm Elodie's great-great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1930s waves and introduces himself in Kent, in about 1936.
>
> Subject: an ordinary man, about 30 years old, in a flat cap, a well-worn jacket, a pullover, a shirt and tie, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a street of brick terraced houses in a small town in north Kent, in winter.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Hello. I'm Brian Bishop's father. Our boy Brian was born this February, here in Kent." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1930s.
>
> Audio: his voice, with a broad Kentish country accent; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I37.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I37.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I37.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I37": { "video": "assets/films/I37.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## [Unknown] Stevenson (Deceased · date not recorded)

Great-great-grandmother of Elodie. Record id `@I38@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. The file keeps my surname, Stevenson, and not my first name.
- My son Brian was born on 24 February 1936.
- My world: the Second World War, 1939–45.
- My world: the Salk polio vaccine, 1955.
- I'm Elodie's great-great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1930s waves and introduces herself in Kent, in about 1936.
>
> Subject: an ordinary woman, about 28 years old, in a calf-length dress with a fitted waist, a cardigan, and a small hat tipped over waved hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a street of brick terraced houses in a small town in north Kent, in winter.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Hello. I'm Brian Bishop's mother. I was a Stevenson before I married, and Brian's our new baby." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1930s.
>
> Audio: her voice, with a broad Kentish country accent; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I38.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I38.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I38.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I38": { "video": "assets/films/I38.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Wallace Camburn (1852–1943)

3× great-grandfather of Elodie. Record id `@I39@`.

What the site's film says, from the record:
- Hello. I'm Wallace Camburn.
- I was born in Whitstable, Kent, in 1852.
- I was a carpenter in 1871, then a builder and undertaker.
- I died in Whitstable, Kent, on 28 May 1943, in my nineties.
- I'm Elodie's 3× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1880s waves and introduces himself in Whitstable, in about 1882.
>
> Subject: an ordinary man, about 30 years old, in shirt sleeves rolled up, a waistcoat, a collarless shirt, cord trousers and a low felt hat. He wears a carpenter's apron, sawdust on his sleeves. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a builder's yard in a back street of Whitstable, Kent: stacked timber, a sawpit and a workbench, weatherboard cottages behind.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Wallace Camburn. My father went to sea; I took up the saw and plane." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1880s.
>
> Audio: his voice, with a broad Kentish country accent; footsteps and a horse and cart in the distance; no motor traffic. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I39.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I39.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I39.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I39": { "video": "assets/films/I39.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Fanny Kemp (about 1854–1930)

3× great-grandmother of Elodie. Record id `@I40@`.

What the site's film says, from the record:
- Hello. I'm Fanny Kemp.
- The file guesses I was born about 1854. _(a guess in the file)_
- I probably married Wallace Camburn in Blean, Kent, in June 1875. _(probable)_
- I died in Whitstable, Kent, on 9 September 1930.
- I'm Elodie's 3× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1880s waves and introduces herself in Whitstable, in about 1884.
>
> Subject: an ordinary woman, about 30 years old, in a dark bodice buttoned to the neck, a long plain skirt, a full apron, a shawl, and a white cap or sunbonnet over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: women at cottage doors and a line of washing between weatherboard houses.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Fanny Kemp. I married Wallace Camburn, the carpenter, and we've a daughter, Julia." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1880s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I40.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I40.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I40.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I40": { "video": "assets/films/I40.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Camburn (1807–1890)

4× great-grandfather of Elodie. Record id `@I41@`.

What the site's film says, from the record:
- Hello. I'm William Camburn.
- I was probably born in Whitstable, Kent, on 14 April 1807. _(probable)_
- I was a mariner.
- I died in Whitstable, Kent, in May 1890, in my eighties.
- I'm Elodie's 4× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1830s waves and introduces himself in Whitstable, in about 1837.
>
> Subject: an ordinary man, about 30 years old, in a knitted cap, a thick knitted jersey, a short blue jacket and wide canvas trousers. He has the weathered look of a working sailor. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm William Camburn, a mariner. The railway runs from our harbour up to Canterbury." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1830s.
>
> Audio: his voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I41.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I41.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I41.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I41": { "video": "assets/films/I41.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Elizabeth Carr (about 1808–1886)

4× great-grandmother of Elodie. Record id `@I42@`.

What the site's film says, from the record:
- Hello. I'm Elizabeth Carr.
- I was born in Whitstable, Kent, about 1808.
- My son Wallace was born in Whitstable, Kent, in 1852.
- I probably died in Whitstable, Kent, in 1886, in my seventies. _(probable)_
- I'm Elodie's 4× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1830s waves and introduces herself in Whitstable, in about 1838.
>
> Subject: an ordinary woman, about 30 years old, in a cotton gown with full sleeves, a white cap under a plain bonnet, a shawl and an apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: women at cottage doors and a line of washing between weatherboard houses.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Elizabeth Carr, Whitstable born. This summer they crowned our young Queen Victoria." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1830s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I42.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I42.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I42.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I42": { "video": "assets/films/I42.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## James Camburn (1778–1844)

5× great-grandfather of Elodie. Record id `@I43@`.

What the site's film says, from the record:
- Hello. I'm James Camburn.
- The file guesses I was born in Whitstable, Kent, on 25 October 1778. _(a guess in the file)_
- The file guesses I married Elizabeth Kemp in Whitstable, Kent, in 1801. _(a guess in the file)_
- The file guesses I died in Whitstable, Kent, on 3 September 1844. _(a guess in the file)_
- I'm Elodie's 5× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the decade 1800-1809 waves and introduces himself in Whitstable, in about 1808.
>
> Subject: an ordinary man, about 30 years old, in a round felt hat, a plain short coat, waistcoat, neckcloth, breeches, stockings and buckled shoes. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with him: small oyster boats dredging on the flats and a hoy under sail offshore.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm James Camburn. The Whitstable dredgers have their own Company, made by Act of Parliament." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the decade 1800-1809.
>
> Audio: his voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I43.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I43.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I43.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I43": { "video": "assets/films/I43.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Elizabeth Kemp (1781–1856)

5× great-grandmother of Elodie. Record id `@I44@`.

What the site's film says, from the record:
- Hello. I'm Elizabeth Kemp.
- The file guesses I was born in Whitstable, Kent, on 18 March 1781. _(a guess in the file)_
- The file guesses I married James Camburn in Whitstable, Kent, in 1801. _(a guess in the file)_
- The file guesses I died in Whitstable, Kent, on 22 May 1856. _(a guess in the file)_
- I'm Elodie's 5× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1810s waves and introduces herself in Whitstable, in about 1811.
>
> Subject: an ordinary woman, about 30 years old, in a high-waisted gown of printed cotton, a white cap, a shawl over the shoulders and an apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: women at cottage doors and a line of washing between weatherboard houses.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Elizabeth Kemp, wife to James Camburn. With this long war, bread is dear." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1810s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I44.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I44.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I44.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I44": { "video": "assets/films/I44.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## James Camburn (1745–1797)

6× great-grandfather of Elodie. Record id `@I45@`.

What the site's film says, from the record:
- Hello. I'm James Camburn.
- The file guesses I was born in Blean, Kent, on 30 June 1745. _(a guess in the file)_
- The file guesses I married Elizabeth Kemp in Whitstable, Kent, on 27 April 1775. _(a guess in the file)_
- The file guesses I died in Whitstable, Kent, on 5 February 1797. _(a guess in the file)_
- I'm Elodie's 6× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1770s waves and introduces himself in Blean, in about 1775.
>
> Subject: an ordinary man, about 30 years old, in a plain three-cornered felt hat, a long-skirted coat, waistcoat, linen shirt and neckcloth, breeches, stockings and buckled shoes. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a flint parish church in woodland and orchards at Blean, near Canterbury, Kent. In the background, not with him: coppiced woodland and a cleared field.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm James Camburn of Blean, and this is the year I marry Elizabeth Kemp." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an eighteenth-century engraving or painting gently brought to life: muted earth colours, fine line texture, soft daylight. Clothes, buildings and objects true to the 1770s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I45.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I45.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I45.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I45": { "video": "assets/films/I45.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Elizabeth Kemp (1747–1816)

6× great-grandmother of Elodie. Record id `@I46@`.

What the site's film says, from the record:
- Hello. I'm Elizabeth Kemp.
- The file guesses I was born in Whitstable, Kent, on 30 December 1747. _(a guess in the file)_
- The file guesses I married James Camburn in Whitstable, Kent, on 27 April 1775. _(a guess in the file)_
- The file guesses I died in Whitstable, Kent, on 9 November 1816. _(a guess in the file)_
- I'm Elodie's 6× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1770s waves and introduces herself in Whitstable, in about 1777.
>
> Subject: an ordinary woman, about 30 years old, in a white linen cap, a kerchief crossed over the shoulders, a laced bodice, an apron and a long full skirt. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: women and children stooping along the tideline, gathering stones into baskets.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Elizabeth Kemp. On the beach here, poor folk gather copperas stones, paid by the bushel." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an eighteenth-century engraving or painting gently brought to life: muted earth colours, fine line texture, soft daylight. Clothes, buildings and objects true to the 1770s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I46.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I46.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I46.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I46": { "video": "assets/films/I46.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Robert Camburn (1692–1780)

7× great-grandfather of Elodie. Record id `@I47@`.

What the site's film says, from the record:
- Hello. I'm Robert Camburn.
- The file guesses I was born in Whitstable, Kent, on 13 July 1692. _(a guess in the file)_
- The file guesses I married Ann Baker in Seasalter, Kent, on 29 November 1727. _(a guess in the file)_
- I died in Blean, Kent, on 13 February 1780.
- I'm Elodie's 7× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1720s waves and introduces himself in Whitstable, in about 1722.
>
> Subject: an ordinary man, about 30 years old, in a plain three-cornered felt hat, a long-skirted coat, waistcoat, linen shirt and neckcloth, breeches, stockings and buckled shoes. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with him: small oyster boats dredging on the flats and a hoy under sail offshore.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Robert Camburn. Whitstable oysters go up the river to London by hoy." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an eighteenth-century engraving or painting gently brought to life: muted earth colours, fine line texture, soft daylight. Clothes, buildings and objects true to the 1720s.
>
> Audio: his voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I47.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I47.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I47.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I47": { "video": "assets/films/I47.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Ann Baker (about 1700–1750)

7× great-grandmother of Elodie. Record id `@I48@`.

What the site's film says, from the record:
- Hello. I'm Ann Baker.
- The file guesses I was born in Whitstable, Kent, about 1700. _(a guess in the file)_
- The file guesses I married Robert Camburn in Seasalter, Kent, on 29 November 1727. _(a guess in the file)_
- The file guesses I died in Blean, Kent, on 16 November 1750. _(a guess in the file)_
- I'm Elodie's 7× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1730s waves and introduces herself in Whitstable, in about 1730.
>
> Subject: an ordinary woman, about 30 years old, in a white linen cap, a kerchief crossed over the shoulders, a laced bodice, an apron and a long full skirt. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: women and children stooping along the tideline, gathering stones into baskets.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Ann Baker, wife to Robert Camburn. We were wed at Seasalter church." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an eighteenth-century engraving or painting gently brought to life: muted earth colours, fine line texture, soft daylight. Clothes, buildings and objects true to the 1730s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I48.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I48.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I48.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I48": { "video": "assets/films/I48.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Robert Camburn (1673–1734)

8× great-grandfather of Elodie. Record id `@I49@`.

What the site's film says, from the record:
- Hello. I'm Robert Camburn.
- The file guesses I was born in Harbledown, Kent, in 1673. _(a guess in the file)_
- My son Robert was born in Whitstable, Kent, on 13 July 1692. _(a guess in the file)_
- The file guesses I died in Harbledown, Kent, on 11 October 1734. _(a guess in the file)_
- I'm Elodie's 8× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the decade 1700-1709 waves and introduces himself in Harbledown, in about 1703.
>
> Subject: an ordinary man, about 30 years old, in a plain three-cornered felt hat, a long-skirted coat, waistcoat, linen shirt and neckcloth, breeches, stockings and buckled shoes. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a hillside village church at Harbledown, above Canterbury, Kent. In the background, not with him: orchards on the hillside and a farm cart on the London road.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Robert Camburn. From the hill here you can see Canterbury's great cathedral." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an eighteenth-century engraving or painting gently brought to life: muted earth colours, fine line texture, soft daylight. Clothes, buildings and objects true to the decade 1700-1709.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I49.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I49.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I49.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I49": { "video": "assets/films/I49.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Mary Davy (1677–1707)

8× great-grandmother of Elodie. Record id `@I50@`.

What the site's film says, from the record:
- Hello. I'm Mary Davy.
- The file guesses I was born in Harbledown, Kent, in 1677. _(a guess in the file)_
- My son Robert was born in Whitstable, Kent, on 13 July 1692. _(a guess in the file)_
- The file guesses I died in Harbledown, Kent, on 8 September 1707. _(a guess in the file)_
- I'm Elodie's 8× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the decade 1700-1709 waves and introduces herself in Harbledown, in about 1705.
>
> Subject: an ordinary woman, about 28 years old, in a white linen coif, a kerchief over the shoulders, a laced bodice, an apron and a long full skirt. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a hillside village church at Harbledown, above Canterbury, Kent. In the background, not with her: orchards on the hillside and a farm cart on the London road.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Mary Davy. Not long since, the great storm threw down thousands of trees in Kent." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an eighteenth-century engraving or painting gently brought to life: muted earth colours, fine line texture, soft daylight. Clothes, buildings and objects true to the decade 1700-1709.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I50.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I50.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I50.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I50": { "video": "assets/films/I50.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Charles Harvey (about 1843–1917)

3× great-grandfather of Elodie. Record id `@I51@`.

What the site's film says, from the record:
- Hello. I'm Charles Harvey.
- I was probably born in Womenswold, Kent, about 1843. _(probable)_
- I married Fanny Jenner in Womenswold, Kent, on 26 November 1876.
- I died in 1917, in my seventies.
- I'm Elodie's 3× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1870s waves and introduces himself in Womenswold, in about 1873.
>
> Subject: an ordinary man, about 30 years old, in a smock frock over a waistcoat, cord trousers and a low felt hat. A cornfield and a hay-rick behind him. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Charles Harvey, a farm labourer. Mother, Ruth and I live at Telegraph Cottages." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I51.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I51.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I51.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I51": { "video": "assets/films/I51.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Fanny Jenner (born about 1846)

3× great-grandmother of Elodie. Record id `@I52@`.

What the site's film says, from the record:
- Hello. I'm Fanny Jenner.
- I was born in Tunstall, Kent, about 1846.
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- I married Charles Harvey in Womenswold, Kent, on 26 November 1876.
- I'm Elodie's 3× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/hop-picking-2.jpg`: Hop pickers at work. Colour print after A. Hunt, 1850s. Wellcome Collection. Public Domain Mark 1.0.

**Prompt**

> An ordinary woman of the 1870s waves and introduces herself in Barham, in about 1871.
>
> Subject: an ordinary woman, about 25 years old, in a plain print dress, a white apron and a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the village of Barham on the chalk downs of east Kent: flint cottages, cornfields and the downs behind.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Fanny Jenner, a gardener's daughter, in service here at Barham." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I52.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I52.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I52.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I52": { "video": "assets/films/I52.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Charles Albert Harvey (born 1878)

3× great-uncle of Elodie. Record id `@I53@`.

What the site's film says, from the record:
- Hello. I'm Charles Albert Harvey.
- I was probably born in the Bridge district, Kent, in 1878. _(probable)_
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- My world: HMS Dreadnought launched, 1906.
- I'm Elodie's 3× great-uncle.

Start frame (optional, for image-to-video): `assets/images/canterbury-cathedral-1890.jpg`: Canterbury Cathedral from the north west, 1890. Miscellaneous Items in High Demand, PPOC, Library of Congress. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary man of the decade 1900-1909 waves and introduces himself in Womenswold, in about 1908.
>
> Subject: an ordinary man, about 30 years old, in a cloth cap, a jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: a team of horses ploughing on the chalk downs.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Hello. I'm Charles Albert Harvey. They're sinking a coal pit at Snowdown, just across the fields." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the decade 1900-1909.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I53.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I53.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I53.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I53": { "video": "assets/films/I53.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Grace Alice Harvey (born 1880)

3× great-aunt of Elodie. Record id `@I54@`.

What the site's film says, from the record:
- Hello. I'm Grace Alice Harvey.
- I was probably born in the Bridge district, Kent, in 1880. _(probable)_
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- My world: the First World War, 1914–18.
- I'm Elodie's 3× great-aunt.

Start frame (optional, for image-to-video): `assets/images/canterbury-cathedral-1890.jpg`: Canterbury Cathedral from the north west, 1890. Miscellaneous Items in High Demand, PPOC, Library of Congress. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary woman of the 1910s waves and introduces herself in Womenswold, in about 1910.
>
> Subject: an ordinary woman, about 30 years old, in a high-collared blouse, a long dark skirt, an apron, and a wide-brimmed straw hat over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Hello. I'm Grace Alice Harvey. Old folk here get the new pension now, five shillings a week." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1910s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I54.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I54.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I54.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I54": { "video": "assets/films/I54.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Frank Richard Harvey (born 1881)

3× great-uncle of Elodie. Record id `@I55@`.

What the site's film says, from the record:
- Hello. I'm Frank Richard Harvey.
- I was probably born in the Bridge district, Kent, in 1881. _(probable)_
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- My world: the First World War, 1914–18.
- I'm Elodie's 3× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1910s waves and introduces himself in Womenswold, in about 1911.
>
> Subject: an ordinary man, about 30 years old, in a cloth cap, a jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: a team of horses ploughing on the chalk downs.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Hello. I'm Frank Richard Harvey. Lord Kitchener himself has bought Broome Park, just over the downs." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1910s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I55.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I55.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I55.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I55": { "video": "assets/films/I55.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Ruth Rebecca Harvey (born 1881)

3× great-aunt of Elodie. Record id `@I56@`.

What the site's film says, from the record:
- Hello. I'm Ruth Rebecca Harvey.
- I was probably born in the Bridge district, Kent, in 1881. _(probable)_
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- My world: the First World War, 1914–18.
- I'm Elodie's 3× great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1910s waves and introduces herself in Womenswold, in about 1911.
>
> Subject: an ordinary woman, about 30 years old, in a high-collared blouse, a long dark skirt, an apron, and a wide-brimmed straw hat over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Hello. I'm Ruth Rebecca Harvey. It's coronation summer, for King George and Queen Mary." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1910s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I56.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I56.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I56.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I56": { "video": "assets/films/I56.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Israel Harvey (born 1883)

3× great-uncle of Elodie. Record id `@I57@`.

What the site's film says, from the record:
- Hello. I'm Israel Harvey.
- I was probably born in the Bridge district, Kent, in 1883. _(probable)_
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- My world: the First World War, 1914–18.
- I'm Elodie's 3× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1910s waves and introduces himself in Womenswold, in about 1913.
>
> Subject: an ordinary man, about 30 years old, in a cloth cap, a jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: a team of horses ploughing on the chalk downs.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Hello. I'm Israel Harvey. I've the same name as my uncle, Father's youngest brother." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1910s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I57.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I57.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I57.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I57": { "video": "assets/films/I57.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Henry Holmes (No dates in the file)

3× great-grandfather of Elodie. Record id `@I58@`.

What the site's film says, from the record:
- Hello. I'm William Henry Holmes.
- I married Eliza Radford in Sidmouth, St Giles and St Nicholas, on 26 January 1891.
- My world: Queen Victoria dies, 1901.
- My world: the First World War, 1914–18.
- I'm Elodie's 3× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1890s waves and introduces himself in Sidmouth, in about 1891.
>
> Subject: an ordinary man, about 24 years old, in shirt sleeves, a waistcoat, cord trousers and a cloth cap. A half-built brick wall behind him, a trowel in his other hand. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a street of new brick villas going up in Sidmouth, Devon, the red cliffs beyond.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Good day. I'm William Henry Holmes, a bricklayer and a bricklayer's son, just wed to Eliza Radford." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1890s.
>
> Audio: his voice, with a broad Devon accent; footsteps and a horse and cart in the distance; no motor traffic. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I58.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I58.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I58.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I58": { "video": "assets/films/I58.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Eliza Radford (baptised 29 April 1868)

3× great-grandmother of Elodie. Record id `@I59@`.

What the site's film says, from the record:
- Hello. I'm Eliza Radford.
- I was probably baptised in Sidmouth, St Giles and St Nicholas, on 29 April 1868. _(probable)_
- My world: the Education Act, 1880: school to age ten.
- I married William Henry Holmes in Sidmouth, St Giles and St Nicholas, on 26 January 1891.
- I'm Elodie's 3× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1890s waves and introduces herself in Sidmouth, in about 1891.
>
> Subject: an ordinary woman, about 22 years old, in a blouse with full sleeves at the shoulder and a high collar, a long plain skirt, an apron, and hair pinned up under a small straw hat. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Sidmouth, Devon, red cliffs behind. In the background, not with her: a woman at a cottage door working lace on a pillow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, she says: "Good day. I'm Eliza Radford. I married William Holmes this winter; my sister Emily signed as witness." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1890s.
>
> Audio: her voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I59.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I59.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I59.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I59": { "video": "assets/films/I59.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Charles Nathan (born about 1865)

3× great-grandfather of Elodie. Record id `@I60@`.

What the site's film says, from the record:
- Hello. I'm Charles Nathan.
- I was probably born in East Teignmouth, Devon, about 1865. _(probable)_
- My world: the Education Act, 1880: school to age ten.
- I married Annie Hope in Newton Abbot, Devon, in March 1886.
- I'm Elodie's 3× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1890s waves and introduces himself in Teignmouth, in about 1895.
>
> Subject: an ordinary man, about 30 years old, in a knitted guernsey, canvas trousers and a cloth cap. Nets and a small boat beside him. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the beach at Teignmouth, Devon, with fishing boats on the sand and the red sandstone Ness behind.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Good day. I'm Charles Nathan, a fisherman like my father. Our girls are Emily and Ada." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1890s.
>
> Audio: his voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I60.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I60.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I60.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I60": { "video": "assets/films/I60.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Annie Hope (born about 1866)

3× great-grandmother of Elodie. Record id `@I61@`.

What the site's film says, from the record:
- Hello. I'm Annie Hope.
- I was probably born in Beaumaris, Anglesey, about 1866. _(probable)_
- My world: the Education Act, 1880: school to age ten.
- I married Charles Nathan in Newton Abbot, Devon, in March 1886.
- I'm Elodie's 3× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1890s waves and introduces herself in Teignmouth, in about 1896.
>
> Subject: an ordinary woman, about 30 years old, in a blouse with full sleeves at the shoulder and a high collar, a long plain skirt, an apron, and hair pinned up under a small straw hat. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the beach at Teignmouth, Devon, with fishing boats on the sand and the red sandstone Ness behind. In the background, not with her: women with baskets of fish on the beach beside drawn-up boats.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a North Wales accent, lilting and Welsh, she says: "Good day. I'm Annie Hope, a shoemaker's daughter from Beaumaris, now a fisherman's wife." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1890s.
>
> Audio: her voice, with a North Wales accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I61.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I61.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I61.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I61": { "video": "assets/films/I61.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Philip Nathan (born about 1832)

4× great-grandfather of Elodie. Record id `@I62@`.

What the site's film says, from the record:
- Hello. I'm Philip Nathan.
- I was probably born in Teignmouth, Devon, about 1832. _(probable)_
- My world: the Great Exhibition, 1851.
- My son Charles was born in East Teignmouth, Devon, about 1865. _(probable)_
- I'm Elodie's 4× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1860s waves and introduces himself in Teignmouth, in about 1862.
>
> Subject: an ordinary man, about 30 years old, in a knitted guernsey, canvas trousers, sea boots and a knitted cap. Nets and a small boat beside him. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the beach at Teignmouth, Devon, with fishing boats on the sand and the red sandstone Ness behind.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Good day. I'm Philip Nathan, a fisherman. Ellen and I have our boys, William and Samuel." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: his voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I62.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I62.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I62.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I62": { "video": "assets/films/I62.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Ellen Nathan (born about 1834)

4× great-grandmother of Elodie. Record id `@I63@`.

What the site's film says, from the record:
- Hello. I'm Ellen Nathan.
- I was probably born in Swanage, Dorset, about 1834. _(probable)_
- My world: the Great Exhibition, 1851.
- My son Charles was born in East Teignmouth, Devon, about 1865. _(probable)_
- I'm Elodie's 4× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/rijks-teignmouth-ness-rocks.jpg`: Rocks along the coast at the Ness, Teignmouth, photograph by Francis Bedford, 1860s–1880s. Bedford, Francis. Rijksmuseum, Amsterdam (via Europeana). Public Domain Mark 1.0.

**Prompt**

> An ordinary woman of the 1870s waves and introduces herself in Teignmouth, in about 1871.
>
> Subject: an ordinary woman, about 36 years old, in a print dress with a full apron, a shawl crossed over the chest, and a white cap. A basket of fish on her arm. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the beach at Teignmouth, Devon, with fishing boats on the sand and the red sandstone Ness behind.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad West Country burr, she says: "Good day. I'm Ellen Nathan, Dorset born, a dealer in fish, and mother of five." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: her voice, with a broad West Country burr; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I63.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I63.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I63.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I63": { "video": "assets/films/I63.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Rebecca Nathan (born about 1806)

5× great-grandmother of Elodie. Record id `@I64@`.

What the site's film says, from the record:
- Hello. I'm Rebecca Nathan.
- I was probably born about 1806. _(probable)_
- My son Philip was born in Teignmouth, Devon, about 1832. _(probable)_
- My world: the Reform Act, 1832.
- I'm Elodie's 5× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/teignmouth-reading-rooms-1832.jpg`: The public reading rooms and Cockram's Hotel, Teignmouth, Devon, 1832. T. Allom (artist); F. J. Havell (engraver). Internet Archive. Public domain.

**Prompt**

> An ordinary woman of the 1840s waves and introduces herself in Teignmouth, in about 1841.
>
> Subject: an ordinary woman, about 35 years old, in a plain cotton dress with a fitted bodice, a white cap, a small shawl pinned across the chest and an apron. She holds a needle and a half-sewn jacket. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a cottage doorway in a narrow street of West Teignmouth, Devon, the river and boats beyond.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, she says: "Good day. I'm Rebecca Nathan, a tailoress. I've four children at home, from Samuel down to William." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1840s.
>
> Audio: her voice, with a broad Devon accent; footsteps and a horse and cart in the distance; no motor traffic. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I64.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I64.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I64.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I64": { "video": "assets/films/I64.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Radford (born about 1829)

4× great-grandfather of Elodie. Record id `@I65@`.

What the site's film says, from the record:
- Hello. I'm William Radford.
- I was probably born in Sidmouth, Devon, about 1829. _(probable)_
- I married Elizabeth Denner in Salcombe Regis, Devon, on 25 October 1849.
- My world: the Great Exhibition, 1851.
- I'm Elodie's 4× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1850s waves and introduces himself in Sidmouth, in about 1859.
>
> Subject: an ordinary man, about 30 years old, in a low-crowned felt hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. He carries a paint pot and a brush, his apron spotted with paint. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Sidmouth, Devon, red cliffs behind.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Good day. I'm William Radford, a painter like my father, married to a Salcombe Regis girl." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1850s.
>
> Audio: his voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I65.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I65.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I65.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I65": { "video": "assets/films/I65.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Elizabeth Denner (born about 1829)

4× great-grandmother of Elodie. Record id `@I66@`.

What the site's film says, from the record:
- Hello. I'm Elizabeth Denner.
- I was probably born in Salcombe Regis, Devon, about 1829. _(probable)_
- I married William Radford in Salcombe Regis, Devon, on 25 October 1849.
- My world: the Great Exhibition, 1851.
- I'm Elodie's 4× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1850s waves and introduces herself in Sidmouth, in about 1859.
>
> Subject: an ordinary woman, about 30 years old, in a long plain dress with a fitted bodice and a full skirt (no hoops), a shawl, an apron and a close bonnet over a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Sidmouth, Devon, red cliffs behind. In the background, not with her: a woman at a cottage door working lace on a pillow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, she says: "Good day. I'm Elizabeth Denner, a labourer's daughter, ten years wed to William Radford." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1850s.
>
> Audio: her voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I66.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I66.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I66.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I66": { "video": "assets/films/I66.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Isaac Harvey (born about 1807)

4× great-grandfather of Elodie. Record id `@I67@`.

What the site's film says, from the record:
- Hello. I'm Isaac Harvey.
- I was probably born in Lyminge or Womenswold, Kent, about 1807. _(probable)_
- My world: the Swing riots in Kent, 1830.
- My son William Quested was born in Woodnesborough, Kent, on 16 January 1832.
- I'm Elodie's 4× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1830s waves and introduces himself in Womenswold, in about 1837.
>
> Subject: an ordinary man, about 30 years old, in a smock frock over a waistcoat, cord trousers and a low felt hat. A cornfield and a hay-rick behind him. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Isaac Harvey, a labourer. They've built a new union workhouse down at Bridge." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1830s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I67.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I67.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I67.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I67": { "video": "assets/films/I67.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Rebecca Drayson (born about 1813)

4× great-grandmother of Elodie. Record id `@I68@`.

What the site's film says, from the record:
- Hello. I'm Rebecca Drayson.
- I was born in Lyminge, Kent, about 1813.
- My world: the Swing riots in Kent, 1830.
- My son William Quested was born in Woodnesborough, Kent, on 16 January 1832.
- I'm Elodie's 4× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1840s waves and introduces herself in Womenswold, in about 1843.
>
> Subject: an ordinary woman, about 30 years old, in a long plain dress with a fitted bodice and a full skirt (no hoops), a shawl, an apron and a close bonnet over a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Rebecca Drayson, wife to Isaac Harvey, and our new baby is Charles." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1840s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I68.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I68.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I68.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I68": { "video": "assets/films/I68.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Eliza Harvey (born about 1837–1840)

4× great-aunt of Elodie. Record id `@I69@`.

What the site's film says, from the record:
- Hello. I'm Eliza Harvey.
- The file guesses I was born in the Womenswold and Barham area, Bridge district, about 1837–1840. _(a guess in the file)_
- My world: the Great Exhibition, 1851.
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- I'm Elodie's 4× great-aunt.

Start frame (optional, for image-to-video): `assets/images/rijks-canterbury-street.jpg`: A street in Canterbury, photograph by John Muir Wood. Wood, John Muir. Rijksmuseum, Amsterdam (via Europeana). Public Domain Mark 1.0.

**Prompt**

> An ordinary woman of the 1860s waves and introduces herself in Womenswold, in about 1867.
>
> Subject: an ordinary woman, about 30 years old, in a long plain dress with a fitted bodice and a full skirt (no hoops), a shawl, an apron and a close bonnet over a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Eliza Harvey. Come September, whole families here go hop-picking, babies and all." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I69.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I69.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I69.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I69": { "video": "assets/films/I69.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Mercy Harvey (born 1839)

4× great-aunt of Elodie. Record id `@I70@`.

What the site's film says, from the record:
- Hello. I'm Mercy Harvey.
- I was probably born in the Womenswold and Barham area, Bridge district, in 1839. _(probable)_
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-aunt.

Start frame (optional, for image-to-video): `assets/images/rijks-canterbury-street.jpg`: A street in Canterbury, photograph by John Muir Wood. Wood, John Muir. Rijksmuseum, Amsterdam (via Europeana). Public Domain Mark 1.0.

**Prompt**

> An ordinary woman of the 1860s waves and introduces herself in Birchington, in about 1861.
>
> Subject: an ordinary woman, about 22 years old, in a print dress, a white apron and a white cap. She holds a pewter tankard. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the square at Birchington, near Margate, on the north Kent coast: flint cottages and a coaching inn.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Mercy Harvey, Barham born, and barmaid here at the Powell Arms." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I70.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I70.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I70.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I70": { "video": "assets/films/I70.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Thomas Harvey (born 1840)

4× great-uncle of Elodie. Record id `@I71@`.

What the site's film says, from the record:
- Hello. I'm Thomas Harvey.
- I was probably born in the Womenswold and Barham area, Bridge district, in 1840. _(probable)_
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1870s waves and introduces himself in Womenswold, in about 1870.
>
> Subject: an ordinary man, about 30 years old, in a hard felt billycock (bowler) hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: men at work in a cornfield on the chalk downs, a hay-rick and a flint barn.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Thomas Harvey. Parliament's passed a law to put a school within reach of every child." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I71.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I71.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I71.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I71": { "video": "assets/films/I71.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## John Harvey (born 1842)

4× great-uncle of Elodie. Record id `@I72@`.

What the site's film says, from the record:
- Hello. I'm John Harvey.
- I was probably born in the Womenswold and Barham area, Bridge district, in 1842. _(probable)_
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1870s waves and introduces himself in Womenswold, in about 1872.
>
> Subject: an ordinary man, about 30 years old, in a hard felt billycock (bowler) hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: men at work in a cornfield on the chalk downs, a hay-rick and a flint barn.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm John Harvey. This year Kent's farm labourers have formed a union." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I72.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I72.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I72.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I72": { "video": "assets/films/I72.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## James Head Harvey (born 1845)

4× great-uncle of Elodie. Record id `@I73@`.

What the site's film says, from the record:
- Hello. I'm James Head Harvey.
- The file guesses I was born in the Womenswold and Barham area, Bridge district, in 1845. _(a guess in the file)_
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1870s waves and introduces himself in Womenswold, in about 1875.
>
> Subject: an ordinary man, about 30 years old, in a hard felt billycock (bowler) hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: men at work in a cornfield on the chalk downs, a hay-rick and a flint barn.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm James Harvey. Kent grows more hops than all the rest of England together." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I73.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I73.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I73.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I73": { "video": "assets/films/I73.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Sarah Ann Harvey (born 1846)

4× great-aunt of Elodie. Record id `@I74@`.

What the site's film says, from the record:
- Hello. I'm Sarah Ann Harvey.
- I was probably born in the Womenswold and Barham area, Bridge district, in 1846. _(probable)_
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-aunt.

Start frame (optional, for image-to-video): `assets/images/rijks-canterbury-street.jpg`: A street in Canterbury, photograph by John Muir Wood. Wood, John Muir. Rijksmuseum, Amsterdam (via Europeana). Public Domain Mark 1.0.

**Prompt**

> An ordinary girl of the 1860s waves and introduces herself in Birchington, in about 1861.
>
> Subject: an ordinary girl, about 15 years old, in a plain print dress, a white apron and a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the square at Birchington, near Margate, on the north Kent coast: flint cottages and a coaching inn.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Sarah Ann Harvey. I'm fifteen, and in service at the inn with my sister Mercy." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I74.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I74.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I74.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I74": { "video": "assets/films/I74.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary girl of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Rebecca Harvey (born 1849)

4× great-aunt of Elodie. Record id `@I75@`.

What the site's film says, from the record:
- Hello. I'm Rebecca Harvey.
- I was probably born in the Womenswold and Barham area, Bridge district, in 1849. _(probable)_
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1870s waves and introduces herself in Womenswold, in about 1879.
>
> Subject: an ordinary woman, about 30 years old, in a dark bodice buttoned to the neck, a long plain skirt, a full apron, a shawl, and a white cap or sunbonnet over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Rebecca Harvey. It's rained all summer, and the corn still isn't in." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I75.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I75.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I75.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I75": { "video": "assets/films/I75.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Ruth Harvey (born 1851)

4× great-aunt of Elodie. Record id `@I76@`.

What the site's film says, from the record:
- Hello. I'm Ruth Harvey.
- I was probably born in the Womenswold and Barham area, Bridge district, in 1851. _(probable)_
- My world: the Education Act, 1880: school to age ten.
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- I'm Elodie's 4× great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1880s waves and introduces herself in Womenswold, in about 1881.
>
> Subject: an ordinary woman, about 30 years old, in a dark bodice buttoned to the neck, a long plain skirt, a full apron, a shawl, and a white cap or sunbonnet over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Ruth Harvey. My brother Charles has a new baby girl called Ruth, like me." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1880s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I76.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I76.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I76.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I76": { "video": "assets/films/I76.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Israel Harvey (born 1855)

4× great-uncle of Elodie. Record id `@I77@`.

What the site's film says, from the record:
- Hello. I'm Israel Harvey.
- I was probably born in the Womenswold and Barham area, Bridge district, in 1855. _(probable)_
- My world: the Education Act, 1880: school to age ten.
- My world: the Whitstable Oyster Fishery Company Act, 1896.
- I'm Elodie's 4× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1880s waves and introduces himself in Womenswold, in about 1885.
>
> Subject: an ordinary man, about 30 years old, in a hard felt billycock (bowler) hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: men at work in a cornfield on the chalk downs, a hay-rick and a flint barn.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Israel Harvey. This year, many farm labourers vote for the first time." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1880s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I77.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I77.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I77.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I77": { "video": "assets/films/I77.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Olive Weston Harvey (born 1888)

3× great-aunt of Elodie. Record id `@I78@`.

What the site's film says, from the record:
- Hello. I'm Olive Weston Harvey.
- I was born in the Bridge district, Kent, in 1888.
- My world: Queen Victoria dies, 1901.
- My world: influenza, 1918–19.
- I'm Elodie's 3× great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1910s waves and introduces herself in Whitstable, in about 1918.
>
> Subject: an ordinary woman, about 30 years old, in a blouse and long jacket, a mid-calf skirt, laced boots, and a brimmed hat over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky. In the background, not with her: women at cottage doors and a line of washing between weatherboard houses.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Hello. I'm Olive Weston Harvey. With the war on, we've ration cards for sugar and meat." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement. Clothes, buildings and objects true to the 1910s.
>
> Audio: her voice, with a broad Kentish country accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I78.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I78.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I78.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I78": { "video": "assets/films/I78.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Ferne Rita Glenn (1920–2005)

Great-grandmother of Elodie. Record id `@I79@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Ferne Rita Glenn.
- I was born in Chipman, Queens County, in 1920.
- My son Glenn Robert was born in Windsor, Ontario, on 7 July 1945.
- I died in the Dr. Everett Chalmers Hospital, Fredericton, on 28 May 2005, in my eighties.
- I'm Elodie's great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1960s waves and introduces herself in Fredericton, in about 1962.
>
> Subject: an ordinary woman, about 42 years old, in a nurse's white uniform and cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a tree-lined street in Fredericton, New Brunswick, by the Saint John River.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Hello. I'm Ferne Rita Glenn. After years in Windsor, I'm nursing at the Victoria Public Hospital." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain. Clothes, buildings and objects true to the 1960s.
>
> Audio: her voice, with a Maritime Canadian accent; the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I79.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I79.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I79.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I79": { "video": "assets/films/I79.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## George Colman Stevens (1920–1984)

Great-grandfather of Elodie. Record id `@I80@`.

What the site's film says, from the record:
- Hello. I'm George Colman Stevens.
- I was born in 1920.
- My son Glenn Robert was born in Windsor, Ontario, on 7 July 1945.
- I died in 1984, in my sixties.
- I'm Elodie's great-grandfather.

Start frame (optional, for image-to-video): `assets/images/windsor-ontario-uaw-strike-1945.jpg`: Striking car workers block Sandwich Street, Windsor, Ontario, 1945. Cec Southward (d. 1993) for The Windsor Star. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary man of the 1940s waves and introduces himself in Windsor, in about 1945.
>
> Subject: an ordinary man, about 25 years old, in a fedora hat, a broad-shouldered 1940s suit, a shirt and tie. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a street in Windsor, Ontario. In the background, not with him: a car plant with workers changing shift.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent, he says: "Hello. I'm George Colman Stevens. Ferne and I have a new baby boy, Glenn." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1940s.
>
> Audio: his voice, with a Canadian accent; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I80.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I80.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I80.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I80": { "video": "assets/films/I80.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Leslie David Glenn (1883–1952)

Great-great-grandfather of Elodie. Record id `@I81@`.

What the site's film says, from the record:
- Hello. I'm Leslie David Glenn.
- I was born in Chipman, Queens County, on 25 February 1883.
- I married Isobel Carlin in Saint John, Saint John County, on 24 June 1907.
- I died in Chipman, Queens County, on 22 January 1952, in my sixties.
- I'm Elodie's great-great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1910s waves and introduces himself in Chipman, in about 1913.
>
> Subject: an ordinary man, about 30 years old, in a soft felt hat, a wool work shirt, a waistcoat, braces, wool trousers and heavy boots. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with him: a log drive on the river and a sawmill.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, he says: "Hello. I'm Leslie David Glenn, Chipman born. The railway here carries coal from the Minto mines." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1910s.
>
> Audio: his voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I81.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I81.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I81.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I81": { "video": "assets/films/I81.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Isobel Carlin (1889–1960)

Great-great-grandmother of Elodie. Record id `@I82@`.

What the site's film says, from the record:
- Hello. I'm Isobel Carlin.
- I was born in Saint John, Saint John County, on 13 September 1889.
- I married Leslie David Glenn in Saint John, Saint John County, on 24 June 1907.
- I died in Saint John, Saint John County, on 12 March 1960, in my seventies.
- I'm Elodie's great-great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1910s waves and introduces herself in Chipman, in about 1919.
>
> Subject: an ordinary woman, about 30 years old, in a cotton house dress to the mid-calf, an apron, and hair pinned up. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Hello. I'm Isobel Carlin, a Saint John girl. I married Leslie Glenn at seventeen." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement. Clothes, buildings and objects true to the 1910s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I82.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I82.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I82.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I82": { "video": "assets/films/I82.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Joseph John Josiah Glenn (1849–1929)

3× great-grandfather of Elodie. Record id `@I83@`.

What the site's film says, from the record:
- Hello. I'm Joseph John Josiah Glenn.
- I was born in Chipman, Queens County, in November 1849.
- My son Leslie David was born in Chipman, Queens County, on 25 February 1883.
- I died in Chipman, Queens County, in 1929, aged about 80.
- I'm Elodie's 3× great-grandfather.

Start frame (optional, for image-to-video): `assets/images/nb-ship-lagertha.jpg`: The brig Lagertha, built at Clifton, New Brunswick, in 1864. Norsk Maritimt Museum, Oslo (via DigitaltMuseum and Europeana). Public Domain Mark 1.0.

**Prompt**

> An ordinary man of the 1870s waves and introduces himself in Chipman, in about 1879.
>
> Subject: an ordinary man, about 30 years old, in a wide-brimmed felt hat, a homespun wool shirt, braces, wool trousers and heavy boots. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with him: a cleared field, a log pile and spruce woods.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, he says: "Good day. I'm Joseph John Josiah Glenn. Chipman has its own sawmill these days." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: his voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I83.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I83.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I83.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I83": { "video": "assets/films/I83.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Jennie Fulton (1850–1922)

3× great-grandmother of Elodie. Record id `@I84@`.

What the site's film says, from the record:
- Hello. I'm Jennie Fulton.
- I was born in Canada in 1850.
- My son Leslie David was born in Chipman, Queens County, on 25 February 1883.
- I died in New Brunswick in 1922, in my seventies.
- I'm Elodie's 3× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/canada-railway-snow-1880.jpg`: A train crossing the St Lawrence in snow, Canada, about 1880. Wellcome Collection. Public Domain Mark.

**Prompt**

> An ordinary woman of the 1880s waves and introduces herself in Chipman, in about 1880.
>
> Subject: an ordinary woman, about 30 years old, in a long plain cotton dress with a high neck, a full apron, and hair pinned up. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, she says: "Good day. I'm Jennie Fulton, wife to Joseph Glenn, keeping house on the Salmon River." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1880s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I84.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I84.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I84.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I84": { "video": "assets/films/I84.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Matthew Glenn (1816–1911)

4× great-grandfather of Elodie. Record id `@I85@`.

What the site's film says, from the record:
- Hello. I'm Matthew Glenn.
- I was born in Ireland in 1816.
- My son Joseph John Josiah was born in Chipman, Queens County, in November 1849.
- I died on 12 September 1911, in my nineties.
- I'm Elodie's 4× great-grandfather.

Start frame (optional, for image-to-video): `assets/images/nb-ship-lagertha.jpg`: The brig Lagertha, built at Clifton, New Brunswick, in 1864. Norsk Maritimt Museum, Oslo (via DigitaltMuseum and Europeana). Public Domain Mark 1.0.

**Prompt**

> An ordinary man of the 1850s waves and introduces himself in Chipman, in about 1850.
>
> Subject: an ordinary man, about 34 years old, in a wide-brimmed felt hat, a homespun wool shirt, braces, wool trousers and heavy boots. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with him: a cleared field, a log pile and spruce woods.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In an Irish accent, he says: "Good day. I'm Matthew Glenn, out from Ireland. Come spring, the men drive logs down the Salmon River." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1850s.
>
> Audio: his voice, with an Irish accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I85.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I85.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I85.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I85": { "video": "assets/films/I85.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Isabella Whitney (1816–1903)

4× great-grandmother of Elodie. Record id `@I86@`.

What the site's film says, from the record:
- Hello. I'm Isabella Whitney.
- I was born in Nova Scotia in 1816.
- My son Joseph John Josiah was born in Chipman, Queens County, in November 1849.
- I died in Chipman, Queens County, on 22 January 1903, in my eighties.
- I'm Elodie's 4× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/nb-ship-lagertha.jpg`: The brig Lagertha, built at Clifton, New Brunswick, in 1864. Norsk Maritimt Museum, Oslo (via DigitaltMuseum and Europeana). Public Domain Mark 1.0.

**Prompt**

> An ordinary woman of the 1850s waves and introduces herself in Chipman, in about 1850.
>
> Subject: an ordinary woman, about 34 years old, in a plain long dress of homespun, a full apron, a shawl, and a white cap over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Good day. I'm Isabella Whitney, from Nova Scotia. Our baby Joseph was born here last fall." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1850s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I86.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I86.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I86.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I86": { "video": "assets/films/I86.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Bernice Rena Glenn (1908–1995)

Great-great-aunt of Elodie. Record id `@I89@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Bernice Rena Glenn.
- I was born in Chipman, Queens County, on 16 May 1908.
- My world: the Salk polio vaccine, 1955.
- I died in Queens County, New Brunswick, in 1995, in my eighties.
- I'm Elodie's great-great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1930s waves and introduces herself in Chipman, in about 1938.
>
> Subject: an ordinary woman, about 30 years old, in a cotton print house dress, a cardigan and an apron, her hair waved. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Hello. I'm Bernice Rena Glenn, the eldest of Leslie and Bella Glenn's ten children." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1930s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I89.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I89.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I89.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I89": { "video": "assets/films/I89.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Hollie Josiah Glenn (1910–1990)

Great-great-uncle of Elodie. Record id `@I90@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Hollie Josiah Glenn.
- I was born in New Brunswick on 7 March 1910.
- My world: the Salk polio vaccine, 1955.
- I died in Chipman, Queens County, on 22 January 1990, aged about 80.
- I'm Elodie's great-great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1940s waves and introduces himself in Chipman, in about 1940.
>
> Subject: an ordinary man, about 30 years old, in a peaked cap, a plaid wool work shirt, braces, work trousers and boots. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with him: a log drive on the river and a sawmill.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, he says: "Hello. I'm Hollie Josiah Glenn. I share the name Josiah with my grandfather, Joseph John Josiah." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1940s.
>
> Audio: his voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I90.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I90.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I90.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I90": { "video": "assets/films/I90.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Matilda Jane Glenn (1911–2009)

Great-great-aunt of Elodie. Record id `@I91@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Matilda Jane Glenn.
- I was born in New Brunswick on 11 August 1911.
- My world: the Salk polio vaccine, 1955.
- I died in Fredericton, York County, on 12 February 2009, in my nineties.
- I'm Elodie's great-great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1940s waves and introduces herself in Chipman, in about 1941.
>
> Subject: an ordinary woman, about 30 years old, in a cotton print house dress, a cardigan and an apron, her hair waved. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Hello. I'm Matilda Jane Glenn, but everybody calls me Tillie, here in Chipman." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1940s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I91.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I91.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I91.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I91": { "video": "assets/films/I91.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Muriel Annie Glenn (1913–2004)

Great-great-aunt of Elodie. Record id `@I92@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Muriel Annie Glenn.
- I was born in Chipman, Queens County, on 19 August 1913.
- My world: the Salk polio vaccine, 1955.
- I died in Oeo, Taranaki, on 8 December 2004, in my nineties.
- I'm Elodie's great-great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1940s waves and introduces herself in Chipman, in about 1943.
>
> Subject: an ordinary woman, about 30 years old, in a cotton print house dress, a cardigan and an apron, her hair waved. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Hello. I'm Muriel Annie Glenn. There's rationing on, and now even meat needs coupons." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1940s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I92.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I92.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I92.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I92": { "video": "assets/films/I92.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Everett Leslie Glenn (1916–1989)

Great-great-uncle of Elodie. Record id `@I93@`.

What the site's film says, from the record:
- Hello. I'm Everett Leslie Glenn.
- I was born in Chipman, Queens County, on 4 March 1916.
- My world: the Salk polio vaccine, 1955.
- I died in New Brunswick in 1989, in my seventies.
- I'm Elodie's great-great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1940s waves and introduces himself in Chipman, in about 1946.
>
> Subject: an ordinary man, about 30 years old, in a peaked cap, a plaid wool work shirt, braces, work trousers and boots. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with him: a log drive on the river and a sawmill.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, he says: "Hello. I'm Everett Leslie Glenn. Mothers here get the new baby bonus now." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1940s.
>
> Audio: his voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I93.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I93.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I93.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I93": { "video": "assets/films/I93.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Otty Edwin Glenn (1923–2012)

Great-great-uncle of Elodie. Record id `@I94@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Otty Edwin Glenn.
- I was born in Chipman, Queens County, on 7 September 1923.
- My world: the Moon landing, 1969.
- I died in Quispamsis, Kings County, on 31 October 2012, in my eighties.
- I'm Elodie's great-great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1950s waves and introduces himself in Chipman, in about 1953.
>
> Subject: an ordinary man, about 30 years old, in a peaked cap, a plaid flannel shirt, work trousers and boots. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with him: a log drive on the river and a sawmill.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, he says: "Hello. I'm Otty Edwin Glenn. This summer the whole country heard the young Queen crowned." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain. Clothes, buildings and objects true to the 1950s.
>
> Audio: his voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I94.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I94.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I94.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I94": { "video": "assets/films/I94.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Juanita Constance Glenn (1929–2020)

Great-great-aunt of Elodie. Record id `@I95@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Juanita Constance Glenn.
- I was born in Queens County, New Brunswick, in 1929.
- My world: the Moon landing, 1969.
- I died in Vancouver, British Columbia, on 3 January 2020, in my nineties.
- I'm Elodie's great-great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1950s waves and introduces herself in Chipman, in about 1959.
>
> Subject: an ordinary woman, about 30 years old, in a 1950s cotton shirtwaist dress and a cardigan, her hair set. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Hello. I'm Juanita Constance Glenn. My sister Ferne is a nurse, away in Windsor, Ontario." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain. Clothes, buildings and objects true to the 1950s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I95.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I95.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I95.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I95": { "video": "assets/films/I95.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Helen Glenn (Deceased · date not recorded)

Great-great-aunt of Elodie. Record id `@I96@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Helen Glenn.
- The file keeps no dates for me. My father Leslie David was born in Chipman, Queens County, on 25 February 1883.
- My world: the 1890s.
- My world: the 1900s.
- I'm Elodie's great-great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1950s waves and introduces herself in Chipman, in about 1950.
>
> Subject: an ordinary woman, an adult, in a 1950s cotton shirtwaist dress and a cardigan, her hair set. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with her: a farmhouse with a vegetable garden, hens and a cow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, she says: "Hello. I'm Helen Glenn. Since last year, Newfoundland has been part of Canada too." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain. Clothes, buildings and objects true to the 1950s.
>
> Audio: her voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I96.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I96.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I96.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I96": { "video": "assets/films/I96.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Vernon Glenn (Deceased · date not recorded)

Great-great-uncle of Elodie. Record id `@I97@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Vernon Glenn.
- The file keeps no dates for me. My father Leslie David was born in Chipman, Queens County, on 25 February 1883.
- My world: the 1890s.
- My world: the 1900s.
- I'm Elodie's great-great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1950s waves and introduces himself in Chipman, in about 1950.
>
> Subject: an ordinary man, an adult, in a peaked cap, a plaid flannel shirt, work trousers and boots. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods. In the background, not with him: a log drive on the river and a sawmill.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Maritime Canadian accent, from New Brunswick, he says: "Hello. I'm Vernon Glenn, one of four brothers: Hollie, Everett, Otty and me." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain. Clothes, buildings and objects true to the 1950s.
>
> Audio: his voice, with a Maritime Canadian accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I97.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I97.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I97.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I97": { "video": "assets/films/I97.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Quested Harvey (born 16 January 1832)

4× great-uncle of Elodie. Record id `@I98@`.

What the site's film says, from the record:
- Hello. I'm William Quested Harvey.
- I was born in Woodnesborough, Kent, on 16 January 1832.
- My world: the Great Exhibition, 1851.
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- I'm Elodie's 4× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1860s waves and introduces himself in Woodnesborough, in about 1862.
>
> Subject: an ordinary man, about 30 years old, in a low-crowned felt hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: men at work in a cornfield on the chalk downs, a hay-rick and a flint barn.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm William Quested Harvey, christened in this parish, the eldest of Isaac Harvey's sons." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I98.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I98.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I98.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I98": { "video": "assets/films/I98.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Mary Harvey (born about 1834)

4× great-aunt of Elodie. Record id `@I99@`.

What the site's film says, from the record:
- Hello. I'm Mary Harvey.
- I was probably born in Kent about 1834. _(probable)_
- My world: the Great Exhibition, 1851.
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- I'm Elodie's 4× great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1860s waves and introduces herself in Womenswold, in about 1864.
>
> Subject: an ordinary woman, about 30 years old, in a long plain dress with a fitted bodice and a full skirt (no hoops), a shawl, an apron and a close bonnet over a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Mary Harvey. The new railway from Canterbury to Dover runs close by now." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I99.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I99.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I99.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I99": { "video": "assets/films/I99.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Harvey (No dates in the file)

5× great-grandfather of Elodie. Record id `@I100@`.

What the site's film says, from the record:
- Hello. I'm William Harvey.
- My son Isaac was born in Lyminge or Womenswold, Kent, about 1807. _(probable)_
- My world: the Swing riots in Kent, 1830.
- My world: the Canterbury & Whitstable Railway, 1830.
- I'm Elodie's 5× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the decade 1800-1809 waves and introduces himself in Womenswold, in about 1807.
>
> Subject: an ordinary man, an adult, in a round felt hat, a plain short coat, waistcoat, neckcloth, breeches, stockings and buckled shoes. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with him: men at work in a cornfield on the chalk downs, a hay-rick and a flint barn.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm William Harvey. Up on Barham Downs, the Admiralty telegraph signals to London." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the decade 1800-1809.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I100.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I100.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I100.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I100": { "video": "assets/films/I100.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Sarah Beer (No dates in the file)

5× great-grandmother of Elodie. Record id `@I101@`.

What the site's film says, from the record:
- Hello. I'm Sarah Beer.
- My son Isaac was born in Lyminge or Womenswold, Kent, about 1807. _(probable)_
- My world: the Swing riots in Kent, 1830.
- My world: the Canterbury & Whitstable Railway, 1830.
- I'm Elodie's 5× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/hop-picking-1.jpg`: Cutting and harvesting hops. Aquatint by W. H. Pyne, about 1804. Wellcome Collection. Public Domain Mark 1.0.

**Prompt**

> An ordinary woman of the decade 1800-1809 waves and introduces herself in Womenswold, in about 1807.
>
> Subject: an ordinary woman, an adult, in a high-waisted gown of printed cotton, a white cap, a shawl over the shoulders and an apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Sarah Beer, William Harvey's wife. Our boy Isaac was christened here last year." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the decade 1800-1809.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I101.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I101.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I101.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I101": { "video": "assets/films/I101.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Isaac Harvey (baptised 20 January 1833)

4× great-uncle of Elodie. Record id `@I102@`.

What the site's film says, from the record:
- Hello. I'm Isaac Harvey.
- I was baptised in Womenswold, Kent, on 20 January 1833.
- My world: the Great Exhibition, 1851.
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- I'm Elodie's 4× great-uncle.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> A young mother of the 1830s holds up her baby son at the door of a small flint village church in Womenswold, Kent, on a winter's day in January 1833.
>
> Subject: an ordinary young countrywoman of about twenty, in a plain dark wool gown, a shawl crossed over her shoulders and a close white cap under a plain straw bonnet, holding a baby in a long white christening gown and a knitted shawl. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the porch of a small flint village church, in a churchyard on the chalk downs of east Kent; bare trees and a grey winter sky. In the background, not with her: a farm cart in the lane and a flint barn.
>
> Action: She looks down at the baby, then turns to the camera with a shy smile. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "This is our Isaac. He was christened today, here at Womenswold." She rocks the baby gently.
>
> Camera: medium shot at eye level, a slow steady push-in, with her and the baby kept in the centre of the frame.
>
> Style: the look of a hand-coloured early photograph come to life: soft, muted, slightly faded colour, gentle grain. Clothes, buildings and objects true to the 1830s.
>
> Audio: her voice, with a broad Kentish country accent; a little wind and rooks in the trees. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I102.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I102.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I102.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I102": { "video": "assets/films/I102.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Ernest Millington (1945–2018)

Birth great-grandfather of Elodie. Record id `@I103@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Ernest Millington.
- I was probably born in Wales in 1945. _(probable)_
- My daughter Teena was born in 1972. _(probable)_
- I probably died in 2018, in my seventies. _(probable)_
- I'm Elodie's birth great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1960s waves and introduces himself in Wales, in about 1965.
>
> Subject: an ordinary man, about 20 years old, in a sports jacket, a pullover, an open-necked shirt and grey trousers, his hair short. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a street of a small Welsh town. In the background, not with him: green hills and a distant works chimney.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a soft Welsh border accent of the Wye valley, gently lilting, he says: "Hello. I'm Ernest Millington. My father was born at Forden, and my mother came from Swindon." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a 1960s or 1970s Super 8 colour home movie: warm, slightly faded colour, soft grain. Clothes, buildings and objects true to the 1960s.
>
> Audio: his voice, with a soft Welsh border accent of the Wye valley; the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I103.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I103.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I103.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I103": { "video": "assets/films/I103.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Teena Millington (1972–1987)

Birth great-aunt of Elodie. Record id `@I104@`.

What the site's film says, from the record:
- This is Teena Millington.
- Teena was probably born in 1972. _(probable)_
- Her world: the late twentieth century.
- She probably died in 1987, aged about 15. _(probable)_
- She is Elodie's birth great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary girl of the 1980s waves and introduces herself in Ontario, in about 1986.
>
> Subject: an ordinary girl, about 14 years old, in mid-1980s teenage clothes: jeans, a loose sweatshirt and white sneakers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a quiet residential street in a small Ontario town in the mid-1980s, clapboard houses and maple trees.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent, she says: "Hello. I'm Teena Millington." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a home video camcorder of the 1980s or 1990s: soft video colour. Clothes, buildings and objects true to the 1980s.
>
> Audio: her voice, with a Canadian accent; the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I104.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I104.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I104.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I104": { "video": "assets/films/I104.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary girl of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Samuel Jenner (No dates in the file)

4× great-grandfather of Elodie. Record id `@I107@`.

What the site's film says, from the record:
- Hello. I'm Samuel Jenner.
- My daughter Fanny was born in Tunstall, Kent, about 1846.
- My world: the Great Exhibition, 1851.
- My world: Whitstable sends up to 80 million oysters a year to Billingsgate, 1850s.
- I'm Elodie's 4× great-grandfather.

Start frame (optional, for image-to-video): `assets/images/hop-picking-2.jpg`: Hop pickers at work. Colour print after A. Hunt, 1850s. Wellcome Collection. Public Domain Mark 1.0.

**Prompt**

> An ordinary man of the 1850s waves and introduces himself in Bekesbourne, in about 1850.
>
> Subject: an ordinary man, about 27 years old, in shirt sleeves, a waistcoat, cord trousers and a low felt hat. He holds a spade and wears a gardener's green baize apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the walled kitchen garden of a country house at Bekesbourne, near Canterbury, Kent: fruit trees trained on old brick walls, rows of vegetables.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, he says: "Good day. I'm Samuel Jenner, gardener at Howletts. Eliza and I have Fanny, Thomas, and now baby James." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1850s.
>
> Audio: his voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I107.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I107.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I107.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I107": { "video": "assets/films/I107.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Eliza Jenner (about 1819–1854)

4× great-grandmother of Elodie. Record id `@I108@`.

What the site's film says, from the record:
- Hello. I'm Eliza Jenner.
- I was probably born about 1819. _(probable)_
- My daughter Fanny was born in Tunstall, Kent, about 1846.
- I probably died in Bekesbourne, Kent, on 14 May 1854, in my thirties. _(probable)_
- I'm Elodie's 4× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1840s waves and introduces herself in Bekesbourne, in about 1849.
>
> Subject: an ordinary woman, about 30 years old, in a long plain dress with a fitted bodice and a full skirt (no hoops), a shawl, an apron and a close bonnet over a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a lane at Bekesbourne, near Canterbury, Kent: hop gardens, a flint church and the park of a country house. In the background, not with her: women and children picking hops into a bin in a hop garden.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: "Good day. I'm Eliza Jenner. My husband Samuel keeps the gardens at Howletts, the great house." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight. Clothes, buildings and objects true to the 1840s.
>
> Audio: her voice, with a broad Kentish country accent; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I108.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I108.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I108.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I108": { "video": "assets/films/I108.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Radford (about 1801–1861)

5× great-grandfather of Elodie. Record id `@I109@`.

What the site's film says, from the record:
- Hello. I'm William Radford.
- I was probably born in Sidmouth, Devon, about 1801. _(probable)_
- I was probably a painter. _(probable)_
- I probably died in Sidmouth, Devon, on 12 May 1861, aged about 60. _(probable)_
- I'm Elodie's 5× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1830s waves and introduces himself in Sidmouth, in about 1831.
>
> Subject: an ordinary man, about 30 years old, in a round felt hat, a short jacket, waistcoat, a neckerchief and trousers. He carries a paint pot and a brush, his apron spotted with paint. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Sidmouth, Devon, red cliffs behind.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Good day. I'm William Radford, painter. Princess Victoria spent a winter here as a baby." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1830s.
>
> Audio: his voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I109.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I109.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I109.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I109": { "video": "assets/films/I109.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Harriet Radford (No dates in the file)

5× great-grandmother of Elodie. Record id `@I110@`.

What the site's film says, from the record:
- Hello. I'm Harriet Radford.
- My son William was born in Sidmouth, Devon, about 1829. _(probable)_
- My world: the Reform Act, 1832.
- My world: the Great Exhibition, 1851.
- I'm Elodie's 5× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/sidmouth-york-hotel-library-1832.jpg`: The York Hotel and library on the seafront, Sidmouth, Devon, 1832. W. H. Bartlett (artist); P. Heath (engraver). Internet Archive. Public domain.

**Prompt**

> An ordinary woman of the 1820s waves and introduces herself in Sidmouth, in about 1829.
>
> Subject: an ordinary woman, an adult, in a cotton gown with full sleeves, a white cap under a plain bonnet, a shawl and an apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Sidmouth, Devon, red cliffs behind. In the background, not with her: a woman at a cottage door working lace on a pillow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, she says: "Good day. I'm Harriet Radford, a painter's wife, with a baby boy, William." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1820s.
>
> Audio: her voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I110.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I110.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I110.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I110": { "video": "assets/films/I110.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Denner (No dates in the file)

5× great-grandfather of Elodie. Record id `@I111@`.

What the site's film says, from the record:
- Hello. I'm William Denner.
- I married Mary Denner in Salcombe Regis, Devon, on 23 August 1825.
- My world: the Reform Act, 1832.
- My world: the Great Exhibition, 1851.
- I'm Elodie's 5× great-grandfather.

Start frame (optional, for image-to-video): `assets/images/sidmouth-york-hotel-library-1832.jpg`: The York Hotel and library on the seafront, Sidmouth, Devon, 1832. W. H. Bartlett (artist); P. Heath (engraver). Internet Archive. Public domain.

**Prompt**

> An ordinary man of the 1820s waves and introduces himself in Salcombe Regis, in about 1825.
>
> Subject: an ordinary man, an adult, in a smock frock, breeches and a round felt hat. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the combe at Salcombe Regis, near Sidmouth, Devon: a small stone church, red-earth fields and green hills running down to the sea.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Good day. I'm William Denner, a labourer, and this summer I marry Mary Farrant." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1820s.
>
> Audio: his voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I111.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I111.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I111.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I111": { "video": "assets/films/I111.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Mary Denner (No dates in the file)

5× great-grandmother of Elodie. Record id `@I112@`.

What the site's film says, from the record:
- Hello. I'm Mary Denner.
- I married William Denner in Salcombe Regis, Devon, on 23 August 1825.
- My world: the Reform Act, 1832.
- My world: the Great Exhibition, 1851.
- I'm Elodie's 5× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/sidmouth-high-peak-1830.jpg`: High Peak, the red cliff west of Sidmouth, Devon, 1830. Edmund Butcher (author); J. Wallis (publisher). Internet Archive. Public domain.

**Prompt**

> An ordinary woman of the 1820s waves and introduces herself in Salcombe Regis, in about 1825.
>
> Subject: an ordinary woman, an adult, in a cotton gown with full sleeves, a white cap under a plain bonnet, a shawl and an apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the combe at Salcombe Regis, near Sidmouth, Devon: a small stone church, red-earth fields and green hills running down to the sea. In the background, not with her: a woman at a cottage door working lace on a pillow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, she says: "Good day. I'm Mary Denner, Farrant that was. The women here make Honiton lace for the dealers." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1820s.
>
> Audio: her voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I112.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I112.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I112.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I112": { "video": "assets/films/I112.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## William Radford (about 1772–1846)

6× great-grandfather of Elodie. Record id `@I113@`.

What the site's film says, from the record:
- Hello. I'm William Radford.
- I was probably born about 1772. _(probable)_
- I married Susan Webber in Sidmouth, Devon, on 26 January 1797.
- I probably died in Sidmouth, Devon, on 3 April 1846, in my seventies. _(probable)_
- I'm Elodie's 6× great-grandfather.

Start frame (optional, for image-to-video): `assets/images/sidmouth-1796.jpg`: Sidmouth, Devon, from the cliffs, about 1796. J. Walker (publisher), The Copper Plate Magazine. Internet Archive. Public domain.

**Prompt**

> An ordinary man of the decade 1800-1809 waves and introduces himself in Sidmouth, in about 1802.
>
> Subject: an ordinary man, about 30 years old, in a round felt hat, a plain short coat, waistcoat, neckcloth, breeches, stockings and buckled shoes. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Sidmouth, Devon, red cliffs behind. In the background, not with him: fishing boats on the beach and new villas going up on the hill.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, he says: "Good day. I'm William Radford. We've a baby boy, William, and there's peace with France at last." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the decade 1800-1809.
>
> Audio: his voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I113.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I113.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I113.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I113": { "video": "assets/films/I113.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Susan Webber (No dates in the file)

6× great-grandmother of Elodie. Record id `@I114@`.

What the site's film says, from the record:
- Hello. I'm Susan Webber.
- I married William Radford in Sidmouth, Devon, on 26 January 1797.
- My world: the 1800s.
- My world: the 1810s.
- I'm Elodie's 6× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/sidmouth-1796.jpg`: Sidmouth, Devon, from the cliffs, about 1796. J. Walker (publisher), The Copper Plate Magazine. Internet Archive. Public domain.

**Prompt**

> An ordinary woman of the 1790s waves and introduces herself in Sidmouth, in about 1797.
>
> Subject: an ordinary woman, an adult, in a high-waisted gown of printed cotton, a white cap, a shawl over the shoulders and an apron. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Sidmouth, Devon, red cliffs behind. In the background, not with her: a woman at a cottage door working lace on a pillow.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad Devon accent, a rolling West Country burr, she says: "Good day. I'm Susan Webber. William Radford and I were married this January, in Sidmouth church." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight. Clothes, buildings and objects true to the 1790s.
>
> Audio: her voice, with a broad Devon accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I114.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I114.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I114.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I114": { "video": "assets/films/I114.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Robert Hope (No dates in the file)

4× great-grandfather of Elodie. Record id `@I115@`.

What the site's film says, from the record:
- Hello. I'm Robert Hope.
- I probably married Elizabeth Davey in Beaumaris, Anglesey, on 22 December 1864. _(probable)_
- My world: the 1871 census.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-grandfather.

Start frame (optional, for image-to-video): `assets/images/beaumaris-from-bulkeley-park-c1860.jpg`: Beaumaris from Sir Richard Bulkeley's park, Anglesey, about 1860. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary man of the 1860s waves and introduces himself in Beaumaris, in about 1864.
>
> Subject: an ordinary man, an adult, in shirt sleeves, a waistcoat and a cloth cap. He wears a leather apron and holds a half-made boot. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the Green at Beaumaris, Anglesey: the castle walls on one side, the Menai Strait and the mountains of Snowdonia across the water.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a North Wales accent, lilting and Welsh, he says: "Good day. I'm Robert Hope, a shoemaker, and this December I'm to marry Elizabeth Davey." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: his voice, with a North Wales accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I115.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I115.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I115.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I115": { "video": "assets/films/I115.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Elizabeth Davey (No dates in the file)

4× great-grandmother of Elodie. Record id `@I116@`.

What the site's film says, from the record:
- Hello. I'm Elizabeth Davey.
- I probably married Robert Hope in Beaumaris, Anglesey, on 22 December 1864. _(probable)_
- My world: the 1871 census.
- My world: the Education Act, 1880: school to age ten.
- I'm Elodie's 4× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/beaumaris-from-bulkeley-park-c1860.jpg`: Beaumaris from Sir Richard Bulkeley's park, Anglesey, about 1860. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary woman of the 1860s waves and introduces herself in Beaumaris, in about 1864.
>
> Subject: an ordinary woman, an adult, in a long plain dress with a fitted bodice and a full skirt (no hoops), a shawl, an apron and a close bonnet over a white cap. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the seafront at Beaumaris, Anglesey. In the background, not with her: a terrace of seafront houses with a 'rooms to let' card in a window.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a North Wales accent, lilting and Welsh, she says: "Good day. I'm Elizabeth Davey. Every summer the Liverpool steamers bring visitors to our pier." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1860s.
>
> Audio: her voice, with a North Wales accent; gulls and small waves. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I116.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I116.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I116.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I116": { "video": "assets/films/I116.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Cyril Frederick Millington (1879–1958)

Birth 3× great-grandfather of Elodie. Record id `@I120@`.

What the site's film says, from the record:
- Hello. I'm Cyril Frederick Millington.
- I was born in Cirencester, Gloucestershire, in 1879.
- I married Rhoda Winifred W Owen in Forden, Montgomeryshire, in 1912.
- I died in Shrewsbury, Shropshire, in 1958, in my seventies.
- I'm Elodie's birth 3× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the decade 1900-1909 waves and introduces himself in Cirencester, in about 1909.
>
> Subject: an ordinary man, about 30 years old, in a cloth cap, a jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the market place at Cirencester, Gloucestershire. In the background, not with him: farm carts at the market place.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad West Country burr, he says: "Hello. I'm Cyril Frederick Millington, Cirencester born. Young gentlemen come here to learn farming at the College." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the decade 1900-1909.
>
> Audio: his voice, with a broad West Country burr; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I120.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I120.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I120.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I120": { "video": "assets/films/I120.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Rhoda Winifred W Owen (1889–1983)

Birth 3× great-grandmother of Elodie. Record id `@I121@`.

What the site's film says, from the record:
- Hello. I'm Rhoda Winifred W Owen.
- I was born on 9 August 1889.
- I married Cyril Frederick Millington in Forden, Montgomeryshire, in 1912.
- I died in Shrewsbury, Shropshire, in 1983, in my nineties.
- I'm Elodie's birth 3× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1910s waves and introduces herself in Forden, in about 1919.
>
> Subject: an ordinary woman, about 30 years old, in a blouse and long jacket, a mid-calf skirt, laced boots, and a brimmed hat over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a village in the hills of mid Wales. In the background, not with her: sheep on the hill pastures and a small stone farmhouse.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Welsh border accent of Montgomeryshire, soft and close to Shropshire speech, she says: "Hello. I'm Rhoda Winifred Owen. A widow, Mary Owen, brought me up, and I married Cyril Millington." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement. Clothes, buildings and objects true to the 1910s.
>
> Audio: her voice, with a Welsh border accent of Montgomeryshire; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I121.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I121.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I121.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I121": { "video": "assets/films/I121.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## John C D Millington (born 1913)

Birth great-great-grandfather of Elodie. Record id `@I122@`.

What the site's film says, from the record:
- Hello. I'm John C D Millington.
- I was born in Forden, Montgomeryshire, in 1913.
- My world: the General Strike, 1926.
- I married Marjorie T V Griffiths in Hay, Brecknockshire, in 1935.
- I'm Elodie's birth great-great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1930s waves and introduces himself in Forden, in about 1933.
>
> Subject: an ordinary man, about 20 years old, in a flat cap, a well-worn jacket, a pullover, a shirt and tie, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a village in the hills of mid Wales. In the background, not with him: sheep on the hill pastures and a small stone farmhouse.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Welsh border accent of Montgomeryshire, soft and close to Shropshire speech, he says: "Hello. I'm John Millington. Offa's Dyke, the old border bank, runs right through our parish." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1930s.
>
> Audio: his voice, with a Welsh border accent of Montgomeryshire; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I122.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I122.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I122.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I122": { "video": "assets/films/I122.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Marjorie T V Griffiths (1915–1964)

Birth great-great-grandmother of Elodie. Record id `@I123@`.

What the site's film says, from the record:
- Hello. I'm Marjorie T V Griffiths.
- I was born in Swindon, Wiltshire, in 1915.
- I married John C D Millington in Hay, Brecknockshire, in 1935.
- I died in Hay, Brecknockshire, in 1964, in my forties.
- I'm Elodie's birth great-great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1930s waves and introduces herself in Swindon, in about 1934.
>
> Subject: an ordinary woman, about 19 years old, in a calf-length dress with a fitted waist, a cardigan, and a small hat tipped over waved hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a terraced street in Swindon, Wiltshire, near the railway works. In the background, not with her: a clothing factory with girls coming out at the end of the shift.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad West Country burr, she says: "Hello. I'm Marjorie Griffiths. Come July, half the town goes off on Trip, the railway works holiday." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement. Clothes, buildings and objects true to the 1930s.
>
> Audio: her voice, with a broad West Country burr; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I123.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I123.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I123.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I123": { "video": "assets/films/I123.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Evaline Hodges (Deceased · date not recorded)

Great-grandmother of Elodie. Record id `@I124@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Evaline Hodges.
- My daughter Daphne Jean was born on 5 February 1939.
- My world: the Salk polio vaccine, 1955.
- My world: the Moon landing, 1969.
- I'm Elodie's great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1950s waves and introduces herself in Ontario, in about 1950.
>
> Subject: an ordinary woman, about 35 years old, in a 1950s dress with a fitted waist and a full skirt, her hair set. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a quiet residential street in a small Ontario town, clapboard houses and maple trees.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent, she says: "Hello. I'm Evaline Hodges, Ed's wife. We've two girls, and we live here in Ontario." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain. Clothes, buildings and objects true to the 1950s.
>
> Audio: her voice, with a Canadian accent; the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I124.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I124.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I124.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I124": { "video": "assets/films/I124.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Edward Hodges (Deceased · date not recorded)

Great-grandfather of Elodie. Record id `@I125@`.

**Not in the list to make: A clip made from a family photo is already on the site (data/imagined.json), so no imagined clip is needed.**

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Edward Hodges.
- My daughter Daphne Jean was born on 5 February 1939.
- My world: the Salk polio vaccine, 1955.
- My world: the Moon landing, 1969.
- I'm Elodie's great-grandfather.

---

## Albert William Griffiths (about 1886–1948)

Birth 3× great-grandfather of Elodie. Record id `@I126@`.

What the site's film says, from the record:
- Hello. I'm Albert William Griffiths.
- I was born in Wincanton, Somerset, about 1886.
- I married Ellen Selina Kemp in the Swindon district, Wiltshire, between October and December 1912.
- I died in Swindon, Wiltshire, between October and December 1948, in my sixties.
- I'm Elodie's birth 3× great-grandfather.

Start frame (optional, for image-to-video): `assets/images/swindon-town-station-early-1900s.jpg`: Swindon Town station on the Midland and South Western Junction Railway, early 1900s. Valentine's Series. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary man of the 1910s waves and introduces himself in Swindon, in about 1916.
>
> Subject: an ordinary man, about 30 years old, in a flat cap, a jacket and waistcoat, a shirt with collar and tie, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a terraced street in Swindon, Wiltshire, near the railway works. In the background, not with him: the long sheds of the railway works and a locomotive in steam.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad West Country burr, he says: "Hello. I'm Albert William Griffiths, Wincanton born. The railway works here are on war work now." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement. Clothes, buildings and objects true to the 1910s.
>
> Audio: his voice, with a broad West Country burr; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I126.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I126.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I126.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I126": { "video": "assets/films/I126.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Ellen Selina Kemp (1886–1975)

Birth 3× great-grandmother of Elodie. Record id `@I127@`.

What the site's film says, from the record:
- Hello. I'm Ellen Selina Kemp.
- I was born in Waltham Cross, Hertfordshire, on 15 October 1886.
- I married Albert William Griffiths in the Swindon district, Wiltshire, between October and December 1912.
- I died in Swindon, Wiltshire, between October and December 1975, in my eighties.
- I'm Elodie's birth 3× great-grandmother.

Start frame (optional, for image-to-video): `assets/images/swindon-town-station-early-1900s.jpg`: Swindon Town station on the Midland and South Western Junction Railway, early 1900s. Valentine's Series. Wikimedia Commons. Public domain.

**Prompt**

> An ordinary woman of the 1910s waves and introduces herself in Swindon, in about 1916.
>
> Subject: an ordinary woman, about 30 years old, in a blouse and long jacket, a mid-calf skirt, laced boots, and a brimmed hat over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a terraced street in Swindon, Wiltshire, near the railway works. In the background, not with her: a clothing factory with girls coming out at the end of the shift.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a West Country accent, she says: "Hello. I'm Ellen Selina Kemp, born in Hertfordshire. Albert and I have a baby girl, Marjorie." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement. Clothes, buildings and objects true to the 1910s.
>
> Audio: her voice, with a West Country accent; footsteps and the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I127.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I127.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I127.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I127": { "video": "assets/films/I127.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## John Griffiths (born about 1861)

Birth 4× great-grandfather of Elodie. Record id `@I128@`.

What the site's film says, from the record:
- Hello. I'm John Griffiths.
- I was born in Bristol, Gloucestershire, about 1861.
- My world: the Education Act, 1880: school to age ten.
- I was probably a shoemaker. _(probable)_
- I'm Elodie's birth 4× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1890s waves and introduces himself in Swindon, in about 1891.
>
> Subject: an ordinary man, about 30 years old, in shirt sleeves, a waistcoat and a cloth cap. He wears a leather apron and holds a half-made boot. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a terraced street in Swindon, Wiltshire, near the railway works.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad West Country burr, he says: "Good day. I'm John Griffiths, a shoemaker from Bristol. Alice and I have Fred, Alice, Albert and Stanley." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1890s.
>
> Audio: his voice, with a broad West Country burr; footsteps and a horse and cart in the distance; no motor traffic. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I128.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I128.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I128.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I128": { "video": "assets/films/I128.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Alice Unknown (born about 1860)

Birth 4× great-grandmother of Elodie. Record id `@I129@`.

What the site's film says, from the record:
- Hello. I'm Alice Unknown.
- I was born in Bristol, Gloucestershire, about 1860.
- My world: the Education Act, 1880: school to age ten.
- My son Albert William was born in Wincanton, Somerset, about 1886.
- I'm Elodie's birth 4× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1890s waves and introduces herself in Swindon, in about 1891.
>
> Subject: an ordinary woman, about 31 years old, in a blouse with full sleeves at the shoulder and a high collar, a long plain skirt, an apron, and hair pinned up under a small straw hat. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a terraced street in Swindon, Wiltshire, near the railway works. In the background, not with her: a clothing factory with girls coming out at the end of the shift.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad West Country burr, she says: "Good day. I'm Alice Griffiths, Bristol born. Our Albert was born at Wincanton, before we came here." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1890s.
>
> Audio: her voice, with a broad West Country burr; footsteps and a horse and cart in the distance; no motor traffic. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I129.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I129.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I129.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I129": { "video": "assets/films/I129.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Tomozine Unknown (born about 1847)

Birth 4× great-grandmother of Elodie. Record id `@I130@`.

What the site's film says, from the record:
- Hello. I'm Tomozine Unknown.
- I was born in Swindon, Wiltshire, about 1847.
- My world: the Education Act, 1880: school to age ten.
- My daughter Ellen Selina was born in Waltham Cross, Hertfordshire, on 15 October 1886.
- I'm Elodie's birth 4× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1870s waves and introduces herself in Swindon, in about 1877.
>
> Subject: an ordinary woman, about 30 years old, in a dark close-fitting bodice buttoned to the neck, a long narrow skirt, an apron, and a small hat over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a terraced street in Swindon, Wiltshire, near the railway works. In the background, not with her: terraced cottages of the railway village.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a broad West Country burr, she says: "Good day. I'm Tomozine Kemp. Our little George was born last year, out at Highworth." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: her voice, with a broad West Country burr; footsteps and a horse and cart in the distance; no motor traffic. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I130.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I130.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I130.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I130": { "video": "assets/films/I130.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Mary M Owen (born about 1847)

Birth 4× great-grandmother of Elodie. Record id `@I131@`.

What the site's film says, from the record:
- Hello. I'm Mary M Owen.
- I was born in Llandyssil, Montgomeryshire, about 1847.
- My world: the Education Act, 1880: school to age ten.
- My daughter Rhoda Winifred W was born on 9 August 1889.
- I'm Elodie's birth 4× great-grandmother.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1870s waves and introduces herself in Llandyssil, in about 1877.
>
> Subject: an ordinary woman, about 30 years old, in a dark bodice buttoned to the neck, a long plain skirt, a full apron, a shawl, and a white cap or sunbonnet over pinned-up hair. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the parish of Llandyssil, near Montgomery, in the Welsh border hills: small hill farms, hedged fields and a stone church. In the background, not with her: sheep on the hill pastures and a small stone farmhouse.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Welsh border accent of Montgomeryshire, soft and close to Shropshire speech, she says: "Good day. I'm Mary Owen, born and bred in this parish, with a little girl, Ellen." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1870s.
>
> Audio: her voice, with a Welsh border accent of Montgomeryshire; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I131.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I131.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I131.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I131": { "video": "assets/films/I131.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Maurice Owen (died before 1891)

Birth 4× great-grandfather of Elodie. Record id `@I132@`.

What the site's film says, from the record:
- Hello. I'm Maurice Owen.
- My daughter Rhoda Winifred W was born on 9 August 1889.
- My world: the 1890s.
- I died before 1891.
- I'm Elodie's birth 4× great-grandfather.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary man of the 1880s waves and introduces himself in Llandyssil, in about 1880.
>
> Subject: an ordinary man, an adult, in a hard felt billycock (bowler) hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers. An anonymous face of the time, not a likeness of any real person.
>
> Setting: the parish of Llandyssil, near Montgomery, in the Welsh border hills: small hill farms, hedged fields and a stone church. In the background, not with him: sheep on the hill pastures and a small stone farmhouse.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Welsh border accent of Montgomeryshire, soft and close to Shropshire speech, he says: "Good day. I'm Maurice Owen. Our Ellen will start school soon; it's the law now." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain. Clothes, buildings and objects true to the 1880s.
>
> Audio: his voice, with a Welsh border accent of Montgomeryshire; birdsong and a little wind. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I132.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I132.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I132.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I132": { "video": "assets/films/I132.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary man of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Daphne Jean Kingsbury (1939–2023)

Great-aunt of Elodie. Record id `@I133@`.

> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share.

What the site's film says, from the record:
- Hello. I'm Daphne Jean Kingsbury.
- I was born on 5 February 1939.
- My world: the Moon landing, 1969.
- I died in Kingston, Ontario, on 11 January 2023, in my eighties.
- I'm Elodie's great-aunt.

No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone.

**Prompt**

> An ordinary woman of the 1960s waves and introduces herself, in about 1969.
>
> Subject: an ordinary woman, about 30 years old, in a short A-line 1960s dress, her hair back-combed. An anonymous face of the time, not a likeness of any real person.
>
> Setting: a quiet residential street in a Canadian town.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent, she says: "Hello. I'm Daphne Jean Kingsbury. I was born Daphne Hodges, in February of thirty-nine." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a 1960s or 1970s Super 8 colour home movie: warm, slightly faded colour, soft grain. Clothes, buildings and objects true to the 1960s.
>
> Audio: her voice, with a Canadian accent; the quiet sounds of a street of the time. No music.
>
> No on-screen text, captions, subtitles or watermarks. Nothing modern.

Save as `assets/films/I133.mp4` (cropped square, under 1.5 MB, with its sound):

```bash
ffmpeg -i I133.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/I133.mp4
```

Then add to `data/imagined.json` under `people`:

```json
"I133": { "video": "assets/films/I133.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary woman of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
```

---

## Liz (living)

Record id `@I11@`. No family photo: an imagined clip, at the family's wish. A daughter of Wallace and Florence Harvey, as are David and Rosemary (the tree).

**Prompt**

> An ordinary woman of today waves and introduces herself, in 2026.
>
> Subject: an ordinary woman, in her seventies, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in an English town today, brick houses and small front gardens.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In an English accent, she says: "Hello. I'm Liz, David and Rosemary's sister." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: her voice, with an English accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Ted (living)

Record id `@I12@`. No family photo: an imagined clip, at the family's wish. Mary Regan's husband (the tree); she lived at Christchurch. His accent is a guess from that.

**Prompt**

> An ordinary man of today waves and introduces himself, in 2026.
>
> Subject: an ordinary man, in his eighties, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet suburban street in a New Zealand city today, low houses, gardens and hills beyond.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a New Zealand accent, he says: "Hello. I'm Ted, Mary Regan's husband." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: his voice, with a New Zealand accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Richard (living)

Record id `@I23@`. No family photo: an imagined clip, at the family's wish. Alison's husband and Skye's birth father (the tree); Canadian, as Alison is. Only his name is said.

**Prompt**

> An ordinary man of today waves and introduces himself, in 2026.
>
> Subject: an ordinary man, in his sixties, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in a Canadian town today, clapboard houses and maple trees.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent: the everyday North American English of Canada, not a British accent, he says: "Hello. I'm Richard." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: his voice, with a Canadian accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Peter (living)

Record id `@I34@`. No family photo: an imagined clip, at the family's wish. A son of Ernest Holmes and Charlotte Nathan, Mary Regan's parents, who lived in south Devon (FreeBMD; the tree).

**Prompt**

> An ordinary man of today waves and introduces himself, in 2026.
>
> Subject: an ordinary man, in his eighties, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in an English town today, brick houses and small front gardens.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a soft Devon accent, a gentle West Country burr, he says: "Hello. I'm Peter, Mary's brother. We grew up in Devon." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: his voice, with a soft Devon accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Jean (living)

Record id `@I35@`. No family photo: an imagined clip, at the family's wish. A daughter of Ernest Holmes and Charlotte Nathan, Mary Regan's parents, who lived in south Devon (FreeBMD; the tree).

**Prompt**

> An ordinary woman of today waves and introduces herself, in 2026.
>
> Subject: an ordinary woman, in her eighties, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in an English town today, brick houses and small front gardens.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a soft Devon accent, a gentle West Country burr, she says: "Hello. I'm Jean, Mary's sister. We grew up in Devon." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: her voice, with a soft Devon accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Anthony (living)

Record id `@I36@`. No family photo: an imagined clip, at the family's wish. A son of Brian Bishop's parents (the tree); Brian was born in Kent in 1936.

**Prompt**

> An ordinary man of today waves and introduces himself, in 2026.
>
> Subject: an ordinary man, in his eighties, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in an English town today, brick houses and small front gardens.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In an English accent, he says: "Hello. I'm Anthony, Brian Bishop's brother." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: his voice, with an English accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Cheryl (living)

Record id `@I87@`. No family photo: an imagined clip, at the family's wish. A daughter of George Stevens and Ferne Glenn, Glenn's parents, and Whitney's mother (the tree).

**Prompt**

> An ordinary woman of today waves and introduces herself, in 2026.
>
> Subject: an ordinary woman, in her seventies, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in a Canadian town today, clapboard houses and maple trees.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent: the everyday North American English of Canada, not a British accent, she says: "Hello. I'm Cheryl, Glenn Stevens's sister." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: her voice, with a Canadian accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Trevor (living)

Record id `@I117@`. No family photo: an imagined clip, at the family's wish. Jenny's husband, father of Charlotte and Tori (the tree); New Zealand, as they are.

**Prompt**

> An ordinary man of today waves and introduces himself, in 2026.
>
> Subject: an ordinary man, in his sixties, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet suburban street in a New Zealand city today, low houses, gardens and hills beyond.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a New Zealand accent, he says: "Hello. I'm Trevor, Jenny's husband." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: his voice, with a New Zealand accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Roy (living)

Record id `@I134@`. No family photo: an imagined clip, at the family's wish. Daphne Jean Kingsbury's son (the tree; her obituary); she lived and died in Ontario.

**Prompt**

> An ordinary man of today waves and introduces himself, in 2026.
>
> Subject: an ordinary man, about sixty, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in a Canadian town today, clapboard houses and maple trees.
>
> Action: He turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent: the everyday North American English of Canada, not a British accent, he says: "Hello. I'm Roy, Daphne Kingsbury's son." He lowers his hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with him kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: his voice, with a Canadian accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.

---

## Julie (living)

Record id `@I135@`. No family photo: an imagined clip, at the family's wish. Daphne Jean Kingsbury's daughter (the tree; her obituary); she lived and died in Ontario.

**Prompt**

> An ordinary woman of today waves and introduces herself, in 2026.
>
> Subject: an ordinary woman, about sixty, in everyday clothes of today. An anonymous face, not a likeness of any real person.
>
> Setting: a quiet residential street in a Canadian town today, clapboard houses and maple trees.
>
> Action: She turns to the camera, smiles a little and raises one hand in a friendly wave. In a Canadian accent: the everyday North American English of Canada, not a British accent, she says: "Hello. I'm Julie, Daphne Kingsbury's daughter." She lowers her hand and stands at ease.
>
> Camera: medium-wide shot at eye level, a slow steady push-in, with her kept in the centre of the frame.
>
> Style: the look of a modern colour home video: natural light, steady camera.
>
> Audio: her voice, with a Canadian accent; the quiet sounds of a street. No music.
>
> No on-screen text, captions, subtitles or watermarks.


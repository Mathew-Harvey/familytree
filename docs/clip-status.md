# Clips: where they stand (11 December 2026, 03:00 UTC)

Written by hand from the clip runs' logs and a look at every clip made since 10 December: three frames of each, checked for the person's time and place, beside the family photo where there is one, and the words and accent each take was heard to say. The automated audit (`node scripts/clip-audit.mjs`, `docs/clip-audit.md`) is from 10 December and needs Gemini credit to run again.

## Who has a clip

**132 of the 134 people in the tree.**

| | Clips |
| --- | --- |
| From a family photo | 28 (living and dead) |
| Imagined, for a living person with no photo | 10 (Liz, Ted, Richard, Peter, Jean, Anthony, Cheryl, Trevor, Roy, Julie) |
| Imagined, from the record | 94 |

## Still to make (2)

| Id | Who | Why |
| --- | --- | --- |
| I116 | Elizabeth Davey | Next in the queue when the prepaid credit ran out at 02:54 UTC. |
| I122 | John C D Millington | Refused by the video model in two runs. His line no longer says "Offa's Dyke" (perhaps read as a slur by its filter). |

Each is about $0.75 for one take. To make them: `node scripts/make-clips.mjs --frugal --include-recent --only I116,I122`.

## Known faults in clips that are live

The video model gives the voice it reads from the face or the place, and often ignores the accent asked for. It has never once given a broad Devon or Kentish voice; a plain English one is counted as close. To save money, the clips made after 01:00 UTC on 11 December were not retaken for the accent (`--frugal`).

| Id | Who | Asked for | Heard |
| --- | --- | --- | --- |
| I24 | Susan (photo) | Canadian | English, in all six takes over two runs: the earlier clip is kept |
| I119 | Tori (photo) | New Zealand | Australian, in all three takes |
| I12 | Ted (imagined) | New Zealand | Australian |
| I135 | Julie (imagined) | Canadian | English, in all three takes |
| I104 | Teena | Canadian | English |
| I34, I35 | Peter, Jean (imagined) | Devon | plain English |
| I84, I92, I96 | Jennie Fulton, Muriel and Helen Glenn | Maritime Canadian | English |
| I85 | Matthew Glenn | Irish | American |
| I115 | Robert Hope | North Wales | English |
| I123 | Marjorie Griffiths | West Country | Welsh |

Other faults:

- **I121 Rhoda Owen**: her line is cut short at "…and I married Cyril" (it ends "Cyril Millington"). Lines of that length now get 9-second clips.
- **The 22 older imagined clips were not remade** (I5, I14, I15, I17, I18, I32, I33, I39 to I53), to save money. They still say their first, plainer lines ("from Whitstable, where most women kept house") rather than the lines in `data/clip-lines.json`. Brian Bishop (I5) speaks with a New Zealand accent though he grew up in Kent; Ernest Holmes and Charlotte Nathan (I32, I33) are not Devon-voiced. Remaking all 22 with `--frugal` would cost about $17.

## Cost

Gemini Omni Flash 1.2 is billed by the length of the clip: about 5,800 video tokens a second at 720p, and about $16 a million tokens once the checks are counted (about $0.09 a second). A clip is now asked for only as long as its line needs (6, 8, 9 or 10 seconds), and `--frugal` makes one take, and a second only when the words come out wrong or something in the scene is out of period. Each take's tokens are kept beside it in `.clips/<take>.usage`.

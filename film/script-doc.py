#!/usr/bin/env python3
"""Render film/SCRIPT.md and film/narration.txt from film/script-v2.json, so the readable script,
the narrator's text and the build all come from one file. Run after any change to script-v2.json:

    python3 film/script-doc.py
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
d = json.loads((HERE / "script-v2.json").read_text())

HEAD = """# Where you come from — shooting script, version 2

*Generated from `film/script-v2.json` by `film/script-doc.py`. Edit the JSON, not this file.*

A film of about fifteen minutes for Elodie, told as a letter to her that a stranger could also follow. Written 11 December 2026 from the family file and its research notes (`data/people-public.md`, `data/tree-public.ged`). Every factual line carries the file's own certainty: "perhaps" where the file says guess, "probably" where it says probable, "the family says" for a family story. The **Basis** column names the record behind each line so the next session, and Mat, can check it.

## The spine

**Water.** Elodie swims for Mandurah. Every line of her family reached her across water: the oyster flats and colliers of Kent, the boats of the Teign, the Atlantic to the Salmon River, a liner to New Zealand, the Pacific to Vancouver, the Indian Ocean at Mandurah. The film is a relay ten generations long, and she is swimming the last leg. It opens on the water at Mandurah and ends there.

**Two threads under it.** Women holding the line (a tailoress with four children and no husband in the house; a fish dealer whose husband went blind; a head nurse; a widow who took in a baby). And two adoptions on one line, Rhoda in 1890 and Skye a century later: a family is the people who raise you and the people you come from, and the film keeps both.

**The record as a character.** It begins with a clerk's pen at Blean in 1780 and ends with the first public record that carries Elodie's name, an obituary in Kingston, Ontario, in 2023. Wallace Harvey, the undertaker who became a historian, is the film's conscience: it works the way he worked.

## Rules

- Living people: given name, kinship, and the birthplace the family shared. Nothing else, not even an inference.
- The dead: only what a record supports, or a family story named as one. A new clip line is written only from facts in the record (each line's basis is given).
- Every AI image is labelled on screen: "Imagined · AI · not a likeness", "From a family photo · AI", "Illustration · AI", "Motion · AI". Nothing AI pretends to be a photograph of the place or the person, and no motion shot or illustration shows a face.
- The narrator never guesses at feelings. Where the film draws a conclusion, it says it is drawing one.
- No new photos or footage from the family are needed or assumed.

## Length

Six movements and a prologue, about 15:30 before the credits. Narration %d words (about %d minutes at a narrator's pace); 25 clips of the family (about 3½ minutes); the rest is record cards, maps, music and silence. The build trims each clip after its line is spoken and shortens holds to land the film at 15:30 ± 30 s.

Visual types: **M** motion shot (AI video, 8 s, no faces, labelled "Motion · AI"); **S** archive still (credited); **I** illustration (AI image, labelled); **C** clip (the family's existing AI clips; **new** = to be made with the line given); **R** record card; **N** a notice read verbatim; **MAP**; **T** text card; **—** silence or music only.

---
"""


def visual(b):
    t = b["t"]
    if t == "motion":
        return f"**M {b['shot']}**{' (again)' if b.get('reuse') else ''} · {b.get('prompt', '')[:140]}…" if not b.get("reuse") else f"**M {b['shot']}** again"
    if t == "illustration":
        return f"**I {b['shot']}** · {b['prompt'][:140]}…"
    if t == "still":
        return f"**S** *{b['img']}*" + (f", {b['move']}" if b.get("move") else "") + (f", then *{b['then']['img']}*" if b.get("then") else "")
    if t == "clip":
        return f"**C** {b['name']}" + (" (**new line**)" if b.get("make") else " (existing)") + (f" · {b['role']}" if b.get("role") else "")
    if t == "split" and b.get("silent"):
        return "**C** side by side, muted: " + " · ".join(b["labels"])
    if t == "split":
        return "**C** split: " + " · ".join(f"{v['line']!r}" + (" (**new**)" if v.get("make") else "") for v in b["lines"].values())
    if t == "chorus":
        return "**C** roll-call: " + ", ".join(b["names"]) + f" ({b['each']} s each)"
    if t == "grid":
        return "Grid of faces: " + ", ".join(b["names"])
    if t == "record":
        return f"**R** {b['kind']} · " + " · ".join(b["lines"]) + f" · *{b['source']}*"
    if t == "notice":
        return f"**N** {b['kind']}, verbatim · " + " ".join(b["lines"]) + f" · *{b['source']}*"
    if t == "map":
        return f"**MAP** {b['view']}: " + ", ".join(b["places"]) + (" · routes " + ", ".join("→".join(r[:2]) + (f" ({r[2]})" if len(r) > 2 else "") for r in b["routes"]) if b.get("routes") else "")
    if t == "card":
        return f"Card: chapter {b['n']}"
    if t in ("title", "text"):
        return f"**T** *{b['text']}*" + (f" · {b['sub']}" if b.get("sub") else "")
    if t == "silence":
        return f"**—** {b['dur']} s · {b.get('sound', '')}"
    if t == "credits":
        return f"Credits roll, {b['dur']} s"
    return t


def sound(b, chapter):
    parts = []
    if b.get("music") == "out":
        parts.append("music out")
    if b.get("music") == "none":
        parts.append("no music")
    if b["t"] in ("clip", "split", "chorus") and not b.get("silent"):
        parts.append("the clip" + ("s" if b["t"] != "clip" else ""))
    return "; ".join(parts)


out = [HEAD]
narration = []
total_words = 0
for ci, c in enumerate(d["chapters"]):
    title = c["title"] if ci == 0 or c["id"] == "credits" else f"{['', 'I', 'II', 'III', 'IV', 'V', 'VI'][ci]}. {c['title']}"
    meta = " · ".join(x for x in [c.get("place"), c.get("years")] if x)
    out.append(f"\n## {title}{' — ' + meta if meta else ''}\n")
    m = c.get("music", {})
    if m:
        out.append(f"Music cue `{m.get('cue')}`: {m.get('prompt', 'as the credits')[:200]}{'…' if len(m.get('prompt', '')) > 200 else ''} (fallback: {m.get('fallback')}). Ambience: {c.get('ambience') or 'none'}.\n")
    out.append("| # | Visual | Sound | Narration (VO) | Basis |\n| --- | --- | --- | --- | --- |")
    for bi, b in enumerate(c["beats"]):
        vo = " ".join(x for x in [b.get("vo"), ("*(after the clip)* " + b["vo_after"]) if b.get("vo_after") else ""] if x)
        if b.get("vo"):
            narration.append(f"[{ci:02d}-{bi:02d}] {b['vo']}")
        if b.get("vo_after"):
            narration.append(f"[{ci:02d}-{bi:02d}-after] {b['vo_after']}")
        total_words += len((b.get("vo", "") + " " + b.get("vo_after", "")).replace("[pause]", "").split())
        row = [f"{ci}.{bi + 1}", visual(b), sound(b, c), vo.replace("|", "/"), b.get("basis", "")]
        out.append("| " + " | ".join(row) + " |")
    if c["id"] != "credits":
        new = [(b["id"], b["line"], b.get("accent"), b.get("basis")) for b in c["beats"] if b.get("make")]
        new += [(k, v["line"], v.get("accent"), v.get("basis")) for b in c["beats"] if b["t"] == "split" for k, v in b.get("lines", {}).items() if v.get("make")]
        if new:
            out.append("\nNew or remade clips in this chapter:\n")
            for id_, line, accent, basis in new:
                out.append(f"- **{id_}** · {accent} · “{line}” · basis: {basis}")
out.append("\n---\n\n## Narration, as one text\n\nIn `film/narration.txt` (one line per beat, numbered as the voice files are). Direction for the narrator is in `script-v2.json` under `narrator`.\n")
text = "\n".join(out) % (total_words, round(total_words / 155))
(HERE / "SCRIPT.md").write_text(text)
(HERE / "narration.txt").write_text("\n".join(narration) + "\n")
print(f"SCRIPT.md and narration.txt written: {total_words} words of narration in {len(narration)} lines")

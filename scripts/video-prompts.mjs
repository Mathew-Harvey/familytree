#!/usr/bin/env node
/**
 * Writes docs/video-prompts.md: one ten-second video prompt for each person in the
 * file who has died, for an AI video tool (Google Flow, Grok Imagine or similar), built from the
 * same facts as the site's own film. Nothing for the living.
 *
 * Run: node scripts/video-prompts.mjs
 *
 * The prompts ask for an ordinary person of the time, place and trade, never a
 * likeness: no picture of any of these people is in the file. Every clip made from
 * them is shown on the site as "Imagined · AI · not a likeness" (see GROK.md).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { attachNarratives, buildArchive } from "../js/gedcom.js";
import { buildKinship } from "../js/kinship.js";
import { lifespan, tradesFor } from "../js/content.js";
import { cleanPlace, filmScript, placeKeys } from "../js/lifefilm.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const json = (path) => JSON.parse(read(path));

const archive = attachNarratives(buildArchive(read("data/tree-public.ged")), read("data/people-public.md"));
const kinship = buildKinship(archive);
const eras = json("data/eras.json").eras;
const trades = json("data/trades.json").trades;
const ids = json("data/lives/index.json").ids;
const lives = new Map(ids.map((id) => [`@${id}@`, json(`data/lives/${id}.json`)]));
const content = { eras, trades, lives, erasById: new Map(eras.map((era) => [era.id, era])) };
const pictures = json("assets/credits.json").images;

const LOOK = {
  engraving: "the look of an eighteenth-century engraving gently brought to life: muted earth colours, fine line texture, soft daylight",
  sepia: "the look of a Victorian or Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain and flicker",
  silver: "the look of black-and-white film of the 1910s to 1940s: silver grain, gentle flicker, slightly fast movement",
  kodachrome: "the look of a 1950s or 1960s colour home movie: warm, saturated colour, soft grain",
  colour: "the look of a modern colour home video: natural light, steady camera",
};

// Settings by place, as the record names them. General on purpose.
const SETTING = [
  ["whitstable", "the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky"],
  ["seasalter", "a small flint parish church by the marshes at Seasalter, Kent"],
  ["blean", "a flint parish church in woodland and orchards at Blean, near Canterbury, Kent"],
  ["harbledown", "a hillside village church at Harbledown, above Canterbury, Kent"],
  ["kent-hospital", "the old Kent and Canterbury Hospital, Canterbury"],
  ["canterbury", "a street of old timber-framed houses in Canterbury, Kent, the cathedral towers above the roofs"],
  ["christchurch", "a street in Christchurch, New Zealand, the Port Hills behind"],
  ["dunedin", "a hilly street in Dunedin, New Zealand"],
  ["totnes", "Fore Street in Totnes, Devon, running down to the River Dart"],
  ["teignmouth", "the beach at Teignmouth, Devon, with fishing boats on the sand and the red sandstone Ness behind"],
  ["newton-abbot", "a market-town street in Newton Abbot, Devon"],
  ["torquay", "the harbour at Torquay, Devon"],
  ["sidmouth", "the seafront at Sidmouth, Devon, red cliffs behind"],
  ["exeter", "a street near the cathedral in Exeter, Devon"],
  ["chipman", "a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods"],
  ["saint-john", "the harbour of Saint John, New Brunswick, wooden ships at the wharves"],
  ["fredericton", "a tree-lined street in Fredericton, New Brunswick, by the Saint John River"],
  ["windsor-ontario", "a street in Windsor, Ontario"],
  ["kingston", "a limestone street in Kingston, Ontario"],
  ["vancouver", "a Vancouver street with the North Shore mountains behind"],
  ["singapore", "Singapore harbour, with junks and warehouses"],
  ["swindon", "a terraced street in Swindon, Wiltshire, near the railway works"],
  ["shrewsbury", "a street of old houses in Shrewsbury, Shropshire"],
  ["hay", "the small border town of Hay, in the Welsh hills"],
  ["bristol", "the quays of Bristol harbour"],
  ["cirencester", "the market place at Cirencester, Gloucestershire"],
  ["swanage", "the bay at Swanage, Dorset"],
  ["beaumaris", "the seafront at Beaumaris, Anglesey"],
  ["london", "a London street"],
  ["kent-country", "the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse"],
  ["kent-coast", "the north Kent coast: shingle, mudflats and small sailing boats"],
  ["devon", "a south Devon town by the sea: red earth, green hills"],
  ["new-brunswick", "a farm by a river in New Brunswick, Canada, spruce woods behind"],
  ["canada", "a small-town street in Ontario, Canada"],
  ["nz", "a street in a New Zealand town"],
];
const settingFor = (place) => {
  const keys = placeKeys(place || "");
  const all = [...keys.exact, ...keys.region];
  for (const [key, text] of SETTING) if (all.includes(key)) return text;
  if (/wales|montgomeryshire|brecknockshire|cardiganshire|llan|forden/i.test(place || "")) return "a village in the hills of mid Wales";
  return "";
};

const DRESS = {
  M: {
    top: "a dark frock coat, waistcoat, high collar and a top hat",
    bowler: "a tweed jacket, waistcoat, collar and tie, and a bowler hat",
    cap: "a flat cap, jacket and waistcoat",
    seacap: "a seaman's cap, thick jersey and heavy jacket",
    tricorn: "a tricorn hat, a long-skirted coat, breeches, stockings and buckled shoes",
    brim: "a broad-brimmed felt hat, a long plain coat, breeches and stockings",
    trilby: "a trilby hat and a plain suit of the 1950s",
    "": "everyday clothes of the time",
  },
  F: {
    bonnet: "a bonnet, a shawl and a long full-skirted dress",
    mob: "a white linen cap, laced bodice, apron and long full skirt",
    coif: "a white linen coif and a plain full-skirted gown",
    wide: "a high-collared blouse, a long skirt and a wide-brimmed hat",
    cloche: "a cloche hat and a loose dress of the 1920s",
    "": "everyday clothes of the time",
  },
};
const TRADE_DETAIL = {
  mariner: "He has the weathered look of a working sailor.",
  carpenter: "He wears a carpenter's apron, sawdust on his sleeves.",
  "builder-undertaker": "He wears a carpenter's apron over his waistcoat.",
  farmer: "A field of hops or corn behind.",
  "farm-labourer": "A field and a hay-rick behind.",
  fisherman: "Nets and a small boat beside him.",
  "fish-dealer": "A basket of fish beside her.",
  nurse: "She wears a nurse's uniform.",
  bricklayer: "A half-built brick wall behind.",
  "nb-settler": "Woodland and a log pile behind.",
};

const out = [];
let count = 0;
let living = 0;
for (const person of archive.people) {
  if (person.living) {
    living += 1;
    continue;
  }
  const script = filmScript(person, { archive, content, kinship, pictures });
  if (!script) continue;
  const span = lifespan(person);
  const first = script.shots[0];
  // A painted stand-in is never a start frame: only a real, credited picture is.
  const startFrame = script.shots.find((shot) => !shot.painted) || null;
  const birthPlace = (person.publicFacts.find((fact) => fact.tag === "BIRT" && fact.place) || person.publicFacts.find((fact) => fact.place))?.place || "";
  const setting = settingFor(birthPlace) || settingFor(script.shots.map((shot) => shot.caption).join(" ")) || "a street or field of the time and region";
  const sex = script.sex;
  const costume = script.costume;
  const dress = (DRESS[sex] || DRESS.M)[costume.hat] || (DRESS[sex] || DRESS.M)[""];
  const tradeId = tradesFor(content, person.id).recorded[0]?.id || "";
  const detail = TRADE_DETAIL[tradeId] || "";
  const adult = span?.from ? `about ${Math.min(45, Math.max(25, (span.to ?? span.from + 60) - span.from > 40 ? 35 : 28))} years old` : "an adult";
  const who = sex === "F" ? "woman" : "man";
  const year = span?.from ? Math.min(span.from + 30, span.to ?? 2026) : first.year;
  const recent = span?.to && span.to >= 1990;
  const young = span?.from && span?.to && span.to - span.from < 18;
  count += 1;
  const look = LOOK[first.palette] || LOOK.sepia;
  const prompt = [
    `A ten-second, square (1:1) video in ${look}.`,
    `${setting[0].toUpperCase()}${setting.slice(1)}, around ${year}.`,
    `An ordinary ${who}, ${adult}, in ${dress}, stands in the middle distance. ${detail}`.trim(),
    `${sex === "F" ? "She" : "He"} turns towards the camera, smiles a little, raises one hand in a friendly wave, then lowers it and stands at ease, as if about to introduce ${sex === "F" ? "herself" : "himself"}.`,
    "The camera moves slowly in. Period-accurate clothes, buildings and objects only.",
    "An anonymous face of the time: not a likeness of any real person.",
  ].join(" ");
  out.push(`## ${script.name} (${script.years})

${script.kin ? `${script.kin}. ` : ""}Record id \`${person.id}\`.${young ? "\n\n**No prompt: died young. Left to the family.**" : ""}${recent ? "\n\n> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share." : ""}

What the site's film says, from the record:
${[script.intro, ...script.shots.map((shot) => shot.line + (shot.note ? ` _(${shot.note.toLowerCase()})_` : "")).filter(Boolean), script.kinLine].filter(Boolean).map((line) => `- ${line}`).join("\n")}
${young ? "" : `
${startFrame ? `Start frame (optional, for image-to-video): \`assets/images/${startFrame.file}\`: ${startFrame.caption}. ${startFrame.credit}${/BY-SA/i.test(startFrame.license) ? " Share-alike: a video made from it must carry the same licence and credit." : ""}` : "No credited picture of this place and time is in the archive yet: make the clip from the prompt alone."}

**Prompt**

> ${prompt}

**Avoid:** text, captions, watermarks, modern objects, cars or phones before their time, a close-up portrait, a famous face, cartoon style.

Save as \`assets/films/${person.id.replace(/@/g, "")}.mp4\` (ten seconds, square, under 1.5 MB):

\`\`\`bash
ffmpeg -i input.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/${person.id.replace(/@/g, "")}.mp4
\`\`\`

Then add to \`data/imagined.json\` under \`people\`:

\`\`\`json
"${person.id.replace(/@/g, "")}": { "video": "assets/films/${person.id.replace(/@/g, "")}.mp4", "note": "Imagined with an AI video tool from the prompt in docs/video-prompts.md: an ordinary ${who} of the time and place, not a likeness.", "credit": "Generated with <tool>, <month year>." }
\`\`\`
`}`);
}

const head = `# Ten-second video prompts

One prompt for each of the ${count} people in the file who have died and whom the record can date. Made by \`node scripts/video-prompts.mjs\` from the same facts as the site's own films; run it again after the GEDCOM changes. There are no prompts for the ${living} living people.

How to use them:

1. Paste a prompt into an AI video tool (Google Flow, Grok Imagine, or similar). Where the tool takes a starting picture, give it the start frame named under the prompt: a credited picture of the person's time and place from \`assets/images\`, never of the person.
2. Keep a clip only if it fits the record: the right century, place and kind of clothes. Nothing in a clip is evidence.
3. Compress it with the \`ffmpeg\` line, save it under \`assets/films/\`, and add the \`data/imagined.json\` entry. Run \`node scripts/validate.mjs\`.
4. The site then plays the clip in place of the person's own film, labelled **Imagined · AI · not a likeness**, with a button back to the film. A clip keeps its sound: the film's **Voice** button turns it on or off.

No clip is ever made for a living person. For someone within living memory, ask the family first.

`;
mkdirSync(new URL("docs/", root), { recursive: true });
writeFileSync(new URL("docs/video-prompts.md", root), `${head}${out.join("\n---\n\n")}\n`);
console.log(`Wrote docs/video-prompts.md: ${count} prompts; ${living} living people left out.`);

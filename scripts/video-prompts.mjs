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

// What they say they did, where the record (not a guess) gives a trade.
const TRADE_SAY = {
  mariner: "a mariner",
  carpenter: "a carpenter",
  "builder-undertaker": "a carpenter, then a builder and undertaker",
  farmer: "a farmer",
  "service-cook": "a cook in the air force",
  "chef-lecturer": "a chef and a lecturer",
  historian: "a local historian",
  fisherman: "a fisherman",
  "fish-dealer": "a fish dealer",
  "farm-labourer": "a farm labourer",
  bricklayer: "a bricklayer and house painter",
  nurse: "a nurse",
  "nb-settler": "a farmer",
};
const ACCENTS = [
  [/new zealand|christchurch|dunedin|lyttelton|auckland|taranaki/i, "a New Zealand accent"],
  [/new brunswick|nova scotia|chipman|saint john|fredericton|quispamsis/i, "a Maritime Canadian accent"],
  [/ontario|canada|vancouver|british columbia/i, "a Canadian accent"],
  [/wales|montgomery|brecknock|forden|llan|anglesey|beaumaris/i, "a Welsh accent"],
  [/shrewsbury|shropshire/i, "a Shropshire accent"],
  [/devon|sidmouth|teignmouth|totnes|newton abbot|torquay|exeter|salcombe/i, "a soft Devon accent"],
  [/kent|whitstable|canterbury|blean|seasalter|harbledown|dover|margate|faversham|womenswold|barham|sandwich/i, "a Kentish accent"],
  [/swindon|wiltshire|bristol|gloucester|cirencester|somerset|dorset|swanage/i, "a West Country accent"],
  [/london|middlesex|surrey|hertford|greenwich|epsom/i, "a London accent"],
  [/singapore/i, "an English accent"],
  [/edinburgh|scotland/i, "a Scottish accent"],
  [/ireland|cork|dublin/i, "an Irish accent"],
];
const accentFor = (place) => ACCENTS.find(([test]) => test.test(place || ""))?.[1] || "";

const flow = [];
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
  const he = sex === "F" ? "she" : "he";
  const his = sex === "F" ? "her" : "his";
  const him = sex === "F" ? "her" : "him";
  const He = he[0].toUpperCase() + he.slice(1);
  // A registration district is no one's home town: say the county instead ("from Kent").
  const town = (cleanPlace(birthPlace || "").split(",").map((part) => part.trim()).find((part) => part && !/district|registration/i.test(part)) || "").replace(/^the /i, "");
  // What they say: their name, their trade where the record gives one, and their town.
  const named = script.name && !/\[|unknown/i.test(script.name);
  const recordedIds = tradesFor(content, person.id).recorded.map((trade) => trade.id);
  // The fullest phrase the record allows: "a carpenter, then a builder and undertaker" covers the carpenter.
  const tradeSay = recordedIds.includes("builder-undertaker") ? TRADE_SAY["builder-undertaker"]
    : recordedIds.includes("service-cook") && recordedIds.includes("chef-lecturer") ? "a cook in the air force, then a chef lecturer"
    : TRADE_SAY[recordedIds.find((id) => TRADE_SAY[id])] || "";
  // Spoken without middle initials: "Marjorie T V Griffiths" says "Marjorie Griffiths".
  const spokenName = String(script.name || "").split(/\s+/).filter((word, i, all) => i === 0 || i === all.length - 1 || !/^[A-Z]\.?$/.test(word)).join(" ");
  const line = !named ? "" : tradeSay ? `Hello. I'm ${spokenName}, ${tradeSay}${town ? `, here in ${town}` : ""}.` : `Hello. I'm ${spokenName}${town ? `, from ${town}` : ""}.`;
  const accent = accentFor(birthPlace) || accentFor(setting) || "an English accent of the time";
  const sounds = /shore|beach|harbour|sea\b|coast|bay|quays|seafront|mudflats/i.test(setting) ? "gulls and small waves" : /street|market|town/i.test(setting) ? "the quiet sounds of a street of the time" : "birdsong and a little wind";
  const decade = `${Math.floor(year / 10) * 10}s`;
  const prompt = [
    `An ordinary ${who} of the ${decade} waves and introduces ${sex === "F" ? "herself" : "himself"}${town ? ` in ${town}` : ""}, in about ${year}.`,
    "",
    `Subject: an ordinary ${who}, ${adult}, in ${dress}. ${detail} An anonymous face of the time, not a likeness of any real person.`.replace(/\s+/g, " "),
    "",
    `Setting: ${setting}.`,
    "",
    line
      ? `Action: ${he} turns to the camera, smiles a little and raises one hand in a friendly wave. In ${accent}, ${he} says: "${line}" ${He} lowers ${his} hand and stands at ease.`
      : `Action: ${he} turns to the camera, smiles a little and raises one hand in a friendly wave, then lowers it and stands at ease. ${He} does not speak.`,
    "",
    `Camera: medium-wide shot at eye level, a slow steady push-in, with ${him} kept in the centre of the frame.`,
    "",
    `Style: ${look}. Clothes, buildings and objects true to the ${decade}.`,
    "",
    `Audio: ${line ? `${his} voice, ` : ""}${sounds}. No music.`,
    "",
    "No on-screen text, captions, subtitles or watermarks. Nothing modern.",
  ].join("\n").replace(/^Action: (\w)/m, (m, c) => `Action: ${c.toUpperCase()}`);
  if (!young) flow.push({ id: person.id.replace(/@/g, ""), title: `${script.name} (${script.years})`, recent, prompt });
  out.push(`## ${script.name} (${script.years})

${script.kin ? `${script.kin}. ` : ""}Record id \`${person.id}\`.${young ? "\n\n**No prompt: died young. Left to the family.**" : ""}${recent ? "\n\n> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share." : ""}

What the site's film says, from the record:
${[script.intro, ...script.shots.map((shot) => shot.line + (shot.note ? ` _(${shot.note.toLowerCase()})_` : "")).filter(Boolean), script.kinLine].filter(Boolean).map((line) => `- ${line}`).join("\n")}
${young ? "" : `
${startFrame ? `Start frame (optional, for image-to-video): \`assets/images/${startFrame.file}\`: ${startFrame.caption}. ${startFrame.credit}${/BY-SA/i.test(startFrame.license) ? " Share-alike: a video made from it must carry the same licence and credit." : ""}` : "No credited picture of this place and time is in the archive yet: make the clip from the prompt alone."}

**Prompt**

${prompt.split("\n").map((row) => `> ${row}`.trimEnd()).join("\n")}

Save as \`assets/films/${person.id.replace(/@/g, "")}.mp4\` (cropped square, under 1.5 MB, with its sound):

\`\`\`bash
ffmpeg -i ${person.id.replace(/@/g, "")}.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/${person.id.replace(/@/g, "")}.mp4
\`\`\`

Then add to \`data/imagined.json\` under \`people\`:

\`\`\`json
"${person.id.replace(/@/g, "")}": { "video": "assets/films/${person.id.replace(/@/g, "")}.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary ${who} of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
\`\`\`
`}`);
}

const head = `# Ten-second video prompts

One prompt for each of the ${count} people in the file who have died and whom the record can date. Made by \`node scripts/video-prompts.mjs\` from the same facts as the site's own films; run it again after the GEDCOM changes. There are no prompts for the ${living} living people.

How to use them:

1. In Google Flow choose **Text to Video**, **Veo 3 (Quality)**, **landscape 16:9**, and paste a prompt. The person is kept in the centre because the site crops each clip to its circle. All the prompts, ready to paste one after another, are in \`docs/flow-prompts.txt\`.
2. Keep a clip only if it fits the record: the right century, place and kind of clothes, and the right name spoken. Nothing in a clip is evidence.
3. Download it and rename it to the record id shown with its prompt, such as \`I39.mp4\`.
4. Compress it with the \`ffmpeg\` line, save it under \`assets/films/\`, and add the \`data/imagined.json\` entry. Run \`node scripts/validate.mjs\`. Or send the renamed clips to Claude in zips of 30 MB or less (see the top of \`docs/flow-prompts.txt\`).
5. The site then plays the clip in place of the person's own film, labelled **Imagined · AI · not a likeness**, with a button back to the film. **Voice** turns its sound on.

No clip is ever made for a living person. For someone within living memory, ask the family first.

`;
mkdirSync(new URL("docs/", root), { recursive: true });
writeFileSync(new URL("docs/video-prompts.md", root), `${head}${out.join("\n---\n\n")}\n`);
const block = (item, i) => `==== ${String(i + 1).padStart(3, "0")} · ${item.id} · ${item.title} · save as ${item.id}.mp4\n\n${item.prompt}\n`;
const now = flow.filter((item) => !item.recent);
const later = flow.filter((item) => item.recent);
const flowHead = `GOOGLE FLOW PROMPTS: one clip per person in the family file who has died (${flow.length}).
Made by node scripts/video-prompts.mjs from the same facts as the site's films. None for the living.

Flow makes one clip per prompt; it cannot batch them or zip them. For each block below:
  1. Flow: Text to Video, Veo 3 (Quality), landscape 16:9. Paste everything under the ==== line.
  2. Keep the clip only if the name is spoken right and the time and place look right.
  3. Download it and rename it to the "save as" name, such as I39.mp4.

To send them back in zips of 30 MB or less (macOS or Linux), in the folder of renamed clips:

  n=1; size=0; for f in I*.mp4; do s=$(wc -c < "$f"); if [ $((size + s)) -gt 30000000 ] && [ $size -gt 0 ]; then n=$((n + 1)); size=0; fi; zip -q -0 "flow-clips-$n.zip" "$f"; size=$((size + s)); done; ls -lh flow-clips-*.zip

Each clip from Flow is about 6 MB, so each zip holds four or five.

The last ${later.length} people died within living memory: the family will have real photographs. Ask them first.

`;
writeFileSync(new URL("docs/flow-prompts.txt", root), `${flowHead}${now.map(block).join("\n")}\n==== WITHIN LIVING MEMORY: ASK THE FAMILY FIRST ====\n\n${later.map((item, i) => block(item, now.length + i)).join("\n")}`);
console.log(`Wrote docs/video-prompts.md: ${count} prompts; ${living} living people left out.`);
writeFileSync(new URL("docs/flow-prompts.json", root), `${JSON.stringify({ about: "The prompts of docs/flow-prompts.txt, for scripts/make-clips.mjs. Made by node scripts/video-prompts.mjs.", prompts: flow }, null, 2)}\n`);
console.log(`Wrote docs/flow-prompts.txt: ${now.length} prompts, then ${later.length} within living memory.`);

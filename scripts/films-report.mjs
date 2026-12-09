#!/usr/bin/env node
/**
 * Prints the life film the site would make for each person who has died: the
 * opening line, each shot's year, palette, spoken line and the picture chosen,
 * and the closing kinship line. Use it after adding pictures to see what changed.
 *
 * Run: node scripts/films-report.mjs            (everyone)
 *      node scripts/films-report.mjs Hodges     (names containing "Hodges")
 */
import { readFileSync } from "node:fs";
import { attachNarratives, buildArchive } from "../js/gedcom.js";
import { buildKinship } from "../js/kinship.js";
import { filmScript } from "../js/lifefilm.js";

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

const only = process.argv[2];
let made = 0;
const none = [];
const thin = [];
for (const person of archive.people) {
  if (person.living) continue;
  const script = filmScript(person, { archive, content, kinship, pictures });
  if (!script) { none.push(person.displayName); continue; }
  made += 1;
  const files = new Set(script.shots.map((shot) => shot.file));
  if (files.size < script.shots.length) thin.push(`${script.name} (${files.size} picture${files.size === 1 ? "" : "s"})`);
  if (only && !person.displayName.includes(only)) continue;
  console.log(`\n## ${script.name} ${script.years} | ${script.kin} | ${script.title.year} ${script.title.era} · ${script.title.place}`);
  console.log(`  ${script.intro}`);
  for (const shot of script.shots) {
    console.log(`  [${shot.kind} ${shot.year} ${shot.palette}] ${shot.line}${shot.note ? ` (${shot.note})` : ""}`);
    console.log(`      ${shot.file} :: ${shot.caption}`);
  }
  console.log(`  ${script.kinLine}${script.anchor ? ` | ${script.anchor}` : ""}`);
}
console.log(`\n${made} films. ${none.length} people who have died have none${none.length ? `: ${none.join(", ")}` : ""}.`);
if (thin.length) console.log(`${thin.length} reuse a picture: ${thin.join(", ")}.`);

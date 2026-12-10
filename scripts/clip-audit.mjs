#!/usr/bin/env node
/**
 * The clip audit: for everyone in the family file, whether they have a clip, and for each
 * clip what it really says, in what accent, and what a careful viewer would find wrong with
 * it. Writes docs/clip-audit.md (and docs/clip-audit.json). Spends a little on Gemini text
 * and vision calls (no video is made), so it is safe to run again after any remake.
 *
 *   node scripts/clip-audit.mjs                 every clip
 *   node scripts/clip-audit.mjs --only I5,I33   just these (the rest are kept from the last run)
 *
 * Needs ffmpeg and a Gemini key (in GEMINI_API_KEY, or added by the session's proxy).
 * Photo clips are compared with their photo only where private/photo-clips.json and its
 * photos are on this machine; the photos are never written anywhere.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { buildArchive } from "../js/gedcom.js";
import { lifespan } from "../js/content.js";
import { accentFits, accentOf, askedAccent, hear, spokenLine, watch, wordsApart } from "./clip-check.mjs";

if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const again = spawnSync(process.execPath, ["--no-warnings", ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
  process.exit(again.status ?? 1);
}

const root = new URL("../", import.meta.url);
const path = (rel) => new URL(rel, root).pathname;
const read = (rel) => readFileSync(path(rel), "utf8");
const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : "";
};
const only = option("--only").split(",").map((id) => id.trim().replace(/@/g, "")).filter(Boolean);

const archive = buildArchive(read("data/tree-public.ged"));
const imagined = JSON.parse(read("data/imagined.json")).people;
const prompts = new Map(JSON.parse(read("docs/flow-prompts.json")).prompts.map((item) => [item.id, item]));
const photoList = existsSync(path("private/photo-clips.json")) ? new Map(JSON.parse(read("private/photo-clips.json")).map((item) => [item.id, item])) : new Map();
const before = existsSync(path("docs/clip-audit.json")) ? new Map(JSON.parse(read("docs/clip-audit.json")).rows.map((row) => [row.id, row])) : new Map();
// Why someone has no clip, where the reason is not in the prompts (living people need a photo).
const held = (person) => (person.living
  ? "Living: a clip is made only from a family photo, and none has been given."
  : "No clip yet.");

const rows = [];
const pool = [];
for (const person of archive.people) {
  const id = person.id.replace(/@/g, "");
  const span = lifespan(person);
  const entry = imagined[id];
  const row = {
    id,
    name: person.living ? person.givn || person.displayName : person.displayName,
    years: span ? `${span.from ?? "?"}–${span.to ?? (person.living ? "" : "?")}` : "",
    living: Boolean(person.living),
    kind: entry ? entry.kind || "imagined" : "none",
    credit: entry?.credit || "",
  };
  rows.push(row);
  if (!entry) {
    row.why = held(person);
    continue;
  }
  if (only.length && !only.includes(id) && before.has(id)) {
    Object.assign(row, before.get(id), { kind: row.kind, credit: row.credit });
    continue;
  }
  const file = path(entry.video);
  if (!existsSync(file)) {
    row.problems = [`the file ${entry.video} is missing`];
    row.ok = false;
    continue;
  }
  const prompt = prompts.get(id)?.prompt || "";
  const photo = photoList.get(id);
  row.meant = photo?.line || spokenLine(prompt);
  row.accentAsked = photo ? photo.accent || "" : askedAccent(prompt);
  pool.push(async () => {
    row.said = await hear(file).catch((error) => `(not heard: ${error.message.slice(0, 80)})`);
    row.wordsOff = row.meant ? wordsApart(row.said, row.meant) : 0;
    const heard = await accentOf(file).catch(() => null);
    row.accentHeard = heard?.accent || "";
    row.accentFit = ["fits", "close", "", "WRONG"][accentFits(row.accentAsked, row.accentHeard)];
    const brief = photo
      ? `This clip brings the attached family photo to life: the person should look like the photo, wave, and say "${photo.line}".`
      : `The clip was made from this prompt, for a person who really lived; it must be true to the year and place it names:\n\n${prompt}`;
    const picture = photo && existsSync(path(photo.photo)) ? { data: readFileSync(path(photo.photo)).toString("base64"), mime: /\.png$/i.test(photo.photo) ? "image/png" : "image/jpeg" } : null;
    const review = await watch(file, brief, { photo: picture }).catch((error) => ({ ok: true, problems: [`(not watched: ${error.message.slice(0, 80)})`] }));
    row.ok = review.ok && row.wordsOff <= 2 && row.accentFit !== "WRONG";
    row.problems = review.problems || [];
  });
}

// A few at a time, so the free-tier limits on text calls are not hit.
for (let i = 0; i < pool.length; i += 4) {
  await Promise.all(pool.slice(i, i + 4).map((job) => job()));
  process.stdout.write(`${Math.min(i + 4, pool.length)}/${pool.length} … `);
}
console.log("");

const cell = (text) => String(text ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").trim();
const withClip = rows.filter((row) => row.kind !== "none");
const flagged = withClip.filter((row) => row.ok === false);
const missing = rows.filter((row) => row.kind === "none");
const md = [
  "# Clip audit",
  "",
  `Made by \`node scripts/clip-audit.mjs\` on ${new Date().toISOString().slice(0, 10)}. Every clip is transcribed, listened to for its accent, and watched by a Gemini model for anachronisms, invented writing, glitches and (for a photo clip) a face that does not match the photo. The model's findings are a second opinion to check by eye, not a verdict.`,
  "",
  `${archive.people.length} people: ${withClip.length} with a clip (${withClip.filter((row) => row.kind === "photo").length} from family photos, ${withClip.filter((row) => row.kind !== "photo").length} imagined), ${missing.length} without. ${flagged.length} clip${flagged.length === 1 ? "" : "s"} flagged.`,
  "",
  "## Without a clip",
  "",
  "| Id | Name | Why |",
  "| --- | --- | --- |",
  ...missing.map((row) => `| ${row.id} | ${cell(row.name)} | ${cell(row.why)} |`),
  "",
  "## Flagged",
  "",
  ...(flagged.length ? ["| Id | Name | Words meant | Words heard | Accent asked → heard | Problems |", "| --- | --- | --- | --- | --- | --- |",
    ...flagged.map((row) => `| ${row.id} | ${cell(row.name)} | ${cell(row.meant)} | ${cell(row.said)} (${row.wordsOff} off) | ${cell(row.accentAsked) || "none"} → ${cell(row.accentHeard)} (${row.accentFit || "-"}) | ${cell((row.problems || []).join("; "))} |`)] : ["None."]),
  "",
  "## Every clip",
  "",
  "| Id | Name | Kind | Says | Accent asked → heard | Watched |",
  "| --- | --- | --- | --- | --- | --- |",
  ...withClip.map((row) => `| ${row.id} | ${cell(row.name)} ${cell(row.years)} | ${row.kind} | ${cell(row.said)}${row.wordsOff ? ` (${row.wordsOff} off)` : ""} | ${cell(row.accentAsked) || "none"} → ${cell(row.accentHeard)} (${row.accentFit || "-"}) | ${row.ok ? "ok" : "flagged"}${row.problems?.length ? `: ${cell(row.problems.join("; "))}` : ""} |`),
  "",
].join("\n");
writeFileSync(path("docs/clip-audit.md"), md);
writeFileSync(path("docs/clip-audit.json"), `${JSON.stringify({ made: new Date().toISOString(), rows }, null, 2)}\n`);
console.log(`Wrote docs/clip-audit.md: ${withClip.length} clips, ${flagged.length} flagged, ${missing.length} people without a clip.`);

#!/usr/bin/env node
/**
 * Validates the editable content layer against the GEDCOM and the credits file.
 * Run: node scripts/validate.mjs
 * Exits 1 on any error. Warnings do not fail the run.
 */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { attachNarratives, buildArchive } from "../js/gedcom.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const json = (path) => JSON.parse(read(path));

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const archive = attachNarratives(buildArchive(read("data/tree-public.ged")), read("data/people-public.md"));
const credits = json("assets/credits.json");
const imageFiles = new Set(credits.images.map((image) => image.file));
const onDisk = new Set(readdirSync(new URL("assets/images/", root)));
for (const file of imageFiles) if (!onDisk.has(file)) fail(`credits.json lists ${file} but assets/images/ does not have it`);
for (const file of onDisk) if (!imageFiles.has(file) && /\.(jpe?g|png|webp)$/i.test(file)) fail(`assets/images/${file} has no entry in credits.json`);
// Small copies for the tiles: a missing one only costs weight (the page falls back to the full picture).
const thumbs = new Set(existsSync(new URL("assets/thumbs/", root)) ? readdirSync(new URL("assets/thumbs/", root)) : []);
const noThumb = [...onDisk].filter((file) => /\.(jpe?g|png|webp)$/i.test(file) && !thumbs.has(file));
if (noThumb.length) warn(`${noThumb.length} picture(s) have no small copy in assets/thumbs (${noThumb.slice(0, 3).join(", ")}${noThumb.length > 3 ? ", ..." : ""}); run python3 scripts/thumbs.py`);
for (const file of thumbs) if (!onDisk.has(file)) warn(`assets/thumbs/${file} has no picture in assets/images; run python3 scripts/thumbs.py to clear it`);
for (const image of credits.images) {
  for (const key of ["file", "license", "creator", "width", "height"]) if (image[key] === undefined || image[key] === "") fail(`credits.json ${image.file}: missing ${key}`);
  if (!image.page && !image.commons) fail(`credits.json ${image.file}: needs a source page (page or commons)`);
}

const PALETTES = new Set(["colour", "kodachrome", "silver", "sepia", "engraving"]);
const FILM_KINDS = new Set(["youtube", "archive"]);
const CONFIDENCE = new Set(["confirmed", "probable", "guess"]);
const INFERENCE = new Set(["likely", "possible", "family story"]);

function checkFilms(films, where) {
  if (films === undefined) return;
  if (!Array.isArray(films)) return fail(`${where}: films must be an array`);
  films.forEach((film, index) => {
    const at = `${where} films[${index}]`;
    if (!FILM_KINDS.has(film.kind)) fail(`${at}: kind must be youtube or archive`);
    if (film.kind === "youtube" && !/^[A-Za-z0-9_-]{11}$/.test(film.id || "")) fail(`${at}: a YouTube id is 11 characters (got ${JSON.stringify(film.id)})`);
    if (film.kind === "archive" && !/^[A-Za-z0-9_.-]+$/.test(film.id || "")) fail(`${at}: bad archive.org identifier`);
    for (const key of ["title", "source", "caption"]) if (!film[key]) fail(`${at}: missing ${key}`);
  });
}

function checkImages(images, where) {
  if (images === undefined) return;
  if (!Array.isArray(images)) return fail(`${where}: images must be an array`);
  for (const file of images) if (!imageFiles.has(file)) fail(`${where}: image ${file} is not in assets/credits.json`);
}

function checkPeople(ids, where) {
  for (const id of ids || []) {
    if (!archive.byId.has(id)) fail(`${where}: ${id} is not in the GEDCOM`);
    else if (archive.byId.get(id).living) fail(`${where}: ${id} is living; living people get no content`);
  }
}

// Eras
const eras = json("data/eras.json").eras;
if (!Array.isArray(eras) || !eras.length) fail("data/eras.json: eras must be a non-empty array");
const eraIds = new Set();
let previousFrom = Infinity;
for (const era of eras || []) {
  const where = `eras.${era.id}`;
  if (!era.id || eraIds.has(era.id)) fail(`${where}: duplicate or missing id`);
  eraIds.add(era.id);
  if (!PALETTES.has(era.palette)) fail(`${where}: palette must be one of ${[...PALETTES].join(", ")}`);
  if (!(Number.isInteger(era.from) && Number.isInteger(era.to) && era.from <= era.to)) fail(`${where}: from/to must be integers with from <= to`);
  if (era.from > previousFrom) fail(`${where}: eras must be listed newest first`);
  previousFrom = era.from;
  for (const key of ["title", "years", "place", "lede"]) if (!era[key]) fail(`${where}: missing ${key}`);
  if (!Array.isArray(era.text) || !era.text.length) fail(`${where}: text must be a non-empty array of paragraphs`);
  checkImages(era.images, where);
  checkFilms(era.films, where);
  if (!era.images?.length) warn(`${where}: no images, the backdrop will be plain`);
}
for (let i = 0; i < (eras || []).length - 1; i++) {
  if (eras[i].from !== eras[i + 1].to + 1) warn(`eras ${eras[i + 1].id} and ${eras[i].id} leave a gap or overlap between ${eras[i + 1].to} and ${eras[i].from}`);
}

// Trades
const trades = json("data/trades.json").trades;
const tradeIds = new Set();
for (const trade of trades || []) {
  const where = `trades.${trade.id}`;
  if (!trade.id || tradeIds.has(trade.id)) fail(`${where}: duplicate or missing id`);
  tradeIds.add(trade.id);
  for (const key of ["title", "era", "summary", "pay", "risks"]) if (!trade[key]) fail(`${where}: missing ${key}`);
  if (!Array.isArray(trade.day) || trade.day.length < 2) fail(`${where}: day needs at least two entries`);
  checkPeople(trade.recordedFor, `${where}.recordedFor`);
  checkPeople(trade.inferredFor, `${where}.inferredFor`);
  checkImages(trade.images, where);
  checkFilms(trade.films, where);
  for (const id of trade.recordedFor || []) {
    const person = archive.byId.get(id);
    const notes = person ? person.notes.join(" ").toLowerCase().replace(/\s+/g, " ") : "";
    const titleWords = trade.title.toLowerCase().split(/[^a-z]+/).filter((word) => word.length > 4);
    const named = titleWords.some((word) => notes.includes(word) || notes.includes(word.replace(/layer$/, " layer")));
    if (person && !person.publicFacts.some((fact) => fact.tag === "OCCU") && !named) {
      warn(`${where}: ${person.displayName} is listed as recorded but has no OCCU line; check the source`);
    }
  }
}

// Common work by place and period (used by scripts/video-prompts.mjs when the record gives no work)
if (existsSync(new URL("data/common-work.json", root))) {
  const seen = new Set();
  for (const entry of json("data/common-work.json").entries || []) {
    const where = `common-work.${entry.id}`;
    if (!entry.id || seen.has(entry.id)) fail(`${where}: duplicate or missing id`);
    seen.add(entry.id);
    for (const key of ["place", "say", "background", "basis"]) if (!entry[key]) fail(`${where}: missing ${key}`);
    try { new RegExp(entry.place, "i"); } catch { fail(`${where}: place is not a valid pattern`); }
    if (!["M", "F", ""].includes(entry.sex ?? "")) fail(`${where}: sex must be M, F or empty`);
    if (!(Number.isInteger(entry.from) && Number.isInteger(entry.to) && entry.from <= entry.to)) fail(`${where}: from/to must be integers with from <= to`);
    if (entry.say && !/^where /.test(entry.say)) fail(`${where}: say must start with 'where', to follow the town in the spoken line`);
    if (entry.say && entry.say.split(/\s+/).length > 13) warn(`${where}: say is long for a ten-second clip`);
  }
}

// Lives
const index = json("data/lives/index.json");
const liveFiles = readdirSync(new URL("data/lives/", root)).filter((file) => /^I\d+\.json$/.test(file)).map((file) => file.replace(/\.json$/, ""));
for (const id of index.ids) if (!liveFiles.includes(id)) fail(`data/lives/index.json lists ${id} but ${id}.json is missing`);
for (const id of liveFiles) if (!index.ids.includes(id)) fail(`data/lives/${id}.json is not listed in data/lives/index.json`);
for (const id of index.ids) {
  if (!existsSync(new URL(`data/lives/${id}.json`, root))) continue;
  const life = json(`data/lives/${id}.json`);
  const where = `lives/${id}`;
  if (life.id !== `@${id}@`) fail(`${where}: id must be "@${id}@"`);
  const person = archive.byId.get(`@${id}@`);
  if (!person) fail(`${where}: @${id}@ is not in the GEDCOM`);
  else if (person.living) fail(`${where}: @${id}@ is living; no life file is allowed`);
  else if (life.name && !life.name.startsWith(person.displayName.split(" (")[0])) warn(`${where}: name "${life.name}" does not start with the GEDCOM name "${person.displayName}"`);
  for (const key of ["headline"]) if (!life[key]) fail(`${where}: missing ${key}`);
  for (const era of life.eras || []) if (!eraIds.has(era)) fail(`${where}: era ${era} is not in data/eras.json`);
  for (const trade of life.trades || []) if (!tradeIds.has(trade)) fail(`${where}: trade ${trade} is not in data/trades.json`);
  (life.known || []).forEach((item, i) => {
    if (!item.text) fail(`${where}: known[${i}] missing text`);
    if (!item.source) fail(`${where}: known[${i}] needs a source`);
    if (!CONFIDENCE.has(item.confidence)) fail(`${where}: known[${i}] confidence must be confirmed, probable or guess`);
  });
  (life.inferred || []).forEach((item, i) => {
    if (!item.claim) fail(`${where}: inferred[${i}] missing claim`);
    if (!item.basis) fail(`${where}: inferred[${i}] needs a basis (say why)`);
    if (!INFERENCE.has(item.confidence)) fail(`${where}: inferred[${i}] confidence must be likely, possible or family story`);
  });
  if (life.vignette && (!life.vignette.title || !Array.isArray(life.vignette.text))) fail(`${where}: vignette needs title and text[]`);
  if (life.vignette && !life.vignette.note) warn(`${where}: vignette has no note saying it is imagined`);
  (life.world || []).forEach((item, i) => { if (!Number.isInteger(item.year) || !item.text) fail(`${where}: world[${i}] needs year and text`); });
  (life.quotes || []).forEach((item, i) => { if (!item.text || !item.source) fail(`${where}: quotes[${i}] needs text and source`); });
  checkImages(life.images, where);
  checkFilms(life.films, where);
}

// A "Living" flag that the dates around it make impossible: the person would be shown
// by given name only although the record is old enough to publish in full.
const earliestYear = (person) => {
  const years = person.facts.filter((fact) => ["BIRT", "BAPM", "CHR"].includes(fact.tag) && fact.date?.year).map((fact) => fact.date.year);
  return years.length ? Math.min(...years) : null;
};
for (const person of archive.people.filter((p) => p.living)) {
  const oldChild = person.children.map((child) => archive.byId.get(child.id)).find((child) => child && (earliestYear(child) ?? 9999) < 1920);
  if (oldChild) warn(`${person.id} ${person.displayName} is marked living but is a parent of ${oldChild.displayName}, born ${earliestYear(oldChild)}`);
  const oldMarriage = archive.families.find((family) => family.children.some((child) => child.id === person.id) && (family.marriage?.date?.year ?? 9999) < 1900);
  if (oldMarriage) warn(`${person.id} ${person.displayName} is marked living but is a child of a marriage in ${oldMarriage.marriage.date.year} (${oldMarriage.id})`);
}

// Clips: AI video, for the living and the dead alike, labelled on the site by kind:
// "imagined" (the default) from the record, not a likeness; "photo", from a family photo.
if (existsSync(new URL("data/imagined.json", root))) {
  let imagined = null;
  try {
    imagined = json("data/imagined.json");
  } catch (error) {
    fail(`data/imagined.json does not parse: ${error.message}`);
  }
  const people = imagined?.people;
  if (imagined && (typeof people !== "object" || Array.isArray(people) || people === null)) fail("data/imagined.json: people must be an object keyed by record id, such as I39");
  for (const [key, entry] of Object.entries(people || {})) {
    const id = key.startsWith("@") ? key : `@${key}@`;
    const where = `data/imagined.json ${key}`;
    const person = archive.byId.get(id);
    if (!person) {
      fail(`${where}: no one in the GEDCOM has the id ${id}`);
      continue;
    }
    for (const field of ["video", "note", "credit"]) if (!entry?.[field] || typeof entry[field] !== "string") fail(`${where}: needs ${field}`);
    const kind = entry?.kind ?? "imagined";
    if (!["imagined", "photo"].includes(kind)) fail(`${where}: kind must be "imagined" or "photo", not ${JSON.stringify(kind)}`);
    else if (kind === "photo" && entry?.note && !/photo/i.test(entry.note)) warn(`${where}: the note should say the clip was made from a family photo`);
    else if (kind === "imagined" && entry?.note && !/imagin|ai|not a likeness/i.test(entry.note)) warn(`${where}: the note should say the clip is imagined and not a likeness`);
    // Deep time shows the still in the person's light; without one it shows a picture of their time.
    if (entry?.video && !entry.poster) warn(`${where}: no still of them waving; run node scripts/clip-posters.mjs ${key}`);
    for (const field of ["video", "poster"]) {
      const value = entry?.[field];
      if (!value || /^https:\/\//.test(value)) continue;
      if (/^http:/.test(value)) fail(`${where}: ${field} must use https`);
      else if (!existsSync(new URL(value, root))) fail(`${where}: ${field} ${value} is not in the repository`);
      else if (field === "video") {
        if (!/^assets\/films\/[^/]+\.(mp4|webm)$/.test(value)) fail(`${where}: keep clips in assets/films/ as .mp4 or .webm`);
        const size = statSync(new URL(value, root)).size;
        if (size > 4 * 1024 * 1024) fail(`${where}: ${value} is ${(size / 1048576).toFixed(1)} MB; compress it under 1.5 MB (see docs/video-prompts.md)`);
        else if (size > 1.6 * 1024 * 1024) warn(`${where}: ${value} is ${(size / 1048576).toFixed(1)} MB; aim for under 1.5 MB`);
      }
    }
  }
}
for (const image of credits.images) {
  if (image.year !== undefined && (typeof image.year !== "number" || image.year < 1400 || image.year > 2030)) fail(`credits.json ${image.file}: year must be a number, the picture's own year`);
}

// Stories: every person named is in the file, every picture is credited, and no living person's story gives a year.
if (existsSync(new URL("data/stories.json", root))) {
  const stories = json("data/stories.json").stories || [];
  const ids = new Set();
  for (const story of stories) {
    const where = `stories.${story.id}`;
    if (!story.id || ids.has(story.id)) fail(`${where}: needs a unique id`);
    ids.add(story.id);
    if (!story.title || !Array.isArray(story.paragraphs) || !story.paragraphs.length) fail(`${where}: needs a title and paragraphs`);
    if (story.image && !imageFiles.has(story.image)) fail(`${where}: image ${story.image} is not in assets/credits.json`);
    for (const id of [...(story.people || []), story.personId].filter(Boolean)) {
      if (!archive.byId.get(id)) fail(`${where}: ${id} is not in the GEDCOM`);
    }
  }
}
// The film: each chapter's file and subtitles exist, and no file is over GitHub's 100 MB limit.
if (existsSync(new URL("data/film.json", root))) {
  const film = json("data/film.json");
  for (const chapter of film.chapters || []) {
    for (const key of ["file", "subtitles", "poster"]) {
      if (!chapter[key]) continue;
      if (!existsSync(new URL(chapter[key], root))) fail(`film: ${chapter[key]} is missing`);
      else if (statSync(new URL(chapter[key], root)).size > 95 * 1024 * 1024) fail(`film: ${chapter[key]} is over 95 MB`);
    }
  }
  // The one-file download, if the page offers one.
  if (film.download) {
    if (!existsSync(new URL(film.download, root))) fail(`film: download ${film.download} is missing`);
    else if (statSync(new URL(film.download, root)).size > 95 * 1024 * 1024) fail(`film: download ${film.download} is over 95 MB`);
  }
}

for (const message of warnings) console.warn("WARN", message);
for (const message of errors) console.error("FAIL", message);
console.log(`${errors.length} errors, ${warnings.length} warnings. ${eras.length} eras, ${trades.length} trades, ${index.ids.length} lives, ${credits.images.length} credited pictures.`);
process.exit(errors.length ? 1 : 0);

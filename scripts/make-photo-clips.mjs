#!/usr/bin/env node
/**
 * Makes clips from family photos with Google's Gemini Omni Flash video model, and puts
 * each on its person's page as kind "photo" in data/imagined.json, where the site labels
 * it "From a family photo · AI". For the living and the dead alike.
 *
 * The photos and the words are the family's, kept in the repository by their leave (Mat,
 * 10 Dec 2026) but not on the website: they are read from family-photos/photo-clips.json, a list of
 *   { "id": "I20", "photo": "family-photos/clip-input/I20.png", "sex": "F",
 *     "line": "Hello. I'm Carol, a retired aesthetician.",
 *     "accent": "a Canadian accent" (optional), "look": "…" (optional, e.g. black and white),
 *     "about": "…" (optional, what is in the photo) }
 *
 *   node scripts/make-photo-clips.mjs --dry-run       what would be made
 *   node scripts/make-photo-clips.mjs --only I20,I21  just these
 *   node scripts/make-photo-clips.mjs --redo I20      make this one again
 *   (add --keep-takes to keep takes already made, and only make the ones missing)
 *   (add --patient to wait out a used-up video quota, ten minutes at a time, however long)
 *   node scripts/make-photo-clips.mjs                 every one not yet made
 *
 * Needs the Gemini API key (as for scripts/make-clips.mjs) and ffmpeg. Every clip costs money.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, rmSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { accentFits, accentOf, clipSeconds, hear, minorOnly, watch, wordsApart } from "./clip-check.mjs";
import { posterFor } from "./clip-posters.mjs";

if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const again = spawnSync(process.execPath, ["--no-warnings", ...process.execArgv, ...process.argv.slice(1)], {
    stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" },
  });
  process.exit(again.status ?? 1);
}

const root = new URL("../", import.meta.url);
const path = (rel) => new URL(rel, root).pathname;
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const ids = (name) => option(name, "").split(",").map((id) => id.trim().replace(/@/g, "")).filter(Boolean);

const API = "https://generativelanguage.googleapis.com/v1beta";
const KEY = process.env.GEMINI_API_KEY || "set-by-proxy";
const model = option("--model", "gemini-omni-1.2-flash");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function call(url, init = {}) {
  const response = await fetch(url, { ...init, headers: { "x-goog-api-key": KEY, "content-type": "application/json", ...(init.headers || {}) } });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : {};
}

export function photoPrompt(item) {
  const he = item.sex === "F" ? "she" : "he";
  const his = item.sex === "F" ? "her" : "his";
  const He = he[0].toUpperCase() + he.slice(1);
  return [
    "Bring this family photo to life as a short video of the one person in it.",
    "",
    `Keep ${item.sex === "F" ? "her" : "him"} exactly as in the photo: the same face, age, hair, glasses, clothes and jewellery, and the same background and light.${item.about ? ` ${item.about}` : ""} Only this one person is in the shot.`,
    "",
    `Action: ${He} looks into the camera, smiles and gives a small, friendly wave. In ${his} own natural voice${item.accent ? `, with ${item.accent}` : ""}, ${he} says: "${item.line}" Then ${he} lowers ${his} hand and smiles.`,
    "",
    `Camera: one continuous shot from start to end, steady, with a slow, gentle push-in, ${his} head and shoulders kept in the centre of the frame. No cuts, and it never returns to the still photo.`,
    "",
    `Style: ${item.look || "true to the photo's own colour, light and grain"}.`,
    "",
    `Audio: only ${his} own voice${item.accent ? `, speaking with ${item.accent.split(/[:,]/)[0]}` : ""}, and the quiet sound of the place in the photo. No music.`,
    "",
    "No on-screen text, captions, subtitles or watermarks, and no new writing on clothes, signs or anything else: only what can already be read in the photo.",
  ].join("\n");
}

// The video model answers RESOURCE_EXHAUSTED when its quota is used up: a per-minute limit,
// or for the day (a cheap text call still works then). Try the older model, which has its
// own quota, then wait and ask again, longer each time. Each take's model is written beside
// it (<take>.model), so the clip is credited to the model that made it.
// No fallback by default: the older model costs more a clip, and the newer one comes back
// after a wait. (--fallback gemini-omni-1.1-flash to allow it.)
const fallback = option("--fallback", "");
const modelOf = (file) => (existsSync(`${file}.model`) ? readFileSync(`${file}.model`, "utf8").trim() : model);
const patient = args.includes("--patient");
async function omni(item, raw) {
  const waits = [60, 120, 180, 240, 300, 300];
  let flakes = 0;
  for (let attempt = 0; ; attempt += 1) {
    let limited = null;
    let flaky = null;
    for (const use of [model, fallback].filter(Boolean)) {
      try {
        await omniOnce(item, raw, use);
        writeFileSync(`${raw}.model`, use);
        return use;
      } catch (error) {
        // "There was a problem processing your request" (INVALID_ARGUMENT) comes and goes for
        // the same photo and prompt: try the other model, then once more after a wait.
        // (A used-up quota comes with the same words, but the code RESOURCE_EXHAUSTED.)
        if (/RESOURCE_EXHAUSTED|\b429\b/.test(error.message)) limited = error;
        else if (/There was a problem processing|INTERNAL|UNAVAILABLE|\b50[03]\b/.test(error.message)) flaky = error;
        else throw error;
      }
    }
    if (!limited && (flakes += 1) > 2) throw flaky;
    // --patient: a used-up quota is waited out, ten minutes at a time, however long it takes.
    const pause = waits[attempt] ?? (patient && limited ? 600 : 0);
    if (!pause) throw limited || flaky;
    process.stdout.write(`(${limited ? "rate limit" : "the model failed"}: waiting ${pause} s) … `);
    await wait(pause * 1000);
  }
}

async function omniOnce(item, raw, use = model) {
  const photo = readFileSync(path(item.photo));
  const mime = /\.png$/i.test(item.photo) ? "image/png" : /\.webp$/i.test(item.photo) ? "image/webp" : "image/jpeg";
  const started = await call(`${API}/interactions`, {
    method: "POST",
    body: JSON.stringify({
      model: use, background: true, store: true,
      input: [{ type: "image", mime_type: mime, data: photo.toString("base64") }, { type: "text", text: photoPrompt(item) }],
      response_format: { type: "video", aspect_ratio: "16:9", resolution: "720p", duration: `${clipSeconds(item.line)}s` },
    }),
  });
  if (!started.id) throw new Error(`no interaction returned: ${JSON.stringify(started).slice(0, 300)}`);
  let interaction = started;
  for (let tries = 0; interaction.status === "in_progress" || interaction.status === "queued"; tries += 1) {
    if (tries > 90) throw new Error("still not done after 15 minutes");
    await wait(10000);
    interaction = await call(`${API}/interactions/${started.id}`);
  }
  if (interaction.status !== "completed") {
    const { steps, ...rest } = interaction;
    throw new Error(`Omni ended ${interaction.status}: ${JSON.stringify(rest).slice(0, 600)}`);
  }
  const video = (interaction.steps || []).filter((step) => step.type === "model_output")
    .flatMap((step) => step.content || []).find((part) => part.type === "video" && part.data);
  if (!video) {
    const said = (interaction.steps || []).flatMap((step) => step.content || []).map((part) => part.text).filter(Boolean).join(" ");
    throw new Error(`no video in the answer (a safety filter may have blocked it)${said ? `: ${said.slice(0, 300)}` : ""}`);
  }
  writeFileSync(raw, Buffer.from(video.data, "base64"));
  // The video tokens it was billed for, kept beside the take.
  if (interaction.usage?.total_output_tokens) writeFileSync(`${raw}.usage`, `${interaction.usage.total_output_tokens}\n`);
}

if (!existsSync(path("family-photos/photo-clips.json"))) {
  console.log("No family-photos/photo-clips.json: nothing to make.");
  process.exit(0);
}
const list = JSON.parse(readFileSync(path("family-photos/photo-clips.json"), "utf8"));
const imaginedFile = path("data/imagined.json");
const imagined = JSON.parse(readFileSync(imaginedFile, "utf8"));
const only = ids("--only");
const redo = ids("--redo");
let queue = list.filter((item) => redo.includes(item.id) || imagined.people[item.id]?.kind !== "photo");
if (only.length || redo.length) queue = queue.filter((item) => only.includes(item.id) || redo.includes(item.id));
console.log(`${queue.length} photo clip${queue.length === 1 ? "" : "s"} to make with ${model}: ${queue.map((item) => item.id).join(", ") || "none"}`);
if (flag("--dry-run") || !queue.length) {
  if (flag("--dry-run") && queue[0]) console.log(`\nFirst prompt:\n${photoPrompt(queue[0])}`);
  process.exit(0);
}

mkdirSync(path(".clips/"), { recursive: true });
const month = new Date().toLocaleString("en-GB", { month: "long", year: "numeric" });
let made = 0;
const failed = [];
for (const item of queue) {
  process.stdout.write(`${item.id} … `);
  try {
    const raw = path(`.clips/${item.id}-photo.mp4`);
    if (redo.includes(item.id) && !flag("--keep-takes")) for (const old of [raw, path(`.clips/${item.id}-photo-2.mp4`), path(`.clips/${item.id}-photo-3.mp4`)]) for (const file of [old, `${old}.model`]) rmSync(file, { force: true });
    // Up to three takes: keep the first whose words are within one of the line, or else the closest.
    let best = null;
    let lastFit = null;
    for (let take = 1; take <= 3; take += 1) {
      const file = take === 1 ? raw : path(`.clips/${item.id}-photo-${take}.mp4`);
      if (!existsSync(file)) {
        try { await omni(item, file); } catch (error) { if (best) break; throw error; }
      }
      const said = await hear(file).catch(() => "");
      const apart = said ? wordsApart(said, item.line) : 99;
      // A Gemini model also watches it beside the photo, for a changed face, glitches or cuts.
      const photo = { data: readFileSync(path(item.photo)).toString("base64"), mime: /\.png$/i.test(item.photo) ? "image/png" : "image/jpeg" };
      const review = await watch(file, `This clip brings the attached family photo to life: the person should look like the photo, wave, and say "${item.line}".`, { photo }).catch(() => ({ ok: true, problems: [] }));
      // And listens for the accent the family gave (where the person grew up).
      const heard = item.accent ? (await accentOf(file).catch(() => null))?.accent || "" : "";
      const fit = accentFits(item.accent, heard);
      const score = apart + (review.ok ? 0 : 2) + fit;
      process.stdout.write(`take ${take}: "${said}" (${apart} off${heard ? `; accent ${heard}${fit ? fit === 1 ? ", close" : ", WRONG" : ""}` : ""}${review.ok ? "" : `; ${review.problems.join("; ")}`}) … `);
      if (!best || score < best.score) best = { file, score, said };
      // Good enough: the words and the family's accent right, and nothing wrong but a warped hand.
      if (apart <= 1 && fit === 0 && (review.ok || minorOnly(review.problems))) break;
      // Two takes in a row with the same wrong accent: the face sets the voice, and a third take
      // has never changed it (Susan, six takes). Keep the better.
      if (fit === 3 && lastFit === 3) break;
      lastFit = fit;
    }
    if (best.file !== raw) {
      writeFileSync(raw, readFileSync(best.file));
      writeFileSync(`${raw}.model`, modelOf(best.file));
    }
    const film = `assets/films/${item.id}.mp4`;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", raw, "-t", "10", "-vf", "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24",
      "-c:v", "libx264", "-crf", "26", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-movflags", "+faststart", path(film)]);
    const entry = imagined.people[item.id] = {
      kind: "photo",
      video: film,
      note: `Made from a family photo of ${item.sex === "F" ? "her" : "him"}, brought to life by an AI video model. The words are the ones the family gave; the voice is the AI's.`,
      credit: `Generated with Google Gemini Omni Flash (${modelOf(raw)}) through the Gemini API, ${month}. Photo: the family's own.`,
    };
    // Read the file afresh and change only this entry, so an edit made while this ran is kept.
    const current = JSON.parse(readFileSync(imaginedFile, "utf8"));
    current.people[item.id] = entry;
    writeFileSync(imaginedFile, `${JSON.stringify(current, null, 2)}\n`);
    // The still of them waving that Deep time shows in their light (scripts/clip-posters.mjs).
    await posterFor(item.id).catch((error) => console.log(`(no still: ${error.message})`));
    made += 1;
    console.log(`done, ${(statSync(path(film)).size / 1048576).toFixed(1)} MB`);
  } catch (error) {
    failed.push(item.id);
    console.log(`failed: ${error.message}`);
    // No key, or no credit left (402): every clip after this would fail the same way.
    if (/\b(401|402|403)\b/.test(error.message)) break;
    if (/\b429\b/.test(error.message)) await wait(60000);
  }
}
console.log(`${made} made${failed.length ? `; failed: ${failed.join(", ")}` : ""}. Watch each one, then run node scripts/validate.mjs.`);

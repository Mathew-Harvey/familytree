#!/usr/bin/env node
/**
 * Makes the imagined clips with Google's Gemini Omni Flash video model (or Veo, with
 * --model veo-…) through the Gemini API, from
 * the prompts in docs/flow-prompts.json (made by scripts/video-prompts.mjs), and puts
 * each one on its person's page: cropped square, compressed with its sound, and
 * entered in data/imagined.json, where the site labels it "Imagined · AI · not a likeness".
 *
 * Needs a Gemini API key: in the environment variable GEMINI_API_KEY, or saved as a
 * network secret for generativelanguage.googleapis.com (header x-goog-api-key), which
 * the session's proxy adds to each request. Needs ffmpeg.
 *
 *   node scripts/make-clips.mjs --list-models     which video models the key can use
 *   node scripts/make-clips.mjs --limit 5         the first five not yet made
 *   node scripts/make-clips.mjs --only I17,I18    just these
 *   node scripts/make-clips.mjs --redo I5         make this one again, from scratch
 *   node scripts/make-clips.mjs                   every one not yet made
 *
 * Options: --frugal (on a tight budget: two takes at most, and the second only when the words
 * come out wrong or something is out of period, never for the accent), --model <name> (default gemini-omni-1.2-flash, the newest video model the key can use; a veo-… name uses Veo), --include-recent (also
 * those within living memory, which are left out unless the family has agreed),
 * --dry-run (say what would be made, spend nothing), --patient (when the video quota is used
 * up, wait it out ten minutes at a time instead of giving up on that person after 20 minutes).
 *
 * Every clip costs money: a 10-second Omni clip at 720p used about 58,000 output tokens
 * in December 2026; Veo is billed per second. A clip already in
 * data/imagined.json, or already downloaded to .clips/, is never made again.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { accentFits, accentOf, askedAccent, clipSeconds, hear, minorOnly, spokenLine, watch, wordsApart } from "./clip-check.mjs";
import { posterFor } from "./clip-posters.mjs";

// Node's built-in fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY is set when Node
// starts. Behind a proxy that adds the key, a request that skips it reaches Google with
// the stand-in key and comes back "API key not valid", so start again with it set.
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

const API = "https://generativelanguage.googleapis.com/v1beta";
// With a network secret the proxy puts in the real key; this stands in for it.
const KEY = process.env.GEMINI_API_KEY || "set-by-proxy";
const headers = { "x-goog-api-key": KEY, "content-type": "application/json" };
const model = option("--model", "gemini-omni-1.2-flash");
const isVeo = /^veo/i.test(model);

async function call(url, init = {}) {
  const response = await fetch(url, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} from ${url.replace(/key=[^&]+/, "key=…")}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : {};
}

if (flag("--list-models")) {
  const models = [];
  let pageToken = "";
  do {
    const page = await call(`${API}/models?pageSize=100${pageToken ? `&pageToken=${pageToken}` : ""}`);
    models.push(...(page.models || []));
    pageToken = page.nextPageToken || "";
  } while (pageToken);
  const video = models.filter((entry) => /veo|omni/i.test(entry.name));
  for (const item of video) console.log(item.name.replace(/^models\//, ""), "·", (item.supportedGenerationMethods || []).join(", "));
  if (!video.some((entry) => /veo/i.test(entry.name))) console.log(`No Veo model is open to this key (it sees ${models.length} models). Veo needs a project with billing and Veo access in Google AI Studio.`);
  process.exit(0);
}

const { prompts } = JSON.parse(readFileSync(path("docs/flow-prompts.json"), "utf8"));
const imaginedFile = path("data/imagined.json");
const imagined = JSON.parse(readFileSync(imaginedFile, "utf8"));
const only = option("--only", "").split(",").map((id) => id.trim().replace(/@/g, "")).filter(Boolean);
const limit = Number(option("--limit", "0")) || Infinity;

// --redo I5,I33: make these again from scratch (their takes are deleted first), even though they are on the site.
const redo = option("--redo", "").split(",").map((id) => id.trim().replace(/@/g, "")).filter(Boolean);
let queue = prompts.filter((item) => redo.includes(item.id) || !imagined.people[item.id]);
if (only.length || redo.length) queue = queue.filter((item) => only.includes(item.id) || redo.includes(item.id));
else if (!flag("--include-recent")) queue = queue.filter((item) => !item.recent);
queue = queue.slice(0, limit);

console.log(`${queue.length} clip${queue.length === 1 ? "" : "s"} to make with ${model}: ${queue.map((item) => item.id).join(", ") || "none"}`);
if (flag("--dry-run") || !queue.length) process.exit(0);

mkdirSync(path(".clips/"), { recursive: true });
mkdirSync(path("assets/films/"), { recursive: true });
const month = new Date().toLocaleString("en-GB", { month: "long", year: "numeric" });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Gemini Omni Flash, through the Interactions API: start it in the background, poll until
// it is done, and take the video from the answer's model_output step (base64 mp4, with sound).
// The video model answers RESOURCE_EXHAUSTED when its quota is used up: a per-minute limit,
// or for the day (a cheap text call still works then). Try the older model, which has its
// own quota, then wait and ask again, longer each time. Each take's model is written beside
// it (<take>.model), so the clip is credited to the model that made it.
// No fallback by default: the older model costs more a clip, and the newer one comes back
// after a wait. (--fallback gemini-omni-1.1-flash to allow it.)
const fallback = option("--fallback", "");
const modelOf = (file) => (existsSync(`${file}.model`) ? readFileSync(`${file}.model`, "utf8").trim() : model);
const patient = args.includes("--patient");
const frugal = args.includes("--frugal");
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
  const started = await call(`${API}/interactions`, {
    method: "POST",
    body: JSON.stringify({
      model: use, input: item.prompt, background: true, store: true,
      response_format: { type: "video", aspect_ratio: "16:9", resolution: "720p", duration: `${clipSeconds(spokenLine(item.prompt))}s` },
    }),
  });
  if (!started.id) throw new Error(`no interaction returned: ${JSON.stringify(started).slice(0, 300)}`);
  let interaction = started;
  for (let tries = 0; interaction.status === "in_progress" || interaction.status === "queued"; tries += 1) {
    if (tries > 90) throw new Error("still not done after 15 minutes");
    await wait(10000);
    interaction = await call(`${API}/interactions/${started.id}`);
  }
  if (interaction.status !== "completed") throw new Error(`Omni ended ${interaction.status}: ${JSON.stringify(interaction.errors || interaction.error || interaction.status_details || "").slice(0, 300)}`);
  const video = (interaction.steps || []).filter((step) => step.type === "model_output")
    .flatMap((step) => step.content || []).find((part) => part.type === "video" && part.data);
  if (!video) throw new Error("no video in the answer (a safety filter may have blocked it)");
  writeFileSync(raw, Buffer.from(video.data, "base64"));
  // The video tokens it was billed for, kept beside the take.
  if (interaction.usage?.total_output_tokens) writeFileSync(`${raw}.usage`, `${interaction.usage.total_output_tokens}\n`);
}

async function generate(item) {
  const raw = path(`.clips/${item.id}.mp4`);
  if (redo.includes(item.id) && !flag("--keep-takes")) for (const old of [raw, ...[1, 2, 3].map((take) => path(`.clips/${item.id}-take${take}.mp4`))]) for (const file of [old, `${old}.model`]) rmSync(file, { force: true });
  if (!existsSync(raw) && !isVeo) {
    // Up to three takes: keep the first whose words are within one of the line, or else the closest.
    const line = spokenLine(item.prompt);
    let best = null;
    for (let take = 1; take <= (frugal ? 2 : 3); take += 1) {
      const file = path(`.clips/${item.id}-take${take}.mp4`);
      if (!existsSync(file)) {
        try { await omni(item, file); } catch (error) { if (best) break; throw error; }
      }
      const said = line ? await hear(file).catch(() => "") : "";
      const apart = !line ? 0 : said ? wordsApart(said, line) : 99;
      // A Gemini model also watches it, as a historian would, against the prompt's year and place.
      const review = await watch(file, `The clip was made from this prompt, for a person who really lived; it must be true to the year and place it names:\n\n${item.prompt}`).catch(() => ({ ok: true, problems: [] }));
      // And listens for the accent the prompt asks for (by where they grew up).
      const asked = line ? askedAccent(item.prompt) : "";
      const heard = asked ? (await accentOf(file).catch(() => null))?.accent || "" : "";
      const fit = accentFits(asked, heard);
      const score = apart + (review.ok ? 0 : 2) + fit;
      process.stdout.write(`take ${take}: "${said}" (${apart} off${heard ? `; accent ${heard}${fit ? fit === 1 ? ", close" : ", WRONG" : ""}` : ""}${review.ok ? "" : `; ${review.problems.join("; ")}`}) … `);
      if (!best || score < best.score) best = { file, score };
      // Good enough: the words right, the accent right or close, and nothing wrong for the
      // period (a warped hand alone is not worth paying for another take).
      if (apart <= 1 && fit <= 1 && (review.ok || minorOnly(review.problems))) break;
      // --frugal: the accent is not worth a second take; wrong words or an out-of-period scene are.
      if (frugal && apart <= 1 && (review.ok || minorOnly(review.problems))) break;
    }
    writeFileSync(raw, readFileSync(best.file));
    writeFileSync(`${raw}.model`, modelOf(best.file));
  }
  if (!existsSync(raw)) {
    const started = await call(`${API}/models/${model}:predictLongRunning`, {
      method: "POST",
      body: JSON.stringify({ instances: [{ prompt: item.prompt }], parameters: { aspectRatio: "16:9" } }),
    });
    if (!started.name) throw new Error(`no operation returned: ${JSON.stringify(started).slice(0, 300)}`);
    let operation = started;
    for (let tries = 0; !operation.done; tries += 1) {
      if (tries > 90) throw new Error("still not done after 15 minutes");
      await wait(10000);
      operation = await call(`${API}/${started.name}`);
    }
    if (operation.error) throw new Error(`Veo refused: ${JSON.stringify(operation.error).slice(0, 300)}`);
    const sample = operation.response?.generateVideoResponse?.generatedSamples?.[0]
      || operation.response?.generatedVideos?.[0];
    const uri = sample?.video?.uri;
    if (!uri) throw new Error(`no video in the answer (a safety filter may have blocked it): ${JSON.stringify(operation.response || {}).slice(0, 300)}`);
    const download = await fetch(uri, { headers: { "x-goog-api-key": KEY }, redirect: "follow" });
    if (!download.ok) throw new Error(`download failed: ${download.status}`);
    writeFileSync(raw, Buffer.from(await download.arrayBuffer()));
  }
  // The same crop and compression as docs/video-prompts.md: square, under 1.5 MB, with its sound.
  const film = `assets/films/${item.id}.mp4`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", raw, "-t", "10", "-vf", "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24",
    "-c:v", "libx264", "-crf", "26", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-movflags", "+faststart", path(film)]);
  const size = statSync(path(film)).size;
  // A girl or boy (a child who died young, at the family's wish) is named so on the site.
  const young = /^Subject: an ordinary (girl|boy)\b/m.exec(item.prompt)?.[1];
  const who = young || (/\bshe\b/i.test(item.prompt.split("\n").find((row) => row.startsWith("Action:")) || "") ? "woman" : "man");
  const entry = imagined.people[item.id] = {
    ...(young ? { who } : {}),
    video: film,
    note: `Imagined with Google's ${isVeo ? "Veo" : "Gemini Omni Flash"} video model from the prompt in docs/flow-prompts.txt: an ordinary ${who} of the time and place, not a likeness.`,
    credit: `Generated with Google ${isVeo ? "Veo" : "Gemini Omni Flash"} (${isVeo ? model : modelOf(raw)}) through the Gemini API, ${month}.`,
  };
  // Read the file afresh and change only this entry, so an edit made while this ran is kept.
  const current = JSON.parse(readFileSync(imaginedFile, "utf8"));
  current.people[item.id] = entry;
  writeFileSync(imaginedFile, `${JSON.stringify(current, null, 2)}\n`);
  // The still of them waving that Deep time shows in their light (scripts/clip-posters.mjs).
  await posterFor(item.id).catch((error) => console.log(`(no still: ${error.message})`));
  return size;
}

let made = 0;
const failed = [];
for (const item of queue) {
  process.stdout.write(`${item.id} ${item.title} … `);
  try {
    const size = await generate(item);
    made += 1;
    console.log(`done, ${(size / 1048576).toFixed(1)} MB`);
  } catch (error) {
    failed.push(item.id);
    console.log(`failed: ${error.message}`);
    // No key, or no credit left (402): every clip after this would fail the same way.
    if (/\b(401|402|403)\b/.test(error.message)) break;
    if (/\b429\b/.test(error.message)) await wait(60000);
  }
}
console.log(`${made} made${failed.length ? `; failed: ${failed.join(", ")}` : ""}. Watch each one before publishing, then run node scripts/validate.mjs.`);

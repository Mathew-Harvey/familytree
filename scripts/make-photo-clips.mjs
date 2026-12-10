#!/usr/bin/env node
/**
 * Makes clips from family photos with Google's Gemini Omni Flash video model, and puts
 * each on its person's page as kind "photo" in data/imagined.json, where the site labels
 * it "From a family photo · AI". For the living and the dead alike.
 *
 * The photos and the words are the family's and stay out of the repository: they are
 * read from private/photo-clips.json (git-ignored), a list of
 *   { "id": "I20", "photo": "private/clip-input/I20.png", "sex": "F",
 *     "line": "Hello. I'm Carol, a retired aesthetician.",
 *     "accent": "a Canadian accent" (optional), "look": "…" (optional, e.g. black and white),
 *     "about": "…" (optional, what is in the photo) }
 *
 *   node scripts/make-photo-clips.mjs --dry-run       what would be made
 *   node scripts/make-photo-clips.mjs --only I20,I21  just these
 *   node scripts/make-photo-clips.mjs --redo I20      make this one again
 *   node scripts/make-photo-clips.mjs                 every one not yet made
 *
 * Needs the Gemini API key (as for scripts/make-clips.mjs) and ffmpeg. Every clip costs money.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, rmSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";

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
const model = option("--model", "gemini-omni-1.1-flash");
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
    `Camera: steady, with a slow, gentle push-in, ${his} head and shoulders kept in the centre of the frame.`,
    "",
    `Style: ${item.look || "true to the photo's own colour, light and grain"}.`,
    "",
    `Audio: only ${his} voice and the quiet sound of the place in the photo. No music.`,
    "",
    "No on-screen text, captions, subtitles or watermarks, and no new writing on clothes, signs or anything else: only what can already be read in the photo.",
  ].join("\n");
}

async function omni(item, raw) {
  const photo = readFileSync(path(item.photo));
  const mime = /\.png$/i.test(item.photo) ? "image/png" : /\.webp$/i.test(item.photo) ? "image/webp" : "image/jpeg";
  const started = await call(`${API}/interactions`, {
    method: "POST",
    body: JSON.stringify({
      model, background: true, store: true,
      input: [{ type: "image", mime_type: mime, data: photo.toString("base64") }, { type: "text", text: photoPrompt(item) }],
      response_format: { type: "video", aspect_ratio: "16:9", resolution: "720p", duration: "10s" },
    }),
  });
  if (!started.id) throw new Error(`no interaction returned: ${JSON.stringify(started).slice(0, 300)}`);
  let interaction = started;
  for (let tries = 0; interaction.status === "in_progress" || interaction.status === "queued"; tries += 1) {
    if (tries > 90) throw new Error("still not done after 15 minutes");
    await wait(10000);
    interaction = await call(`${API}/interactions/${started.id}`);
  }
  if (interaction.status !== "completed") throw new Error(`Omni ended ${interaction.status}: ${JSON.stringify(interaction.error || interaction.status_details || "").slice(0, 300)}`);
  const video = (interaction.steps || []).filter((step) => step.type === "model_output")
    .flatMap((step) => step.content || []).find((part) => part.type === "video" && part.data);
  if (!video) {
    const said = (interaction.steps || []).flatMap((step) => step.content || []).map((part) => part.text).filter(Boolean).join(" ");
    throw new Error(`no video in the answer (a safety filter may have blocked it)${said ? `: ${said.slice(0, 300)}` : ""}`);
  }
  writeFileSync(raw, Buffer.from(video.data, "base64"));
}

// What the clip says, written down by a Gemini model, to check the words came out right.
export async function hear(file) {
  const audio = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vn", "-ac", "1", "-b:a", "48k", "-f", "mp3", "pipe:1"], { maxBuffer: 1 << 26 });
  const answer = await call(`${API}/models/gemini-3.5-flash-lite:generateContent`, {
    method: "POST",
    body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: "audio/mp3", data: audio.toString("base64") } }, { text: "Transcribe exactly what is spoken, word for word, on one line. Nothing else." }] }] }),
  });
  return (answer.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join(" ").trim();
}

// Words apart, counting near-spellings ("esthetician", "aesthetician") as the same word.
export function wordsApart(said, meant) {
  const words = (text) => text.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
  const chars = (a, b) => {
    const row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i += 1) {
      let prev = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j += 1) {
        const keep = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = keep;
      }
    }
    return row[b.length];
  };
  const same = (a, b) => chars(a, b) <= Math.max(1, Math.floor(Math.max(a.length, b.length) / 4));
  const a = words(said);
  const b = words(meant);
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (same(a[i - 1], b[j - 1]) ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

if (!existsSync(path("private/photo-clips.json"))) {
  console.log("No private/photo-clips.json: nothing to make.");
  process.exit(0);
}
const list = JSON.parse(readFileSync(path("private/photo-clips.json"), "utf8"));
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
    if (redo.includes(item.id)) rmSync(raw, { force: true });
    // Up to three takes: keep the first whose words are within one of the line, or else the closest.
    let best = null;
    for (let take = 1; take <= 3; take += 1) {
      const file = take === 1 ? raw : path(`.clips/${item.id}-photo-${take}.mp4`);
      if (!existsSync(file)) await omni(item, file);
      const said = await hear(file).catch(() => "");
      const apart = said ? wordsApart(said, item.line) : 99;
      process.stdout.write(`take ${take}: "${said}" (${apart} off) … `);
      if (!best || apart < best.apart) best = { file, apart, said };
      if (apart <= 1) break;
    }
    if (best.file !== raw) writeFileSync(raw, readFileSync(best.file));
    const film = `assets/films/${item.id}.mp4`;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", raw, "-t", "10", "-vf", "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24",
      "-c:v", "libx264", "-crf", "26", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-movflags", "+faststart", path(film)]);
    imagined.people[item.id] = {
      kind: "photo",
      video: film,
      note: `Made from a family photo of ${item.sex === "F" ? "her" : "him"}, brought to life by an AI video model. The words are the ones the family gave; the voice is the AI's.`,
      credit: `Generated with Google Gemini Omni Flash (${model}) through the Gemini API, ${month}. Photo: the family's own.`,
    };
    writeFileSync(imaginedFile, `${JSON.stringify(imagined, null, 2)}\n`);
    made += 1;
    console.log(`done, ${(statSync(path(film)).size / 1048576).toFixed(1)} MB`);
  } catch (error) {
    failed.push(item.id);
    console.log(`failed: ${error.message}`);
    if (/\b(401|403)\b/.test(error.message)) break;
    if (/\b429\b/.test(error.message)) await wait(60000);
  }
}
console.log(`${made} made${failed.length ? `; failed: ${failed.join(", ")}` : ""}. Watch each one, then run node scripts/validate.mjs.`);

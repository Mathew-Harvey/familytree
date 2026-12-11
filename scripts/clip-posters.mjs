/**
 * A still for each clip: the moment the person waves, as a small square picture.
 *
 * Deep time shows it inside the person's light, with a play button, so the film plays only
 * when someone asks for it; the film screen shows it until the clip has loaded. Each clip in
 * data/imagined.json with a video under assets/films/ gets assets/films/posters/<id>-<hash>.jpg
 * (420 pixels square, the hash from the clip's own bytes, so a clip made again gets a new
 * still and no browser keeps the old one), and its entry gets "poster".
 *
 * Which frame: a Gemini model looks at twelve frames from the first six seconds and picks
 * the one with the hand up, the face clear and the eyes open. Without the model (--no-ai,
 * or the call fails) the frame at 1.5 seconds is used, where the wave usually is.
 *
 *     node scripts/clip-posters.mjs            # stills for clips that have none, or an old one
 *     node scripts/clip-posters.mjs I20 I19    # just these
 *     node scripts/clip-posters.mjs --force    # every clip again
 *     node scripts/clip-posters.mjs --no-ai    # no model: the frame at 1.5 seconds
 *
 * The clip scripts (make-clips.mjs, make-photo-clips.mjs) call posterFor() for each clip they
 * make. Needs ffmpeg.
 */
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const path = (rel) => `${ROOT}${rel}`;
const API = "https://generativelanguage.googleapis.com/v1beta";
const KEY = process.env.GEMINI_API_KEY || "set-by-proxy";
const MODEL = "gemini-3.5-flash";
const SIZE = 420;
const FALLBACK_AT = 1.5;
const IMAGINED = "data/imagined.json";
const POSTERS = "assets/films/posters";

const duration = (file) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file]).toString().trim()) || 10;
const frameAt = (file, at, size) => execFileSync("ffmpeg", ["-v", "error", "-ss", at.toFixed(2), "-i", file, "-frames:v", "1",
  "-vf", `crop='min(iw,ih)':'min(iw,ih)',scale=${size}:${size}`, "-q:v", size > 300 ? "3" : "6", "-f", "image2", "-c:v", "mjpeg", "pipe:1"], { maxBuffer: 1 << 24 });

/** The time, in seconds, of the frame that shows the wave best. */
async function chooseFrame(file, { ai = true } = {}) {
  if (!ai) return { at: FALLBACK_AT, why: "fixed time (no model)" };
  const end = Math.min(6, duration(file) - 0.3);
  const times = [];
  for (let at = 0.5; at <= end && times.length < 12; at += 0.5) times.push(at);
  const parts = [];
  times.forEach((at, i) => {
    parts.push({ text: `Frame ${i + 1} (${at.toFixed(1)} s):` }, { inline_data: { mime_type: "image/jpeg", data: frameAt(file, at, 256).toString("base64") } });
  });
  parts.push({ text: "These are frames, in order, from a short clip in which a person turns to the camera, waves hello and speaks. Choose the one frame that makes the best still picture of them waving, to show before the clip plays: the hand raised in the wave, the face clearly seen and turned to the camera, eyes open, a natural friendly expression (a smile or a closed mouth, not mid-word), no motion blur, no warped hands or face. If no frame shows a wave, choose the clearest friendly look at the camera. Answer only JSON: {\"frame\": <number>, \"why\": \"<a few words>\"}." });
  const response = await fetch(`${API}/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": KEY, "content-type": "application/json" },
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json", temperature: 0 } }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status}: ${text.slice(0, 200)}`);
  const answer = JSON.parse((JSON.parse(text).candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("") || "{}");
  const index = Number(answer.frame) - 1;
  if (!Number.isInteger(index) || !times[index]) throw new Error(`no frame in the answer: ${JSON.stringify(answer).slice(0, 120)}`);
  return { at: times[index], why: String(answer.why || "") };
}

/**
 * Make (or keep) the still for one clip and set "poster" on its entry. Returns what was done.
 * Reads data/imagined.json afresh and changes only this entry, so a clip run going on at the
 * same time keeps its own edits.
 */
export async function posterFor(id, { force = false, ai = true } = {}) {
  const entry = JSON.parse(readFileSync(path(IMAGINED), "utf8")).people?.[id];
  if (!entry?.video || /^https?:/.test(entry.video) || !existsSync(path(entry.video))) return { id, done: "no local clip" };
  const hash = createHash("sha1").update(readFileSync(path(entry.video))).digest("hex").slice(0, 8);
  const poster = `${POSTERS}/${id}-${hash}.jpg`;
  if (!force && entry.poster === poster && existsSync(path(poster))) return { id, done: "kept" };
  let chosen;
  try {
    chosen = await chooseFrame(path(entry.video), { ai });
  } catch (error) {
    chosen = { at: FALLBACK_AT, why: `fixed time (the model failed: ${error.message.slice(0, 80)})` };
  }
  mkdirSync(path(POSTERS), { recursive: true });
  writeFileSync(path(poster), frameAt(path(entry.video), chosen.at, SIZE));
  // Older stills of this clip go.
  for (const name of readdirSync(path(POSTERS))) {
    if (name.startsWith(`${id}-`) && `${POSTERS}/${name}` !== poster) rmSync(path(`${POSTERS}/${name}`));
  }
  const current = JSON.parse(readFileSync(path(IMAGINED), "utf8"));
  if (current.people?.[id]?.video === entry.video) {
    current.people[id].poster = poster;
    writeFileSync(path(IMAGINED), `${JSON.stringify(current, null, 2)}\n`);
  }
  return { id, done: `${chosen.at.toFixed(1)} s · ${chosen.why}` };
}

const run = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (run) {
  // Node's own fetch uses the session's proxy only with NODE_USE_ENV_PROXY set at start.
  if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
    const again = spawnSync(process.execPath, ["--no-warnings", ...process.execArgv, ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
    process.exit(again.status ?? 1);
  }
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const ai = !args.includes("--no-ai");
  const named = args.filter((arg) => !arg.startsWith("--"));
  const people = JSON.parse(readFileSync(path(IMAGINED), "utf8")).people || {};
  const ids = named.length ? named : Object.keys(people);
  for (const id of ids) {
    const result = await posterFor(id, { force: force || named.length > 0, ai });
    console.log(`${id}: ${result.done}`);
  }
  // Stills whose clip has gone, or that no entry names, go too.
  const named_ = new Set(Object.values(JSON.parse(readFileSync(path(IMAGINED), "utf8")).people || {}).map((entry) => entry.poster).filter(Boolean));
  if (existsSync(path(POSTERS))) {
    for (const name of readdirSync(path(POSTERS))) {
      if (!named_.has(`${POSTERS}/${name}`)) rmSync(path(`${POSTERS}/${name}`));
    }
  }
}

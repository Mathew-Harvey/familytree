/**
 * Checks for the clip scripts: what a clip says, written down by a Gemini model, and how
 * many words that is from the line it was asked to say. Used by make-clips.mjs and
 * make-photo-clips.mjs to make a clip again when the words come out wrong.
 */
import { execFileSync } from "node:child_process";

const API = "https://generativelanguage.googleapis.com/v1beta";
const KEY = process.env.GEMINI_API_KEY || "set-by-proxy";

async function call(url, init = {}) {
  const response = await fetch(url, { ...init, headers: { "x-goog-api-key": KEY, "content-type": "application/json", ...(init.headers || {}) } });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : {};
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
  // A transcript writes "St. John" and "17" where the line says "Saint John" and "seventeen":
  // the same words when spoken, so both are put in the same form first.
  const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const spell = (n) => (n < 20 ? ONES[n] : n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}` : String(n));
  const words = (text) => text.toLowerCase().replace(/\bst\.?(?= [a-z])/g, "saint").replace(/\bmr\.?(?= )/g, "mister").replace(/\bmrs\.?(?= )/g, "missus").replace(/-/g, " ")
    .replace(/\b\d{1,2}\b/g, (n) => spell(Number(n))).replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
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


/** The words a prompt asks for: the text after says: "…". Empty when nothing is said. */
export const spokenLine = (prompt) => /says: "([^"]+)"/.exec(prompt || "")?.[1] || "";

/**
 * A Gemini model watches a clip and lists what is wrong with it, as { ok, problems[] }.
 * brief: what the clip is meant to show (for an imagined clip, the year, place, person and
 * dress; for a photo clip, that it should match the photo given). photo: optional
 * { data, mime } of the source photo, to compare the face and clothes against.
 */
export async function watch(file, brief, { photo = null, model = "gemini-3.5-flash" } = {}) {
  const { readFileSync } = await import("node:fs");
  // Each part is labelled: unlabelled, a photo sent after the video was taken for the video's
  // last frame, and the clip was blamed for "cutting to a still photo" at its end.
  const parts = [{ text: "The video:" }, { inline_data: { mime_type: "video/mp4", data: readFileSync(file).toString("base64") } }];
  if (photo) parts.push({ text: "The family photo the video was made from. It is a separate still image, not part of the video:" }, { inline_data: { mime_type: photo.mime, data: photo.data } });
  parts.push({ text: `You are checking a short AI-generated video for a family-history website before it is published.\n\n${brief}\n\nList every real problem a careful viewer or historian would notice: anachronisms in clothes, hair, objects, buildings, vehicles or sounds for the year and place; invented or garbled writing anywhere; extra or missing people; a face or body that warps, melts or changes; hands with wrong fingers; the person not looking like the photo (if a photo is given); anything else wrong or embarrassing. Do not list matters of taste. Answer only JSON: {"ok": true|false, "problems": ["…"]}. ok is false only for problems worth making the clip again for.` });
  const answer = await call(`${API}/models/${model}:generateContent`, {
    method: "POST",
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json" } }),
  });
  const text = (answer.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("");
  try {
    return JSON.parse(text);
  } catch {
    return { ok: false, problems: [`no answer: ${text.slice(0, 200)}`] };
  }
}

/**
 * Which accent a clip's voice has, heard by a Gemini model: { accent, confidence }.
 * Used to check that a clip speaks in the accent its prompt asked for.
 */
export async function accentOf(file, { model = "gemini-3.5-flash" } = {}) {
  const audio = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vn", "-ac", "1", "-b:a", "64k", "-f", "mp3", "pipe:1"], { maxBuffer: 1 << 26 });
  const answer = await call(`${API}/models/${model}:generateContent`, {
    method: "POST",
    body: JSON.stringify({
      contents: [{ parts: [{ inline_data: { mime_type: "audio/mp3", data: audio.toString("base64") } }, { text: "Listen to the speaker's accent only, not to what they say. Name the accent as precisely as you can hear it: the country, and the region if you can tell (for example General American, Canadian, New Zealand, Australian, English south-east or London, English West Country, English northern, Welsh, Scottish, Irish, RP). Answer only JSON: {\"accent\": \"…\", \"confidence\": \"low\"|\"medium\"|\"high\"}." }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  const text = (answer.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("");
  try { return JSON.parse(text); } catch { return { accent: text.trim(), confidence: "low" }; }
}

// Asked-for accent → what a listener may call it: [asked, fits, close].
const ACCENT_FITS = [
  [/welsh|wales/i, /welsh|wales/i, /english|west country|shropshire|midland/i],
  // The video model has never given a West Country voice, even with the sounds described
  // (Dec 2026: every Devon take came back RP), so a plain English voice is close, not wrong.
  [/devon|west country|burr/i, /west country|devon|somerset|cornish|cornwall|bristol|wiltshire|gloucester|dorset|south[- ]?west/i, /rural|country|english|rp|received|british/i],
  [/kent|south-east|south east/i, /south[- ]?east|kent|london|estuary|cockney|essex|home counties|sussex|surrey/i, /english|rp|received|british/i],
  [/lancashire/i, /lancashire|northern|liverpool|scouse|manchester/i, /english|yorkshire/i],
  [/shropshire/i, /shropshire|midland|welsh border|west country/i, /english|welsh/i],
  [/irish/i, /irish/i, /scottish/i],
  [/scottish/i, /scottish|scots/i, /irish|northern/i],
  [/maritime|new brunswick/i, /canad|maritime|new brunswick|nova scotia|newfoundland|atlantic/i, /american|irish|scottish/i],
  // A listener can hardly tell Ontario speech from General American in one short line.
  [/canadian/i, /canad|general american/i, /american/i],
  [/australian/i, /australian/i, /new zealand/i],
  [/new zealand/i, /new zealand|kiwi/i, /australian/i],
  [/english/i, /english|rp|received|british|london|kent|west country|south|north|midland|yorkshire|lancashire|devon/i, /australian|new zealand/i],
];

/** How well a heard accent fits the one asked for: 0 fits, 1 close, 3 wrong (0 when none was asked). */
export function accentFits(asked, heard) {
  // "(he grew up in England …)" and "not a New Zealand accent" say what it is not: leave them out.
  const wanted = String(asked || "").replace(/\([^)]*\)/g, "").replace(/,?\s*not an? [^,]*/gi, "");
  if (!wanted.trim()) return 0;
  const rule = ACCENT_FITS.find(([test]) => test.test(wanted));
  if (!rule || !heard) return 0;
  return rule[1].test(heard) ? 0 : rule[2].test(heard) ? 1 : 3;
}

/** The accent a prompt asks for: the words between "In" and "he/she says:". */
export const askedAccent = (prompt) => /\bIn (an? .+?), (?:he|she) says:/.exec(String(prompt || "").split("\n").find((row) => row.startsWith("Action:")) || "")?.[1] || "";

/**
 * How long a clip is asked to be, by the words it says: a clip is billed by its length
 * (about 5,800 video tokens a second at 720p, December 2026), so it is no longer than its
 * line needs. Fifteen words are spoken by about 6.8 seconds; seventeen with long names (Rhoda Owen) ran past eight.
 */
export function clipSeconds(line) {
  const n = String(line || "").split(/\s+/).filter(Boolean).length;
  return n <= 11 ? 6 : n <= 15 ? 8 : n <= 18 ? 9 : 10;
}

/**
 * Whether a watcher's notes are only what a retake seldom mends or another check already
 * judges: a warped hand, or the accent (heard and scored on its own by accentOf). Writing,
 * a cut, the wrong face or age, stray sound or anything out of period still counts.
 */
const HANDS = /\b(hands?|fingers?|thumb|wrist|arm|wav(e|es|ing)|trowel|basket|cup|spoon)\b/i;
const ACCENT = /\b(accent|pronunciation|received|rp|burr|dialect|drawl|twang)\b/i;
const SERIOUS = /\b(text|writing|logo|sign|caption|subtitle|cut|still photo|face|music|applause|age|years old|older|younger)\b/i;
export const minorOnly = (problems = []) => problems.length > 0 && problems.every((p) => !SERIOUS.test(p)
  && (ACCENT.test(p) || (HANDS.test(p) && !/\b(modern|anachron)/i.test(p))));

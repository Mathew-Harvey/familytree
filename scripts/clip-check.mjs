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
  const parts = [{ inline_data: { mime_type: "video/mp4", data: readFileSync(file).toString("base64") } }];
  if (photo) parts.push({ inline_data: { mime_type: photo.mime, data: photo.data } });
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

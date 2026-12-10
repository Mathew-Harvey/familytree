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

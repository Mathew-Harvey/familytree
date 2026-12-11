// Narration for the film: one WAV per beat that has words, from Gemini text-to-speech.
// Run: node film/voice.mjs [--script script-v2.json] [--voice Sulafat] [--model gemini-3.8-flash-tts] [--only 01-02,01-03] [--print]
// Writes film/build/voice/<chapter>-<beat>.wav; film/build.py then speaks those beats instead of
// showing their words, and keeps the words as subtitles. Skips files already made.
// Needs a Gemini key: GEMINI_API_KEY, or a network secret for generativelanguage.googleapis.com
// (the proxy fills in the x-goog-api-key header). Stops at the first 402 (no credit left).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.NODE_USE_ENV_PROXY && (process.env.HTTPS_PROXY || process.env.https_proxy)) {
  console.error("Behind a proxy: run with NODE_USE_ENV_PROXY=1 so fetch uses it.");
}
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "build", "voice");
mkdirSync(out, { recursive: true });
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const VOICE = opt("--voice", "Sulafat");
const MODEL = opt("--model", "gemini-3.8-flash-tts");
const ONLY = new Set((opt("--only", "") || "").split(",").filter(Boolean));
const KEY = process.env.GEMINI_API_KEY || "set-by-proxy";
const SCRIPT = opt("--script", "script-v2.json");
const script = JSON.parse(readFileSync(join(here, SCRIPT), "utf8"));
const PRINT = args.includes("--print");

// Version 2 scripts carry the narration as `vo` (and `vo_after`, spoken once the clip has ended) and their own direction.
const STYLE = script.narrator?.direction || "Read this as the narrator of a quiet, warm family-history documentary made for a young girl about her ancestors. A gentle, unhurried British voice, close to the microphone, with natural pauses. Do not add any words.";
const linesOf = (beat) => {
  if (script.version >= 2) return [["", beat.vo], ["-after", beat.vo_after]].filter(([, text]) => text);
  return ["still", "map", "grid", "split", "record", "text"].includes(beat.t) && beat.text ? [["", beat.text]] : [];
};

function wav(pcm, rate = 24000) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + pcm.length, 4); header.write("WAVE", 8);
  header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

let made = 0;
for (const [ci, chapter] of script.chapters.entries()) {
  for (const [bi, beat] of chapter.beats.entries()) {
    for (const [suffix, raw] of linesOf(beat)) {
    const key = `${String(ci).padStart(2, "0")}-${String(bi).padStart(2, "0")}${suffix}`;
    const text = raw.replace(/\s*\[pause\]\s*/g, " — ");
    if (ONLY.size && !ONLY.has(key)) continue;
    if (PRINT) { console.log(`${key}\t${text}`); continue; }
    const file = join(out, `${key}.wav`);
    if (existsSync(file)) continue;
    const body = {
      contents: [{ parts: [{ text: `${STYLE}\n\nThe words to read aloud, every one of them, from the first word:\n"${text}"` }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
    };
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": KEY, "content-type": "application/json" }, body: JSON.stringify(body),
    });
    if (response.status === 402) { console.error("No Gemini credit left (402). Stopping."); process.exit(1); }
    if (!response.ok) { console.error(key, response.status, (await response.text()).slice(0, 300)); continue; }
    const data = await response.json();
    const part = data.candidates?.[0]?.content?.parts?.find((item) => item.inlineData);
    if (!part) { console.error(key, "no audio in the answer"); continue; }
    const bytes = Buffer.from(part.inlineData.data, "base64");
    const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType || "")?.[1] || 24000);
    writeFileSync(file, bytes.subarray(0, 4).toString() === "RIFF" ? bytes : wav(bytes, rate));
    made += 1;
    console.log("voiced", key, text.slice(0, 60));
    }
  }
}
console.log(`${made} narration files made in ${out}`);

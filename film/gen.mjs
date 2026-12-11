// Generates the film's AI material from film/script-v2.json, keeping a ledger of every call.
//   node film/gen.mjs voice-test                 the narrator test line in four voices (film/build/voice-test/)
//   node film/gen.mjs music <cue> [--model lyria-3.5]       film/build/music/<cue>.<ext>
//   node film/gen.mjs motion <shot> [--res 720p|1080p]      film/build/motion/<shot>.mp4
//   node film/gen.mjs illus <shot>                          film/build/illustrations/<shot>.png
//   node film/gen.mjs spend                                 the ledger's totals
// Every call appends {step, what, model, tokens, usd, ok} to film/build/spend.json. The dollars
// are estimates from RATES below (list prices, or what this project measured), not a bill.
// A 402 (credit used up) stops at once. Needs NODE_USE_ENV_PROXY=1 behind the session proxy.
import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const again = spawnSync(process.execPath, ["--no-warnings", ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
  process.exit(again.status ?? 1);
}

const here = dirname(fileURLToPath(import.meta.url));
const build = join(here, "build");
const API = "https://generativelanguage.googleapis.com/v1beta";
const KEY = process.env.GEMINI_API_KEY || "set-by-proxy";
const headers = { "x-goog-api-key": KEY, "content-type": "application/json" };
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const script = JSON.parse(readFileSync(join(here, "script-v2.json"), "utf8"));
const ledgerPath = join(build, "spend.json");

// Dollars per million output tokens (estimates). Omni: measured on this project with its checks.
const RATES = {
  "gemini-omni-1.2-flash": 16, "gemini-omni-1.1-flash": 22,
  "gemini-2.5-pro-preview-tts": 20, "gemini-2.5-flash-preview-tts": 10, "gemini-3.8-flash-tts": 10, "gemini-3.8-flash-lite-tts": 5, "gemini-3.1-flash-tts-preview": 10,
  "gemini-3.1-flash-image": 30, "gemini-3.1-flash-image-preview": 30, "gemini-3-pro-image": 120, "gemini-2.5-flash-image": 30,
  "lyria-3.5": 30, "lyria-3-pro-preview": 30, "lyria-3-clip-preview": 30,
};

function ledger(entry) {
  const list = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, "utf8")) : [];
  list.push({ at: new Date().toISOString(), ...entry });
  writeFileSync(ledgerPath, JSON.stringify(list, null, 1));
  const total = list.reduce((sum, item) => sum + (item.usd || 0), 0);
  console.log(`  ledger: ${entry.what} ${entry.tokens ?? "?"} tokens ≈ $${(entry.usd || 0).toFixed(3)} · running total ≈ $${total.toFixed(2)}`);
}
const usd = (model, tokens) => (tokens || 0) / 1e6 * (RATES[model] ?? 30);

async function call(url, body) {
  const response = await fetch(url, body ? { method: "POST", headers, body: JSON.stringify(body) } : { headers });
  const text = await response.text();
  if (response.status === 402) { console.error("402: the Gemini credit is used up. Stopping."); process.exit(2); }
  if (!response.ok) throw new Error(`${response.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : {};
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function beatOf(shot) {
  for (const chapter of script.chapters) for (const beat of chapter.beats) if (beat.shot === shot && !beat.reuse) return { chapter, beat };
  throw new Error(`no beat with shot ${shot}`);
}
function cueOf(cue) {
  for (const chapter of script.chapters) if (chapter.music?.cue === cue && chapter.music.prompt) return chapter.music;
  throw new Error(`no music cue ${cue}`);
}
function pcmToWav(pcm, rate = 24000, channels = 1) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(channels, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2 * channels, 28);
  h.writeUInt16LE(2 * channels, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
function saveAudio(part, file) {
  const bytes = Buffer.from(part.inlineData.data, "base64");
  const mime = part.inlineData.mimeType || "";
  const rate = Number(/rate=(\d+)/.exec(mime)?.[1] || 24000);
  if (bytes.subarray(0, 4).toString() === "RIFF") { writeFileSync(`${file}.wav`, bytes); return `${file}.wav`; }
  if (/mpeg|mp3/.test(mime)) { writeFileSync(`${file}.mp3`, bytes); return `${file}.mp3`; }
  if (/L16|pcm/.test(mime)) { writeFileSync(`${file}.wav`, pcmToWav(bytes, rate, /channels=2/.test(mime) ? 2 : 1)); return `${file}.wav`; }
  writeFileSync(`${file}.bin`, bytes); return `${file}.bin`;
}

const [command, name] = args;

if (command === "voice-test") {
  const model = opt("--model", script.narrator.models[0]);
  mkdirSync(join(build, "voice-test"), { recursive: true });
  const voices = (opt("--voices", "") || script.narrator.voices_to_test.join(",")).split(",");
  await Promise.all(voices.map(async (voice) => {
    const data = await call(`${API}/models/${model}:generateContent`, {
      contents: [{ parts: [{ text: `${script.narrator.direction}\n\n${script.narrator.test_line}` }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
    });
    const part = data.candidates?.[0]?.content?.parts?.find((item) => item.inlineData);
    const file = saveAudio(part, join(build, "voice-test", `${voice}-${model}`));
    const tokens = data.usageMetadata?.candidatesTokenCount;
    console.log(voice, file, part.inlineData.mimeType);
    ledger({ step: 0, what: `voice test ${voice}`, model, tokens, usd: usd(model, tokens) + usd(model, data.usageMetadata?.promptTokenCount) / 40, ok: true });
  }));
} else if (command === "music") {
  const model = opt("--model", "lyria-3.5");
  const cue = cueOf(name);
  mkdirSync(join(build, "music"), { recursive: true });
  const data = await call(`${API}/models/${model}:generateContent`, {
    contents: [{ parts: [{ text: cue.prompt }] }],
    generationConfig: { responseModalities: ["AUDIO"] },
  });
  const parts = data.candidates?.[0]?.content?.parts || [];
  const audio = parts.find((item) => item.inlineData);
  if (!audio) throw new Error(`no audio: ${JSON.stringify(parts).slice(0, 400)}`);
  const file = saveAudio(audio, join(build, "music", `${name}${opt("--take", "") ? `-${opt("--take")}` : ""}`));
  const tokens = data.usageMetadata?.candidatesTokenCount;
  console.log(name, file, audio.inlineData.mimeType, JSON.stringify(data.usageMetadata));
  ledger({ step: 2, what: `music ${name}`, model, tokens, usd: usd(model, tokens), ok: true });
} else if (command === "motion") {
  const model = opt("--model", "gemini-omni-1.2-flash");
  const { beat } = beatOf(name);
  const res = opt("--res", beat.res || "1080p");
  mkdirSync(join(build, "motion"), { recursive: true });
  const out = join(build, "motion", `${name}${opt("--take", "") ? `-take${opt("--take")}` : ""}.mp4`);
  const period = !/present day/i.test(beat.prompt);
  const prompt = `${beat.prompt}${opt("--extra", "") ? ` ${opt("--extra")}` : ""} No people's faces. No text, signs or lettering anywhere. No music or speech.${period ? " Strictly of its period: no cars, no modern vehicles, no power lines, no modern buildings." : ""}`;
  const started = await call(`${API}/interactions`, {
    model, input: prompt, background: true, store: true,
    response_format: { type: "video", aspect_ratio: "16:9", resolution: res, duration: "8s" },
  });
  let interaction = started;
  for (let tries = 0; interaction.status === "in_progress" || interaction.status === "queued"; tries += 1) {
    if (tries > 120) throw new Error("not done after 20 minutes");
    await wait(10000);
    interaction = await call(`${API}/interactions/${started.id}`);
  }
  const tokens = interaction.usage?.total_output_tokens;
  if (interaction.status !== "completed") {
    ledger({ step: 3, what: `motion ${name} ${res} FAILED`, model, tokens, usd: usd(model, tokens), ok: false });
    throw new Error(`ended ${interaction.status}: ${JSON.stringify(interaction.errors || interaction.error || interaction.status_details || "").slice(0, 400)}`);
  }
  const video = (interaction.steps || []).filter((step) => step.type === "model_output").flatMap((step) => step.content || []).find((part) => part.type === "video" && part.data);
  if (!video) {
    ledger({ step: 3, what: `motion ${name} ${res} BLOCKED`, model, tokens, usd: usd(model, tokens), ok: false });
    throw new Error("no video in the answer (a safety filter may have blocked it)");
  }
  writeFileSync(out, Buffer.from(video.data, "base64"));
  console.log(name, res, out);
  ledger({ step: 3, what: `motion ${name} ${res}`, model, tokens, usd: usd(model, tokens), ok: true });
} else if (command === "illus") {
  const model = opt("--model", "gemini-3.1-flash-image");
  const { beat } = beatOf(name);
  mkdirSync(join(build, "illustrations"), { recursive: true });
  const data = await call(`${API}/models/${model}:generateContent`, {
    contents: [{ parts: [{ text: `${beat.prompt} Wide 16:9 composition. ${name === "I5" ? "The only legible word anywhere is Harvey on the folder label." : "No legible text, letters or numbers anywhere."}` }] }],
    generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
  });
  const part = data.candidates?.[0]?.content?.parts?.find((item) => item.inlineData);
  if (!part) throw new Error(`no image: ${JSON.stringify(data).slice(0, 400)}`);
  const ext = /png/.test(part.inlineData.mimeType) ? "png" : "jpg";
  const out = join(build, "illustrations", `${name}${opt("--take", "") ? `-take${opt("--take")}` : ""}.${ext}`);
  writeFileSync(out, Buffer.from(part.inlineData.data, "base64"));
  const tokens = data.usageMetadata?.candidatesTokenCount;
  console.log(name, out, JSON.stringify(data.usageMetadata));
  ledger({ step: 4, what: `illustration ${name}`, model, tokens, usd: usd(model, tokens), ok: true });
} else if (command === "spend") {
  const list = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, "utf8")) : [];
  const by = {};
  for (const item of list) by[item.step] = (by[item.step] || 0) + (item.usd || 0);
  console.log(by, "total ≈ $" + list.reduce((s, i) => s + (i.usd || 0), 0).toFixed(2), `${list.length} calls`);
} else {
  console.log("commands: voice-test, music <cue>, motion <shot> [--res], illus <shot>, spend");
}

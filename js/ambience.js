/**
 * Procedural ambience for the walk back through time.
 * Nothing is recorded: sea, wind, a town and an engine are made from filtered noise and oscillators,
 * so no claim is made that any of it is a historical sound. Off until asked for.
 */

let ctx = null;
let master = null;
let scenes = null;
let current = null;
let enabled = false;
let strike = null;
let bellTimer = null;
let suspendTimer = null;

function noiseBuffer(context, seconds = 3) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown-ish noise
    data[i] = last * 3.5;
  }
  return buffer;
}

function noiseSource(context) {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(context);
  source.loop = true;
  source.start();
  return source;
}

function lfo(context, frequency, depth, target) {
  const osc = context.createOscillator();
  osc.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.value = depth;
  osc.connect(gain).connect(target);
  osc.start();
  return osc;
}

function build(context) {
  master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const make = () => {
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    return gain;
  };

  // Sea: low rumble of surf with a slow swell.
  const sea = make();
  const seaFilter = context.createBiquadFilter();
  seaFilter.type = "lowpass";
  seaFilter.frequency.value = 420;
  const seaLevel = context.createGain();
  seaLevel.gain.value = 0.5;
  noiseSource(context).connect(seaFilter).connect(seaLevel).connect(sea);
  lfo(context, 0.09, 0.35, seaLevel.gain);

  // Wind: a band of noise whose centre wanders.
  const wind = make();
  const windFilter = context.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 600;
  windFilter.Q.value = 1.4;
  const windLevel = context.createGain();
  windLevel.gain.value = 0.3;
  noiseSource(context).connect(windFilter).connect(windLevel).connect(wind);
  lfo(context, 0.05, 260, windFilter.frequency);
  lfo(context, 0.13, 0.15, windLevel.gain);

  // Town: a steady murmur, like traffic or a harbour at work.
  const town = make();
  const townFilter = context.createBiquadFilter();
  townFilter.type = "lowpass";
  townFilter.frequency.value = 180;
  const townLevel = context.createGain();
  townLevel.gain.value = 0.9;
  noiseSource(context).connect(townFilter).connect(townLevel).connect(town);
  lfo(context, 0.21, 0.2, townLevel.gain);

  // Engine: a low hum for the age of jets and cookhouses.
  const engine = make();
  const hum = context.createOscillator();
  hum.type = "sawtooth";
  hum.frequency.value = 52;
  const humFilter = context.createBiquadFilter();
  humFilter.type = "lowpass";
  humFilter.frequency.value = 160;
  const humLevel = context.createGain();
  humLevel.gain.value = 0.08;
  hum.connect(humFilter).connect(humLevel).connect(engine);
  hum.start();
  lfo(context, 0.4, 1.5, hum.frequency);

  // Bell: a faint church bell, struck now and then, for the oldest eras.
  const bell = make();
  strike = () => {
    if (!enabled || !current || !current.bell) return;
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 311;
    const partial = context.createOscillator();
    partial.type = "sine";
    partial.frequency.value = 311 * 2.76;
    const env = context.createGain();
    env.gain.setValueAtTime(0.0001, context.currentTime);
    env.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 6);
    const partialGain = context.createGain();
    partialGain.gain.value = 0.25;
    osc.connect(env);
    partial.connect(partialGain).connect(env);
    env.connect(bell);
    osc.start();
    partial.start();
    osc.stop(context.currentTime + 6.5);
    partial.stop(context.currentTime + 6.5);
  };
  bell.gain.value = 1;

  scenes = { sea, wind, town, engine };
}

const MIX = {
  colour: { town: 0.55, engine: 0.25, wind: 0.08 },
  kodachrome: { engine: 0.5, town: 0.3, sea: 0.2 },
  silver: { sea: 0.45, wind: 0.3, town: 0.15 },
  sepia: { sea: 0.6, wind: 0.2, town: 0.1 },
  engraving: { sea: 0.55, wind: 0.45, bell: true },
};

function fadeTo(gain, value, seconds = 2.5) {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(value, now + seconds);
}

export function ambienceEnabled() {
  return enabled;
}

export function setScene(palette) {
  current = MIX[palette] || MIX.sepia;
  if (!ctx || !scenes) return;
  for (const [name, gain] of Object.entries(scenes)) fadeTo(gain, current[name] || 0, 3);
}

/** The bell is struck every 23 seconds, only while the ambience is audible. */
function startBell() {
  if (!bellTimer && strike) bellTimer = setInterval(strike, 23000);
}

function stopBell() {
  if (bellTimer) clearInterval(bellTimer);
  bellTimer = null;
}

function wake() {
  if (suspendTimer) clearTimeout(suspendTimer);
  suspendTimer = null;
  if (ctx && ctx.state === "suspended") ctx.resume();
  startBell();
}

/** Fade out, then stop the audio clock so nothing runs in the background. */
function sleep(seconds) {
  stopBell();
  if (!master) return;
  fadeTo(master, 0, seconds);
  if (suspendTimer) clearTimeout(suspendTimer);
  suspendTimer = setTimeout(() => {
    suspendTimer = null;
    if (ctx && ctx.state === "running") ctx.suspend();
  }, seconds * 1000 + 150);
}

export function enableAmbience(palette) {
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    ctx = new Context();
    build(ctx);
  }
  enabled = true;
  wake();
  setScene(palette || "sepia");
  fadeTo(master, 0.7, 2);
  return true;
}

export function disableAmbience() {
  enabled = false;
  sleep(1.2);
}

export function pauseAmbience() {
  if (master && enabled) sleep(0.8);
}

export function resumeAmbience() {
  if (master && enabled) {
    wake();
    fadeTo(master, 0.7, 1.5);
  }
}

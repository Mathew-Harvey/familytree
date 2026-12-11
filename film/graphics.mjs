// Renders every still graphic the film needs, from film/script.json, with Playwright:
// captions, the panels beside each clip, chapter and record cards, maps, grids and the end credits.
// Output: film/build/gfx/*.png and film/build/gfx/manifest.json (the map places' pixel positions too).
// Run: node film/graphics.mjs   (needs `npm install` in film/ once; Playwright and Chromium are the machine's own)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
// node film/graphics.mjs                         version 1 (film/script.json) into film/build/gfx
// node film/graphics.mjs --script script-v2.json  version 2 into film/build/gfx2
const scriptName = process.argv.includes("--script") ? process.argv[process.argv.indexOf("--script") + 1] : "script.json";
const script = JSON.parse(readFileSync(join(here, scriptName), "utf8"));
const V2 = (script.version || 1) >= 2;
const out = join(here, "build", V2 ? "gfx2" : "gfx");
mkdirSync(out, { recursive: true });
// What each clip says, for the panel beside it: the line written for the film, else what version 1 shows, else the clip's line.
const v1 = JSON.parse(readFileSync(join(here, "script.json"), "utf8"));
const v1Say = new Map(v1.chapters.flatMap((c) => c.beats).filter((b) => b.t === "clip" && b.say).map((b) => [b.id, b.say]));
const clipLines = JSON.parse(readFileSync(join(root, "data/clip-lines.json"), "utf8")).lines;
const photoLines = JSON.parse(readFileSync(join(root, "family-photos/photo-clips.json"), "utf8"));
function sayOf(beat) {
  if (beat.say) return beat.say;
  if (beat.make && beat.line) return beat.line;
  if (v1Say.has(beat.id)) return v1Say.get(beat.id);
  const photo = (Array.isArray(photoLines) ? photoLines : []).find((item) => item.id === beat.id || item.id === `@${beat.id}@`);
  return photo?.line || clipLines[beat.id]?.line || "";
}
const credits = JSON.parse(readFileSync(join(root, "assets/credits.json"), "utf8")).images;
const creditOf = new Map(credits.map((item) => [item.file, item]));
const imagined = JSON.parse(readFileSync(join(root, "data/imagined.json"), "utf8")).people;
const nm = (path) => pathToFileURL(join(here, "node_modules", path)).href;
const W = 1920;
const H = 1080;

export const PLACES = {
  whitstable: ["Whitstable", 51.3607, 1.0257], seasalter: ["Seasalter", 51.3447, 0.9975], blean: ["Blean", 51.306, 1.07],
  harbledown: ["Harbledown", 51.284, 1.054], canterbury: ["Canterbury", 51.2794, 1.08], womenswold: ["Womenswold", 51.2196, 1.1887],
  teignmouth: ["Teignmouth", 50.5465, -3.495], sidmouth: ["Sidmouth", 50.679, -3.239], "salcombe-regis": ["Salcombe Regis", 50.6954, -3.2134],
  exeter: ["Exeter", 50.7236, -3.5275], totnes: ["Totnes", 50.4312, -3.6847], swanage: ["Swanage", 50.6083, -1.9608],
  beaumaris: ["Beaumaris", 53.2632, -4.0918], forden: ["Forden", 52.6086, -3.1383], swindon: ["Swindon", 51.5558, -1.7797],
  ireland: ["Ireland", 53.4, -7.9], "nova-scotia": ["Nova Scotia", 45.0, -63.2], chipman: ["Chipman", 46.1689, -65.8826],
  "saint-john": ["Saint John", 45.2733, -66.0633], fredericton: ["Fredericton", 45.9636, -66.6431], windsor: ["Windsor", 42.3149, -83.0364],
  kitchener: ["Kitchener", 43.4516, -80.4925], vancouver: ["Vancouver", 49.2827, -123.1207], christchurch: ["Christchurch", -43.531, 172.6365],
  perth: ["Perth", -31.9505, 115.8605], singapore: ["Singapore", 1.2905, 103.852],
  stayner: ["Stayner", 44.4183, -80.0986], kingston: ["Kingston", 44.2312, -76.486],
  llandyssil: ["Llandyssil", 52.5428, -3.2036], hay: ["Hay-on-Wye", 52.0742, -3.126], shrewsbury: ["Shrewsbury", 52.7073, -2.7553],
};
// [west, south, east, north] for each view; "world" is a whole-globe projection.
const VIEWS = {
  world: { world: true },
  kent: { box: [0.35, 51.0, 1.65, 51.58], land: "land-10m.json" },
  southwest: { box: [-5.6, 50.05, -0.9, 53.75], land: "land-10m.json" },
  atlantic: { box: [-92, 36, 2, 60], land: "land-50m.json" },
  ontario: { box: [-85.5, 41.2, -73.5, 46.6], land: "land-10m.json" },
  wales: { box: [-5.2, 51.3, -1.2, 53.6], land: "land-10m.json" },
};

const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));

const fonts = `
@font-face { font-family: Fraunces; font-weight: 300; src: url(${nm("@fontsource/fraunces/files/fraunces-latin-300-normal.woff2")}); }
@font-face { font-family: Fraunces; font-weight: 400; src: url(${nm("@fontsource/fraunces/files/fraunces-latin-400-normal.woff2")}); }
@font-face { font-family: Fraunces; font-weight: 500; src: url(${nm("@fontsource/fraunces/files/fraunces-latin-500-normal.woff2")}); }
@font-face { font-family: Fraunces; font-style: italic; font-weight: 300; src: url(${nm("@fontsource/fraunces/files/fraunces-latin-300-italic.woff2")}); }
@font-face { font-family: Fraunces; font-style: italic; font-weight: 400; src: url(${nm("@fontsource/fraunces/files/fraunces-latin-400-italic.woff2")}); }
@font-face { font-family: Serif4; font-weight: 400; src: url(${nm("@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff2")}); }
@font-face { font-family: Serif4; font-style: italic; font-weight: 400; src: url(${nm("@fontsource/source-serif-4/files/source-serif-4-latin-400-italic.woff2")}); }
@font-face { font-family: Serif4; font-weight: 600; src: url(${nm("@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff2")}); }
@font-face { font-family: Franklin; font-weight: 500; src: url(${nm("@fontsource/libre-franklin/files/libre-franklin-latin-500-normal.woff2")}); }
@font-face { font-family: Franklin; font-weight: 600; src: url(${nm("@fontsource/libre-franklin/files/libre-franklin-latin-600-normal.woff2")}); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; height: ${H}px; background: transparent; overflow: hidden; }
body { font-family: Serif4, Georgia, serif; color: #fff8ef; -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; font-kerning: normal; }
.kicker { font: 600 22px/1.3 Franklin, sans-serif; letter-spacing: 0.16em; text-transform: uppercase; }
`;

function creditLine(file) {
  const item = creditOf.get(file);
  if (!item) return "";
  const creator = /unknown/i.test(item.creator || "") ? "" : item.creator;
  return [item.caption, creator, item.license].filter(Boolean).join(" · ");
}

function captionHtml(text, file, wide = false) {
  return `<style>${fonts}
    ${wide ? ".cap { left: 160px !important; right: 160px; width: auto !important; bottom: 70px !important; text-align: center; font-size: 40px !important; } .scrim { height: 300px !important; }" : ""}
    .scrim { position: absolute; left: 0; right: 0; bottom: 0; height: 520px; background: linear-gradient(to top, rgba(12,8,5,0.86) 0%, rgba(12,8,5,0.62) 42%, rgba(12,8,5,0) 100%); }
    .cap { position: absolute; left: 128px; bottom: 118px; width: 1180px; font: 400 44px/1.36 Serif4, serif; text-shadow: 0 2px 18px rgba(0,0,0,0.55); text-wrap: pretty; }
    .credit { position: absolute; right: 64px; bottom: 34px; max-width: 900px; text-align: right; font: 500 17px/1.3 Franklin, sans-serif; color: rgba(255,248,239,0.62); letter-spacing: 0.01em; }
  </style>
  ${text ? `<div class="scrim"></div><p class="cap">${esc(text)}</p>` : ""}
  ${file ? `<p class="credit">${esc(creditLine(file))}</p>` : ""}`;
}

function clipPanelHtml(beat) {
  const entry = imagined[beat.id] || {};
  const label = entry.kind === "photo" ? "From a family photo · AI" : "Imagined · AI · not a likeness";
  return `<style>${fonts}
    .panel { position: absolute; left: 1124px; top: 0; bottom: 0; width: 700px; display: flex; flex-direction: column; justify-content: center; gap: 22px; }
    .pill { align-self: flex-start; font: 600 17px/1 Franklin, sans-serif; letter-spacing: 0.14em; text-transform: uppercase; color: #1a120c; background: #f0d9a8; padding: 10px 16px 9px; border-radius: 999px; }
    .name { font: 400 82px/1.0 Fraunces, serif; letter-spacing: -0.02em; color: #fff8ef; }
    .role { font: 600 22px/1.35 Franklin, sans-serif; letter-spacing: 0.12em; text-transform: uppercase; color: #e7b98b; }
    .say { margin-top: 18px; font: italic 400 38px/1.38 Serif4, serif; color: rgba(255,248,239,0.92); border-left: 3px solid #c97b4a; padding-left: 26px; }
  </style>
  <div class="panel">
    <span class="pill">${esc(label)}</span>
    <h1 class="name">${esc(beat.name)}</h1>
    ${beat.role ? `<p class="role">${esc(beat.role)}</p>` : ""}
    ${sayOf(beat) ? `<p class="say">“${esc(sayOf(beat))}”</p>` : ""}
  </div>`;
}

function cardHtml(chapter, n) {
  return `<style>${fonts}
    body { background: radial-gradient(ellipse at 30% 40%, #3a2618 0%, #1a110b 55%, #0c0806 100%); }
    .wrap { position: absolute; left: 160px; top: 0; bottom: 0; width: 1500px; display: flex; flex-direction: column; justify-content: center; }
    .n { font: 300 30px/1 Franklin, sans-serif; letter-spacing: 0.3em; color: #c98d5f; margin-bottom: 36px; }
    .line { font: 600 24px/1.3 Franklin, sans-serif; letter-spacing: 0.16em; text-transform: uppercase; color: #e7b98b; margin-bottom: 18px; }
    h1 { font: 400 150px/0.98 Fraunces, serif; letter-spacing: -0.03em; color: #fff8ef; }
    .meta { margin-top: 38px; font: italic 400 44px/1.3 Serif4, serif; color: rgba(255,248,239,0.8); }
    .rule { width: 120px; height: 3px; background: #c97b4a; margin: 40px 0 0; }
  </style>
  <div class="wrap">
    <p class="n">${V2 ? `PART ${esc(["", "I", "II", "III", "IV", "V", "VI", "VII"][n] || n)}` : `CHAPTER ${esc(n)}`}</p>
    ${chapter.line ? `<p class="line">${esc(chapter.line)}</p>` : ""}
    <h1>${esc(chapter.title)}</h1>
    <div class="rule"></div>
    <p class="meta">${esc([chapter.place, chapter.years].filter(Boolean).join(" · "))}</p>
  </div>`;
}

function recordHtml(beat) {
  return `<style>${fonts}
    body { background: radial-gradient(ellipse at 50% 45%, #2b1d13 0%, #120c08 75%); }
    .sheet { position: absolute; left: 50%; top: ${beat.text ? 120 : 170}px; transform: translateX(-50%) rotate(-0.6deg); width: 1280px; padding: 64px 84px 58px; background: #efe4cf; color: #2b1d12; border-radius: 6px;
      box-shadow: 0 30px 80px rgba(0,0,0,0.6), inset 0 0 120px rgba(120,80,40,0.25);
      background-image: repeating-linear-gradient(to bottom, transparent 0 66px, rgba(110,70,40,0.16) 66px 68px); }
    .kind { font: 600 22px/1 Franklin, sans-serif; letter-spacing: 0.2em; text-transform: uppercase; color: #7c2f2a; margin-bottom: 34px; }
    .l { font: italic 400 46px/68px Serif4, serif; }
    .l:first-of-type { font-style: normal; font-weight: 600; }
    .src { margin-top: 30px; font: 500 20px/1.3 Franklin, sans-serif; color: #6a5745; letter-spacing: 0.02em; }
    .cap { position: absolute; left: 0; right: 0; bottom: 92px; text-align: center; font: 400 44px/1.36 Serif4, serif; color: #fff8ef; }
  </style>
  <div class="sheet">
    <p class="kind">${esc(beat.kind)}</p>
    ${beat.lines.map((line) => `<p class="l">${esc(line)}</p>`).join("")}
    <p class="src">${esc(beat.source)}</p>
  </div>
  ${beat.text ? `<p class="cap">${esc(beat.text)}</p>` : ""}`;
}

function textHtml(beat) {
  const dedication = beat.style === "dedication";
  return `<style>${fonts}
    body { background: #0b0705; }
    .t { position: absolute; left: 200px; right: 200px; top: 0; bottom: 0; display: flex; align-items: center; justify-content: center; text-align: center;
      font: ${dedication ? "italic 300 104px/1.15" : "400 64px/1.3"} Fraunces, serif; color: #f6ead8; letter-spacing: ${dedication ? "-0.01em" : "-0.01em"}; text-wrap: balance; }
  </style><p class="t">${esc(beat.text)}</p>`;
}

function titleHtml(beat) {
  return `<style>${fonts}
    body { background: radial-gradient(ellipse at 50% 45%, #2c1c11 0%, #0b0705 70%); }
    .w { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    h1 { font: 400 156px/1 Fraunces, serif; letter-spacing: -0.03em; color: #fff3e0; }
    .rule { width: 140px; height: 3px; background: #c97b4a; margin: 46px 0 34px; }
    p { font: 600 26px/1.3 Franklin, sans-serif; letter-spacing: 0.22em; text-transform: uppercase; color: #e7b98b; }
  </style><div class="w"><h1>${esc(beat.text)}</h1><div class="rule"></div><p>${esc(beat.sub || "")}</p></div>`;
}

function posterOf(id) {
  const entry = imagined[id];
  return entry?.poster ? pathToFileURL(join(root, entry.poster)).href : "";
}
function nameOf(id) {
  return { I98: "William", I102: "Isaac", I69: "Eliza", I70: "Mercy", I71: "Thomas", I72: "John", I51: "Charles", I73: "James", I74: "Sarah Ann", I75: "Rebecca", I76: "Ruth", I77: "Israel",
    I89: "Bernice", I90: "Hollie", I91: "Tillie", I92: "Muriel", I93: "Everett", I79: "Ferne", I94: "Otty", I95: "Juanita", I96: "Helen", I97: "Vernon" }[id] || id;
}
function gridHtml(beat) {
  const cols = beat.ids.length > 12 ? 7 : beat.ids.length > 10 ? 6 : 5;
  const size = cols === 7 ? 206 : cols === 6 ? 236 : 268;
  return `<style>${fonts}
    body { background: radial-gradient(ellipse at 50% 40%, #2a1b12 0%, #0d0806 80%); }
    .g { position: absolute; left: 50%; top: ${beat.ids.length > 10 ? 70 : 110}px; transform: translateX(-50%); display: grid; grid-template-columns: repeat(${cols}, ${size}px); gap: 30px 34px; }
    figure { text-align: center; }
    img { width: ${size}px; height: ${size}px; object-fit: cover; border-radius: 50%; border: 4px solid rgba(240,217,168,0.85); box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
    figcaption { margin-top: 12px; font: 400 30px/1.1 Fraunces, serif; color: #fff3e0; }
    .pill { position: absolute; right: 64px; top: 40px; font: 600 15px/1 Franklin, sans-serif; letter-spacing: 0.14em; text-transform: uppercase; color: #1a120c; background: #f0d9a8; padding: 9px 14px 8px; border-radius: 999px; }
  </style>
  <span class="pill">Stills from imagined clips · AI · not likenesses</span>
  <div class="g">${beat.ids.map((id, i) => `<figure><img src="${posterOf(id)}"><figcaption>${esc(beat.names?.[i] || nameOf(id))}</figcaption></figure>`).join("")}</div>`;
}

function splitLabelsHtml(beat) {
  return `<style>${fonts}
    .lab { position: absolute; top: 832px; width: 860px; text-align: center; font: 400 34px/1.2 Fraunces, serif; color: #fff3e0; }
    .pill { position: absolute; right: 64px; top: 40px; font: 600 15px/1 Franklin, sans-serif; letter-spacing: 0.14em; text-transform: uppercase; color: #1a120c; background: #f0d9a8; padding: 9px 14px 8px; border-radius: 999px; }
  </style>
  <span class="pill">${esc(beat.pill || "Imagined · AI · not likenesses")}</span>
  <p class="lab" style="left:120px">${esc(beat.labels[0])}</p><p class="lab" style="left:940px">${esc(beat.labels[1])}</p>`;
}

function mapHtml(beat, view) {
  const land = view.world ? "land-50m.json" : view.land;
  return `<style>${fonts}
    body { background: #142029; }
    canvas { position: absolute; inset: 0; }
  </style>
  <canvas id="c" width="${W * 2}" height="${H * 2}" style="width:${W}px;height:${H}px"></canvas>
  <script src="${nm("d3-array/dist/d3-array.min.js")}"></script>
  <script src="${nm("d3-geo/dist/d3-geo.min.js")}"></script>
  <script src="${nm("topojson-client/dist/topojson-client.min.js")}"></script>
  <script>
    window.drawMap = async () => {
      const land = await (await fetch(${JSON.stringify(nm(`world-atlas/${land}`))})).json();
      const countries = await (await fetch(${JSON.stringify(nm("world-atlas/countries-50m.json"))})).json();
      const c = document.getElementById("c");
      const ctx = c.getContext("2d");
      ctx.scale(2, 2);
      const W = ${W}, H = ${H};
      let projection;
      if (${Boolean(view.world)}) {
        projection = d3.geoNaturalEarth1().rotate([-25, 0]).fitExtent([[60, 40], [W - 60, H - 40]], { type: "MultiPoint", coordinates: [[-150, 66], [-150, -50], [-10, 72], [60, -50], [178, 66], [178, -50]] });
      } else {
        const [w, s, e, n] = ${JSON.stringify(view.box || [0, 0, 1, 1])};
        projection = d3.geoMercator().fitExtent([[0, 0], [W, H]], { type: "MultiPoint", coordinates: [[w, s], [e, n]] }).clipExtent([[-20, -20], [W + 20, H + 20]]);
      }
      const path = d3.geoPath(projection, ctx);
      ctx.fillStyle = "#142029"; ctx.fillRect(0, 0, W, H);
      if (${Boolean(view.world)}) { ctx.beginPath(); path({ type: "Sphere" }); ctx.fillStyle = "#172632"; ctx.fill(); ctx.strokeStyle = "rgba(200,220,230,0.12)"; ctx.stroke(); }
      ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = "rgba(200,220,230,0.06)"; ctx.lineWidth = 1; ctx.stroke();
      // land-10m holds a few rings wound inside out (they would fill the sea): drop any polygon bigger than a hemisphere.
      const raw = topojson.feature(land, land.objects.land);
      const polys = raw.features.flatMap((f) => f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]).filter((c) => d3.geoArea({ type: "Polygon", coordinates: c }) < 2 * Math.PI);
      const landGeo = { type: "MultiPolygon", coordinates: polys };
      ctx.beginPath(); path(landGeo); ctx.fillStyle = "#d8c7a7"; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(90,60,35,0.55)"; ctx.stroke();
      if (${!view.world}) {
        // Natural Earth's land has no lakes: cut the big ones out (OpenStreetMap, ODbL).
        const lakes = await (await fetch(${JSON.stringify(nm("@geo-maps/earth-lakes-10m/map.geo.json"))})).json();
        const geoms = lakes.geometries || (lakes.features || []).map((f) => f.geometry).filter(Boolean);
        const polys = geoms.flatMap((g) => g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : [])
          // Some rings are wound the other way: turn those round, then keep only the big lakes.
          .map((c) => d3.geoArea({ type: "Polygon", coordinates: c }) > 2 * Math.PI ? c.map((ring) => ring.slice().reverse()) : c)
          .filter((c) => d3.geoArea({ type: "Polygon", coordinates: c }) > 2.5e-5);
        ctx.beginPath(); path({ type: "MultiPolygon", coordinates: polys }); ctx.fillStyle = "#142029"; ctx.fill();
      }
      const borders = topojson.mesh(countries, countries.objects.countries, (a, b) => a !== b);
      ctx.beginPath(); path(borders); ctx.strokeStyle = "rgba(120,85,55,0.35)"; ctx.lineWidth = 0.8; ctx.stroke();
      const places = ${JSON.stringify(Object.fromEntries((beat.places || []).map((id) => [id, PLACES[id]])))};
      const xy = {};
      for (const [id, [label, lat, lng]] of Object.entries(places)) xy[id] = projection([lng, lat]);
      return xy;
    };
  </script>`;
}

// On a world map the places in Britain and Ireland sit on top of one another: one label stands for them all.
const BRITISH = new Set(["whitstable", "seasalter", "blean", "harbledown", "canterbury", "womenswold", "teignmouth", "sidmouth", "salcombe-regis", "exeter", "totnes", "swanage", "beaumaris", "forden", "swindon", "ireland"]);
function labelsHtml(beat, xy) {
  const glow = beat.glow;
  if (beat.view === "world") {
    const isles = Object.entries(xy).filter(([id]) => BRITISH.has(id));
    xy = Object.fromEntries(Object.entries(xy).filter(([id]) => !BRITISH.has(id)));
    if (isles.length) {
      const x = Math.min(...isles.map(([, p]) => p[0]));
      const y = isles.reduce((sum, [, p]) => sum + p[1], 0) / isles.length;
      const names = isles.map(([id]) => id);
      const label = names.includes("ireland") && names.some((id) => ["forden", "beaumaris"].includes(id)) ? "England, Wales and Ireland" : names.includes("ireland") ? "England and Ireland" : "England";
      PLACES.__isles = [label];
      xy.__isles = [x - 4, y];
    }
    // At world scale Chipman and Nova Scotia sit on top of each other: one short label, where the Glenns lived.
    if (xy.chipman && xy["nova-scotia"]) {
      PLACES.__maritimes = ["New Brunswick"];
      xy.__maritimes = xy.chipman;
      delete xy.chipman;
      delete xy["nova-scotia"];
    }
  }
  return `<style>${fonts}
    .lab { position: absolute; transform: translate(14px, -50%); white-space: nowrap; font: 600 21px/1 Franklin, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; color: #fff3e0; text-shadow: 0 1px 8px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.9); }
    .lab.glow { font: 400 34px/1 Fraunces, serif; letter-spacing: 0; text-transform: none; color: #ffe2a8; }
    .lab.left { transform: translate(calc(-100% - 14px), -50%); }
  </style>
  ${Object.entries(xy).map(([id, [x, y]]) => {
    const left = x > W * 0.78 || ["seasalter", "exeter", "totnes", "saint-john", "windsor", "harbledown", "blean", "__isles", "vancouver", "kitchener"].includes(id);
    return `<span class="lab${id === glow ? " glow" : ""}${left ? " left" : ""}" style="left:${x}px;top:${y}px">${esc(PLACES[id][0])}</span>`;
  }).join("")}`;
}

function pillHtml(label) {
  return `<style>${fonts}
    .pill { position: absolute; right: 56px; top: 44px; font: 600 15px/1 Franklin, sans-serif; letter-spacing: 0.14em; text-transform: uppercase; color: #1a120c; background: rgba(240,217,168,0.92); padding: 9px 14px 8px; border-radius: 999px; }
  </style><span class="pill">${esc(label)}</span>`;
}

function creditOnlyHtml(file) {
  return `<style>${fonts}
    .credit { position: absolute; right: 64px; bottom: 34px; max-width: 900px; text-align: right; font: 500 17px/1.3 Franklin, sans-serif; color: rgba(255,248,239,0.7); text-shadow: 0 1px 6px rgba(0,0,0,0.8); }
  </style><p class="credit">${esc(creditLine(file))}</p>`;
}

function smallRecordHtml(record) {
  return `<style>${fonts}
    .sheet { position: absolute; right: 90px; bottom: 90px; width: 760px; padding: 34px 44px 30px; background: rgba(239,228,207,0.97); color: #2b1d12; border-radius: 5px; transform: rotate(-1deg);
      box-shadow: 0 24px 60px rgba(0,0,0,0.6); background-image: repeating-linear-gradient(to bottom, transparent 0 46px, rgba(110,70,40,0.16) 46px 48px); }
    .kind { font: 600 17px/1 Franklin, sans-serif; letter-spacing: 0.2em; text-transform: uppercase; color: #7c2f2a; margin-bottom: 20px; }
    .l { font: italic 400 32px/48px Serif4, serif; } .l:first-of-type { font-style: normal; font-weight: 600; }
    .src { margin-top: 14px; font: 500 15px/1.3 Franklin, sans-serif; color: #6a5745; }
  </style><div class="sheet"><p class="kind">${esc(record.kind)}</p>${record.lines.map((line) => `<p class="l">${esc(line)}</p>`).join("")}<p class="src">${esc(record.source)}</p></div>`;
}

function noticeHtml(beat) {
  return `<style>${fonts}
    body { background: radial-gradient(ellipse at 50% 45%, #1d1712 0%, #0a0806 75%); }
    .paper { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -52%); width: 980px; padding: 60px 76px 52px; background: #ece6da; color: #1d1813; border-radius: 3px;
      box-shadow: 0 30px 90px rgba(0,0,0,0.7); }
    .kind { font: 600 18px/1 Franklin, sans-serif; letter-spacing: 0.24em; text-transform: uppercase; color: #6a5a4a; border-bottom: 1px solid #b9ab98; padding-bottom: 16px; margin-bottom: 28px; }
    .l { font: 400 40px/1.42 Serif4, serif; }
    .l:first-of-type { font-weight: 600; letter-spacing: 0.04em; margin-bottom: 8px; }
    .src { margin-top: 30px; font: italic 400 22px/1.3 Serif4, serif; color: #5a4d40; }
  </style><div class="paper"><p class="kind">${esc(beat.kind)}</p>${beat.lines.map((line) => `<p class="l">${esc(line)}</p>`).join("")}<p class="src">${esc(beat.source)}</p></div>`;
}

function chorusHtml(beat) {
  // Name labels under a 5 × 2 grid of squares (the clips are drawn into the squares by build.py).
  const size = 300, gapX = 46, gapY = 96, cols = 5;
  const left = (W - (cols * size + (cols - 1) * gapX)) / 2, top = 120;
  return `<style>${fonts}
    .lab { position: absolute; width: ${size}px; text-align: center; font: 400 34px/1.1 Fraunces, serif; color: #fff3e0; }
    .pill { position: absolute; right: 56px; top: 36px; font: 600 15px/1 Franklin, sans-serif; letter-spacing: 0.14em; text-transform: uppercase; color: #1a120c; background: #f0d9a8; padding: 9px 14px 8px; border-radius: 999px; }
  </style><span class="pill">${esc(beat.pill || "Imagined · AI · not likenesses")}</span>
  ${beat.names.map((name, i) => `<p class="lab" style="left:${left + (i % cols) * (size + gapX)}px;top:${top + Math.floor(i / cols) * (size + gapY) + size + 12}px">${esc(name)}</p>`).join("")}`;
}

function creditsV2Html() {
  const used = new Set();
  for (const chapter of script.chapters) for (const beat of chapter.beats) for (const img of [beat.img, beat.then?.img]) if (img) used.add(img);
  const pictures = [...used].map((file) => creditOf.get(file)).filter(Boolean)
    .map((item) => `<li>${esc(item.caption)}<span>${esc([/unknown/i.test(item.creator) ? "" : item.creator, item.license, item.source].filter(Boolean).join(" · "))}</span></li>`).join("");
  const motion = script.chapters.flatMap((c) => c.beats).filter((b) => b.t === "motion" && !b.reuse).length;
  const illus = script.chapters.flatMap((c) => c.beats).filter((b) => b.t === "illustration").length;
  return `<style>${fonts}
    html, body { height: auto; background: #0b0705; }
    .w { width: 1180px; margin: 0 auto; padding: 120px 0 220px; text-align: center; }
    h2 { font: 600 22px/1.3 Franklin, sans-serif; letter-spacing: 0.2em; text-transform: uppercase; color: #e7b98b; margin: 90px 0 26px; }
    p { font: 400 34px/1.45 Serif4, serif; color: #f3e7d4; }
    ul { list-style: none; columns: 2; column-gap: 70px; text-align: left; }
    li { break-inside: avoid; font: 400 24px/1.3 Serif4, serif; color: #f3e7d4; margin: 0 0 18px; }
    li span { display: block; font: 500 17px/1.35 Franklin, sans-serif; color: rgba(243,231,212,0.6); margin-top: 4px; }
    h1 { font: 400 96px/1 Fraunces, serif; color: #fff3e0; }
  </style>
  <div class="w">
    <h1>Where you come from</h1>
    <h2>Made for</h2><p>Elodie</p>
    <h2>The record</h2><p>Every fact comes from the family file kept for Elodie and the research behind it: parish registers, censuses, the civil indexes of England and Wales, obituaries, cemetery records and a death notice, gathered in December 2026. Where the film says perhaps, probably, or the family says, the record does.</p>
    <h2>The narrator</h2><p>A synthetic voice: Google Gemini text-to-speech, voice "${esc(script.narrator?.chosen || "Aoede")}".</p>
    <h2>The people who speak</h2><p>Each clip was made with an AI video model, Google Gemini Omni Flash. "From a family photo" began from a family photograph, with words the family gave. "Imagined" began from the record alone, and is not a likeness. None of the voices are their own.</p>
    <h2>Motion and illustrations</h2><p>${motion} moving shots and ${illus} illustrations were generated for this film by Google Gemini models, to the prompts in film/script-v2.json. Each is labelled on screen. None is a photograph of a place or of the family.</p>
    <h2>Music</h2><p>Composed for this film by Google's Lyria model, to the briefs in the script.</p>
    <h2>Pictures</h2><ul>${pictures}</ul>
    <h2>Sound</h2><p>Sea waves, recorded by Ganesh Mohan T, CC BY-SA 4.0. Pool, wind and river made for this film.</p>
    <h2>Maps</h2><p>Natural Earth, through the world-atlas package. Public domain. Lakes © OpenStreetMap contributors, ODbL, through geo-maps.</p>
    <h2>Type</h2><p>Fraunces, Source Serif 4 and Libre Franklin, under the SIL Open Font License.</p>
    <h2>&nbsp;</h2><p>Every AI image in this film is labelled as one.</p><p>From her family, December 2026.</p>
  </div>`;
}

function creditsHtml() {
  if (V2) return creditsV2Html();
  const used = new Set();
  const people = [];
  for (const chapter of script.chapters) for (const beat of chapter.beats) {
    if (beat.img) used.add(beat.img);
    if (beat.t === "clip") people.push(beat.id);
    for (const id of beat.ids || []) people.push(id);
  }
  const pictures = [...used].map((file) => creditOf.get(file)).filter(Boolean)
    .map((item) => `<li>${esc(item.caption)}<span>${esc([/unknown/i.test(item.creator) ? "" : item.creator, item.license, item.source].filter(Boolean).join(" · "))}</span></li>`).join("");
  return `<style>${fonts}
    html, body { height: auto; background: #0b0705; }
    .w { width: 1180px; margin: 0 auto; padding: 120px 0 200px; text-align: center; }
    h2 { font: 600 22px/1.3 Franklin, sans-serif; letter-spacing: 0.2em; text-transform: uppercase; color: #e7b98b; margin: 90px 0 26px; }
    p { font: 400 34px/1.45 Serif4, serif; color: #f3e7d4; }
    ul { list-style: none; columns: 2; column-gap: 70px; text-align: left; }
    li { break-inside: avoid; font: 400 24px/1.3 Serif4, serif; color: #f3e7d4; margin: 0 0 18px; }
    li span { display: block; font: 500 17px/1.35 Franklin, sans-serif; color: rgba(243,231,212,0.6); margin-top: 4px; }
    h1 { font: 400 96px/1 Fraunces, serif; color: #fff3e0; }
  </style>
  <div class="w">
    <h1>Where you come from</h1>
    <h2>Made for</h2><p>Elodie</p>
    <h2>The record</h2><p>Every fact comes from the family file kept for Elodie, and the research behind it: parish registers, censuses, the civil indexes of England and Wales, obituaries and cemetery records, gathered in December 2026. Where the film says "probably" or "the family says", the file does.</p>
    <h2>The people who speak</h2><p>Each clip was made with an AI video model, Google Gemini Omni Flash. Those labelled "from a family photo" began from a family photograph, with words the family gave. Those labelled "imagined" began from the record alone, and are not likenesses. None of the voices are their own.</p>
    <h2>Music</h2><p>Frédéric Chopin: Nocturnes in E major, Op. 62 No. 2; F major, Op. 15 No. 1; F minor, Op. 55 No. 1; E minor, Op. 72 No. 1; E flat major, Op. 9 No. 2. Preludes, Op. 28 Nos. 13 and 15. Mazurkas in A minor, Op. 17 No. 4, and C major, Op. 24 No. 2. Recorded by Musopen, released into the public domain (CC0).</p>
    <h2>Pictures</h2><ul>${pictures}</ul>
    <h2>Sound</h2><p>Sea waves, recorded by Ganesh Mohan T, CC BY-SA 4.0. Wind and river made from noise for this film.</p>
    <h2>Maps</h2><p>Natural Earth, through the world-atlas package. Public domain. Lakes © OpenStreetMap contributors, ODbL, through geo-maps.</p>
    <h2>Type</h2><p>Fraunces, Source Serif 4 and Libre Franklin, under the SIL Open Font License.</p>
    <h2>&nbsp;</h2><p>From her family, December 2026.</p>
  </div>`;
}

const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(here, "graphics.mjs")).href.replace(/graphics\.mjs$/, "package.json"));
const manifest = { maps: {} };
async function shot(name, html, { transparent = true, full = false } = {}) {
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(60);
  await page.screenshot({ path: join(out, `${name}.png`), omitBackground: transparent, fullPage: full });
}

let n = 0;
for (const [ci, chapter] of script.chapters.entries()) {
  for (const [bi, beat] of chapter.beats.entries()) {
    const key = `${String(ci).padStart(2, "0")}-${String(bi).padStart(2, "0")}`;
    const words = V2 ? (beat.vo || "").replace(/\s*\[pause\]\s*/g, " ") : beat.text;
    if (V2 && beat.t === "still") {
      await shot(`${key}-cap`, captionHtml(words, beat.img));
      await shot(`${key}-credit`, creditOnlyHtml(beat.img));
      if (beat.then?.img) await shot(`${key}-credit2`, creditOnlyHtml(beat.then.img));
    } else if (V2 && beat.t === "motion") {
      await shot(`${key}-pill`, pillHtml("Motion · AI"));
      if (words) await shot(`${key}-cap`, captionHtml(words, ""));
    } else if (V2 && beat.t === "illustration") {
      await shot(`${key}-pill`, pillHtml("Illustration · AI"));
      if (words) await shot(`${key}-cap`, captionHtml(words, ""));
      if (beat.record) await shot(`${key}-recordover`, smallRecordHtml(beat.record));
    } else if (V2 && beat.t === "notice") {
      await shot(`${key}-notice`, noticeHtml(beat), { transparent: false });
    } else if (V2 && beat.t === "chorus") {
      await shot(`${key}-labels`, chorusHtml(beat));
    } else if (V2 && beat.t === "grid") {
      await shot(`${key}-grid`, gridHtml({ ...beat }), { transparent: false });
      if (words) await shot(`${key}-cap`, captionHtml(words, ""));
    } else if (V2 && beat.t === "split") {
      await shot(`${key}-labels`, splitLabelsHtml(beat));
    } else if (V2 && (beat.t === "silence" || beat.t === "credits")) {
      // nothing to draw
    } else if (V2 && beat.t === "record") {
      await shot(`${key}-record`, recordHtml({ ...beat, text: "" }), { transparent: false });
      if (beat.then) await shot(`${key}-pill`, pillHtml("Motion · AI"));
    } else if (beat.t === "still") await shot(`${key}-cap`, captionHtml(beat.text, beat.img));
    else if (beat.t === "clip") await shot(`${key}-panel`, clipPanelHtml(beat));
    else if (beat.t === "card") await shot(`${key}-card`, cardHtml(chapter, beat.n), { transparent: false });
    else if (beat.t === "record") await shot(`${key}-record`, recordHtml(beat), { transparent: false });
    else if (beat.t === "text") await shot(`${key}-text`, textHtml(beat), { transparent: false });
    else if (beat.t === "title") await shot(`${key}-title`, titleHtml(beat), { transparent: false });
    else if (beat.t === "grid") {
      await shot(`${key}-grid`, gridHtml(beat), { transparent: false });
      await shot(`${key}-cap`, captionHtml(beat.text, ""));
    } else if (beat.t === "split") {
      await shot(`${key}-labels`, splitLabelsHtml(beat));
      await shot(`${key}-cap`, captionHtml(beat.text, "", true));
    } else if (beat.t === "map") {
      const view = VIEWS[beat.view];
      await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head><body>${mapHtml(beat, view)}</body></html>`, { waitUntil: "load" });
      const xy = await page.evaluate(() => window.drawMap());
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: join(out, `${key}-map.png`) });
      manifest.maps[key] = xy;
      await shot(`${key}-labels`, labelsHtml(beat, xy));
      await shot(`${key}-cap`, captionHtml(V2 ? words : beat.text, ""));
    }
    n += 1;
  }
}
await page.setViewportSize({ width: W, height: H });
await shot("credits", creditsHtml(), { transparent: false, full: true });
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 1));
await browser.close();
console.log(`rendered graphics for ${n} beats into ${out}`);

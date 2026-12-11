// Deep time: everyone in the archive in three dimensions, with depth as the year of birth.
// The living share one plane, "now", and keep their given names only: no year, no depth.
// The dead recede by the year the file gives, and each life runs on as a thread to its end.
// Links are the file's FAM/PEDI links and nothing else. The library is vendored and loaded on
// this route only.
//
// Near the camera a light opens into a window onto that person's world: a still from their
// clip, or a credited picture of their era or place, never a picture of them (unless a life
// file carries an "imagined" portrait, which is labelled as imagined).
//
// Two arrangements: the tunnel, where the angle round the axis is the birthplace, and the map
// of places, a space-time cube (after Hägerstrand) where the floor is a schematic map and each
// life rises from where it began. The camera rides the axis of the years (js/skyrail.js).
import { eraForYear, lifespan, tradesFor } from "./content.js";
import { REGIONS, birthFact, birthPlaceOf, regionOf } from "./fan.js";
import { creditFor, esc, filmBlock, thumbSrc } from "./media.js";
import { clipLabels, mountFilm } from "./lifefilm.js";
import { prefersReducedMotion } from "./panzoom.js";
import { createRail } from "./skyrail.js";
import { monogram, shortPlace } from "./tree.js";

const LIB = "assets/vendor/3d-force-graph-1.80.3/3d-force-graph.min.js";
const NOW = 2026;
const FIRST = 1650;
const Z_PER_YEAR = 2.4;
const REGION_ANGLE = { kent: 0, devon: 1, england: 2, canada: 3, nz: 4, australia: 5, ireland: 6, other: 7, none: 7 };
const REGION_LABEL = { ...Object.fromEntries(REGIONS.map((region) => [region.id, region.label])), other: "Elsewhere", none: "No birthplace" };
// The map of places: a schematic floor, west to east and north to south, not to scale.
const PLACES = { canada: [-450, 100], ireland: [-230, 140], devon: [-150, 10], england: [-60, 140], kent: [50, 30], other: [-80, -200], australia: [320, -140], nz: [460, -60] };
// Year rings: every century named, the half-centuries named smaller.
const MARKS = [1650, 1700, 1750, 1800, 1850, 1900, 1950, 2000];

// Colour is the year. Now is warm daylight; the past cools through coral and violet to the
// blue of the 1600s, as far hills turn blue. Lightness falls steadily from now to the past,
// so the order holds in grey too. Colour says when; the haze says how far away.
const TIME_STOPS = [[2026, "#fbe9c6"], [2000, "#ffcf82"], [1950, "#ffac6e"], [1900, "#f98f87"], [1850, "#df7fae"], [1800, "#bb7fce"], [1750, "#9482db"], [1700, "#7386d5"], [1650, "#5b87c8"]];
// The sky takes the same turn, very dark, for the year in view.
const SKY_STOPS = [[2026, "#1d160d"], [1950, "#20120c"], [1900, "#210f10"], [1850, "#1e0d17"], [1800, "#190d1e"], [1750, "#120e22"], [1700, "#0a0f23"], [1650, "#060f21"]];
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rampAt = (stops, year) => {
  const y = Math.max(stops[stops.length - 1][0], Math.min(stops[0][0], year));
  for (let i = 1; i < stops.length; i += 1) {
    const [y0, c0] = stops[i - 1];
    const [y1, c1] = stops[i];
    if (y >= y1) {
      const t = (y0 - y) / (y0 - y1);
      const a = rgbOf(c0);
      const b = rgbOf(c1);
      return a.map((v, k) => Math.round(v + (b[k] - v) * t));
    }
  }
  return rgbOf(stops[stops.length - 1][1]);
};
const hexOf = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
/** The colour of a year in Deep time. */
export const timeColour = (year) => hexOf(rampAt(TIME_STOPS, year));
/** The same scale as a CSS gradient from now (top) to FIRST (bottom), for the time gauge. */
const timeGradient = () => `linear-gradient(to bottom, ${TIME_STOPS.map(([year, hex]) => `${hex} ${(((NOW - year) / (NOW - FIRST)) * 100).toFixed(1)}%`).join(", ")})`;

let lib = null;
function loadLib() {
  lib ||= new Promise((resolve, reject) => {
    if (window.ForceGraph3D) return resolve(window.ForceGraph3D);
    const script = Object.assign(document.createElement("script"), { src: LIB, async: true });
    script.onload = () => resolve(window.ForceGraph3D);
    script.onerror = () => {
      lib = null;
      reject(new Error("The 3D library did not load."));
    };
    document.head.append(script);
  });
  return lib;
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

const zOf = (year) => -(NOW - year) * Z_PER_YEAR;
const yearOfZ = (z) => NOW + z / Z_PER_YEAR;
// A thread from the year of birth: recorded as far as the file goes, then (where no death is
// recorded) a guess out to the site's assumed life, which is drawn as a guess.
const threadOf = (from, span) => {
  const recorded = Math.max(from + 1, span.open ? span.recordedEnd : span.end);
  return { from, recorded, to: Math.max(recorded, span.end), guessed: span.open && span.end > recorded };
};
const hashOf = (text) => [...text].reduce((h, char) => (h * 31 + char.charCodeAt(0)) >>> 0, 7);

/** Nodes and links straight from the archive. Living: given name, no year, z = 0. */
export function constellationData(archive, content) {
  const nodes = archive.people.map((person, i) => {
    const year = person.living ? null : birthFact(person)?.date?.year ?? null;
    const era = year ? eraForYear(content, year) : null;
    const region = person.living ? null : regionOf(birthPlaceOf(person));
    const angle = ((REGION_ANGLE[region?.id || "none"] + (i % 5) * 0.12) / 8) * Math.PI * 2;
    const spread = 90 + (i % 7) * 9;
    // No year: keep the generation's rough depth, drawn faint and called an estimate.
    const fz = person.living ? 0 : year ? zOf(year) : zOf(NOW - 30 * Math.max(1, person.gen ?? 1));
    // A life as a thread: birth to death, as the file gives it; with no death, the site's
    // usual guess of a life of ASSUMED_LIFE years, drawn as a guess.
    const span = year ? lifespan(person) : null;
    const seed = { x: Math.cos(angle) * spread, y: Math.sin(angle) * spread };
    // Where they were born, for the map of places: the living's own shared birthplace too.
    const placeId = person.living ? regionOf(person.sharedBirthplace || "")?.id ?? null : region?.id ?? null;
    return {
      id: person.id,
      person,
      year,
      palette: era?.palette || null,
      fz,
      // Its colour on the time scale: the living are now; an estimate takes its estimated year.
      ink: timeColour(yearOfZ(fz)),
      estimated: !person.living && !year,
      region: region?.id || null,
      placeId,
      thread: span ? threadOf(year, span) : null,
      // Birthplace seeds the position, and pulls on it while the layout settles, so the angle
      // round the tunnel keeps meaning where they were born; the links and a light charge do the rest.
      home: region && !person.living ? seed : null,
      x: seed.x,
      y: seed.y,
    };
  });
  const links = [];
  for (const child of archive.people) {
    for (const parent of child.parents) {
      if (archive.byId.has(parent.id)) links.push({ source: parent.id, target: child.id, pedi: parent.pedi || "" });
    }
  }
  return { nodes, links };
}

/** Elodie's line by generation: the middle birth year of each generation that has one. */
function generationRungs(archive, data) {
  const byGen = new Map();
  const seen = new Set([archive.rootId]);
  let wave = [archive.rootId];
  for (let gen = 1; wave.length && gen < 16; gen += 1) {
    const next = [];
    for (const id of wave) for (const parent of archive.byId.get(id)?.parents || []) if (!seen.has(parent.id)) {
      seen.add(parent.id);
      next.push(parent.id);
    }
    const years = next.map((id) => data.byId.get(id)?.year).filter(Boolean).sort((a, b) => a - b);
    if (years.length) byGen.set(gen, years[Math.floor(years.length / 2)]);
    wave = next;
  }
  return [...byGen.entries()].map(([gen, year]) => ({ gen, year, label: gen === 1 ? "Parents" : gen === 2 ? "Grandparents" : gen === 3 ? "Great-grandparents" : `${gen - 2}× great-grandparents` }));
}

export function renderConstellation(selectedId, { familySwitch, hudHelp } = {}) {
  return `<div class="tree-app sky-app" id="sky-app" data-drawer="closed" data-arrange="tunnel">
    <div class="sky-stage" id="sky-stage" aria-hidden="true"></div>
    <div class="sky-walls" id="sky-walls" aria-hidden="true"></div>
    <div class="sky-marks" id="sky-marks" aria-hidden="true"></div>
    <div class="sky-labels" id="sky-labels" aria-hidden="true"></div>
    <div class="tree-hud tree-hud-top">
      <div class="hud-card hud-title">
        <h1>Deep time</h1>
        <p class="hud-count" id="sky-era">Every generation at once</p>
        ${hudHelp ? hudHelp("Each light is a person in the file, set at the year they were born, with a thread on to the year they died (broken where the file has no death and the site assumes a life of up to 85 years). Colour is the year: warm gold is now, cooling to violet and blue in the 1600s. The gauge on the left is the year you are looking at, with the generation of Elodie's line born then; press it or drag it to go to a year, and Now goes back to now. Zoom (scroll, pinch, + and −, or double-click) towards anything to fly to it, back in time. With a mouse, drag to turn the view round the light or spot you press, and right-drag or Shift-drag to move it; on a phone, one finger moves the view and a two-finger twist turns it. From afar you see families; closer, the lights and the era; up close, each light opens to a still of them (marked AI if it is from a clip) with ▶ to play it. Point at a light to see who it is, or choose it to light their line to Elodie. Inside an era, its pictures hang on the walls and its events are pinned up. Round the tunnel is where they were born. Places lays everyone on a map of where they were born (not to scale), with time standing up from it. Tours: Walk back goes from now an era at a time; Play the line has Elodie's line say hello, oldest first. Keys: up and down zoom, left and right turn, Shift and the arrows move the view, Page Up and Page Down step a generation, T turns round, Home goes to now. The living share the near plane and keep their given names only.") : ""}
      </div>
      ${familySwitch ? familySwitch(selectedId) : ""}
      <div class="hud-card segmented hud-modes" role="group" aria-label="Move through time">
        <button type="button" class="mode-btn" id="sky-now" title="Back to now (Home)">Now</button>
        <button type="button" class="mode-btn" id="sky-all">All</button>
        <button type="button" class="mode-btn" id="sky-places" aria-pressed="false">Places</button>
        <span class="sky-tours sky-finder">
          <button type="button" class="mode-btn" id="sky-find-open" aria-haspopup="true" aria-expanded="false" aria-controls="sky-find-panel">Find</button>
          <span class="sky-tour-menu sky-find-panel" id="sky-find-panel" hidden>
            <label for="sky-find-input" class="visually-hidden">Find someone by name</label>
            <input type="search" id="sky-find-input" placeholder="Type a name" autocomplete="off" enterkeyhint="go">
            <span class="sky-find-results" id="sky-find-results" role="listbox" aria-label="People found"></span>
          </span>
        </span>
        <span class="sky-tours">
          <button type="button" class="mode-btn" id="sky-tours" aria-haspopup="true" aria-expanded="false" aria-controls="sky-tour-menu">Tours</button>
          <span class="sky-tour-menu" id="sky-tour-menu" hidden>
            <button type="button" id="sky-walk"><b>Walk back</b><span>From now, an era at a time</span></button>
            <button type="button" id="sky-line"><b>Play the line</b><span>The oldest first, each says hello</span></button>
          </span>
        </span>
      </div>
    </div>
    <div class="sky-ports" id="sky-ports" aria-hidden="true"></div>
    <div class="sky-gauge" id="sky-gauge" role="group" aria-label="Where you are in time">
      <div class="sky-gauge-bar" id="sky-gauge-bar" style="--scale:${timeGradient()}">
        <i class="sky-gauge-view" id="sky-gauge-view"></i>
        <svg class="sky-gauge-people" id="sky-gauge-people" viewBox="0 0 10 1000" preserveAspectRatio="none" aria-hidden="true"></svg>
        <span class="sky-gauge-rungs" id="sky-gauge-rungs" aria-hidden="true"></span>
        <span class="sky-gauge-you" id="sky-gauge-you" aria-hidden="true"><i class="sky-gauge-arrow"></i><b>Now</b><small></small></span>
      </div>
      <ol class="sky-gauge-ticks">${[NOW, 2000, 1900, 1800, 1700].map((year) => `<li style="top:${(((NOW - year) / (NOW - FIRST)) * 100).toFixed(1)}%"><button type="button" data-year="${year}" aria-label="Fly to ${year === NOW ? "now" : `the ${year}s`}">${year === NOW ? "Now" : year}</button></li>`).join("")}</ol>
      <div class="sky-gauge-steps">
        <button type="button" id="sky-newer" title="One generation nearer now (Page Up)"><span aria-hidden="true">▲</span> Later</button>
        <button type="button" id="sky-older" title="One generation further back (Page Down)"><span aria-hidden="true">▼</span> Earlier</button>
      </div>
      <p class="visually-hidden" id="sky-gauge-live" aria-live="polite"></p>
    </div>
    <div class="sky-zoom" role="group" aria-label="Move the view">
      <button type="button" id="sky-zoom-in" aria-label="Zoom in, back in time" title="Zoom in, back in time (+)"><span aria-hidden="true">+</span></button>
      <button type="button" id="sky-zoom-out" aria-label="Zoom out, towards now" title="Zoom out, towards now (−)"><span aria-hidden="true">−</span></button>
      <button type="button" id="sky-back" aria-label="Back to where you were" title="Back to where you were (B)" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button type="button" id="sky-turn" aria-label="Turn round" title="Turn round (T)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button type="button" id="sky-how" aria-label="How to move" title="How to move" aria-expanded="false" aria-controls="sky-hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
    <div class="sky-screen" id="sky-screen" hidden></div>
    <div class="sky-hint" id="sky-hint" role="note" aria-label="How to move">
      <p class="sky-hint-lede">Each light is someone in the family, set at the year they were born. Zoom in to go back in time.</p>
      <ul class="sky-how sky-how-mouse">
        <li><b>Scroll</b> or <b>+ −</b> zoom in and out</li>
        <li><b>Drag</b> to turn round the spot you press</li>
        <li><b>Click a light</b> to see who it is</li>
        <li><b>Right-drag</b> or <b>Shift-drag</b> to move</li>
      </ul>
      <ul class="sky-how sky-how-touch">
        <li><b>Pinch</b> or <b>+ −</b> zoom in and out</li>
        <li><b>Drag</b> with one finger to move round</li>
        <li><b>Tap a light</b> to see who it is</li>
        <li><b>Twist</b> two fingers to turn</li>
      </ul>
      <p class="sky-hint-foot"><b>Now</b> brings you back to today, <b>Back</b> undoes a jump, <b>Find</b> looks someone up. <button type="button" class="sky-hint-close" id="sky-hint-close">Got it</button></p>
    </div>
    <div class="tree-hud sky-card" id="sky-card" hidden></div>
    <p class="sky-status" id="sky-status" role="status">Opening deep time…</p>
    <details class="sky-list">
      <summary>Everyone, oldest first</summary>
      <label class="sky-find"><span class="visually-hidden">Find someone</span><input type="search" id="sky-find" placeholder="Find someone" autocomplete="off"></label>
      <ol id="sky-people"></ol>
    </details>
  </div>`;
}

/**
 * Mount the view. Returns { show(id), resize(), destroy() } for the router.
 * `cardHtml(person)` draws the small card for the chosen person.
 */
export function wireConstellation(selectedId, { archive, content, kinship, filmFor = () => null, cardHtml, onLeave, setView }) {
  const app = document.querySelector("#sky-app");
  const stage = document.querySelector("#sky-stage");
  const marks = document.querySelector("#sky-marks");
  const labelLayer = document.querySelector("#sky-labels");
  const walls = document.querySelector("#sky-walls");
  const status = document.querySelector("#sky-status");
  const card = document.querySelector("#sky-card");
  const eraLine = document.querySelector("#sky-era");
  const list = document.querySelector("#sky-people");
  const header = document.querySelector(".site-header");
  app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
  const data = constellationData(archive, content);
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  data.byId = byId;
  let graph = null;
  let rail = null;
  let frame = 0;
  let alive = true;
  let current = "";
  let walking = 0;
  let mapMode = false;
  const reduce = () => prefersReducedMotion();

  // A plain list as well, for keyboards and screen readers, oldest first, with a search.
  const ordered = [...data.nodes].sort((a, b) => (a.person.living ? 1 : 0) - (b.person.living ? 1 : 0) || (a.year ?? 9999) - (b.year ?? 9999));
  list.innerHTML = ordered.map((node) => `<li><a href="#/constellation/${encodeURIComponent(node.id)}">${esc(node.person.displayName)}</a> <span class="fine">${node.person.living ? "living" : esc(node.person.years)}</span></li>`).join("");
  const find = document.querySelector("#sky-find");
  find.addEventListener("input", () => {
    const words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const item of list.children) item.hidden = words.length > 0 && !words.every((word) => item.textContent.toLowerCase().includes(word));
  });
  find.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    const first = [...list.children].find((item) => !item.hidden)?.querySelector("a");
    if (first) location.hash = first.getAttribute("href");
  });

  const rootLine = new Set([archive.rootId]);
  for (let grew = true; grew;) {
    grew = false;
    for (const person of archive.people) {
      if (!rootLine.has(person.id)) continue;
      for (const parent of person.parents) {
        if (!rootLine.has(parent.id)) {
          rootLine.add(parent.id);
          grew = true;
        }
      }
    }
  }
  const isAncestorOrSelf = (fromId, ancestorId) => {
    const stack = [fromId];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (id === ancestorId) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const parent of archive.byId.get(id)?.parents || []) stack.push(parent.id);
    }
    return false;
  };
  const lit = new Set();
  const litNodes = new Set();
  const rungs = generationRungs(archive, data);

  // What a window shows, and the words beside it. Pictures are of the time and place only.
  const sceneFor = (node) => {
    const person = node.person;
    if (person.living || node.estimated) return null;
    const life = content.lives?.get(person.id);
    const era = eraForYear(content, node.year);
    const files = [...new Set([...(life?.images || []), ...(era?.images || [])])].filter(creditFor);
    const imagined = life?.imagined?.file && creditFor(life.imagined.file) ? life.imagined : null;
    if (!files.length && !imagined) return null;
    const start = files.length ? hashOf(person.id) % files.length : 0;
    return { imagined, files: [...files.slice(start), ...files.slice(0, start)], era, film: (era?.films || []).find((film) => film?.id) || null };
  };
  const kinFor = (id) => {
    if (id === archive.rootId) return "The record starts here";
    const kin = kinship.get(id) || "";
    return kin && kinship.relativeToRoot?.has(id) ? `${kin} of Elodie` : kin;
  };
  const detailFor = (node) => {
    const person = node.person;
    if (person.living) return person.sharedBirthplace ? `Born in ${shortPlace(person.sharedBirthplace)}` : "";
    const headline = content.lives?.get(person.id)?.headline;
    if (headline) return headline;
    const trade = tradesFor(content, person.id).recorded[0]?.title;
    const born = shortPlace(birthPlaceOf(person) || "");
    return [trade, born && `born in ${born}`].filter(Boolean).join(" · ");
  };
  const sentence = (text) => (text ? (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`) : "");
  const creditText = (file) => {
    const meta = creditFor(file);
    if (!meta) return "";
    const who = meta.creator && meta.creator !== "Wellcome Collection" ? `${meta.creator}. ` : "";
    return `${who}${meta.source ? `${meta.source}. ` : ""}${meta.license || ""}.`;
  };

  let cardReel = 0;
  const sceneHtml = (node) => {
    const scene = sceneFor(node);
    if (!scene) return "";
    const first = scene.imagined ? scene.imagined.file : scene.files[0];
    const layers = scene.imagined ? [scene.imagined.file] : scene.files.slice(0, 3);
    const meta = creditFor(first);
    const what = scene.imagined
      ? `Imagined. ${esc(scene.imagined.note || "An AI picture of how they might have looked; not a likeness.")}`
      : `${esc(sentence(meta.caption || meta.title || ""))} A scene of their time and place, not a picture of them.`;
    return `<figure class="sky-scene" data-palette="${esc(node.palette || "")}"${scene.imagined ? ' data-imagined="true"' : ""}>
      <span class="sky-scene-disc">${layers.map((file, i) => `<img src="assets/images/${esc(file)}" alt="" decoding="async" class="${i === 0 ? "is-on" : ""}" data-title="${esc(creditFor(file)?.caption || creditFor(file)?.title || "")}" data-credit="${esc(creditText(file))}">`).join("")}<i class="sky-grain"></i></span>
      <figcaption><span class="sky-scene-what">${what}</span> <span class="credit-line">${esc(creditText(first))}</span></figcaption>
    </figure>`;
  };

  // Rectangles of the controls over the sky: lights that slide under them fade out.
  let covers = [];
  const measureCovers = () => {
    const box = stage.getBoundingClientRect();
    covers = [...app.querySelectorAll(".tree-hud-top > *, .sky-gauge, .sky-gauge-steps, .sky-zoom, .sky-card:not([hidden]), .sky-list")].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height)
      .map((r) => ({ x1: r.left - box.left - 6, x2: r.right - box.left + 6, y1: r.top - box.top - 6, y2: r.bottom - box.top + 6 }));
  };

  const showCard = (id) => {
    clearInterval(cardReel);
    const person = archive.byId.get(id);
    if (!person) {
      card.hidden = true;
      app.dataset.drawer = "closed";
      requestAnimationFrame(measureCovers);
      return;
    }
    const node = byId.get(id);
    const scene = node ? sceneFor(node) : null;
    card.innerHTML = cardHtml(person, {
      scene: node ? sceneHtml(node) : "",
      detail: node ? detailFor(node) : "",
      film: scene?.film ? filmBlock(scene.film, { className: "film sky-film" }) : "",
      era: scene?.era ? `${scene.era.years} · ${scene.era.title}` : "",
    });
    card.hidden = false;
    app.dataset.drawer = "open";
    if (filmFor(id)) {
      const actions = card.querySelector(".drawer-actions");
      const play = Object.assign(document.createElement("button"), { type: "button", className: "button sky-play", textContent: "Play their film" });
      play.addEventListener("click", () => {
        stopWalk();
        openScreen(id, { tap: true });
      });
      actions?.prepend(play);
      actions?.querySelector('a.button:not(.button-quiet)')?.classList.add("button-quiet");
    }
    // The card's window turns slowly through two or three pictures of the time.
    const layers = [...card.querySelectorAll(".sky-scene-disc img")];
    if (layers.length > 1 && !reduce()) {
      let index = 0;
      const what = card.querySelector(".sky-scene-what");
      const credit = card.querySelector(".sky-scene .credit-line");
      cardReel = setInterval(() => {
        layers[index].classList.remove("is-on");
        index = (index + 1) % layers.length;
        layers[index].classList.add("is-on");
        if (what) what.textContent = `${sentence(layers[index].dataset.title)} A scene of their time and place, not a picture of them.`;
        if (credit) credit.textContent = layers[index].dataset.credit;
      }, 5200);
    }
    requestAnimationFrame(measureCovers);
  };

  // The screen: the chosen light grows into a round film of their life.
  const screen = document.querySelector("#sky-screen");
  // Each light's window in the sky, by person.
  const portEls = new Map();
  let film = null;
  let filmId = "";
  // Whether the playing film's light has been in view since it opened: once it leaves, the film closes.
  let filmSeen = false;
  let idleTimer = 0;
  const wake = () => {
    if (!film) return;
    film.el.classList.add("is-awake");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => film?.el.classList.remove("is-awake"), 1800);
  };
  app.addEventListener("pointermove", wake, { passive: true });
  // Where the pointer is over the sky: the light there is made ready to play.
  let pointer = null;
  let pointerKind = "mouse";
  app.addEventListener("pointermove", (event) => {
    const box = stage.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    pointerKind = event.pointerType;
  }, { passive: true });
  app.addEventListener("pointerleave", () => { pointer = null; });
  app.addEventListener("pointerdown", wake, { passive: true });
  app.addEventListener("keydown", wake);
  // Scrolling over a film or a light's window still moves through the years, as it does
  // over the open sky: the wheel is passed on to the sky.
  const passWheel = (event) => {
    const canvas = graph?.renderer?.().domElement;
    if (!canvas) return;
    event.preventDefault();
    canvas.dispatchEvent(new WheelEvent("wheel", event));
  };
  screen.addEventListener("wheel", passWheel, { passive: false });
  const freeArea = () => {
    const box = app.getBoundingClientRect();
    const top = Math.max(...[...app.querySelectorAll(".tree-hud-top > *")].map((el) => el.getBoundingClientRect().bottom), box.top) - box.top + 10;
    const right = box.width - 12;
    const bottom = box.height - 12;
    const left = Math.min(box.width * 0.3, (app.querySelector(".sky-gauge")?.getBoundingClientRect().right ?? box.left) - box.left + 10);
    if (card.hidden) return { left, top, right, bottom };
    // Beside the card or above it, whichever holds the bigger circle.
    const rect = card.getBoundingClientRect();
    const beside = { left, top, right: Math.min(right, rect.left - box.left - 16), bottom };
    const above = { left, top, right, bottom: Math.min(bottom, rect.top - box.top - 10) };
    const fit = (area) => Math.min(area.right - area.left, area.bottom - area.top - 56);
    return rect.width > box.width * 0.8 || fit(above) > fit(beside) ? above : beside;
  };
  const placeScreen = () => {
    if (!film) return null;
    const area = freeArea();
    // The controls sit on the film itself, so the circle has the whole space but for the name above it.
    const caption = 36;
    const d = Math.max(150, Math.floor(Math.min(area.right - area.left - 8, area.bottom - area.top - caption - 12, 600)));
    screen.style.setProperty("--film-d", `${d}px`);
    const x = area.left + (area.right - area.left - d) / 2;
    const y = area.top + caption + Math.max(0, (area.bottom - area.top - caption - d) / 2);
    screen.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
    return { x, y, d };
  };
  const closeScreen = ({ animate = true } = {}) => {
    if (!film) return Promise.resolve();
    const old = film;
    const oldId = filmId;
    film = null;
    filmId = "";
    filmSeen = false;
    app.dataset.screen = "closed";
    portEls.get(oldId)?.classList.remove("is-playing");
    const disc = old.el.querySelector(".film-disc");
    const port = portEls.get(oldId);
    const done = () => {
      old.destroy();
      if (!film) screen.hidden = true;
    };
    if (!animate || reduce() || !disc?.animate) {
      done();
      return Promise.resolve();
    }
    old.pause();
    const from = disc.getBoundingClientRect();
    const to = port && !port.hidden ? port.querySelector(".sky-port-disc").getBoundingClientRect() : null;
    const move = to
      ? `translate(${(to.left + to.width / 2 - (from.left + from.width / 2)).toFixed(1)}px, ${(to.top + to.height / 2 - (from.top + from.height / 2)).toFixed(1)}px) scale(${(to.width / from.width).toFixed(3)})`
      : "scale(0.2)";
    old.el.querySelector(".film-bar").style.opacity = "0";
    const anim = disc.animate([{ transform: "none", opacity: 1 }, { transform: move, opacity: to ? 1 : 0 }], { duration: 480, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    return anim.finished.then(done, done);
  };
  const openScreen = (id, { autoplay = true, tap = false } = {}) => {
    const script = filmFor(id);
    if (!script || !alive) return null;
    if (film && filmId === id) {
      if (autoplay) film.restart({ tap });
      return film;
    }
    if (film) closeScreen({ animate: false });
    screen.hidden = false;
    filmId = id;
    filmSeen = false;
    const opened = (film = mountFilm(screen, script, {
      esc,
      compact: true,
      onClose: () => {
        stopWalk();
        closeScreen();
      },
      // When it ends it goes back into its light, unless the pointer is on it (to play it again).
      // The tours close their own films.
      onEnd: () => {
        if (walking) return;
        setTimeout(() => {
          if (film !== opened || walking || opened.el.matches(":hover, :focus-within")) return;
          closeScreen();
        }, 1800);
      },
    }));
    // Whose film it is, above it: the screen covers the light it grew from.
    const person = archive.byId.get(id);
    const kin = kinFor(id);
    screen.dataset.name = person ? [person.displayName, kin].filter(Boolean).join(" · ") : "";
    portEls.get(id)?.classList.add("is-playing");
    // Its controls sit on the film and fade away while the pointer is still.
    film.el.classList.add("is-overlay");
    wake();
    app.dataset.screen = "open";
    const placed = placeScreen();
    const disc = film.el.querySelector(".film-disc");
    const port = portEls.get(id);
    if (placed && disc?.animate && !reduce()) {
      // Grow from the light itself, so the film is plainly that person.
      const from = port && !port.hidden ? port.querySelector(".sky-port-disc").getBoundingClientRect() : null;
      const to = disc.getBoundingClientRect();
      const start = from
        ? `translate(${(from.left + from.width / 2 - (to.left + to.width / 2)).toFixed(1)}px, ${(from.top + from.height / 2 - (to.top + to.height / 2)).toFixed(1)}px) scale(${Math.max(0.05, from.width / to.width).toFixed(3)})`
        : "scale(0.3)";
      disc.animate([{ transform: start, opacity: from ? 1 : 0 }, { transform: "none", opacity: 1 }], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
      film.el.querySelector(".film-bar").animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: 900 });
    }
    // From a tap it plays at once, so a phone allows its sound; otherwise once it is ready.
    if (autoplay && !reduce()) {
      if (tap) film.play({ tap: true });
      else film.ready.then(() => film && filmId === id && film.play());
    }
    return film;
  };

  // Flying to a person: the rail carries the camera to them, keeping the way you face and the
  // side you look from, so the sky does not spin round on the way.
  const flyToNode = (node, { dist = LOOK_AHEAD, ms = 1100 } = {}) => {
    if (!rail) return Promise.resolve(false);
    const back = standBack();
    return rail.fly({ x: node.x ?? 0, y: node.y ?? 0, z: node.z ?? node.fz, dist: dist * back, polar: Math.max(0.38, Math.min(0.75, rail.state.polar)) }, ms);
  };

  const focus = (id, { fly = true } = {}) => {
    const node = byId.get(id);
    current = node ? id : "";
    lit.clear();
    litNodes.clear();
    if (node) {
      litNodes.add(id);
      for (const link of data.links) {
        const source = link.source.id ?? link.source;
        const target = link.target.id ?? link.target;
        // The line from the chosen person down to Elodie, through her ancestors.
        if (rootLine.has(source) && rootLine.has(target) && isAncestorOrSelf(source, id)) {
          lit.add(link);
          litNodes.add(source);
          litNodes.add(target);
        }
        // And, for someone off the root line, the link to their own parents and children.
        if (!rootLine.has(id) && (source === id || target === id)) {
          lit.add(link);
          litNodes.add(source);
          litNodes.add(target);
        }
      }
    }
    showCard(current);
    // Choosing someone shows their light, with its play button; the film waits to be asked for.
    if (filmId && filmId !== current) closeScreen({ animate: false });
    if (!graph) return;
    graph.linkColor(graph.linkColor()).linkWidth(graph.linkWidth()).nodeColor(graph.nodeColor());
    // The restyled links are new objects: put them on their threads for the next few frames.
    linksDirty = 4;
    buildLit();
    if (node && fly) flyToNode(node);
  };

  const view = {
    accepts: (next) => next.name === "constellation",
    show: (next) => focus(next.arg || ""),
    resize: () => {
      app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
      if (graph) graph.width(stage.clientWidth).height(stage.clientHeight);
      placeScreen();
      measureCovers();
    },
  };
  setView(view);

  const stop = () => {
    alive = false;
    walking = 0;
    clearInterval(cardReel);
    clearTimeout(idleTimer);
    if (film) film.destroy();
    film = null;
    document.removeEventListener("keydown", onKey);
    cancelAnimationFrame(frame);
    rail?.destroy();
    if (graph) {
      graph.pauseAnimation();
      graph._destructor?.();
    }
    stage.innerHTML = "";
    document.removeEventListener("visibilitychange", onVisibility);
  };
  const onVisibility = () => {
    if (!graph) return;
    if (document.hidden) graph.pauseAnimation();
    else graph.resumeAnimation();
  };
  // Keys: Esc closes; arrows move and turn; Page Up and Down step a generation; T turns round;
  // Home goes to now. Not while typing, or in the card or the list.
  const onKey = (event) => {
    if (event.key === "Escape") {
      // Esc ends the tour whether a film is showing or the camera is between stops.
      if (walking) stopWalk();
      if (film) closeScreen();
      return;
    }
    if (!rail || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable], .sky-card, .sky-list, .film-screen")) return;
    const keys = event.shiftKey ? {
      ArrowUp: () => rail.pan(0, 60),
      ArrowDown: () => rail.pan(0, -60),
      ArrowLeft: () => rail.pan(60, 0),
      ArrowRight: () => rail.pan(-60, 0),
    } : {
      ArrowUp: () => rail.zoom(1.5),
      ArrowDown: () => rail.zoom(-1.5),
      ArrowLeft: () => rail.turn(0.12),
      ArrowRight: () => rail.turn(-0.12),
      "+": () => rail.zoom(2),
      "=": () => rail.zoom(2),
      "-": () => rail.zoom(-2),
      PageDown: () => stepGeneration(1),
      PageUp: () => stepGeneration(-1),
      Home: () => goNow(),
      t: () => turnRound(),
      T: () => turnRound(),
      b: () => goBack(),
      B: () => goBack(),
      // Game keys: W and S in and out, A and D across, Q and E turn.
      w: () => rail.zoom(1.5),
      W: () => rail.zoom(1.5),
      s: () => rail.zoom(-1.5),
      S: () => rail.zoom(-1.5),
      a: () => rail.pan(60, 0),
      A: () => rail.pan(60, 0),
      d: () => rail.pan(-60, 0),
      D: () => rail.pan(-60, 0),
      q: () => rail.turn(0.12),
      Q: () => rail.turn(0.12),
      e: () => rail.turn(-0.12),
      E: () => rail.turn(-0.12),
    };
    const act = keys[event.key];
    if (!act) return;
    event.preventDefault();
    stopWalk();
    dismissHint();
    act();
  };
  document.addEventListener("keydown", onKey);
  onLeave(stop);

  // How to move: on a first visit it shows until the reader starts moving; opened from its
  // button, it stays while they try the gestures, until "Got it" or the button again. It shows
  // the mouse or the touch gestures, whichever this device has.
  const hint = document.querySelector("#sky-hint");
  const howButton = document.querySelector("#sky-how");
  const touchFirst = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  hint.dataset.input = touchFirst ? "touch" : "mouse";
  let hintPinned = false;
  if (sessionStorage.getItem("sky-hint") === "seen") hint.hidden = true;
  const showHint = (open) => {
    hint.hidden = !open;
    hintPinned = open;
    hint.classList.toggle("is-pinned", open);
    howButton.setAttribute("aria-expanded", String(open));
    if (!open) sessionStorage.setItem("sky-hint", "seen");
  };
  const dismissHint = () => {
    if (hint.hidden || hintPinned) return;
    showHint(false);
  };
  howButton.addEventListener("click", () => showHint(!hintPinned));
  document.querySelector("#sky-hint-close").addEventListener("click", () => showHint(false));

  if (!webglAvailable()) {
    status.innerHTML = `This browser cannot draw 3D here. The same people are in <a href="#/fan">the fan</a> and <a href="#/lifelines">the lifelines</a>, and in the list below.`;
    return;
  }

  // Year names on the rings: the centuries only. The gauge is the year's readout.
  marks.innerHTML = MARKS.filter((year) => year % 100 === 0).map((year) => `<span class="sky-mark" data-year="${year}" style="--tone:${timeColour(year)}" hidden>${year}</span>`).join("");
  const markEls = [...marks.querySelectorAll(".sky-mark")];
  // A name beside a light that has come close, so anyone can say who it is.
  const names = document.createElement("div");
  names.className = "sky-names";
  marks.after(names);
  const nameEls = new Map();
  const nameEl = (node) => {
    let el = nameEls.get(node.id);
    if (!el) {
      el = document.createElement("span");
      el.className = "sky-name";
      el.textContent = node.person.displayName;
      el.hidden = true;
      names.append(el);
      nameEls.set(node.id, el);
    }
    el.classList.toggle("is-current", node.id === current);
    return el;
  };
  // The light under the pointer: its tag shows. The one pressed on, while the view turns round it.
  let hoveredPort = "";
  let pressedId = "";
  let hoveredNode = "";
  // The light nearest a point on the screen, within some pixels (or its own drawn size).
  const lightAt = (px, py, radius) => {
    if (!graph || !dir) return null;
    const camera = graph.camera();
    let best = null;
    for (const node of data.nodes) {
      if (node.__threeObj && !node.__threeObj.visible) continue;
      const x = node.x ?? 0;
      const y = node.y ?? 0;
      const z = node.z ?? node.fz;
      const depth = depthOf(camera, x, y, z);
      if (depth < 8) continue;
      const point = graph.graph2ScreenCoords(x, y, z);
      const size = (3.8 * focal) / depth;
      const away = Math.hypot(point.x - px, point.y - py);
      if (away > Math.max(radius, size + 6)) continue;
      const score = away - Math.min(8, size);
      if (!best || score < best.score) best = { node, score };
    }
    return best?.node || null;
  };
  // The depth of the nearest light drawn near a point on the screen, or null: zooming slows as
  // it nears what you point at, and a drag holds what you grabbed under the pointer.
  const depthAt = (px, py) => {
    if (!graph) return null;
    const camera = graph.camera();
    if (!dir) return null;
    let best = null;
    for (const node of data.nodes) {
      const x = node.x ?? 0;
      const y = node.y ?? 0;
      const z = node.z ?? node.fz;
      const depth = depthOf(camera, x, y, z);
      if (depth < 8) continue;
      const point = graph.graph2ScreenCoords(x, y, z);
      const reach = Math.max(30, (PORT_R * focal) / depth);
      if (Math.hypot(point.x - px, point.y - py) <= reach && (best === null || depth < best)) best = depth;
    }
    return best;
  };
  // Windows: the nearer a person, the wider their light opens, to a point.
  // Someone with a clip shows a still of them waving, from the clip, inside the light, never
  // bigger than it, with a small AI mark; ▶ on the light plays the clip. Choosing the light
  // (a click on it) lights their line and opens their card.
  const ports = document.querySelector("#sky-ports");
  ports.addEventListener("wheel", passWheel, { passive: false });
  ports.addEventListener("click", (event) => {
    const play = event.target.closest(".sky-port-play");
    if (!play) return;
    event.preventDefault();
    event.stopPropagation();
    const id = play.closest(".sky-port")?.dataset.id;
    if (!id) return;
    stopWalk();
    dismissHint();
    openScreen(id, { tap: true });
  });
  // A drag that starts on a window moves the view, as on the open sky; only a press that did not
  // move counts as a click.
  ports.addEventListener("pointerdown", (event) => rail?.grab(event));
  // Not the browser's own drag of a link or picture, which would cancel the gesture.
  ports.addEventListener("dragstart", (event) => event.preventDefault());
  ports.addEventListener("click", (event) => {
    if (!rail?.dragged) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  ports.addEventListener("pointerover", (event) => {
    hoveredPort = event.target.closest(".sky-port")?.dataset.id || "";
  });
  ports.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget?.closest?.(".sky-port")) hoveredPort = "";
  });
  const PORT_R = 9;
  const clipOf = (id) => {
    const clip = filmFor(id)?.imagined;
    return clip?.video ? clip : null;
  };
  const makePort = (node) => {
    const person = node.person;
    const scene = sceneFor(node);
    const clip = clipOf(node.id);
    const poster = clip?.poster || "";
    const reel = filmFor(node.id);
    const el = document.createElement("div");
    el.className = `sky-port${person.living ? " is-living" : ""}${node.id === archive.rootId ? " is-root" : ""}${node.estimated ? " is-estimated" : ""}${poster ? " has-poster" : ""}${reel ? " has-film" : ""}`;
    el.dataset.id = node.id;
    el.dataset.palette = node.palette || "";
    el.style.setProperty("--ring", node.ink);
    const imagined = poster ? clip.kind !== "photo" : Boolean(scene?.imagined);
    if (imagined) el.dataset.imagined = "true";
    const file = poster ? "" : scene ? (scene.imagined ? scene.imagined.file : scene.files[0]) : "";
    const second = person.living ? "Living" : node.estimated ? "No year in the file" : person.years;
    const kin = kinFor(node.id);
    const detail = detailFor(node);
    const href = `#/constellation/${encodeURIComponent(node.id)}`;
    const picture = poster
      ? `<img class="sky-port-poster" src="${esc(poster)}" alt="" decoding="async">`
      : file ? `<img ${thumbSrc(file)} alt="" decoding="async">` : `<b>${esc(monogram(person))}</b>`;
    const filmLine = reel ? (clip ? clipLabels(clip, person.sex).badge : "Ten-second film") : "";
    el.innerHTML = `<a class="sky-port-disc" href="${href}" tabindex="-1" style="--delay:${-(hashOf(node.id) % 17)}s">${picture}<i class="sky-grain"></i><i class="sky-gloss"></i></a>`
      + (poster ? `<i class="sky-ai" title="${esc(clip.kind === "photo" ? "From a family photo, brought to life by AI" : "Imagined by AI, not a likeness")}">AI</i>` : "")
      + (reel ? `<button type="button" class="sky-port-play" tabindex="-1" aria-label="${esc(`Play ${person.displayName}'s ${clip ? "clip" : "film"}`)}" title="${esc(`Play ${clip ? "the clip" : "the film"}`)}"><span aria-hidden="true"></span></button>` : "")
      + `<a class="sky-port-tag" href="${href}" tabindex="-1"><b>${esc(person.displayName)}</b><span>${esc(second)}</span>${kin ? `<span class="sky-port-kin">${esc(kin)}</span>` : ""}${detail ? `<span class="sky-port-detail">${esc(detail)}</span>` : ""}${filmLine ? `<span class="sky-port-film">▶ ${esc(filmLine)}</span>` : ""}</a>`;
    const disc = el.querySelector(".sky-port-disc");
    if (poster) disc.title = `${person.displayName}: a still from ${clip.kind === "photo" ? "a clip made from a family photo, by AI" : "an imagined clip, by AI, not a likeness"}`;
    else if (file) disc.title = scene.imagined ? "Imagined, not a likeness" : `${creditFor(file)?.caption || creditFor(file)?.title || ""}: a scene of their time, not a picture of them. ${creditText(file)}`;
    if (filmId === node.id) el.classList.add("is-playing");
    ports.append(el);
    return el;
  };
  let dir = null;
  let focal = 1;
  const depthOf = (camera, x, y, z) => (x - camera.position.x) * dir.x + (y - camera.position.y) * dir.y + (z - camera.position.z) * dir.z;
  const underCover = (x1, y1, x2, y2) => covers.some((c) => x1 < c.x2 && x2 > c.x1 && y1 < c.y2 && y2 > c.y1);
  // Windows open strictly by distance: a light becomes a window only once it has come close,
  // and shows ▶, its AI mark and a name only closer still. From afar, only the chosen one.
  const WINDOW_AT = { desk: 22, phone: 18 };
  const CLOSE_AT = { desk: 28, phone: 22 };
  const syncPorts = (camera, level = "middle") => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const phone = w <= 600;
    dir ||= new camera.position.constructor();
    camera.getWorldDirection(dir);
    focal = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const found = [];
    // A light keeps growing as you near it, ever more slowly, up to its cap: no sudden stop
    // that makes near and far lights look the same size.
    const cap = (phone ? 0.72 : 1) * 64;
    const capChosen = (phone ? 0.72 : 1) * 110;
    let nearest = Infinity;
    for (const node of data.nodes) {
      const x = node.x ?? 0;
      const y = node.y ?? 0;
      const z = node.z ?? node.fz;
      const depth = depthOf(camera, x, y, z);
      if (depth < 6) continue;
      if (depth < nearest) nearest = depth;
      const chosen = node.id === current;
      const raw = (PORT_R * focal) / depth;
      const r = chosen ? Math.max(capChosen * Math.tanh((raw * 1.2) / capChosen), 44) : cap * Math.tanh(raw / cap);
      // A window already open stays open a little below the size it opened at, so a light at
      // the edge does not flicker between window and dot as the view turns.
      const open = (portEls.get(node.id) && !portEls.get(node.id).hidden) || node.id === pressedId;
      if (!chosen && (level === "far" || r < (phone ? WINDOW_AT.phone : WINDOW_AT.desk) - (open ? 4 : 0))) continue;
      const point = graph.graph2ScreenCoords(x, y, z);
      if (!Number.isFinite(point.x) || point.x < -r || point.y < -r || point.x > w + r || point.y > h + r) continue;
      found.push({ node, r, raw, x: point.x, y: point.y, depth, chosen });
    }
    // A film playing goes back into its light once that light has left the view.
    if (film && filmId && !walking) {
      if (found.some((item) => item.node.id === filmId)) filmSeen = true;
      else if (filmSeen) closeScreen();
    }
    // The chosen person first, then the one the view is turning round, then their line to
    // Elodie, then the nearest.
    const rank = (item) => (item.chosen ? 3 : item.node.id === pressedId ? 2 : litNodes.has(item.node.id) ? 1 : 0);
    found.sort((a, b) => rank(b) - rank(a) || b.r - a.r);
    const shown = [];
    for (const item of found) {
      if (shown.length >= (phone ? 8 : 12)) break;
      if (shown.some((other) => Math.hypot(other.x - item.x, other.y - item.y) < (other.r + item.r) * 1.02)) continue;
      shown.push(item);
    }
    const discs = shown.map((item) => ({ x1: item.x - item.r, x2: item.x + item.r, y1: item.y - item.r, y2: item.y + item.r }));
    const keep = new Set(shown.map((item) => item.node.id));
    // A light that has opened into a window is drawn by the window; one almost touching the
    // camera is not drawn at all, so nothing swells into a blob across the view.
    for (const node of data.nodes) {
      const obj = node.__threeObj;
      if (!obj) continue;
      const depth = depthOf(camera, node.x ?? 0, node.y ?? 0, node.z ?? node.fz);
      // A dot drawn much bigger than a light would read as a blob: hide only those, so a light
      // that missed a window is still seen as a dot.
      const drawn = depth > 0 ? ((node.id === archive.rootId ? 5.7 : 3.8) * focal) / depth : Infinity;
      const visible = !keep.has(node.id) && depth > 60 && drawn < 22;
      if (obj.visible !== visible) obj.visible = visible;
    }
    for (const [id, el] of portEls) {
      if (keep.has(id)) continue;
      el.hidden = true;
      if (portEls.size > 40 && id !== filmId) {
        el.remove();
        portEls.delete(id);
      }
    }
    const ready = readyLight(shown, w, h);
    // Haze, as the sky's: a light further off is paler, greyer and a little soft, so near and
    // far read apart. When someone is chosen, lights off their line go softer still.
    const hazeFrom = fog ? fog.near : 400;
    const hazeTo = fog ? fog.far : 1400;
    for (const item of shown) {
      let el = portEls.get(item.node.id);
      if (!el) {
        el = makePort(item.node);
        portEls.set(item.node.id, el);
      }
      el.hidden = false;
      el.style.transform = `translate(${(item.x - item.r).toFixed(1)}px, ${(item.y - item.r).toFixed(1)}px)`;
      el.style.setProperty("--d", `${(item.r * 2).toFixed(1)}px`);
      const haze = item.chosen ? 0 : Math.max(0, Math.min(1, (item.depth - hazeFrom) / Math.max(1, hazeTo - hazeFrom)));
      el.style.setProperty("--haze", haze.toFixed(2));
      const offLine = current && !item.chosen && !litNodes.has(item.node.id);
      el.style.setProperty("--blur", `${(haze * 1.2 + (offLine ? 1.6 : 0)).toFixed(1)}px`);
      const fade = Math.min(1, (item.r - (phone ? WINDOW_AT.phone : WINDOW_AT.desk) + 2) / 8);
      const dim = offLine ? 0.45 : 1;
      el.style.opacity = item.chosen ? "1" : (fade * dim * (1 - haze * 0.45)).toFixed(2);
      el.style.zIndex = String(Math.max(1, Math.round(2000 - item.depth)) + (item.chosen ? 3000 : 0));
      el.classList.toggle("is-current", item.chosen);
      // ▶ and the AI mark once the light is close enough to press.
      el.classList.toggle("is-small", item.r < (phone ? CLOSE_AT.phone : CLOSE_AT.desk));
      el.classList.toggle("is-big", item.r >= 40);
      el.classList.toggle("is-ready", item.node.id === ready);
      // Sliding under the controls, it fades and lets the controls be pressed.
      el.classList.toggle("is-under", !item.chosen && underCover(item.x - item.r, item.y - item.r, item.x + item.r, item.y + item.r));
    }
    return { shown, discs, nearest };
  };

  // The light nearest the pointer (or the middle of the screen), once you have flown up to it,
  // is ready: its play button grows and glows. Nothing plays until ▶ is pressed.
  const READY_AT = 40;
  const readyLight = (shown, w, h) => {
    if (walking || !alive) return "";
    const reach = Math.min(w, h) * 0.3;
    const at = pointer && pointer.x >= 0 && pointer.y >= 0 && pointer.x <= w && pointer.y <= h ? pointer : { x: w / 2, y: h / 2 };
    let best = null;
    for (const item of shown) {
      if (item.raw < READY_AT || item.node.id === filmId || !filmFor(item.node.id)) continue;
      const away = Math.hypot(item.x - at.x, item.y - at.y);
      if (away < reach && (!best || away < best.away)) best = { id: item.node.id, away };
    }
    return best?.id || "";
  };

  // Labels in the sky, placed after the lights and giving way to them and to each other:
  // the names of the eras on the wall, their public events, where people were born (round the
  // tunnel, or the places on the map), and, from afar, whole families.
  const labelEls = new Map();
  const label = (key, className, html) => {
    let item = labelEls.get(key);
    if (!item) {
      const el = document.createElement("span");
      el.className = `sky-label ${className}`;
      el.innerHTML = html;
      el.hidden = true;
      labelLayer.append(el);
      item = { el, w: 0, h: 0, shown: false };
      labelEls.set(key, item);
    }
    return item;
  };
  const eras = (content.eras || []).filter((era) => Number.isFinite(era.from)).sort((a, b) => a.from - b.from);
  const eventYear = (text) => {
    const found = /(\d{4})(s)?/.exec(text);
    return found ? Number(found[1]) + (found[2] ? 5 : 0) : null;
  };
  const events = eras.flatMap((era) => (era.worldEvents || []).map((text) => ({ text, year: eventYear(text), era: era.id })).filter((event) => event.year && event.year >= era.from - 1 && event.year <= era.to + 1));
  // Families seen from afar: the dead by surname, three or more, at the middle of them.
  const familyGroups = (() => {
    const groups = new Map();
    for (const node of data.nodes) {
      const surname = node.person.surn?.trim();
      if (!surname || node.person.living || !node.year || /^\[?unknown/i.test(surname)) continue;
      if (!groups.has(surname)) groups.set(surname, []);
      groups.get(surname).push(node);
    }
    return [...groups.entries()].filter(([, members]) => members.length >= 3).map(([surname, members]) => {
      const years = members.map((node) => node.year).sort((a, b) => a - b);
      const regions = members.map((node) => node.region).filter((id) => id && id !== "other");
      const top = regions.sort((a, b) => regions.filter((id) => id === b).length - regions.filter((id) => id === a).length)[0];
      return { surname, members, years: `${years[0]}–${years[years.length - 1]}`, place: top ? REGION_LABEL[top] : "" };
    }).sort((a, b) => b.members.length - a.members.length);
  })();
  // The word budget: about five labels at once (three on a phone), given out in order: the
  // chosen person, the light under the pointer, the lights that have come close, the era you
  // are in, then the rest. What does not fit stays hidden. Detail goes strictly by distance:
  // from afar only families; in the middle the era (and birthplaces, centuries); up close the
  // names of the near lights, and the events of the era you are in.
  const layoutWords = (camera, ports, level, eraNow) => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const phone = w <= 600;
    let budget = phone ? 3 : 5;
    const boxes = [...ports.discs];
    const fits = (box) => !boxes.some((o) => box.x1 < o.x2 && box.x2 > o.x1 && box.y1 < o.y2 && box.y2 > o.y1) && !underCover(box.x1, box.y1, box.x2, box.y2);
    const take = (box) => {
      boxes.push(box);
      budget -= 1;
    };
    const usedLabels = new Set();
    const usedNames = new Set();
    const usedTags = new Set();
    const usedMarks = new Set();
    // A light's full tag: who they are to Elodie, their years, what plays.
    const tag = (item) => {
      const el = portEls.get(item.node.id);
      if (!el || budget <= 0) return false;
      const width = phone ? 160 : item.chosen ? 262 : 232;
      for (const left of item.x > w * 0.62 ? [true, false] : [false, true]) {
        const box = left
          ? { x1: item.x - item.r - 10 - width, x2: item.x - item.r - 6, y1: item.y - 36, y2: item.y + 36 }
          : { x1: item.x + item.r + 6, x2: item.x + item.r + 10 + width, y1: item.y - 36, y2: item.y + 36 };
        if (!item.chosen && !fits(box)) continue;
        take(box);
        el.classList.add("is-tagged");
        el.classList.toggle("is-left", left);
        el.style.zIndex = String(Number(el.style.zIndex || 0) + 2500);
        usedTags.add(item.node.id);
        return true;
      }
      return false;
    };
    // Just the name, beside a light that has come close.
    const name = (node, x, y, r) => {
      if (budget <= 0) return false;
      const el = nameEl(node);
      if (!el.dataset.w) {
        el.hidden = false;
        el.dataset.w = String(el.offsetWidth);
        el.dataset.h = String(el.offsetHeight);
      }
      const nw = Number(el.dataset.w);
      const nh = Number(el.dataset.h);
      for (const left of x > w * 0.7 ? [true, false] : [false, true]) {
        const x1 = left ? x - r - 8 - nw : x + r + 8;
        const box = { x1: x1 - 3, x2: x1 + nw + 3, y1: y - nh / 2 - 2, y2: y + nh / 2 + 2 };
        if (!fits(box)) continue;
        take(box);
        el.hidden = false;
        el.style.transform = `translate(${x1.toFixed(0)}px, ${(y - nh / 2).toFixed(0)}px)`;
        usedNames.add(node.id);
        return true;
      }
      return false;
    };
    const place = (key, className, html, x, y, z, { min = 30, max = 900, fade = true } = {}) => {
      if (budget <= 0) return false;
      const depth = depthOf(camera, x, y, z);
      if (depth < min || depth > max) return false;
      const point = graph.graph2ScreenCoords(x, y, z);
      if (!Number.isFinite(point.x) || point.x < -40 || point.x > w + 40 || point.y < 0 || point.y > h) return false;
      const item = label(key, className, html);
      if (!item.w) {
        item.el.hidden = false;
        item.w = item.el.offsetWidth;
        item.h = item.el.offsetHeight;
      }
      const x1 = point.x - item.w / 2;
      const box = { x1: x1 - 4, x2: x1 + item.w + 4, y1: point.y - item.h / 2 - 3, y2: point.y + item.h / 2 + 3 };
      if (!fits(box)) return false;
      take(box);
      usedLabels.add(key);
      item.el.hidden = false;
      item.el.style.transform = `translate(${x1.toFixed(0)}px, ${(point.y - item.h / 2).toFixed(0)}px)`;
      const haze = fade && fog ? Math.max(0, Math.min(1, (depth - fog.near) / Math.max(1, fog.far - fog.near))) : 0;
      item.el.style.opacity = (1 - haze * 0.7).toFixed(2);
      return true;
    };
    const items = new Map(ports.shown.map((item) => [item.node.id, item]));
    const pointed = hoveredPort || "";
    // The chosen person, then the light under the pointer.
    const chosenItem = items.get(current);
    if (chosenItem) tag(chosenItem);
    else if (current && byId.get(current)) {
      const node = byId.get(current);
      const point = graph.graph2ScreenCoords(node.x ?? 0, node.y ?? 0, node.z ?? node.fz);
      if (Number.isFinite(point.x) && depthOf(camera, node.x ?? 0, node.y ?? 0, node.z ?? node.fz) > 5) name(node, point.x, point.y, 6);
    }
    if (pointed && pointed !== current && items.get(pointed)) tag(items.get(pointed));
    else if (hoveredNode && hoveredNode !== current && !items.get(hoveredNode) && byId.get(hoveredNode)) {
      const node = byId.get(hoveredNode);
      const point = graph.graph2ScreenCoords(node.x ?? 0, node.y ?? 0, node.z ?? node.fz);
      if (Number.isFinite(point.x)) name(node, point.x, point.y, 6);
    }
    // The lights that have come close: their names, the chosen line's first, then the nearest.
    if (level !== "far") {
      const close = ports.shown
        .filter((item) => !usedTags.has(item.node.id) && item.r >= (phone ? CLOSE_AT.phone : CLOSE_AT.desk))
        .sort((a, b) => (litNodes.has(b.node.id) ? 1 : 0) - (litNodes.has(a.node.id) ? 1 : 0) || b.r - a.r);
      for (const item of close) name(item.node, item.x, item.y, item.r);
    }
    const { x: cx, y: cy, r: R } = ringAt;
    const ringDepth = (R * 0.9 * focal) / (Math.min(w, h) * 0.38);
    const ringZ = camera.position.z + dir.z * ringDepth;
    // The era you are in, on the ceiling ahead (above the map in Places).
    if (level === "middle" && eraNow) {
      const at = mapMode ? [mapBox.cx, mapBox.y2 + 50, zOf((eraNow.from + eraNow.to) / 2)] : [cx, cy + R * 0.86, ringZ];
      place(`era:${eraNow.id}`, "sky-era-name", `<b>${esc(eraNow.title)}</b>`, ...at, { min: 20, max: 4000, fade: false });
    }
    // The public events of the era you are in, pinned to the upper walls at their year.
    if (level !== "far" && !phone && !mapMode && eraNow) {
      const near = events.map((event, i) => ({ event, i })).filter(({ event }) => event.era === eraNow.id)
        .sort((a, b) => Math.abs(zOf(a.event.year) - camera.position.z) - Math.abs(zOf(b.event.year) - camera.position.z));
      for (const { event, i } of near) {
        const a = Math.PI * (0.5 + (i % 2 ? 0.3 : -0.3) + ((i % 5) - 2) * 0.04);
        place(`event:${i}`, "sky-event", `<i aria-hidden="true"></i>${esc(event.text)}`, cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98, zOf(event.year), { min: 40, max: 520 });
      }
    }
    // Where they were born: the places on the map; round the tunnel, in the middle distance.
    if (mapMode) {
      const placesBySize = [...mapPlaces.entries()].sort((a, b) => b[1].count - a[1].count);
      for (const [id, info] of placesBySize) place(`place:${id}`, "sky-place", `<b>${esc(REGION_LABEL[id])}</b><span>${info.count}</span>`, info.x, info.y, zOf(NOW) + 34, { min: 20, max: 4000, fade: false });
    } else if (level === "middle") {
      const sectors = [...sectorCounts.entries()].sort((a, b) => b[1] - a[1]);
      for (const [id, count] of sectors) {
        const a = ((REGION_ANGLE[id] + 0.24) / 8) * Math.PI * 2;
        place(`sector:${id}`, "sky-sector", `${esc(REGION_LABEL[id])} <span>${count}</span>`, cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9, ringZ, { min: 20, max: 2400, fade: false });
      }
    }
    // From afar, families instead of a hundred unnamed dots, and nothing else.
    if (level === "far") {
      for (const group of familyGroups) {
        const members = group.members;
        const gx = members.reduce((sum, node) => sum + (node.x ?? 0), 0) / members.length;
        const gy = members.reduce((sum, node) => sum + (node.y ?? 0), 0) / members.length;
        const gz = members.reduce((sum, node) => sum + (node.z ?? node.fz), 0) / members.length;
        place(`family:${group.surname}`, "sky-family", `<b>${esc(group.surname)} family</b><span>${esc([group.place, group.years].filter(Boolean).join(" · "))}</span>`, gx, gy, gz, { min: 100, max: 4000, fade: false });
      }
    }
    // Last, the centuries on their rings, low on the left (west of the map in Places).
    if (level !== "far") {
      const ax = mapMode ? mapBox.x1 - 40 : cx + Math.cos(Math.PI * 1.22) * R;
      const ay = mapMode ? -120 : cy + Math.sin(Math.PI * 1.22) * R;
      for (const mark of [...markEls].reverse()) {
        if (budget <= 0) break;
        const z = zOf(Number(mark.dataset.year));
        if (depthOf(camera, ax, ay, z) < 5) continue;
        const point = graph.graph2ScreenCoords(ax, ay, z);
        if (!Number.isFinite(point.x) || point.x < 0 || point.x > w - 60 || point.y < 0 || point.y > h - 20) continue;
        const box = { x1: point.x - 4, x2: point.x + 62, y1: point.y - 4, y2: point.y + 22 };
        if (!fits(box)) continue;
        take(box);
        usedMarks.add(mark);
        mark.hidden = false;
        mark.style.transform = `translate(${point.x.toFixed(0)}px, ${point.y.toFixed(0)}px)`;
      }
    }
    for (const [key, item] of labelEls) if (!usedLabels.has(key) && !item.el.hidden) item.el.hidden = true;
    for (const [id, el] of nameEls) if (!usedNames.has(id) && !el.hidden) el.hidden = true;
    for (const [id, el] of portEls) if (!usedTags.has(id) && el.classList.contains("is-tagged")) el.classList.remove("is-tagged");
    for (const mark of markEls) if (!usedMarks.has(mark) && !mark.hidden) mark.hidden = true;
  };

  // The eras' pictures, hung on the tunnel's side walls at their years like windows into the
  // time (after McGuire's "Here"), each with its caption and credit, drawn in true perspective.
  const wallItems = [];
  eras.forEach((era, e) => {
    const files = (era.images || []).filter((file) => creditFor(file)).slice(0, 2);
    files.forEach((file, i) => {
      const meta = creditFor(file);
      const el = document.createElement("figure");
      el.className = "sky-wall";
      el.hidden = true;
      el.innerHTML = `<img ${thumbSrc(file)} alt="" decoding="async"><figcaption>${esc(meta.caption || meta.title || "")}<span>${esc(creditText(file))}</span></figcaption>`;
      walls.append(el);
      wallItems.push({ el, era, side: (e + i) % 2 ? -1 : 1, year: era.from + ((i + 1) / (files.length + 1)) * (era.to - era.from) });
    });
  });
  // The CSS matrix that puts a W × H box onto four points on the screen (a homography).
  const adj = (m) => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const mul = (a, b) => {
    const c = new Array(9).fill(0);
    for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) for (let k = 0; k < 3; k += 1) c[3 * i + j] += a[3 * i + k] * b[3 * k + j];
    return c;
  };
  const basis = (p) => {
    const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
    const v = adj(m);
    const s = [v[0] * p[3][0] + v[1] * p[3][1] + v[2], v[3] * p[3][0] + v[4] * p[3][1] + v[5], v[6] * p[3][0] + v[7] * p[3][1] + v[8]];
    return mul(m, [s[0], 0, 0, 0, s[1], 0, 0, 0, s[2]]);
  };
  const WALL_W = 320;
  const WALL_H = 240;
  const syncWalls = (camera, level, eraNow) => {
    const show = !mapMode && ringAt.r > 0 && level !== "far" && stage.clientWidth > 600;
    const { x: cx, y: cy, r: R } = ringAt;
    const fromAxis = Math.hypot(camera.position.x - cx, camera.position.y - cy);
    let count = 0;
    for (const item of wallItems) {
      const len = Math.min(110, Math.max(46, (item.era.to - item.era.from) * Z_PER_YEAR * 0.42));
      const hgt = len * 0.75;
      const x = cx + item.side * R * 0.985;
      const zc = zOf(item.year);
      // Seen from inside the tunnel, the picture's right edge runs towards now on the right wall.
      const corners = item.side > 0
        ? [[x, cy + hgt / 2, zc - len / 2], [x, cy + hgt / 2, zc + len / 2], [x, cy - hgt / 2, zc - len / 2], [x, cy - hgt / 2, zc + len / 2]]
        : [[x, cy + hgt / 2, zc + len / 2], [x, cy + hgt / 2, zc - len / 2], [x, cy - hgt / 2, zc + len / 2], [x, cy - hgt / 2, zc - len / 2]];
      const depths = corners.map(([a, b, c]) => depthOf(camera, a, b, c));
      const near = Math.min(...depths);
      if (!show || item.era.id !== eraNow?.id || fromAxis > R * 0.95 || near < 12 || near > (fog ? fog.far : 1400) * 0.85 || count >= 4) {
        item.el.hidden = true;
        continue;
      }
      const pts = corners.map(([a, b, c]) => {
        const p = graph.graph2ScreenCoords(a, b, c);
        return [p.x, p.y];
      });
      // Seen from behind, or folded over: not drawn.
      const area = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
      if (!(area > 40)) {
        item.el.hidden = true;
        continue;
      }
      const src = basis([[0, 0], [WALL_W, 0], [0, WALL_H], [WALL_W, WALL_H]]);
      const dst = basis(pts);
      const t = mul(dst, adj(src));
      const m = t.map((v) => v / t[8]);
      item.el.hidden = false;
      item.el.style.transform = `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].map((v) => v.toFixed(6)).join(",")})`;
      const haze = fog ? Math.max(0, Math.min(1, (near - fog.near) / Math.max(1, fog.far - fog.near))) : 0;
      item.el.style.opacity = (0.92 * (1 - haze * 0.8) * Math.min(1, (near - 12) / 30)).toFixed(2);
      count += 1;
    }
  };

  // The frame of time in the sky. In the tunnel: a ring round everyone at every ten years in
  // that year's colour (brighter each fifty), a brighter ring where each era begins, the era's
  // band of wall, rails along the years that run together into the distance, a sparse dust to
  // show you moving, and a haze that takes far lights back into the sky. On the map: a column
  // for each place, ringed every fifty years. And everyone's thread of life. The 3D library
  // keeps three.js to itself, so its kinds of object are borrowed from those it has made.
  let fog = null;
  let scaffold = null;
  let scaffoldTries = 0;
  let ringAt = { x: 0, y: 0, r: 170 };
  let mapBox = { cx: 0, cy: 0, x1: -500, x2: 500, y2: 200 };
  const mapPlaces = new Map();
  const sectorCounts = new Map();
  for (const node of data.nodes) if (node.region && node.home) sectorCounts.set(node.region, (sectorCounts.get(node.region) || 0) + 1);
  let three = null;
  const buildScaffold = () => {
    const placed = data.nodes.filter((node) => Number.isFinite(node.x) && Number.isFinite(node.y));
    const lineObj = data.links.map((link) => link.__lineObj).find((obj) => obj?.isLine && obj.geometry?.attributes?.position);
    const nodeObj = data.nodes.map((node) => node.__threeObj).find((obj) => obj?.material?.color);
    // The library makes its objects over its first frames: wait for them, for a few seconds at most.
    if (placed.length < data.nodes.length * 0.9 || !lineObj || !nodeObj) {
      scaffoldTries += 1;
      return scaffoldTries > 300 ? { failed: true } : null;
    }
    three = {
      Line: lineObj.constructor,
      Geometry: lineObj.geometry.constructor,
      Attribute: lineObj.geometry.attributes.position.constructor,
      LineMaterial: lineObj.material.constructor,
      Mesh: nodeObj.constructor,
      Sphere: nodeObj.geometry,
      MeshMaterial: nodeObj.material.constructor,
      Color: nodeObj.material.color.constructor,
    };
    const scene = graph.scene();
    const tunnel = [];
    const map = [];
    // Where the rings go: round the middle of everyone, wide enough for nearly all of them.
    const cx = placed.reduce((sum, node) => sum + node.x, 0) / placed.length;
    const cy = placed.reduce((sum, node) => sum + node.y, 0) / placed.length;
    const reach = placed.map((node) => Math.hypot(node.x - cx, node.y - cy)).sort((a, b) => a - b);
    const R = Math.max(120, Math.min(320, reach[Math.floor(reach.length * 0.92)] + 16));
    ringAt = { x: cx, y: cy, r: R };
    const linear = (hex) => {
      const colour = new three.Color();
      colour.setStyle(hex);
      return [colour.r, colour.g, colour.b];
    };
    const add = (group, points, { colour = null, colours = null, opacity, segments = false }) => {
      const geometry = new three.Geometry();
      geometry.setAttribute("position", new three.Attribute(new Float32Array(points), 3));
      if (colours) geometry.setAttribute("color", new three.Attribute(new Float32Array(colours), 3));
      const material = new three.LineMaterial(colours ? { vertexColors: true, transparent: true, opacity, depthWrite: false } : { color: colour, transparent: true, opacity, depthWrite: false });
      const line = new three.Line(geometry, material);
      // Pairs of points, not one line through them all.
      if (segments) line.isLineSegments = true;
      line.raycast = () => {};
      scene.add(line);
      group.push(line);
      return line;
    };
    const SEG = 96;
    const ring = (group, ox, oy, r, year, opacity) => {
      const z = zOf(year);
      const points = [];
      for (let i = 0; i <= SEG; i += 1) {
        const a = (i / SEG) * Math.PI * 2;
        points.push(ox + Math.cos(a) * r, oy + Math.sin(a) * r, z);
      }
      add(group, points, { colour: timeColour(year), opacity });
    };
    for (let year = FIRST; year < NOW; year += 10) ring(tunnel, cx, cy, R, year, year % 100 === 0 ? 0.3 : year % 50 === 0 ? 0.13 : 0.045);
    ring(tunnel, cx, cy, R, NOW, 0.45);
    for (const era of eras) ring(tunnel, cx, cy, R * 1.01, era.from, 0.22);
    // Each era's band of wall: a faint sleeve in its years' colour, the bands alternating.
    eras.forEach((era, e) => {
      const z0 = zOf(era.from);
      const z1 = zOf(Math.min(NOW, era.to + 1));
      const pos = [];
      const nrm = [];
      const S = 64;
      for (let i = 0; i < S; i += 1) {
        const a0 = (i / S) * Math.PI * 2;
        const a1 = ((i + 1) / S) * Math.PI * 2;
        const p = (a, z) => [cx + Math.cos(a) * R * 1.03, cy + Math.sin(a) * R * 1.03, z];
        const n = (a) => [-Math.cos(a), -Math.sin(a), 0];
        pos.push(...p(a0, z0), ...p(a1, z0), ...p(a1, z1), ...p(a0, z0), ...p(a1, z1), ...p(a0, z1));
        nrm.push(...n(a0), ...n(a1), ...n(a1), ...n(a0), ...n(a1), ...n(a0));
      }
      const geometry = new three.Geometry();
      geometry.setAttribute("position", new three.Attribute(new Float32Array(pos), 3));
      geometry.setAttribute("normal", new three.Attribute(new Float32Array(nrm), 3));
      const tone = timeColour((era.from + era.to) / 2);
      const material = new three.MeshMaterial({ color: tone, emissive: tone, emissiveIntensity: 0.3, transparent: true, opacity: e % 2 ? 0.035 : 0.065, side: 2, depthWrite: false });
      const band = new three.Mesh(geometry, material);
      band.raycast = () => {};
      scene.add(band);
      tunnel.push(band);
    });
    // Dust: a few short strokes along the years, a year long, in the colour of where they hang,
    // to show you moving. None on a phone.
    let seed = 20261211;
    const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const dust = [];
    const dustColours = [];
    const near = zOf(NOW) + 60;
    const far = zOf(FIRST) - 40;
    const motes = stage.clientWidth <= 600 ? 0 : 240;
    for (let i = 0; i < motes; i += 1) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * R * 1.5;
      const z = far + random() * (near - far);
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      dust.push(x, y, z, x, y, z - Z_PER_YEAR);
      const c = linear(timeColour(yearOfZ(z)));
      dustColours.push(...c, ...c);
    }
    if (motes) add([], dust, { colours: dustColours, opacity: 0.35, segments: true });
    // The map of places: a column for each place anyone was born, as wide as its people.
    const counts = new Map();
    for (const node of data.nodes) if (node.placeId && PLACES[node.placeId]) counts.set(node.placeId, (counts.get(node.placeId) || 0) + 1);
    for (const [id, count] of counts) {
      const [x, y] = PLACES[id];
      const r = 16 + 8 * Math.sqrt(count);
      mapPlaces.set(id, { x, y, r, count });
      for (let year = 1650; year <= NOW; year += 50) ring(map, x, y, r, Math.min(year, NOW), year % 100 === 0 ? 0.45 : 0.22);
      ring(map, x, y, r, NOW, 0.7);
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2;
        const points = [];
        const colours = [];
        for (let year = FIRST; year <= NOW; year += 10) {
          points.push(x + Math.cos(a) * r, y + Math.sin(a) * r, zOf(year));
          colours.push(...linear(timeColour(year)));
        }
        add(map, points, { colours, opacity: 0.16 });
      }
    }
    const xs = [...mapPlaces.values()];
    mapBox = { cx: (Math.min(...xs.map((p) => p.x - p.r)) + Math.max(...xs.map((p) => p.x + p.r))) / 2, cy: 0, x1: Math.min(...xs.map((p) => p.x - p.r)), x2: Math.max(...xs.map((p) => p.x + p.r)), y2: Math.max(...xs.map((p) => p.y + p.r)) };
    // Each person's home on the map: inside their place's column, spread by a golden angle.
    data.nodes.forEach((node, i) => {
      const placeInfo = node.placeId ? mapPlaces.get(node.placeId) : null;
      if (!placeInfo) return;
      const a = i * 2.39996;
      const r = placeInfo.r * 0.82 * Math.sqrt(((i * 7) % 13 + 0.5) / 13);
      node.mapHome = { x: placeInfo.x + Math.cos(a) * r, y: placeInfo.y + Math.sin(a) * r };
    });
    for (const obj of map) obj.visible = false;
    // The threads of life.
    threads = add([], [0, 0, 0, 0, 0, 0], { colours: [0, 0, 0, 0, 0, 0], opacity: 0.42, segments: true });
    writeThreads();
    // The haze: a plain object in the shape three.js reads for fog.
    fog = { isFog: true, name: "", color: new three.Color(), near: 400, far: 1400, clone() { return this; }, toJSON() { return { type: "Fog" }; } };
    scene.fog = fog;
    buildLit();
    return { tunnel, map };
  };

  // Threads: from the year of birth to the year of death, coloured by the years they cross.
  // Where the death is a guess, the rest of the thread is broken and fades.
  let threads = null;
  const threadColour = new Map();
  const colourOf = (year, fade = 1) => {
    const key = `${Math.round(year)}:${fade}`;
    if (!threadColour.has(key)) {
      const colour = new three.Color();
      colour.setStyle(timeColour(year));
      threadColour.set(key, [colour.r * fade, colour.g * fade, colour.b * fade]);
    }
    return threadColour.get(key);
  };
  const writeThreads = () => {
    if (!threads || !three) return;
    const pos = [];
    const col = [];
    for (const node of data.nodes) {
      const thread = node.thread;
      if (!thread || !Number.isFinite(node.x)) continue;
      const x = node.x;
      const y = node.y;
      const step = 12;
      for (let a = thread.from; a < thread.recorded; a += step) {
        const b = Math.min(thread.recorded, a + step);
        pos.push(x, y, zOf(a), x, y, zOf(b));
        col.push(...colourOf(a), ...colourOf(b));
      }
      if (thread.guessed) {
        for (let a = thread.recorded; a < thread.to; a += 4) {
          const b = Math.min(thread.to, a + 2);
          const fade = Math.max(0.25, 1 - (a - thread.recorded) / Math.max(1, thread.to - thread.recorded));
          pos.push(x, y, zOf(a), x, y, zOf(b));
          col.push(...colourOf(a, Math.round(fade * 4) / 4), ...colourOf(b, Math.round(fade * 4) / 4));
        }
      }
    }
    const geometry = threads.geometry;
    geometry.setAttribute("position", new three.Attribute(new Float32Array(pos), 3));
    geometry.setAttribute("color", new three.Attribute(new Float32Array(col), 3));
    geometry.computeBoundingSphere();
  };
  // The chosen line, lit: each life on it as a bright spindle along its years, and pulses of
  // light running down each parent's thread to the child's birth and across to the child.
  let litObjects = [];
  let pulses = [];
  const buildLit = () => {
    if (!three || !graph) return;
    const scene = graph.scene();
    for (const obj of litObjects) {
      scene.remove(obj);
      obj.material.dispose?.();
    }
    litObjects = [];
    pulses = [];
    for (const id of litNodes) {
      const node = byId.get(id);
      const thread = node?.thread;
      if (!thread || !Number.isFinite(node.x)) continue;
      const z0 = zOf(thread.from);
      const z1 = zOf(thread.recorded);
      const material = new three.MeshMaterial({ color: node.ink, emissive: node.ink, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 });
      const spindle = new three.Mesh(three.Sphere, material);
      spindle.raycast = () => {};
      spindle.userData.node = node;
      scene.add(spindle);
      litObjects.push(spindle);
      placeSpindle(spindle, node, z0, z1);
    }
    if (reduce()) return;
    for (const link of lit) {
      for (const offset of [0, 0.5]) {
        const material = new three.MeshMaterial({ color: "#fff2cc", emissive: "#fff2cc", emissiveIntensity: 0.9 });
        const dot = new three.Mesh(three.Sphere, material);
        dot.raycast = () => {};
        dot.scale.setScalar(0.45);
        scene.add(dot);
        litObjects.push(dot);
        pulses.push({ dot, link, offset });
      }
    }
  };
  const placeSpindle = (spindle, node, z0, z1) => {
    // The library's spheres are drawn at nodeRelSize; scale this one to a thin long spindle.
    const base = spindle.geometry.boundingSphere?.radius || (spindle.geometry.computeBoundingSphere(), spindle.geometry.boundingSphere.radius) || 1;
    spindle.position.set(node.x, node.y, (z0 + z1) / 2);
    spindle.scale.set(0.75 / base, 0.75 / base, Math.max(1, Math.abs(z1 - z0) / 2) / base);
  };
  const syncLit = (now) => {
    for (const spindle of litObjects) {
      const node = spindle.userData.node;
      if (node?.thread) placeSpindle(spindle, node, zOf(node.thread.from), zOf(node.thread.recorded));
    }
    for (const pulse of pulses) {
      const parent = pulse.link.source;
      const child = pulse.link.target;
      if (!Number.isFinite(parent?.x) || !Number.isFinite(child?.x)) continue;
      const pz = parent.z ?? parent.fz;
      const cz = child.z ?? child.fz;
      const along = Math.abs(cz - pz);
      const across = Math.hypot(child.x - parent.x, child.y - parent.y);
      const t = ((now / 2600 + pulse.offset) % 1) * (along + across);
      if (t <= along) pulse.dot.position.set(parent.x, parent.y, pz + Math.sign(cz - pz) * t);
      else {
        const k = (t - along) / Math.max(1, across);
        pulse.dot.position.set(parent.x + (child.x - parent.x) * k, parent.y + (child.y - parent.y) * k, cz);
      }
    }
  };

  // The layout settles once, then rests. It moves again (for a few seconds) when the
  // arrangement changes, or for a moment after the links are restyled.
  let settling = false;
  const relayout = (ms = 2600) => {
    if (!graph) return;
    graph.cooldownTicks(Infinity).cooldownTime(ms);
    graph.d3ReheatSimulation();
    settling = true;
  };
  // Parent to child: from the parent's thread at the year the child was born, across to the
  // child's light. The library calls this as the layout moves; after a restyle, the view does.
  let linksDirty = 0;
  const placeLink = (obj, start, end) => {
    if (!obj || !start || !end || !Number.isFinite(start.x) || !Number.isFinite(end.x)) return false;
    const z = end.z ?? end.fz ?? 0;
    if (obj.type === "Line") {
      const pos = obj.geometry.getAttribute("position");
      if (!pos || pos.array.length !== 6) return false;
      pos.array[0] = start.x;
      pos.array[1] = start.y;
      pos.array[2] = z;
      pos.array[3] = end.x;
      pos.array[4] = end.y;
      pos.array[5] = z;
      pos.needsUpdate = true;
      obj.geometry.computeBoundingSphere();
      return true;
    }
    if (obj.type === "Mesh" && /^Cylinder/.test(obj.geometry?.type || "") && obj.parent) {
      const V = obj.position.constructor;
      const a = new V(start.x, start.y, z);
      const b = new V(end.x, end.y, z);
      obj.position.copy(a);
      obj.scale.z = Math.max(0.01, a.distanceTo(b));
      obj.parent.localToWorld(b);
      obj.lookAt(b);
      return true;
    }
    return false;
  };
  const placeLinks = () => {
    for (const link of data.links) {
      const obj = link.__lineObj;
      placeLink(obj?.children?.length && obj.type !== "Line" && obj.type !== "Mesh" ? obj.children[0] : obj, link.source, link.target);
    }
  };
  // Couples: the file links parents to children only, so someone who married in and has no
  // children in it (Jannet, Joel, Ted, Mike) had nothing to hold them, and the lights' push sent
  // them off into the dark. A gentle pull keeps each couple together.
  const couples = [];
  for (const person of archive.people) {
    for (const spouse of person.spouses || []) {
      if (person.id < spouse.id && byId.has(person.id) && byId.has(spouse.id)) couples.push([byId.get(person.id), byId.get(spouse.id)]);
    }
  }
  // Birthplace pulls each person towards their sector of the tunnel, or their column on the map;
  // couples draw together; and in the tunnel no one strays far beyond its wall.
  const homeForce = (alpha) => {
    for (const node of data.nodes) {
      const home = mapMode ? node.mapHome : node.home;
      if (!home || !Number.isFinite(node.x)) continue;
      const k = (mapMode ? 0.2 : 0.05) * alpha;
      node.vx += (home.x - node.x) * k;
      node.vy += (home.y - node.y) * k;
    }
    for (const [a, b] of couples) {
      if (!Number.isFinite(a.x) || !Number.isFinite(b.x)) continue;
      const k = 0.06 * alpha;
      const dx = (b.x - a.x) * k;
      const dy = (b.y - a.y) * k;
      a.vx += dx;
      a.vy += dy;
      b.vx -= dx;
      b.vy -= dy;
    }
    if (mapMode) return;
    for (const node of data.nodes) {
      if (!Number.isFinite(node.x)) continue;
      const r = Math.hypot(node.x, node.y);
      if (r <= 150) continue;
      const pull = ((r - 150) / r) * 0.15 * alpha;
      node.vx -= node.x * pull;
      node.vy -= node.y * pull;
    }
  };

  // The time gauge: the scale of colours from now down to the 1600s, a tick for each person
  // born, the rungs of Elodie's line, the year in view, which way you face, and the stretch
  // of years in sight.
  const gauge = document.querySelector("#sky-gauge");
  const gaugeBar = document.querySelector("#sky-gauge-bar");
  const gaugeView = document.querySelector("#sky-gauge-view");
  const gaugeYou = document.querySelector("#sky-gauge-you");
  const gaugeYear = gaugeYou.querySelector("b");
  const gaugeKin = gaugeYou.querySelector("small");
  const gaugeLive = document.querySelector("#sky-gauge-live");
  const share = (year) => Math.max(0, Math.min(1, (NOW - year) / (NOW - FIRST)));
  document.querySelector("#sky-gauge-people").innerHTML = data.nodes
    .filter((node) => !node.person.living)
    .map((node) => `<rect x="0" width="10" y="${(share(yearOfZ(node.fz)) * 1000 - 2).toFixed(0)}" height="4" fill="${node.ink}" opacity="${node.estimated ? 0.35 : 0.9}"/>`)
    .join("");
  document.querySelector("#sky-gauge-rungs").innerHTML = rungs.map((rung) => `<i style="top:${(share(rung.year) * 100).toFixed(2)}%" title="${esc(rung.label)}, about ${rung.year}"></i>`).join("");
  const rungFor = (year) => {
    let best = null;
    for (const rung of rungs) if (Math.abs(rung.year - year) <= 14 && (!best || Math.abs(rung.year - year) < Math.abs(best.year - year))) best = rung;
    return best;
  };
  const standBack = () => Math.min(1.8, Math.max(1, 0.8 / (stage.clientWidth / Math.max(1, stage.clientHeight))));
  // Fly to a year: to where the people born about then are, looking back into it.
  const flyToYear = (year, words = "") => {
    if (!rail) return;
    stopWalk();
    gaugeLive.textContent = words || (year >= NOW - 5 ? "Now" : `The ${Math.round(year)}s`);
    if (year >= NOW - 5) return goNow();
    // Of the people born within a generation of it, the one with the most of the others close
    // by, so the view opens on a family and not on the empty sky between two.
    const near = data.nodes.filter((node) => !node.person.living && Math.abs(yearOfZ(node.fz) - year) < 25 && Number.isFinite(node.x));
    const crowd = (node) => near.filter((other) => Math.hypot(other.x - node.x, other.y - node.y) < 70).length - Math.abs(yearOfZ(node.fz) - year) / 50;
    const centre = near.reduce((best, node) => (!best || crowd(node) > crowd(best) ? node : best), null);
    const back = standBack();
    rail.fly({ x: centre ? centre.x : ringAt.x, y: centre ? centre.y : ringAt.y, z: zOf(year), dist: 180 * back, polar: Math.max(0.3, Math.min(0.7, rail.state.polar)) }, 1100);
  };
  // A generation of Elodie's line further back (+1) or nearer now (-1) than the year in view.
  const stepGeneration = (way) => {
    const year = viewYear;
    const next = way > 0 ? rungs.find((rung) => rung.year < year - 3) : [...rungs].reverse().find((rung) => rung.year > year + 3);
    if (next) flyToYear(next.year, `${next.label}, about ${next.year}`);
    else if (way < 0) flyToYear(NOW);
  };
  const turnRound = () => {
    if (!rail) return;
    rail.turnRound();
    gaugeLive.textContent = rail.state.facing > 0 ? "Facing forward, towards now" : "Facing back, into the past";
  };
  gauge.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-year]");
    if (button) return flyToYear(Number(button.dataset.year));
    if (!event.target.closest("#sky-gauge-bar")) return;
    const box = gaugeBar.getBoundingClientRect();
    flyToYear(NOW - ((event.clientY - box.top) / box.height) * (NOW - FIRST));
  });
  // The marker drags like a scrubber: hold it and slide through the years.
  let scrubbing = false;
  gaugeBar.addEventListener("pointerdown", (event) => {
    scrubbing = true;
    rail?.mark();
    gaugeBar.setPointerCapture?.(event.pointerId);
  });
  gaugeBar.addEventListener("pointermove", (event) => {
    if (!scrubbing || !rail || !(event.buttons & 1)) return;
    const box = gaugeBar.getBoundingClientRect();
    const year = NOW - Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)) * (NOW - FIRST);
    stopWalk();
    // Keep the camera's way of looking; only the years change, so that the year in view is the
    // one under the pointer.
    const { facing, dist, polar } = rail.state;
    const ahead = Math.min(dist, LOOK_AHEAD * standBack());
    rail.set({ z: dist < 420 ? zOf(year) : zOf(year) - facing * Math.cos(polar) * (dist - ahead) });
  });
  gaugeBar.addEventListener("pointerup", () => { scrubbing = false; });
  gauge.addEventListener("wheel", passWheel, { passive: false });
  document.querySelector("#sky-newer").addEventListener("click", () => stepGeneration(-1));
  document.querySelector("#sky-older").addEventListener("click", () => stepGeneration(1));
  document.querySelector("#sky-turn").addEventListener("click", turnRound);
  const backButton = document.querySelector("#sky-back");
  const goBack = () => {
    stopWalk();
    rail?.back();
  };
  backButton.addEventListener("click", goBack);
  // The gauge starts below the controls, however many rows they take.
  const hudTop = app.querySelector(".tree-hud-top");
  const placeGauge = () => {
    if (!hudTop || !alive) return;
    const top = Math.max(...[...hudTop.children].map((el) => el.getBoundingClientRect().bottom)) - app.getBoundingClientRect().top + 14;
    gauge.style.top = `${Math.round(top)}px`;
    measureCovers();
  };
  const hudWatch = typeof ResizeObserver === "function" ? new ResizeObserver(placeGauge) : null;
  hudWatch?.observe(hudTop);
  onLeave(() => hudWatch?.disconnect());
  placeGauge();

  const LOOK_AHEAD = 150;
  let lastSky = "";
  let lastYear = null;
  let drift = 0;
  let viewYear = NOW;
  const syncTime = (camera) => {
    const distance = rail ? rail.state.dist : 600;
    // The haze starts a little short of the nearest light and closes in over the length of the
    // tunnel beyond it, wherever you stand.
    if (fog) {
      fog.near = Math.max(200, (lastNearest ?? 600) * 0.9);
      fog.far = fog.near + 1300;
    }
    // The year you are looking at: a little way ahead of the camera, about a lifetime, where a
    // chosen light or a year flown to sits. The gauge, the era's name and the sky all follow it.
    const camYear = yearOfZ(camera.position.z);
    // Close to what it looks at (a person, a year flown to), the year is the target's own;
    // standing well back, the year a little way ahead of the camera.
    const here = rail && distance < 420 ? yearOfZ(rail.state.z) : yearOfZ(camera.position.z + dir.z * Math.min(distance, LOOK_AHEAD * standBack()));
    const year = Math.max(FIRST, Math.min(NOW, here));
    viewYear = year;
    const sky = rampAt(SKY_STOPS, year).join(",");
    if (sky !== lastSky) {
      lastSky = sky;
      graph.backgroundColor(`rgb(${sky})`);
      fog?.color.setStyle(`rgb(${sky})`);
    }
    // Which way you face along the years, and the stretch of years in view, from the camera to
    // where the haze closes in.
    const facing = dir.z < -0.35 ? "back" : dir.z > 0.35 ? "forward" : "across";
    const reachYears = (fog ? fog.far * 0.75 : 900) / Z_PER_YEAR;
    const farYear = camYear + dir.z * reachYears;
    const from = share(Math.min(NOW, Math.max(camYear, farYear)));
    const to = share(Math.max(FIRST, Math.min(camYear, farYear)));
    gaugeView.style.top = `${(from * 100).toFixed(2)}%`;
    gaugeView.style.height = `${(Math.max(0.01, to - from) * 100).toFixed(2)}%`;
    gaugeYou.style.top = `${(share(year) * 100).toFixed(2)}%`;
    gaugeYou.classList.toggle("is-low", share(year) > 0.8);
    gaugeYou.style.setProperty("--you", timeColour(year));
    const label = here >= NOW - 0.5 ? "Now" : String(Math.round(year));
    if (gaugeYear.textContent !== label) gaugeYear.textContent = label;
    // The generation of Elodie's line born about then, and how many lifetimes ago.
    const rung = label === "Now" ? null : rungFor(year);
    const lifetimes = (NOW - year) / 73;
    const kin = rung ? `${rung.label}${lifetimes >= 1.5 ? ` · ${Math.round(lifetimes)} lifetimes ago` : ""}` : lifetimes >= 1.5 ? `${Math.round(lifetimes)} lifetimes ago` : "";
    if (gaugeKin.textContent !== kin) gaugeKin.textContent = kin;
    if (gauge.dataset.facing !== facing) gauge.dataset.facing = facing;
    // Moving through the years: back or forward, shown on the gauge while it lasts.
    if (lastYear !== null) drift = drift * 0.8 + (here - lastYear) * 0.2;
    lastYear = here;
    const moving = here > NOW + 1 && drift > 0 ? "" : drift < -0.12 ? "back" : drift > 0.12 ? "forward" : "";
    if ((gauge.dataset.moving || "") !== moving) gauge.dataset.moving = moving;
    return year;
  };

  let lastEra = "";
  let quiet = false;
  let lastNearest = null;
  const tick = (now) => {
    if (!alive || !graph) return;
    now ||= performance.now();
    const camera = graph.camera();
    rail?.tick(now);
    scaffold ||= buildScaffold();
    if (settling) writeThreads();
    if (linksDirty > 0) {
      linksDirty -= 1;
      placeLinks();
    }
    if (litObjects.length) syncLit(now);
    // How far back you stand: from afar, the middle distance, or up close. Judged by what the
    // camera looks at and by the nearest light, since zooming flies the camera in.
    const near = Math.min(rail ? rail.state.dist : 600, (lastNearest ?? 600) * 1.3);
    const level = near > 1000 ? "far" : near > 300 ? "middle" : "near";
    const ports = syncPorts(camera, level);
    lastNearest = ports.nearest;
    const year = syncTime(camera);
    const eraNow = eraForYear(content, Math.max(1673, Math.round(year)));
    // Quiet while moving: the words leave while the camera moves and come back once it has
    // been still for half a second.
    const moving = settling || Boolean(rail && now - rail.movedAt < 500);
    if (moving !== quiet) {
      quiet = moving;
      app.classList.toggle("is-moving", moving);
    }
    // The light under the mouse (not a finger): its name shows and the pointer becomes a hand.
    if (rail && pointer && pointerKind === "mouse" && !rail.pressing) hoveredNode = lightAt(pointer.x, pointer.y, 22)?.id || "";
    else if (pointerKind !== "mouse") hoveredNode = "";
    const cursor = rail?.pressing && rail.dragged ? "grabbing" : hoveredNode ? "pointer" : "grab";
    if (app.dataset.cursor !== cursor) app.dataset.cursor = cursor;
    if (rail && backButton.disabled === rail.canGoBack) backButton.disabled = !rail.canGoBack;
    if (!moving) layoutWords(camera, ports, level, eraNow);
    syncWalls(camera, level, eraNow);
    // The era you are in, by name: the gauge has the year.
    if (eraNow && eraNow.id !== lastEra) {
      lastEra = eraNow.id;
      eraLine.textContent = eraNow.title;
      app.dataset.palette = eraNow.palette;
    }
    frame = requestAnimationFrame(tick);
  };

  // The opening view, from just past now looking back. A tall, narrow screen sees less across,
  // so the camera stands further back there, enough to keep the recent lights and Elodie in frame.
  const nowView = () => {
    const back = Math.min(2, Math.max(1, 0.8 / (stage.clientWidth / Math.max(1, stage.clientHeight))));
    if (mapMode) return { x: mapBox.cx, y: 0, z: zOf(1955), dist: 820 * back, azim: -Math.PI / 2, polar: 1.0, facing: 1 };
    return { x: ringAt.x, y: ringAt.y, z: -320, dist: 623 * back, azim: -Math.PI / 2, polar: 0.0965, facing: 1 };
  };
  const goNow = () => {
    stopWalk();
    rail?.fly(nowView(), 1200);
  };
  const allView = () => (mapMode
    // The map from below its southern edge, so that time stands up the screen from the oldest
    // (low) to now (high), as in a space-time cube.
    ? { x: mapBox.cx, y: 0, z: zOf(1872), dist: 1260 * standBack(), azim: -Math.PI / 2, polar: 1.12, facing: 1 }
    : { x: ringAt.x, y: ringAt.y, z: zOf(1850), dist: 1350 * standBack(), azim: -2.2, polar: 1.0, facing: 1 });

  loadLib().then((ForceGraph3D) => {
    if (!alive) return;
    graph = new ForceGraph3D(stage, { controlType: "orbit", rendererConfig: { antialias: false, alpha: false, powerPreference: "low-power" } })
      .width(stage.clientWidth)
      .height(stage.clientHeight)
      .backgroundColor(`rgb(${rampAt(SKY_STOPS, NOW).join(",")})`)
      .showNavInfo(false)
      .enableNodeDrag(false)
      .graphData(data)
      .nodeRelSize(3)
      .nodeOpacity(0.95)
      .linkOpacity(0.5)
      .nodeResolution(12)
      .nodeVal((node) => (node.id === archive.rootId ? 7 : node.id === current ? 5 : 2))
      // Each light in the colour of its year; the haze fades the far ones into the sky.
      .nodeColor((node) => {
        const dim = current && !litNodes.has(node.id);
        return `${node.ink}${node.estimated ? "70" : dim ? "5c" : ""}`;
      })
      // Who a light is shows beside it (see layoutWords), not in a tooltip that needs a steady hand.
      .nodeLabel(() => "")
      // Parent to child: from the parent's thread at the year the child was born, across to
      // the child's light. A move between birthplaces (an emigration) is drawn brighter.
      .linkColor((link) => {
        if (link.pedi === "adopted") return lit.has(link) ? "#a6f0cf" : "rgba(88,179,140,0.55)";
        if (lit.has(link)) return "#ffe0a3";
        const moved = link.source.region && link.target.region && link.source.region !== link.target.region;
        return moved ? "rgba(255,240,220,0.6)" : "rgba(224,190,140,0.28)";
      })
      .linkLabel((link) => (link.pedi ? `${link.pedi} parent` : ""))
      .linkWidth((link) => (lit.has(link) ? 1.6 : 0))
      .linkDirectionalParticles(0)
      .linkPositionUpdate((obj, { start, end }) => placeLink(obj, start, end))
      .d3VelocityDecay(0.35)
      .warmupTicks(140)
      .cooldownTicks(0)
      .onEngineStop(() => {
        settling = false;
        writeThreads();
        linksDirty = 2;
        graph.cooldownTicks(0);
      })
      ;
    graph.d3Force("charge").strength(-36);
    graph.d3Force("home", homeForce);
    // The rail drives the camera; the library's own controls stand aside.
    graph.enableNavigationControls(false);
    graph.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const canvas = graph.renderer().domElement;
    // A small ring where you pressed, while the view turns round it.
    const pivotMark = document.createElement("i");
    pivotMark.className = "sky-pivot";
    pivotMark.hidden = true;
    pivotMark.setAttribute("aria-hidden", "true");
    app.append(pivotMark);
    rail = createRail({
      camera: graph.camera(),
      canvas,
      bounds: () => ({ minZ: zOf(FIRST) - 150, maxZ: zOf(NOW) + 1200, cx: mapMode ? mapBox.cx : ringAt.x, cy: mapMode ? 0 : ringAt.y, maxR: mapMode ? 1400 : 900 }),
      depthAt,
      // What the view turns round: the window or light under the pointer, if any.
      pointAt: (px, py) => {
        const box = stage.getBoundingClientRect();
        let node = null;
        for (const [id, el] of portEls) {
          if (el.hidden) continue;
          const r = el.querySelector(".sky-port-disc").getBoundingClientRect();
          if (Math.hypot(px + box.left - (r.left + r.width / 2), py + box.top - (r.top + r.height / 2)) <= r.width / 2 + 4) {
            node = byId.get(id);
            break;
          }
        }
        node ||= lightAt(px, py, 26);
        pressedId = node?.id || "";
        return node ? { x: node.x ?? 0, y: node.y ?? 0, z: node.z ?? node.fz } : null;
      },
      onPivot: (at) => {
        if (!at) {
          pivotMark.hidden = true;
          pressedId = "";
          return;
        }
        const box = app.getBoundingClientRect();
        pivotMark.style.transform = `translate(${(at.x - box.left).toFixed(0)}px, ${(at.y - box.top).toFixed(0)}px)`;
        pivotMark.hidden = false;
      },
      nearest: () => lastNearest,
      look: () => LOOK_AHEAD * standBack(),
      isOverLight: () => Boolean(hoveredNode || hoveredPort),
      reduceMotion: reduce,
      onInput: () => {
        stopWalk();
        dismissHint();
      },
    });
    rail.set(nowView());
    // A click or tap chooses the light nearest to it, within a generous reach, so a small or
    // far light does not need a steady hand; anywhere else on the sky lets the chosen one go.
    canvas.addEventListener("click", (event) => {
      if (rail.dragged) return;
      const box = canvas.getBoundingClientRect();
      const coarse = event.pointerType === "touch" || event.pointerType === "pen" || touchFirst;
      const node = lightAt(event.clientX - box.left, event.clientY - box.top, coarse ? 34 : 22);
      stopWalk();
      if (node) {
        history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(node.id)}`);
        focus(node.id);
        return;
      }
      closeScreen();
      if (!current) return;
      history.replaceState(history.state, "", "#/constellation");
      focus("", { fly: false });
    });
    status.hidden = true;
    document.addEventListener("visibilitychange", onVisibility);
    frame = requestAnimationFrame(tick);
    if (selectedId && byId.has(selectedId)) focus(selectedId);
  }).catch((error) => {
    status.textContent = `${error.message} The fan and the lifelines show the same people.`;
  });

  // Tours. Walk back flies from now down Elodie's line, one ancestor an era. Play the line goes
  // the other way: one generation at a time from the oldest, each saying hello in their clip,
  // down to Elodie. Each stop's film plays; the tour moves on when it ends. Press again to stop.
  // Both live under one Tours button; while one runs, the button counts the stops and stops it.
  const walkButton = document.querySelector("#sky-walk");
  const lineButton = document.querySelector("#sky-line");
  const toursButton = document.querySelector("#sky-tours");
  const tourMenu = document.querySelector("#sky-tour-menu");
  const showMenu = (open) => {
    tourMenu.hidden = !open;
    toursButton.setAttribute("aria-expanded", String(open));
  };
  toursButton.addEventListener("click", (event) => {
    event.stopPropagation();
    if (walking) return stopWalk();
    if (tourMenu.hidden) showFind(false);
    showMenu(tourMenu.hidden);
    if (!tourMenu.hidden) walkButton.focus();
  });
  document.addEventListener("click", (event) => {
    if (!tourMenu.hidden && !event.target.closest?.(".sky-tours")) showMenu(false);
  });
  tourMenu.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      showMenu(false);
      toursButton.focus();
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      (document.activeElement === walkButton ? lineButton : walkButton).focus();
    }
  });
  // Find: type a name, choose from what matches, and fly there.
  const findButton = document.querySelector("#sky-find-open");
  const findPanel = document.querySelector("#sky-find-panel");
  const findInput = document.querySelector("#sky-find-input");
  const findResults = document.querySelector("#sky-find-results");
  const showFind = (open) => {
    findPanel.hidden = !open;
    findButton.setAttribute("aria-expanded", String(open));
    if (open) {
      showMenu(false);
      findInput.value = "";
      listMatches();
      findInput.focus();
    }
  };
  const listMatches = () => {
    const words = findInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const found = ordered.filter((node) => words.every((word) => `${node.person.displayName} ${node.person.years || ""}`.toLowerCase().includes(word)));
    const shown = (words.length ? found : found.filter((node) => rootLine.has(node.id))).slice(0, 8);
    findResults.innerHTML = shown.length
      ? shown.map((node) => `<button type="button" role="option" data-id="${esc(node.id)}"><b>${esc(node.person.displayName)}</b><span>${esc([node.person.living ? "Living" : node.person.years, kinFor(node.id)].filter(Boolean).join(" · "))}</span></button>`).join("")
      : `<span class="sky-find-none">No one by that name</span>`;
  };
  const goFound = (id) => {
    showFind(false);
    stopWalk();
    location.hash = `#/constellation/${encodeURIComponent(id)}`;
  };
  findButton.addEventListener("click", (event) => {
    event.stopPropagation();
    showFind(findPanel.hidden);
  });
  findInput.addEventListener("input", listMatches);
  findInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const first = findResults.querySelector("button");
      if (first) goFound(first.dataset.id);
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      findResults.querySelector("button")?.focus();
    }
    if (event.key === "Escape") {
      showFind(false);
      findButton.focus();
    }
  });
  findResults.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-id]");
    if (button) goFound(button.dataset.id);
  });
  findResults.addEventListener("keydown", (event) => {
    const buttons = [...findResults.querySelectorAll("button")];
    const at = buttons.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      (buttons[at + (event.key === "ArrowDown" ? 1 : -1)] || findInput).focus();
    }
    if (event.key === "Escape") {
      showFind(false);
      findButton.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!findPanel.hidden && !event.target.closest?.(".sky-finder")) showFind(false);
  });
  const stopWalk = () => {
    if (!walking) return;
    walking = 0;
    toursButton.textContent = "Tours";
    toursButton.setAttribute("aria-pressed", "false");
  };
  const tour = async (steps) => {
    showMenu(false);
    if (!graph || !rail) return;
    stopWalk();
    if (!steps.length) return;
    dismissHint();
    if (reduce()) {
      const last = steps[steps.length - 1];
      history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(last.id)}`);
      focus(last.id);
      return;
    }
    const token = (walking = Date.now());
    toursButton.setAttribute("aria-pressed", "true");
    for (const [i, node] of steps.entries()) {
      if (!alive || walking !== token) return;
      toursButton.textContent = `Stop · ${i + 1} of ${steps.length}`;
      history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(node.id)}`);
      await closeScreen();
      if (!alive || walking !== token) return;
      focus(node.id, { fly: false });
      await flyToNode(node, { dist: 140, ms: 1400 });
      if (!alive || walking !== token) return;
      const playing = filmFor(node.id) ? openScreen(node.id) : null;
      if (playing) {
        await Promise.race([playing.ready.then(() => playing.ended), new Promise((resolve) => setTimeout(resolve, 14000))]);
        await new Promise((resolve) => setTimeout(resolve, 900));
      } else {
        await new Promise((resolve) => setTimeout(resolve, 4200));
      }
    }
    if (walking === token) stopWalk();
  };
  const walkSteps = () => {
    const line = data.nodes.filter((node) => rootLine.has(node.id) && !node.person.living && node.year).sort((a, b) => b.year - a.year);
    return (content.eras || []).map((era) => line.find((node) => node.year >= era.from && node.year <= era.to)).filter(Boolean);
  };
  // The line with the most voices: from Elodie up through whichever parent leads to the most
  // clips, then oldest first.
  const lineSteps = () => {
    const memo = new Map();
    const best = (id) => {
      if (memo.has(id)) return memo.get(id);
      memo.set(id, { chain: [id], score: 0 });
      const own = filmFor(id)?.imagined?.video ? 10 : filmFor(id) ? 1 : 0;
      let top = { chain: [], score: 0 };
      for (const parent of archive.byId.get(id)?.parents || []) {
        const option = best(parent.id);
        if (option.score > top.score || (option.score === top.score && option.chain.length > top.chain.length)) top = option;
      }
      const result = { chain: [id, ...top.chain], score: own + top.score };
      memo.set(id, result);
      return result;
    };
    return best(archive.rootId).chain.map((id) => byId.get(id)).filter((node) => node && filmFor(node.id)).reverse();
  };
  walkButton.addEventListener("click", () => tour(walkSteps()));
  lineButton.addEventListener("click", () => tour(lineSteps()));
  toursButton.setAttribute("aria-pressed", "false");
  document.querySelector("#sky-now").addEventListener("click", goNow);
  document.querySelector("#sky-zoom-in").addEventListener("click", () => rail?.zoom(2.5));
  document.querySelector("#sky-zoom-out").addEventListener("click", () => rail?.zoom(-2.5));
  document.querySelector("#sky-all").addEventListener("click", () => {
    stopWalk();
    rail?.fly(allView(), 1300);
  });
  // The map of places: everyone moves to the column of the place they were born; the tunnel
  // and its walls give way to the map. Pressed again, back to the tunnel.
  const placesButton = document.querySelector("#sky-places");
  placesButton.addEventListener("click", () => {
    if (!graph || !scaffold?.tunnel) return;
    stopWalk();
    mapMode = !mapMode;
    placesButton.setAttribute("aria-pressed", String(mapMode));
    app.dataset.arrange = mapMode ? "map" : "tunnel";
    for (const obj of scaffold.tunnel) obj.visible = !mapMode;
    for (const obj of scaffold.map) obj.visible = mapMode;
    for (const item of labelEls.values()) item.el.hidden = true;
    gaugeLive.textContent = mapMode ? "Arranged by birthplace, on a map of places that is not to scale" : "Arranged as a tunnel of years";
    relayout();
    rail?.fly(allView(), 1500);
  });
  walkButton.addEventListener("click", dismissHint, { once: true });
  stage.addEventListener("pointerdown", dismissHint, { once: true });
}

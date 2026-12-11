// Deep time: everyone in the archive in three dimensions, with depth as the year of birth.
// The living share one plane, "now", and keep their given names only: no year, no depth.
// The dead recede by the year the file gives. Links are the file's FAM/PEDI links and
// nothing else. The library is vendored and loaded on this route only.
//
// Near the camera a light opens into a window onto that person's world: a credited
// picture of their era or place, never a picture of them (unless a life file carries an
// "imagined" portrait, which is labelled as imagined). The living get a plain disc with
// their initial, as on the tree.
import { eraForYear, tradesFor } from "./content.js";
import { birthFact, birthPlaceOf, regionOf } from "./fan.js";
import { creditFor, esc, filmBlock, thumbSrc } from "./media.js";
import { clipLabels, mountFilm } from "./lifefilm.js";
import { prefersReducedMotion } from "./panzoom.js";
import { monogram, shortPlace } from "./tree.js";

const LIB = "assets/vendor/3d-force-graph-1.80.3/3d-force-graph.min.js";
const NOW = 2026;
const FIRST = 1650;
const Z_PER_YEAR = 2.4;
const REGION_ANGLE = { kent: 0, devon: 1, england: 2, canada: 3, nz: 4, australia: 5, ireland: 6, other: 7, none: 7 };
// Year rings: every century named, the half-centuries named smaller.
const MARKS = [1650, 1700, 1750, 1800, 1850, 1900, 1950, 2000];

// Colour is the year. Now is warm daylight; the past cools through coral and violet to the
// blue of the 1600s, as far hills turn blue. Lightness falls steadily from now to the past,
// so the order holds in grey too. Colour says when; the haze says how far away.
const TIME_STOPS = [[2026, "#fbe9c6"], [2000, "#ffcf82"], [1950, "#ffac6e"], [1900, "#f98f87"], [1850, "#df7fae"], [1800, "#bb7fce"], [1750, "#9482db"], [1700, "#7386d5"], [1650, "#5b87c8"]];
// The sky takes the same turn, very dark, for the year the camera stands in.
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
    return {
      id: person.id,
      person,
      year,
      palette: era?.palette || null,
      fz,
      // Its colour on the time scale: the living are now; an estimate takes its estimated year.
      ink: timeColour(yearOfZ(fz)),
      estimated: !person.living && !year,
      // Birthplace seeds the position; the links and a light charge settle the rest.
      x: Math.cos(angle) * spread,
      y: Math.sin(angle) * spread,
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

export function renderConstellation(selectedId, { familySwitch, hudHelp } = {}) {
  return `<div class="tree-app sky-app" id="sky-app" data-drawer="closed">
    <div class="sky-stage" id="sky-stage" aria-hidden="true"></div>
    <div class="sky-marks" id="sky-marks" aria-hidden="true"></div>
    <div class="tree-hud tree-hud-top">
      <div class="hud-card hud-title">
        <h1>Deep time</h1>
        <p class="hud-count" id="sky-era">Every generation at once</p>
        ${hudHelp ? hudHelp("Each light is a person in the file, set at the year they were born, so ten generations recede into the dark. Colour is the year: warm gold is now, cooling through coral and violet to blue in the 1600s, and the rings around the sky mark every ten years, named each fifty. The gauge on the left shows the year you are in, which way you face, and the years in view; press it to fly to a year. Fly closer and a light opens: someone with a clip shows them waving, a still from it; others show a picture of their time and place, not of them. Press ▶ on a light to play their ten-second clip: made by AI from a family photo where the family gave one, and otherwise imagined from the record, in the dress and accent of their time and place. The living share the near plane and keep their given names only. Drag to turn, scroll or pinch to fly towards the pointer and through the years, choose anyone to light their line to Elodie, or press Walk back for a tour that plays each clip.") : ""}
      </div>
      ${familySwitch ? familySwitch(selectedId) : ""}
      <div class="hud-card segmented hud-modes" role="group" aria-label="Move through time">
        <button type="button" class="mode-btn" id="sky-now">Now</button>
        <button type="button" class="mode-btn" id="sky-walk">Walk back</button>
        <button type="button" class="mode-btn" id="sky-all">All</button>
      </div>
    </div>
    <div class="sky-ports" id="sky-ports" aria-hidden="true"></div>
    <div class="sky-gauge" id="sky-gauge" role="group" aria-label="Where you are in time">
      <div class="sky-gauge-bar" id="sky-gauge-bar" style="--scale:${timeGradient()}">
        <i class="sky-gauge-view" id="sky-gauge-view"></i>
        <svg class="sky-gauge-people" id="sky-gauge-people" viewBox="0 0 10 1000" preserveAspectRatio="none" aria-hidden="true"></svg>
        <span class="sky-gauge-you" id="sky-gauge-you" aria-hidden="true"><i class="sky-gauge-arrow"></i><b>Now</b></span>
      </div>
      <ol class="sky-gauge-ticks">${[NOW, 2000, 1900, 1800, 1700].map((year) => `<li style="top:${(((NOW - year) / (NOW - FIRST)) * 100).toFixed(1)}%"><button type="button" data-year="${year}" aria-label="Fly to ${year === NOW ? "now" : `the ${year}s`}">${year === NOW ? "Now" : year}</button></li>`).join("")}</ol>
      <p class="visually-hidden" id="sky-gauge-live" aria-live="polite"></p>
    </div>
    <div class="sky-screen" id="sky-screen" hidden></div>
    <p class="sky-hint" id="sky-hint">Each light is someone in the file, set at the year they were born. Colour is the year: gold is now, cooling to violet and blue in the 1700s. Fly in and they open; press <b>▶</b> on one to play their clip. Or press <b>Walk back</b> for a tour.</p>
    <div class="tree-hud sky-card" id="sky-card" hidden></div>
    <p class="sky-status" id="sky-status" role="status">Opening deep time…</p>
    <details class="sky-list">
      <summary>Everyone, oldest first</summary>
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
  const status = document.querySelector("#sky-status");
  const card = document.querySelector("#sky-card");
  const eraLine = document.querySelector("#sky-era");
  const list = document.querySelector("#sky-people");
  const header = document.querySelector(".site-header");
  app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
  const data = constellationData(archive, content);
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  let graph = null;
  let frame = 0;
  let alive = true;
  let current = "";
  let walking = 0;

  // A plain list as well, for keyboards and screen readers, oldest first.
  const ordered = [...data.nodes].sort((a, b) => (a.person.living ? 1 : 0) - (b.person.living ? 1 : 0) || (a.year ?? 9999) - (b.year ?? 9999));
  list.innerHTML = ordered.map((node) => `<li><a href="#/constellation/${encodeURIComponent(node.id)}">${esc(node.person.displayName)}</a> <span class="fine">${node.person.living ? "living" : esc(node.person.years)}</span></li>`).join("");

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

  // What a window shows, and the words beside it. Pictures are of the time and place only.
  const hash = (text) => [...text].reduce((h, char) => (h * 31 + char.charCodeAt(0)) >>> 0, 7);
  const sceneFor = (node) => {
    const person = node.person;
    if (person.living || node.estimated) return null;
    const life = content.lives?.get(person.id);
    const era = eraForYear(content, node.year);
    const files = [...new Set([...(life?.images || []), ...(era?.images || [])])].filter(creditFor);
    const imagined = life?.imagined?.file && creditFor(life.imagined.file) ? life.imagined : null;
    if (!files.length && !imagined) return null;
    const start = files.length ? hash(person.id) % files.length : 0;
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

  const showCard = (id) => {
    clearInterval(cardReel);
    const person = archive.byId.get(id);
    if (!person) {
      card.hidden = true;
      app.dataset.drawer = "closed";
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
    if (layers.length > 1 && !prefersReducedMotion()) {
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
  // Where the pointer is over the sky: the wheel zooms towards it, and the light there is made ready to play.
  let pointer = null;
  app.addEventListener("pointermove", (event) => {
    const box = stage.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  }, { passive: true });
  app.addEventListener("pointerleave", () => { pointer = null; });
  app.addEventListener("pointerdown", wake, { passive: true });
  app.addEventListener("keydown", wake);
  // Scrolling over a film or a light's window still flies through the years, as it does
  // over the open sky: the wheel is passed on to the sky, at the same point.
  const passWheel = (event) => {
    const canvas = graph?.renderer?.().domElement;
    if (!canvas) return;
    event.preventDefault();
    canvas.dispatchEvent(new WheelEvent("wheel", event));
  };
  screen.addEventListener("wheel", passWheel, { passive: false });
  const freeArea = () => {
    const box = app.getBoundingClientRect();
    const top = (app.querySelector(".tree-hud-top")?.getBoundingClientRect().bottom ?? box.top) - box.top + 10;
    const right = box.width - 12;
    const bottom = box.height - 12;
    if (card.hidden) return { left: 12, top, right, bottom };
    // Beside the card or above it, whichever holds the bigger circle.
    const rect = card.getBoundingClientRect();
    const beside = { left: 12, top, right: Math.min(right, rect.left - box.left - 16), bottom };
    const above = { left: 12, top, right, bottom: Math.min(bottom, rect.top - box.top - 10) };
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
    if (!animate || prefersReducedMotion() || !disc?.animate) {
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
      // The tour closes its own films.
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
    if (placed && disc?.animate && !prefersReducedMotion()) {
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
    if (autoplay && !prefersReducedMotion()) {
      if (tap) film.play({ tap: true });
      else film.ready.then(() => film && filmId === id && film.play());
    }
    return film;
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
    graph.linkColor(graph.linkColor()).linkWidth(graph.linkWidth()).linkDirectionalParticles(graph.linkDirectionalParticles()).nodeColor(graph.nodeColor());
    if (node && fly) graph.cameraPosition({ x: node.x + 70, y: node.y + 30, z: node.fz + 150 }, node, prefersReducedMotion() ? 0 : 1600);
  };

  const view = {
    accepts: (next) => next.name === "constellation",
    show: (next) => focus(next.arg || ""),
    resize: () => {
      app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
      if (graph) graph.width(stage.clientWidth).height(stage.clientHeight);
      placeScreen();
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
  const onKey = (event) => {
    if (event.key !== "Escape") return;
    // Esc ends the tour whether a film is showing or the camera is between stops.
    if (walking) stopWalk();
    if (film) closeScreen();
  };
  document.addEventListener("keydown", onKey);
  onLeave(stop);

  if (!webglAvailable()) {
    status.innerHTML = `This browser cannot draw 3D here. The same people are in <a href="#/fan">the fan</a> and <a href="#/lifelines">the lifelines</a>, and in the list below.`;
    return;
  }

  // Century markers and the era readout follow the camera.
  marks.innerHTML = MARKS.map((year) => `<span class="sky-mark${year % 100 ? " is-minor" : ""}" data-year="${year}" style="--tone:${timeColour(year)}">${year}</span>`).join("") + `<span class="sky-mark sky-mark-now" data-year="${NOW}" style="--tone:${timeColour(NOW)}">Now</span>`;
  const markEls = [...marks.querySelectorAll(".sky-mark")];
  // Names float beside the people on the lit line, and beside Elodie.
  const names = document.createElement("div");
  names.className = "sky-names";
  marks.after(names);
  let namedFor = null;
  const nameEls = new Map();
  const syncNames = () => {
    const wanted = new Set([archive.rootId, ...litNodes]);
    const key = [...wanted].join("|");
    if (key === namedFor) return;
    namedFor = key;
    names.innerHTML = "";
    nameEls.clear();
    for (const id of wanted) {
      const node = byId.get(id);
      if (!node) continue;
      const el = document.createElement("span");
      el.className = `sky-name${id === current ? " is-current" : ""}`;
      el.textContent = node.person.living ? node.person.displayName : `${node.person.displayName} ${node.year || ""}`.trim();
      names.append(el);
      nameEls.set(id, el);
    }
  };
  // Windows: the nearer a person, the wider their light opens, to a point.
  // Someone with a clip shows a still of them waving, from the clip, inside the light, never
  // bigger than it; ▶ on the light plays the clip. Choosing the light (a click on it) lights
  // their line and opens their card, as before.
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
    const film = filmFor(node.id);
    const el = document.createElement("div");
    el.className = `sky-port${person.living ? " is-living" : ""}${node.id === archive.rootId ? " is-root" : ""}${node.estimated ? " is-estimated" : ""}${poster ? " has-poster" : ""}${film ? " has-film" : ""}`;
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
    const filmLine = film ? (clip ? clipLabels(clip, person.sex).badge : "Ten-second film") : "";
    el.innerHTML = `<a class="sky-port-disc" href="${href}" tabindex="-1" style="--delay:${-(hash(node.id) % 17)}s">${picture}<i class="sky-grain"></i><i class="sky-gloss"></i></a>`
      + (film ? `<button type="button" class="sky-port-play" tabindex="-1" aria-label="${esc(`Play ${person.displayName}'s ${clip ? "clip" : "film"}`)}" title="${esc(`Play ${clip ? "the clip" : "the film"}`)}"><span aria-hidden="true"></span></button>` : "")
      + `<a class="sky-port-tag" href="${href}" tabindex="-1"><b>${esc(person.displayName)}</b><span>${esc(second)}</span>${kin ? `<span class="sky-port-kin">${esc(kin)}</span>` : ""}${detail ? `<span class="sky-port-detail">${esc(detail)}</span>` : ""}${filmLine ? `<span class="sky-port-film">▶ ${esc(filmLine)}</span>` : ""}</a>`;
    const disc = el.querySelector(".sky-port-disc");
    if (poster) disc.title = `${person.displayName}: a still from ${clip.kind === "photo" ? "a clip made from a family photo, by AI" : "an imagined clip, by AI, not a likeness"}`;
    else if (file) disc.title = scene.imagined ? "Imagined, not a likeness" : `${creditFor(file)?.caption || creditFor(file)?.title || ""}: a scene of their time, not a picture of them. ${creditText(file)}`;
    if (filmId === node.id) el.classList.add("is-playing");
    ports.append(el);
    return el;
  };
  let dir = null;
  const syncPorts = (camera) => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const phone = w <= 600;
    dir ||= new camera.position.constructor();
    camera.getWorldDirection(dir);
    const focal = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const found = [];
    // A light keeps growing as you near it, ever more slowly, up to its cap: no sudden stop
    // that makes near and far lights look the same size.
    const cap = (phone ? 0.72 : 1) * 64;
    const capChosen = (phone ? 0.72 : 1) * 110;
    for (const node of data.nodes) {
      const x = node.x ?? 0;
      const y = node.y ?? 0;
      const z = node.z ?? node.fz;
      const depth = (x - camera.position.x) * dir.x + (y - camera.position.y) * dir.y + (z - camera.position.z) * dir.z;
      if (depth < 6) continue;
      const chosen = node.id === current;
      const raw = (PORT_R * focal) / depth;
      const r = chosen ? Math.max(capChosen * Math.tanh((raw * 1.2) / capChosen), 44) : cap * Math.tanh(raw / cap);
      if (r < 12) continue;
      const point = graph.graph2ScreenCoords(x, y, z);
      if (!Number.isFinite(point.x) || point.x < -r || point.y < -r || point.x > w + r || point.y > h + r) continue;
      found.push({ node, r, raw, x: point.x, y: point.y, depth, chosen });
    }
    // A film playing goes back into its light once that light has left the view.
    if (film && filmId && !walking) {
      if (found.some((item) => item.node.id === filmId)) filmSeen = true;
      else if (filmSeen) closeScreen();
    }
    // The chosen person first, then their line to Elodie, then the nearest.
    const rank = (item) => (item.chosen ? 2 : litNodes.has(item.node.id) ? 1 : 0);
    found.sort((a, b) => rank(b) - rank(a) || b.r - a.r);
    const shown = [];
    for (const item of found) {
      if (shown.length >= (phone ? 5 : 9)) break;
      if (shown.some((other) => Math.hypot(other.x - item.x, other.y - item.y) < (other.r + item.r) * 1.02)) continue;
      shown.push(item);
    }
    // Labels only where they fit: none may cover another label or another window.
    const boxes = shown.map((item) => ({ x1: item.x - item.r, x2: item.x + item.r, y1: item.y - item.r, y2: item.y + item.r }));
    const overlaps = (box) => boxes.some((other) => box.x1 < other.x2 && box.x2 > other.x1 && box.y1 < other.y2 && box.y2 > other.y1);
    let tags = 0;
    for (const item of shown) {
      item.left = item.x > w * 0.62;
      item.tagged = false;
      const wanted = item.chosen || (current ? litNodes.has(item.node.id) : true);
      if (!wanted || item.r < (phone ? 20 : 26) || (!item.chosen && tags >= (phone ? 2 : 5))) continue;
      const width = phone ? 150 : item.chosen ? 260 : 220;
      const box = item.left
        ? { x1: item.x - item.r - 10 - width, x2: item.x - item.r - 6, y1: item.y - 34, y2: item.y + 34 }
        : { x1: item.x + item.r + 6, x2: item.x + item.r + 10 + width, y1: item.y - 34, y2: item.y + 34 };
      if (!item.chosen && overlaps(box)) continue;
      boxes.push(box);
      item.tagged = true;
      if (!item.chosen) tags += 1;
    }
    const keep = new Set(shown.map((item) => item.node.id));
    for (const [id, el] of portEls) {
      if (keep.has(id)) continue;
      el.hidden = true;
      if (portEls.size > 40 && id !== filmId) {
        el.remove();
        portEls.delete(id);
      }
    }
    const ready = readyLight(shown, w, h);
    // Haze, as the sky's: a light further off is paler and greyer, so near and far read apart.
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
      const fade = Math.min(1, (item.r - 12) / 10);
      const dim = current && !item.chosen && !litNodes.has(item.node.id) ? 0.45 : 1;
      el.style.opacity = item.chosen ? "1" : (fade * dim * (1 - haze * 0.45)).toFixed(2);
      el.style.zIndex = String(Math.max(1, Math.round(2000 - item.depth)) + (item.chosen ? 3000 : item.tagged ? 2500 : 0));
      el.classList.toggle("is-tagged", item.tagged);
      el.classList.toggle("is-current", item.chosen);
      el.classList.toggle("is-left", item.left);
      // The play button shows once the light is big enough to press.
      el.classList.toggle("is-small", item.r < (phone ? 15 : 17));
      el.classList.toggle("is-big", item.r >= 40);
      el.classList.toggle("is-ready", item.node.id === ready);
    }
    return boxes;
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

  // The frame of time in the sky: a ring round everyone at every ten years, in that year's
  // colour (brighter each fifty, brightest each hundred), rails along the years that run
  // together into the distance, a sparse dust to show you moving, and a haze that takes the
  // far lights back into the sky. The 3D library keeps three.js to itself, so its kinds of
  // object are borrowed from the lines and lights it has already made.
  let fog = null;
  let scaffold = null;
  let scaffoldTries = 0;
  let ringAt = { x: 0, y: 0, r: 170 };
  const buildScaffold = () => {
    const placed = data.nodes.filter((node) => Number.isFinite(node.x) && Number.isFinite(node.y));
    const lineObj = data.links.map((link) => link.__lineObj).find((obj) => obj?.isLine && obj.geometry?.attributes?.position);
    const nodeObj = data.nodes.map((node) => node.__threeObj).find((obj) => obj?.material?.color);
    // The library makes its objects over its first frames: wait for them, for a few seconds at most.
    if (placed.length < data.nodes.length * 0.9 || !lineObj || !nodeObj) {
      scaffoldTries += 1;
      return scaffoldTries > 300 ? { failed: true } : null;
    }
    const Line = lineObj.constructor;
    const Geometry = lineObj.geometry.constructor;
    const Attribute = lineObj.geometry.attributes.position.constructor;
    const LineMaterial = lineObj.material.constructor;
    const Color = nodeObj.material.color.constructor;
    const scene = graph.scene();
    const objects = [];
    // Where the rings go: round the middle of everyone, wide enough for nearly all of them.
    const cx = placed.reduce((sum, node) => sum + node.x, 0) / placed.length;
    const cy = placed.reduce((sum, node) => sum + node.y, 0) / placed.length;
    const reach = placed.map((node) => Math.hypot(node.x - cx, node.y - cy)).sort((a, b) => a - b);
    const R = Math.max(120, Math.min(320, reach[Math.floor(reach.length * 0.92)] + 16));
    ringAt = { x: cx, y: cy, r: R };
    const linear = (hex) => {
      const colour = new Color();
      colour.setStyle(hex);
      return [colour.r, colour.g, colour.b];
    };
    const add = (points, { colour = null, colours = null, opacity, segments = false }) => {
      const geometry = new Geometry();
      geometry.setAttribute("position", new Attribute(new Float32Array(points), 3));
      if (colours) geometry.setAttribute("color", new Attribute(new Float32Array(colours), 3));
      const material = new LineMaterial(colours ? { vertexColors: true, transparent: true, opacity, depthWrite: false } : { color: colour, transparent: true, opacity, depthWrite: false });
      const line = new Line(geometry, material);
      // Pairs of points, not one line through them all.
      if (segments) line.isLineSegments = true;
      line.raycast = () => {};
      scene.add(line);
      objects.push(line);
    };
    const SEG = 96;
    const ring = (year, opacity) => {
      const z = zOf(year);
      const points = [];
      for (let i = 0; i <= SEG; i += 1) {
        const a = (i / SEG) * Math.PI * 2;
        points.push(cx + Math.cos(a) * R, cy + Math.sin(a) * R, z);
      }
      add(points, { colour: timeColour(year), opacity });
    };
    for (let year = FIRST; year < NOW; year += 10) ring(year, year % 100 === 0 ? 0.55 : year % 50 === 0 ? 0.3 : 0.1);
    ring(NOW, 0.6);
    // Rails: eight lines along the years, coloured as they go.
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const points = [];
      const colours = [];
      for (let year = FIRST; year <= NOW; year += 5) {
        points.push(cx + Math.cos(a) * R, cy + Math.sin(a) * R, zOf(Math.min(year, NOW)));
        colours.push(...linear(timeColour(year)));
      }
      add(points, { colours, opacity: 0.22 });
    }
    // Dust: short strokes along the years, a year long, in the colour of where they hang.
    let seed = 20261211;
    const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const points = [];
    const colours = [];
    const near = zOf(NOW) + 60;
    const far = zOf(FIRST) - 40;
    for (let i = 0; i < 520; i += 1) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * R * 1.5;
      const z = far + random() * (near - far);
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      points.push(x, y, z, x, y, z - Z_PER_YEAR);
      const c = linear(timeColour(yearOfZ(z)));
      colours.push(...c, ...c);
    }
    add(points, { colours, opacity: 0.5, segments: true });
    // The haze: a plain object in the shape three.js reads for fog.
    fog = { isFog: true, name: "", color: new Color(), near: 400, far: 1400, clone() { return this; }, toJSON() { return { type: "Fog" }; } };
    scene.fog = fog;
    return { objects };
  };

  // The time gauge: the scale of colours from now down to the 1600s, a tick for each person
  // born, the year you are in, which way you face, and the stretch of years in view.
  const gauge = document.querySelector("#sky-gauge");
  const gaugeBar = document.querySelector("#sky-gauge-bar");
  const gaugeView = document.querySelector("#sky-gauge-view");
  const gaugeYou = document.querySelector("#sky-gauge-you");
  const gaugeYear = gaugeYou.querySelector("b");
  const gaugeLive = document.querySelector("#sky-gauge-live");
  const share = (year) => Math.max(0, Math.min(1, (NOW - year) / (NOW - FIRST)));
  document.querySelector("#sky-gauge-people").innerHTML = data.nodes
    .filter((node) => !node.person.living)
    .map((node) => `<rect x="0" width="10" y="${(share(yearOfZ(node.fz)) * 1000 - 2).toFixed(0)}" height="4" fill="${node.ink}" opacity="${node.estimated ? 0.35 : 0.9}"/>`)
    .join("");
  // Fly to a year: to where the people born about then are, looking back into it.
  const flyToYear = (year) => {
    if (!graph) return;
    stopWalk();
    const announce = year >= NOW - 5 ? "Now" : `The ${Math.round(year)}s`;
    gaugeLive.textContent = announce;
    if (year >= NOW - 5) {
      graph.cameraPosition(...nowView(), prefersReducedMotion() ? 0 : 1400);
      return;
    }
    // Of the people born within a generation of it, the one with the most of the others close
    // by, so the view opens on a family and not on the empty sky between two.
    const near = data.nodes.filter((node) => !node.person.living && Math.abs(yearOfZ(node.fz) - year) < 25 && Number.isFinite(node.x));
    const crowd = (node) => near.filter((other) => Math.hypot(other.x - node.x, other.y - node.y) < 70).length - Math.abs(yearOfZ(node.fz) - year) / 50;
    const centre = near.reduce((best, node) => (!best || crowd(node) > crowd(best) ? node : best), null);
    const x = centre ? centre.x : ringAt.x;
    const y = centre ? centre.y : ringAt.y;
    const z = zOf(year);
    // A tall, narrow screen sees less across: stand further back there, as the opening view does.
    const back = standBack();
    graph.cameraPosition({ x: x + 40 * back, y: y - 50 * back, z: z + 165 * back }, { x, y, z: z - 10 }, prefersReducedMotion() ? 0 : 1500);
  };
  gauge.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-year]");
    if (button) return flyToYear(Number(button.dataset.year));
    if (!event.target.closest("#sky-gauge-bar")) return;
    const box = gaugeBar.getBoundingClientRect();
    flyToYear(NOW - ((event.clientY - box.top) / box.height) * (NOW - FIRST));
  });
  gauge.addEventListener("wheel", passWheel, { passive: false });
  // The gauge starts below the controls, however many rows they take.
  const hudTop = app.querySelector(".tree-hud-top");
  const placeGauge = () => {
    if (!hudTop || !alive) return;
    const top = hudTop.getBoundingClientRect().bottom - app.getBoundingClientRect().top + 14;
    gauge.style.top = `${Math.round(top)}px`;
  };
  const hudWatch = typeof ResizeObserver === "function" ? new ResizeObserver(placeGauge) : null;
  hudWatch?.observe(hudTop);
  onLeave(() => hudWatch?.disconnect());
  placeGauge();
  const LOOK_AHEAD = 150;
  const standBack = () => Math.min(1.8, Math.max(1, 0.8 / (stage.clientWidth / Math.max(1, stage.clientHeight))));
  let lastSky = "";
  let lastYear = null;
  let drift = 0;
  const syncTime = (camera) => {
    const controls = graph.controls?.();
    const target = controls?.target;
    const distance = target ? camera.position.distanceTo(target) : 600;
    if (fog) {
      fog.near = distance * 0.55;
      fog.far = distance * 1.6 + 450;
    }
    // The year you are looking at: a little way ahead of the camera, about a lifetime, where a
    // chosen light or a year flown to sits. The gauge, the era's name and the sky all follow it.
    const camYear = yearOfZ(camera.position.z);
    const here = yearOfZ(camera.position.z + dir.z * LOOK_AHEAD * standBack());
    const year = Math.max(FIRST, Math.min(NOW, here));
    // The sky's colour: that year's, darkened.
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
    gaugeYou.style.setProperty("--you", timeColour(year));
    const label = here >= NOW - 0.5 ? "Now" : String(Math.round(year));
    if (gaugeYear.textContent !== label) gaugeYear.textContent = label;
    if (gauge.dataset.facing !== facing) gauge.dataset.facing = facing;
    // Moving through the years: back or forward, shown on the gauge while it lasts.
    if (lastYear !== null) drift = drift * 0.8 + (here - lastYear) * 0.2;
    lastYear = here;
    const moving = here > NOW + 1 && drift > 0 ? "" : drift < -0.12 ? "back" : drift > 0.12 ? "forward" : "";
    if ((gauge.dataset.moving || "") !== moving) gauge.dataset.moving = moving;
    return year;
  };

  let lastEra = "";
  const tick = () => {
    if (!alive || !graph) return;
    const camera = graph.camera();
    scaffold ||= buildScaffold();
    const taken = syncPorts(camera);
    // Nearest first; a farther year that would land on a nearer one is hidden. The names sit on
    // the rings, low on the left, and give way to the lights and their labels.
    const placed = [];
    let crowded = false;
    const clear = (x, y) => !taken.some((box) => x + 70 > box.x1 - 22 && x - 6 < box.x2 + 22 && y + 24 > box.y1 - 22 && y - 6 < box.y2 + 22);
    const ax = ringAt.x + Math.cos(Math.PI * 1.22) * ringAt.r;
    const ay = ringAt.y + Math.sin(Math.PI * 1.22) * ringAt.r;
    for (let i = markEls.length - 1; i >= 0; i -= 1) {
      const mark = markEls[i];
      const z = zOf(Number(mark.dataset.year));
      const behind = camera.position.z < z + 5;
      const point = graph.graph2ScreenCoords(ax, ay, z);
      // Once one year crowds a nearer one, the farther ones only crowd closer still.
      crowded ||= placed.some((other) => Math.abs(other.x - point.x) < 64 && Math.abs(other.y - point.y) < 26);
      mark.hidden = behind || !Number.isFinite(point.x) || crowded || !clear(point.x, point.y);
      if (!mark.hidden) {
        placed.push(point);
        mark.style.transform = `translate(${point.x.toFixed(0)}px, ${point.y.toFixed(0)}px)`;
      }
    }
    syncNames();
    for (const [id, el] of nameEls) {
      const node = byId.get(id);
      const point = graph.graph2ScreenCoords(node.x ?? 0, node.y ?? 0, node.z ?? node.fz);
      const behind = camera.position.z < (node.z ?? node.fz);
      // A window with its own label says it already.
      const port = portEls.get(id);
      el.hidden = behind || !Number.isFinite(point.x) || Boolean(port && !port.hidden && port.classList.contains("is-tagged"));
      if (!el.hidden) el.style.transform = `translate(${(point.x + 10).toFixed(0)}px, ${(point.y - 8).toFixed(0)}px)`;
    }
    // The era you are in, by the same year the gauge shows.
    const year = syncTime(camera);
    const era = eraForYear(content, Math.max(1673, Math.round(year)));
    if (era && era.id !== lastEra) {
      lastEra = era.id;
      eraLine.textContent = `${era.years} · ${era.title}`;
      app.dataset.palette = era.palette;
    }
    frame = requestAnimationFrame(tick);
  };

  loadLib().then((ForceGraph3D) => {
    if (!alive) return;
    const reduce = prefersReducedMotion();
    graph = new ForceGraph3D(stage, { controlType: "orbit", rendererConfig: { antialias: false, alpha: false, powerPreference: "low-power" } })
      .width(stage.clientWidth)
      .height(stage.clientHeight)
      .backgroundColor(`rgb(${rampAt(SKY_STOPS, NOW).join(",")})`)
      .showNavInfo(false)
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
      .nodeLabel((node) => {
        const kin = kinship.get(node.id) || "";
        const kinText = kin && kinship.relativeToRoot?.has(node.id) ? `${kin} of Elodie` : kin;
        return `<div class="sky-tip"><b>${esc(node.person.displayName)}</b>${node.person.living ? "<br>Living" : `<br>${esc(node.person.years)}`}${kinText ? `<br>${esc(kinText)}` : ""}${node.estimated ? "<br><i>Depth estimated from the generation: no year in the file</i>" : ""}</div>`;
      })
      .linkColor((link) => (link.pedi === "adopted" ? (lit.has(link) ? "#a6f0cf" : "rgba(88,179,140,0.55)") : lit.has(link) ? "#ffe0a3" : "rgba(224,190,140,0.28)"))
      .linkLabel((link) => (link.pedi ? `${link.pedi} parent` : ""))
      .linkWidth((link) => (lit.has(link) ? 1.6 : 0))
      .linkDirectionalParticles((link) => (lit.has(link) && !reduce ? 3 : 0))
      .linkDirectionalParticleSpeed(0.006)
      .linkDirectionalParticleWidth(2.4)
      .linkDirectionalParticleColor((link) => (link.pedi === "adopted" ? "#dcfff0" : "#fff2cc"))
      .d3VelocityDecay(0.35)
      .warmupTicks(140)
      .cooldownTicks(0)
      .onNodeClick((node) => {
        stopWalk();
        history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(node.id)}`);
        focus(node.id);
      })
      .onBackgroundClick(() => {
        stopWalk();
        closeScreen();
        if (!current) return;
        history.replaceState(history.state, "", "#/constellation");
        focus("", { fly: false });
      });
    graph.d3Force("charge").strength(-36);
    // The wheel flies towards the pointer, so you can fly into the light you are looking at.
    const controls = graph.controls?.();
    if (controls && "zoomToCursor" in controls) controls.zoomToCursor = true;
    graph.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    graph.cameraPosition(...nowView(), 0);
    status.hidden = true;
    document.addEventListener("visibilitychange", onVisibility);
    frame = requestAnimationFrame(tick);
    if (selectedId && byId.has(selectedId)) focus(selectedId);
  }).catch((error) => {
    status.textContent = `${error.message} The fan and the lifelines show the same people.`;
  });

  // The opening view, from just past now looking back. A tall, narrow screen sees less across,
  // so the camera stands further back there, enough to keep the recent lights and Elodie in frame.
  function nowView() {
    const aspect = stage.clientWidth / Math.max(1, stage.clientHeight);
    const back = Math.min(2, Math.max(1, 0.8 / aspect));
    return [{ x: 0, y: -60 * back, z: -320 + 620 * back }, { x: 0, y: 0, z: -320 }];
  }

  // A tour: fly from now down Elodie's line, one ancestor an era, pausing on each so their
  // window, label and the line back to Elodie can be read. Press again to stop.
  const walkButton = document.querySelector("#sky-walk");
  const stopWalk = () => {
    walking = 0;
    walkButton.textContent = "Walk back";
    walkButton.setAttribute("aria-pressed", "false");
  };
  const walkBack = async () => {
    if (!graph) return;
    if (walking) return stopWalk();
    const line = data.nodes.filter((node) => rootLine.has(node.id) && !node.person.living && node.year).sort((a, b) => b.year - a.year);
    const steps = [];
    for (const era of content.eras) {
      const inEra = line.find((node) => node.year >= era.from && node.year <= era.to);
      if (inEra) steps.push(inEra);
    }
    if (!steps.length) return;
    if (prefersReducedMotion()) {
      const oldest = steps[steps.length - 1];
      history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(oldest.id)}`);
      focus(oldest.id);
      return;
    }
    const token = (walking = Date.now());
    walkButton.setAttribute("aria-pressed", "true");
    for (const [i, node] of steps.entries()) {
      if (!alive || walking !== token) return;
      walkButton.textContent = `Stop · ${i + 1} of ${steps.length}`;
      history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(node.id)}`);
      await closeScreen();
      if (!alive || walking !== token) return;
      focus(node.id, { fly: false });
      graph.cameraPosition({ x: node.x + 60, y: node.y + 24, z: node.fz + 120 }, node, 1600);
      await new Promise((resolve) => setTimeout(resolve, 1700));
      if (!alive || walking !== token) return;
      // Each stop's light opens into their film; the tour moves on when it ends.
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
  document.querySelector("#sky-now").addEventListener("click", () => {
    stopWalk();
    graph?.cameraPosition(...nowView(), prefersReducedMotion() ? 0 : 1400);
  });
  document.querySelector("#sky-all").addEventListener("click", () => {
    stopWalk();
    graph?.zoomToFit(prefersReducedMotion() ? 0 : 1200, 40);
  });
  walkButton.addEventListener("click", walkBack);
  walkButton.setAttribute("aria-pressed", "false");

  // The first-visit hint goes once the reader starts moving.
  const hint = document.querySelector("#sky-hint");
  if (sessionStorage.getItem("sky-hint") === "seen") hint.hidden = true;
  const dismissHint = () => {
    hint.hidden = true;
    sessionStorage.setItem("sky-hint", "seen");
  };
  stage.addEventListener("pointerdown", dismissHint, { once: true });
  stage.addEventListener("wheel", dismissHint, { once: true, passive: true });
  walkButton.addEventListener("click", dismissHint, { once: true });
}

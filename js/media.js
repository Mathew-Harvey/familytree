/**
 * Pictures and films, shared by every page.
 * Every picture is general history, credited from assets/credits.json.
 * Films are embedded only when play is pressed.
 *
 * Optional fields on a credits.json entry:
 * - focus: a CSS object-position ("50% 20%") so a cropped thumbnail or backdrop keeps the subject.
 * - crop: "left-half" for a stereograph card, so only one of its two photographs is shown.
 * - thumb: false when the picture makes no sense as a small cropped thumbnail (a sheet of frames).
 * - year: the picture's own year, best estimate, where its date field gives none. The films
 *   use it so a picture is only shown beside a moment of its own time.
 */

let credits = null;

export function setCredits(file) {
  credits = file;
}

/** Every credited picture, for the films that choose among them. */
export function creditList() {
  return credits?.images || [];
}

export function creditFor(file) {
  return credits?.images?.find((image) => image.file === file) || null;
}

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
}

/** Width the picture needs before it can fill a screen-wide backdrop without turning to mush. */
const BACKDROP_MIN_WIDTH = 1400;

/** Attributes for an <img> that keep its subject in view when it is cropped. */
export function imageAttrs(meta) {
  if (!meta) return "";
  const parts = [];
  if (meta.focus) parts.push(`style="object-position:${esc(meta.focus)}"`);
  if (meta.crop) parts.push(`data-crop="${esc(meta.crop)}"`);
  return parts.join(" ");
}

/** The first picture in a list that works as a small cropped thumbnail. */
/** src for a picture shown small: the 640-pixel copy, falling back to the full picture if it is missing. */
export function thumbSrc(file) {
  return `src="assets/thumbs/${esc(file)}" data-full="assets/images/${esc(file)}"`;
}

export function thumbFor(files) {
  const list = (files || []).filter(creditFor);
  return list.find((file) => creditFor(file).thumb !== false) || list[0] || null;
}

function creditText(meta) {
  const who = meta.creator && meta.creator !== "Wellcome Collection" ? `${meta.creator}. ` : "";
  const where = meta.source ? `${meta.source}. ` : "";
  return `${who}${where}${meta.license}.`;
}

function creditLine(meta) {
  if (!meta) return "";
  return `<span class="credit-line">${esc(creditText(meta))}</span>`;
}

export function figure(file, alt, caption, { className = "plate", lazy = true } = {}) {
  if (!file) return "";
  const meta = creditFor(file);
  const dims = meta ? `width="${meta.width}" height="${meta.height}"` : "";
  const text = caption || meta?.caption || meta?.title || "";
  return `<figure class="${esc(className)}">
    <img src="assets/images/${esc(file)}" alt="${esc(alt || meta?.caption || meta?.title || "")}" ${dims} ${imageAttrs(meta)} ${lazy ? 'loading="lazy"' : ""} decoding="async">
    <figcaption><span class="caption-text">${esc(text)}</span> ${creditLine(meta)}</figcaption>
  </figure>`;
}

export function gallery(files, { className = "gallery" } = {}) {
  const items = (files || []).filter(creditFor);
  if (!items.length) return "";
  return `<div class="${esc(className)}">${items.map((file) => figure(file, "", "", { className: "plate plate-small" })).join("")}</div>`;
}

/**
 * A slow pan-and-zoom reel of several pictures. JS cycles the layers; CSS does the motion.
 * With backdrop: true, a picture too small or too tall to fill the screen is shown whole, as a plate.
 */
export function reel(files, { id = "", backdrop = false, lazy = false } = {}) {
  const items = (files || []).filter(creditFor);
  if (!items.length) return "";
  const layers = items.map((file, index) => {
    const meta = creditFor(file);
    const plate = backdrop && (meta.width < BACKDROP_MIN_WIDTH || meta.height > meta.width || Boolean(meta.crop));
    // Only the first picture loads with the page; wireReels loads each of the others just before its turn.
    const source = `${index === 0 ? "src" : "data-src"}="assets/images/${esc(file)}"`;
    return `<img class="reel-layer ${index === 0 ? "is-on" : ""} ${plate ? "is-plate" : ""}" ${source} alt="" ${imageAttrs(meta)} data-title="${esc(meta.caption || meta.title)}" data-credit="${esc(creditText(meta))}" ${lazy && index === 0 ? 'loading="lazy"' : ""} decoding="async" aria-hidden="true">`;
  }).join("");
  const first = creditFor(items[0]);
  return `<div class="reel" ${id ? `id="${esc(id)}"` : ""} data-count="${items.length}">
    ${layers}
    <p class="reel-caption" aria-live="off"><span class="reel-title">${esc(first.caption || first.title)}</span> <span class="credit-line">${esc(creditText(first))}</span></p>
  </div>`;
}

/**
 * Cycle each reel's pictures. A reel moves on only while it is on screen and the tab is shown,
 * and loads its next picture a turn ahead, so a page of reels does not fetch every picture at once.
 */
export function wireReels(root = document, { interval = 7000 } = {}) {
  const timers = [];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seen = new WeakSet();
  const watch = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.isIntersecting ? seen.add(entry.target) : seen.delete(entry.target));
  }, { rootMargin: "25% 0px" }) : null;
  const load = (layer) => {
    if (layer?.dataset.src && !layer.getAttribute("src")) layer.src = layer.dataset.src;
  };
  root.querySelectorAll(".reel").forEach((element) => {
    const layers = [...element.querySelectorAll(".reel-layer")];
    if (layers.length < 2 || reduced) return;
    let index = 0;
    const caption = element.querySelector(".reel-caption");
    const shown = () => (watch ? seen.has(element) : true) && !document.hidden && element.dataset.paused !== "true";
    watch?.observe(element);
    const timer = setInterval(() => {
      if (!element.isConnected) return clearInterval(timer);
      if (!shown()) return;
      const next = layers[(index + 1) % layers.length];
      load(next);
      // Not here yet: wait a turn rather than fade to an empty frame.
      if (!next.complete || !next.naturalWidth) return;
      layers[index].classList.remove("is-on");
      index = (index + 1) % layers.length;
      next.classList.add("is-on");
      load(layers[(index + 1) % layers.length]);
      if (caption) caption.innerHTML = `<span class="reel-title">${esc(next.dataset.title)}</span> <span class="credit-line">${esc(next.dataset.credit)}</span>`;
    }, interval);
    timers.push(timer);
    // The second picture comes once the first has had the line to itself.
    const early = setTimeout(() => { if (element.isConnected && shown()) load(layers[1]); }, Math.min(2500, interval / 2));
    timers.push(early);
  });
  return () => {
    timers.forEach((timer) => { clearInterval(timer); clearTimeout(timer); });
    watch?.disconnect();
  };
}

export function filmBlock(film, { className = "film" } = {}) {
  if (!film || !film.id) return "";
  const attr = film.kind === "youtube" ? `data-youtube="${esc(film.id)}"` : `data-archive="${esc(film.id)}"`;
  const poster = film.kind === "youtube" ? `style="background-image:url('https://i.ytimg.com/vi/${esc(film.id)}/hqdefault.jpg')"` : "";
  return `<figure class="${esc(className)}">
    <button type="button" class="film-play" ${attr} ${poster} data-title="${esc(film.title)}" aria-label="Play the film: ${esc(film.title)}">
      <span class="film-play-icon" aria-hidden="true"></span>
      ${film.kind === "youtube" ? "" : `<span class="film-play-text" aria-hidden="true">Internet Archive film</span>`}
    </button>
    <figcaption><span class="film-title">${esc(film.title)}</span> <span class="film-source">${esc(film.source || "")}.</span> ${esc(film.caption || "")}</figcaption>
  </figure>`;
}

export function filmGrid(films, { heading = "" } = {}) {
  const items = (films || []).filter((film) => film && film.id);
  if (!items.length) return "";
  return `<section class="film-grid-wrap">
    ${heading ? `<h3>${esc(heading)}</h3>` : ""}
    <p class="fine">Archive film of the time and the trade. Nothing here shows this family. Each film loads from its archive only when you press play.</p>
    <div class="film-grid">${items.map((film) => filmBlock(film, { className: "film film-card" })).join("")}</div>
  </section>`;
}

/** One click handler for every play button on the site. */
export function wireFilmPlayer(onPlay) {
  document.addEventListener("click", (event) => {
    const button = event.target.closest(".film-play");
    if (!button) return;
    if (onPlay) onPlay();
    const frame = document.createElement("iframe");
    frame.className = "film-frame";
    frame.title = button.dataset.title || "Archive film";
    frame.allowFullscreen = true;
    frame.loading = "lazy";
    if (button.dataset.youtube) {
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(button.dataset.youtube)}?rel=0&autoplay=1`;
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    } else if (button.dataset.archive) {
      frame.src = `https://archive.org/embed/${encodeURIComponent(button.dataset.archive)}`;
      frame.allow = "fullscreen";
    }
    button.replaceWith(frame);
  });
}

/**
 * An on/off switch. The label stays the same; the state is aria-pressed, shown as a track and the word On or Off.
 */
export function switchButton(id, label, on) {
  return `<button type="button" class="switch" id="${esc(id)}" aria-pressed="${on ? "true" : "false"}">
    <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
    <span class="switch-label">${esc(label)}</span>
    <span class="switch-state" aria-hidden="true">${on ? "On" : "Off"}</span>
  </button>`;
}

export function setSwitch(button, on) {
  if (!button) return;
  button.setAttribute("aria-pressed", on ? "true" : "false");
  const state = button.querySelector(".switch-state");
  if (state) state.textContent = on ? "On" : "Off";
}

let headerObserver = null;

/** Keeps --site-header-h on <html> equal to the sticky header's height, so pinned bars sit just under it. */
export function trackHeaderHeight() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const set = () => document.documentElement.style.setProperty("--site-header-h", `${header.offsetHeight}px`);
  set();
  if (!headerObserver && "ResizeObserver" in window) {
    headerObserver = new ResizeObserver(set);
    headerObserver.observe(header);
  }
}

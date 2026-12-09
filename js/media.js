/**
 * Pictures and films, shared by every page.
 * Every picture is general history, credited from assets/credits.json.
 * Films are embedded only when play is pressed.
 */

let credits = null;

export function setCredits(file) {
  credits = file;
}

export function creditFor(file) {
  return credits?.images?.find((image) => image.file === file) || null;
}

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
}

function creditLine(meta) {
  if (!meta) return "";
  const who = meta.creator && meta.creator !== "Wellcome Collection" ? `${meta.creator}. ` : "";
  const where = meta.source ? `${meta.source}. ` : "";
  return `<span class="credit-line">${esc(who)}${esc(where)}${esc(meta.license)}.</span>`;
}

export function figure(file, alt, caption, { className = "plate", lazy = true } = {}) {
  if (!file) return "";
  const meta = creditFor(file);
  const dims = meta ? `width="${meta.width}" height="${meta.height}"` : "";
  const text = caption || meta?.caption || meta?.title || "";
  return `<figure class="${esc(className)}">
    <img src="assets/images/${esc(file)}" alt="${esc(alt || meta?.caption || meta?.title || "")}" ${dims} ${lazy ? 'loading="lazy"' : ""} decoding="async">
    <figcaption>${esc(text)} ${creditLine(meta)}</figcaption>
  </figure>`;
}

export function gallery(files, { className = "gallery" } = {}) {
  const items = (files || []).filter(creditFor);
  if (!items.length) return "";
  return `<div class="${esc(className)}">${items.map((file) => figure(file, "", "", { className: "plate plate-small" })).join("")}</div>`;
}

/** A slow pan-and-zoom reel of several pictures. JS cycles the layers; CSS does the motion. */
export function reel(files, { id = "" } = {}) {
  const items = (files || []).filter(creditFor);
  if (!items.length) return "";
  const layers = items.map((file, index) => {
    const meta = creditFor(file);
    return `<img class="reel-layer ${index === 0 ? "is-on" : ""}" src="assets/images/${esc(file)}" alt="" data-title="${esc(meta.caption || meta.title)}" data-credit="${esc(`${meta.creator && meta.creator !== "Wellcome Collection" ? `${meta.creator}. ` : ""}${meta.source || ""}. ${meta.license}.`)}" loading="lazy" decoding="async" aria-hidden="true">`;
  }).join("");
  const first = creditFor(items[0]);
  return `<div class="reel" ${id ? `id="${esc(id)}"` : ""} data-count="${items.length}">
    ${layers}
    <p class="reel-caption" aria-live="off"><span class="reel-title">${esc(first.caption || first.title)}</span> <span class="credit-line">${esc(first.source || "")}. ${esc(first.license)}.</span></p>
  </div>`;
}

export function wireReels(root = document, { interval = 7000 } = {}) {
  const timers = [];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.querySelectorAll(".reel").forEach((element) => {
    const layers = [...element.querySelectorAll(".reel-layer")];
    if (layers.length < 2 || reduced) return;
    let index = 0;
    const caption = element.querySelector(".reel-caption");
    const timer = setInterval(() => {
      if (!element.isConnected) return clearInterval(timer);
      if (element.dataset.paused === "true") return;
      layers[index].classList.remove("is-on");
      index = (index + 1) % layers.length;
      layers[index].classList.add("is-on");
      if (caption) caption.innerHTML = `<span class="reel-title">${esc(layers[index].dataset.title)}</span> <span class="credit-line">${esc(layers[index].dataset.credit)}</span>`;
    }, interval);
    timers.push(timer);
  });
  return () => timers.forEach(clearInterval);
}

export function filmBlock(film, { className = "film" } = {}) {
  if (!film || !film.id) return "";
  const attr = film.kind === "youtube" ? `data-youtube="${esc(film.id)}"` : `data-archive="${esc(film.id)}"`;
  const poster = film.kind === "youtube" ? `style="background-image:url('https://i.ytimg.com/vi/${esc(film.id)}/hqdefault.jpg')"` : "";
  return `<figure class="${esc(className)}">
    <button type="button" class="film-play" ${attr} ${poster} data-title="${esc(film.title)}">
      <span class="film-play-icon" aria-hidden="true"></span>
      <span class="film-play-text">Play · ${esc(film.title)}</span>
    </button>
    <figcaption><strong>${esc(film.source || "")}.</strong> ${esc(film.caption || "")}</figcaption>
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

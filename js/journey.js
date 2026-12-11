/**
 * The walk back through time.
 * Eras come from data/eras.json. People under each era are split in two: those whose dated facts put them
 * alive in those years, and those who only may have been (no birth or no death recorded). The second list
 * is an inference and is labelled as one. No age is printed past the last recorded year.
 */

import { esc, filmGrid, reel, setSwitch, switchButton, trackHeaderHeight, wireReels } from "./media.js";
import { ASSUMED_LIFE, ancestorDepths, ancestorsBornIn, eraPeople } from "./content.js";
import { ambienceEnabled, disableAmbience, enableAmbience, setScene } from "./ambience.js";

/** The tone each palette develops into; the next section starts from the one above it. */
const TONES = {
  colour: { sep: 0, gray: 0, sat: 1, con: 1, bri: 1 },
  kodachrome: { sep: 0.12, gray: 0, sat: 1.25, con: 1.08, bri: 1 },
  silver: { sep: 0, gray: 1, sat: 1, con: 1.12, bri: 1.02 },
  sepia: { sep: 0.75, gray: 0, sat: 1, con: 1.05, bri: 0.98 },
  engraving: { sep: 0.55, gray: 0.5, sat: 1, con: 1.25, bri: 0.92 },
};

function fromTone(palette) {
  const tone = TONES[palette];
  if (!tone) return "";
  return Object.entries(tone).map(([key, value]) => `--from-${key}:${value}`).join(";");
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function eraHref(id) {
  return `#/journey/${encodeURIComponent(id)}`;
}

/** What the record says about someone in an era, without an age past the last dated fact. */
function recordedDetail(entry, era) {
  const { span, only, fromYear, toYear } = entry;
  if (!span) {
    const kinds = [...new Set(only.facts.filter((fact) => fact.date.year >= era.from && fact.date.year <= era.to).map((fact) => fact.label.toLowerCase()))];
    return `${kinds.join(", ") || "recorded"} ${fromYear === toYear ? fromYear : `${fromYear}–${toYear}`}`;
  }
  const startYear = span.from ?? span.baptised;
  const about = span.from === null ? "about " : "";
  const died = span.to ?? span.buried;
  const diedInEra = died !== null && died >= era.from && died <= era.to;
  const lastInEra = died === null && span.recordedEnd <= era.to;
  if (span.startEstimated === "assumed") {
    if (diedInEra) return `died ${died}`;
    return `recorded ${fromYear === toYear ? fromYear : `${fromYear}–${toYear}`}`;
  }
  const bornInEra = startYear >= era.from;
  const startWord = span.from !== null ? `born ${startYear}` : `baptised ${startYear}`;
  if (bornInEra && diedInEra) return `${startWord}, died ${died}`;
  if (bornInEra && lastInEra && span.recordedEnd > startYear) return `${startWord} · last recorded ${span.recordedEnd}`;
  if (bornInEra) return startWord;
  const ageFrom = fromYear - startYear;
  const ageTo = toYear - startYear;
  // One year in the era is one age, not a range ("aged 74", never "aged 74–74").
  const ages = ageFrom === ageTo ? `${ageFrom}` : `${ageFrom}–${ageTo}`;
  if (diedInEra) return `aged ${about}${ages} · died ${died}`;
  if (lastInEra) return `aged ${about}${ages} · last recorded ${span.recordedEnd}`;
  return `aged ${about}${ages}`;
}

/** Someone who may have been alive: dates only, never an age. */
function possibleDetail(entry) {
  const { span, before } = entry;
  if (before) {
    const died = span.to ?? span.buried;
    return died !== null ? `died ${died}; no birth recorded` : `first recorded ${span.recordedStart}; no birth recorded`;
  }
  const startYear = span.from ?? span.baptised;
  const start = startYear !== null ? `${span.from !== null ? "born" : "baptised"} ${startYear}` : `first recorded ${span.recordedStart}`;
  const last = span.recordedEnd !== startYear ? ` · last recorded ${span.recordedEnd}` : "";
  return `${start}${last}; no death recorded`;
}

function chip(entry, detail, personLink, filmButton) {
  return `<li class="who-chip">${filmButton?.(entry.person.id) || ""}${personLink(entry.person.id)} <span class="fine">${esc(detail)}</span></li>`;
}

function depthLine(archive, era, depths) {
  const groups = ancestorsBornIn(archive, era, depths);
  if (!groups.length) return "";
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  const first = groups[0].gen;
  const last = groups[groups.length - 1].gen;
  const places = groups.map((group) => (2 ** group.gen).toLocaleString("en-GB"));
  const placeList = places.length === 1 ? places[0] : `${places.slice(0, -1).join(", ")} and ${places[places.length - 1]}`;
  const gens = first === last ? `${first} generation${first === 1 ? "" : "s"} back` : `${first} to ${last} generations back`;
  const people = `${total} of Elodie's direct ancestor${total === 1 ? "" : "s"} born in these years`;
  return `<p class="era-depth">${esc(gens)}. A pedigree has ${esc(placeList)} places at ${first === last ? "that depth" : "those depths"}; the file names ${esc(people)}.</p>`;
}

export function renderJourney(archive, content, personLink, filmButton = null) {
  if (!content.eras.length) {
    return `<section class="page-head"><h1>The walk back through time</h1><p>The eras file did not load. The journey needs <code>data/eras.json</code>.</p></section>`;
  }
  const depths = ancestorDepths(archive);
  const count = content.eras.length;
  const sections = content.eras.map((era, index) => {
    const { recorded, possible } = eraPeople(archive, era);
    const recordedList = recorded.length
      ? `<ul class="who-list">${recorded.map((entry) => chip(entry, recordedDetail(entry, era), personLink, filmButton)).join("")}</ul>`
      : `<p class="fine">Nobody in the file has a dated fact in these years.</p>`;
    const possibleList = possible.length ? `<details class="who-possible">
        <summary><span class="badge badge-inference badge-possible">inference</span> Possibly alive: ${possible.length} more</summary>
        <p class="fine">No birth or no death is recorded for these people, so the site assumes a life of up to ${ASSUMED_LIFE} years. They may have been alive in these years. That is an assumption, not a record.</p>
        <ul class="who-list">${possible.map((entry) => chip(entry, possibleDetail(entry), personLink, filmButton)).join("")}</ul>
      </details>` : "";
    const senses = era.senses ? `<dl class="senses">
        <div><dt>Sound</dt><dd>${esc(era.senses.sound)}</dd></div>
        <div><dt>Light</dt><dd>${esc(era.senses.light)}</dd></div>
        <div><dt>News</dt><dd>${esc(era.senses.news)}</dd></div>
      </dl>` : "";
    const events = era.worldEvents?.length ? `<ul class="era-events">${era.worldEvents.map((event) => `<li>${esc(event)}</li>`).join("")}</ul>` : "";
    const previous = content.eras[index - 1];
    const tone = previous ? ` style="${fromTone(previous.palette)}"` : "";
    const backdrop = reel(era.images, { backdrop: true, lazy: index > 0 });
    return `<section class="era era-${esc(era.palette)}${backdrop ? "" : " era-no-picture"}"${tone} id="era-${esc(era.id)}" data-era="${esc(era.id)}" data-palette="${esc(era.palette)}" data-from="${era.from}" data-to="${era.to}" aria-labelledby="era-title-${esc(era.id)}">
      <div class="era-backdrop">${backdrop}</div>
      <div class="era-body">
        <header class="era-head">
          <p class="kicker era-kicker">Stop ${index + 1} of ${count} · ${esc(era.years)}</p>
          <h2 id="era-title-${esc(era.id)}">${esc(era.title)}</h2>
          <p class="era-place">${esc(era.place)}</p>
          <p class="lede">${esc(era.lede)}</p>
          ${depthLine(archive, era, depths)}
        </header>
        <div class="era-columns">
          <div class="era-text">${(era.text || []).map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}</div>
          <aside class="era-side" aria-label="People and senses, ${esc(era.years)}">
            ${senses}
            <h3>Recorded alive in these years</h3>
            ${recordedList}
            ${possibleList}
            ${events ? `<h3>Around them</h3>${events}` : ""}
          </aside>
        </div>
        ${filmGrid(era.films, { heading: "Film of the time" })}
      </div>
    </section>`;
  }).join("");
  const first = content.eras[0];
  const last = content.eras[count - 1];
  const natural = document.body.classList.contains("photos-natural");
  return `<article class="journey">
    <header class="journey-head">
      <p class="journey-year" aria-hidden="true">${esc(first.to)}</p>
      <p class="kicker">From Elodie backwards</p>
      <h1>The walk back through time</h1>
      <p class="lede">Scroll, and the years run backwards: colour fades to film grain, then to sepia, then to the engraved line of the eighteenth century. At every stop, the people in the archive who were alive, what their town was like, and film and pictures of the time. Nothing here is a photograph of this family.</p>
      <div class="chapter-tools">
        <a class="button" id="journey-start" href="${eraHref(first.id)}">Begin at ${esc(first.years)}</a>
        ${switchButton("ambience-toggle", "Ambience", ambienceEnabled())}
        ${switchButton("photo-tone", "Pictures in full colour", natural)}
      </div>
      <p class="fine">Ambience is generated in the browser from noise and tone: sea, wind, a town, an engine, a bell. It is a mood, not a recording of any place or year. With full colour off, each era's pictures are toned to its palette.</p>
      <p class="journey-deep"><a href="#/constellation">See them all at once in Deep time</a></p>
    </header>
    <nav class="era-dial" aria-label="Stops on the walk">
      <div class="dial-compact">
        <button type="button" class="dial-step" data-step="-1" aria-label="Previous stop"><span aria-hidden="true">‹</span></button>
        <p class="dial-now"><span class="dial-count">Stop 1 of ${count}</span> <span class="dial-now-title">${esc(first.title)}</span></p>
        <button type="button" class="dial-step" data-step="1" aria-label="Next stop"><span aria-hidden="true">›</span></button>
      </div>
      <p class="dial-year" aria-hidden="true">${esc(first.to)}</p>
      <div class="dial-scroll">
        <ol>${content.eras.map((era, index) => `<li><a href="${eraHref(era.id)}" data-era-link="${esc(era.id)}"><span class="dial-years">${esc(era.years)}</span><span class="dial-title">${esc(era.title)}</span><span class="visually-hidden">, stop ${index + 1} of ${count}</span></a></li>`).join("")}</ol>
      </div>
    </nav>
    ${sections}
    <section class="journey-end">
      <p class="journey-year" aria-hidden="true">${esc(last.from)}</p>
      <p class="kicker">The end of the record</p>
      <h2>Before ${esc(last.from)}, nobody is named</h2>
      <p>The parish registers of Whitstable, Seasalter, Blean and Harbledown go back further. They have not yet been read for this archive. When they are, the walk gets longer.</p>
      <p class="journey-doors">
        <a class="button" href="#/constellation">See every generation at once</a>
        <a class="button button-quiet" href="#/lifelines">Every life on one chart</a>
        <a class="button button-quiet" href="#/trades">The trades</a>
        <a class="button button-quiet" href="#/tree">The tree</a>
      </p>
      <p class="journey-deep"><a href="#/constellation">See them all at once in Deep time</a></p>
    </section>
  </article>`;
}

let cleanup = null;

export function unwireJourney() {
  if (cleanup) cleanup();
  cleanup = null;
  delete document.body.dataset.palette;
  document.body.classList.remove("in-journey");
}

export function wireJourney(targetEra) {
  unwireJourney();
  trackHeaderHeight();
  document.body.classList.add("in-journey");
  const sections = [...document.querySelectorAll(".era")];
  const links = [...document.querySelectorAll("[data-era-link]")];
  const dial = document.querySelector(".era-dial");
  const scroller = dial?.querySelector(".dial-scroll");
  const now = dial?.querySelector(".dial-now");
  const yearOut = dial?.querySelector(".dial-year");
  const headYear = document.querySelector(".journey-head .journey-year");
  const stopReels = wireReels(document);
  let ready = false;
  let last = null;

  const fades = () => {
    if (!scroller) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    scroller.classList.toggle("fade-left", scroller.scrollLeft > 4);
    scroller.classList.toggle("fade-right", scroller.scrollLeft < max - 4);
  };

  const centreLink = (link) => {
    if (!scroller || !link) return;
    // Measured against the scroller itself: offsetLeft is relative to the dial, not to the scrolled strip.
    const box = link.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    const left = scroller.scrollLeft + (box.left - frame.left) - (scroller.clientWidth - box.width) / 2;
    scroller.scrollTo({ left: Math.max(0, left), behavior: reducedMotion() ? "auto" : "smooth" });
  };

  const setActive = (section) => {
    const palette = section.dataset.palette;
    document.body.dataset.palette = palette;
    const index = sections.indexOf(section);
    let current = null;
    links.forEach((link) => {
      const on = link.dataset.eraLink === section.dataset.era;
      link.classList.toggle("is-on", on);
      if (on) {
        link.setAttribute("aria-current", "step");
        current = link;
      } else link.removeAttribute("aria-current");
    });
    sections.forEach((item) => item.classList.toggle("is-active", item === section));
    if (now) {
      now.querySelector(".dial-count").textContent = `Stop ${index + 1} of ${sections.length}`;
      now.querySelector(".dial-now-title").textContent = section.querySelector("h2")?.textContent || "";
    }
    dial?.querySelectorAll(".dial-step").forEach((button) => {
      const step = Number(button.dataset.step);
      button.disabled = index + step < 0 || index + step >= sections.length;
    });
    centreLink(current);
    setScene(palette);
  };

  let ticking = false;
  const pick = () => {
    ticking = false;
    const middle = window.innerHeight * 0.55;
    let best = null;
    let covering = false;
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= middle && rect.bottom >= middle) {
        best = section;
        covering = true;
        break;
      }
    }
    if (!best) {
      const first = sections[0]?.getBoundingClientRect();
      best = first && first.top > middle ? sections[0] : sections[sections.length - 1];
    }
    if (!best) return;
    // The year in the dial runs from the newest year of a stop to its oldest as you read down it.
    const rect = best.getBoundingClientRect();
    const progress = covering ? Math.min(1, Math.max(0, (middle - rect.top) / Math.max(1, rect.height))) : (best === sections[0] ? 0 : 1);
    const year = Math.round(Number(best.dataset.to) - progress * (Number(best.dataset.to) - Number(best.dataset.from)));
    if (yearOut) yearOut.textContent = String(year);
    if (best !== last) {
      last = best;
      setActive(best);
    }
    // A click on a person can leave the walk before this frame runs: never pull the address back.
    if (ready && (location.hash === "#/journey" || location.hash.startsWith("#/journey/"))) {
      // Above the first stop the address is the journey itself; past the last it stays on the last.
      const above = !covering && sections[0].getBoundingClientRect().top > middle;
      const wanted = above ? "#/journey" : eraHref(best.dataset.era);
      if (location.hash !== wanted) history.replaceState(history.state, "", wanted);
    }
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(pick);
  };
  const go = (section) => {
    if (!section) return;
    section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    history.replaceState(history.state, "", eraHref(section.dataset.era));
  };

  document.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  scroller?.addEventListener("scroll", fades, { passive: true });
  window.addEventListener("resize", fades);

  document.querySelector("#journey-start")?.addEventListener("click", (event) => {
    event.preventDefault();
    go(sections[0]);
  });
  links.forEach((link) => link.addEventListener("click", (event) => {
    event.preventDefault();
    go(document.querySelector(`#era-${CSS.escape(link.dataset.eraLink)}`));
  }));
  dial?.querySelectorAll(".dial-step").forEach((button) => button.addEventListener("click", () => {
    const index = Math.max(0, sections.indexOf(last));
    go(sections[index + Number(button.dataset.step)]);
  }));

  const ambience = document.querySelector("#ambience-toggle");
  ambience?.addEventListener("click", () => {
    const active = document.querySelector(".era.is-active") || sections[0];
    if (ambienceEnabled()) disableAmbience();
    else if (!enableAmbience(active?.dataset.palette)) {
      ambience.disabled = true;
      ambience.querySelector(".switch-label").textContent = "No audio in this browser";
    }
    setSwitch(ambience, ambienceEnabled());
    sessionStorage.setItem("ambience", ambienceEnabled() ? "on" : "off");
  });
  const tone = document.querySelector("#photo-tone");
  tone?.addEventListener("click", () => {
    const natural = document.body.classList.toggle("photos-natural");
    localStorage.setItem("photos-natural", natural ? "1" : "0");
    setSwitch(tone, natural);
  });

  cleanup = () => {
    document.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    window.removeEventListener("resize", fades);
    stopReels();
  };

  if (headYear) headYear.textContent = sections[0]?.dataset.to || headYear.textContent;
  pick();
  fades();
  const target = targetEra && document.querySelector(`#era-${CSS.escape(targetEra)}`);
  requestAnimationFrame(() => {
    if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
    ready = true;
    pick();
  });
}

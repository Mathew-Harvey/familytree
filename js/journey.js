/**
 * The walk back through time.
 * Eras come from data/eras.json. People under each era are only those whose recorded dates overlap it.
 */

import { esc, filmGrid, reel, wireReels } from "./media.js";
import { peopleInEra } from "./content.js";
import { ambienceEnabled, disableAmbience, enableAmbience, setScene } from "./ambience.js";

function personChip(entry, personLink) {
  const { person, span, ageAtStart, ageAtEnd } = entry;
  let ages = "";
  if (ageAtStart !== null && ageAtEnd !== null) {
    ages = ageAtStart === ageAtEnd ? `aged ${ageAtStart}` : ageAtStart === 0 ? `born; to ${ageAtEnd}` : `aged ${ageAtStart} to ${ageAtEnd}`;
  }
  const open = span.open ? " · death not recorded" : "";
  return `<li class="who-chip">${personLink(person.id)} <span class="fine">${esc(ages)}${esc(open)}</span></li>`;
}

export function renderJourney(archive, content, personLink) {
  if (!content.eras.length) {
    return `<section class="page-head"><h1>The walk back through time</h1><p>The eras file did not load. The journey needs <code>data/eras.json</code>.</p></section>`;
  }
  const sections = content.eras.map((era, index) => {
    const people = peopleInEra(archive, era);
    const chips = people.length
      ? `<ul class="who-list">${people.map((entry) => personChip(entry, personLink)).join("")}</ul>`
      : `<p class="fine">Nobody in the file has recorded dates in these years.</p>`;
    const senses = era.senses ? `<dl class="senses">
        <div><dt>Sound</dt><dd>${esc(era.senses.sound)}</dd></div>
        <div><dt>Light</dt><dd>${esc(era.senses.light)}</dd></div>
        <div><dt>News</dt><dd>${esc(era.senses.news)}</dd></div>
      </dl>` : "";
    const events = era.worldEvents?.length ? `<ul class="era-events">${era.worldEvents.map((event) => `<li>${esc(event)}</li>`).join("")}</ul>` : "";
    return `<section class="era era-${esc(era.palette)}" id="era-${esc(era.id)}" data-era="${esc(era.id)}" data-palette="${esc(era.palette)}" data-from="${era.from}" data-to="${era.to}" aria-labelledby="era-title-${esc(era.id)}">
      <div class="era-backdrop">${reel(era.images)}</div>
      <div class="era-body">
        <p class="kicker era-kicker">Stop ${index + 1} of ${content.eras.length} · ${esc(era.years)} · ${esc(era.place)}</p>
        <h2 id="era-title-${esc(era.id)}">${esc(era.title)}</h2>
        <p class="lede">${esc(era.lede)}</p>
        <div class="era-columns">
          <div class="era-text">${(era.text || []).map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}</div>
          <aside class="era-side">
            <h3>Alive in these years</h3>
            ${chips}
            ${senses}
            ${events ? `<h3>Around them</h3>${events}` : ""}
          </aside>
        </div>
        ${filmGrid(era.films, { heading: "Film of the time" })}
      </div>
    </section>`;
  }).join("");
  return `<article class="journey">
    <header class="journey-head">
      <p class="kicker">From Elodie backwards</p>
      <h1>The walk back through time</h1>
      <p class="lede">Scroll, and the years run backwards: colour fades to film grain, then to sepia, then to the engraved line of the eighteenth century. At every stop, the people in the archive who were alive, what their town was like, and film and pictures of the time. Nothing here is a photograph of this family.</p>
      <div class="chapter-tools">
        <button type="button" class="button" id="journey-start">Begin at ${esc(content.eras[0].years)}</button>
        <button type="button" class="button button-quiet" id="ambience-toggle" aria-pressed="${ambienceEnabled() ? "true" : "false"}">${ambienceEnabled() ? "Ambience on" : "Ambience off"}</button>
        <button type="button" class="button button-quiet" id="photo-tone">${document.body.classList.contains("photos-natural") ? "Tone the pictures" : "Pictures in full colour"}</button>
      </div>
      <p class="fine">Ambience is generated in the browser from noise and tone: sea, wind, a town, an engine, a bell. It is a mood, not a recording of any place or year.</p>
    </header>
    <nav class="era-dial" aria-label="Eras">
      <ol>${content.eras.map((era) => `<li><a href="#era-${esc(era.id)}" data-era-link="${esc(era.id)}"><span class="dial-years">${esc(era.years)}</span><span class="dial-title">${esc(era.title)}</span></a></li>`).join("")}</ol>
    </nav>
    ${sections}
    <section class="journey-end">
      <p class="kicker">The end of the record</p>
      <h2>Before 1673, nobody is named</h2>
      <p>The parish registers of Whitstable, Seasalter, Blean and Harbledown go back further. They have not yet been read for this archive. When they are, the walk gets longer. <a href="#/lifelines">See every life on one chart</a>, <a href="#/trades">read about the trades</a>, or <a href="#/tree">return to the tree</a>.</p>
    </section>
  </article>`;
}

let observer = null;
let stopReels = null;

export function unwireJourney() {
  if (observer) observer.disconnect();
  observer = null;
  if (stopReels) stopReels();
  stopReels = null;
  delete document.body.dataset.palette;
  document.body.classList.remove("in-journey");
}

export function wireJourney(targetEra) {
  unwireJourney();
  document.body.classList.add("in-journey");
  const sections = [...document.querySelectorAll(".era")];
  const links = [...document.querySelectorAll("[data-era-link]")];
  const setActive = (section) => {
    const palette = section.dataset.palette;
    document.body.dataset.palette = palette;
    links.forEach((link) => link.classList.toggle("is-on", link.dataset.eraLink === section.dataset.era));
    sections.forEach((item) => item.classList.toggle("is-active", item === section));
    setScene(palette);
  };
  // Pick the era whose section covers the middle of the viewport. Robust to fast scrolling.
  let ticking = false;
  let last = null;
  const pick = () => {
    ticking = false;
    const middle = window.innerHeight * 0.55;
    let best = null;
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= middle && rect.bottom >= middle) {
        best = section;
        break;
      }
    }
    if (!best) {
      const first = sections[0]?.getBoundingClientRect();
      if (first && first.top > middle) best = sections[0];
      else best = sections[sections.length - 1];
    }
    if (best && best !== last) {
      last = best;
      setActive(best);
    }
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(pick);
  };
  document.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  observer = { disconnect: () => { document.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); } };
  pick();
  stopReels = wireReels(document);

  document.querySelector("#journey-start")?.addEventListener("click", () => {
    sections[0]?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  const ambience = document.querySelector("#ambience-toggle");
  ambience?.addEventListener("click", () => {
    const active = document.querySelector(".era.is-active") || sections[0];
    if (ambienceEnabled()) {
      disableAmbience();
      ambience.setAttribute("aria-pressed", "false");
      ambience.textContent = "Ambience off";
    } else if (enableAmbience(active?.dataset.palette)) {
      ambience.setAttribute("aria-pressed", "true");
      ambience.textContent = "Ambience on";
    } else {
      ambience.textContent = "No audio in this browser";
    }
    sessionStorage.setItem("ambience", ambienceEnabled() ? "on" : "off");
  });
  const tone = document.querySelector("#photo-tone");
  tone?.addEventListener("click", () => {
    document.body.classList.toggle("photos-natural");
    const natural = document.body.classList.contains("photos-natural");
    localStorage.setItem("photos-natural", natural ? "1" : "0");
    tone.textContent = natural ? "Tone the pictures" : "Pictures in full colour";
  });
  links.forEach((link) => link.addEventListener("click", (event) => {
    event.preventDefault();
    document.querySelector(`#era-${link.dataset.eraLink}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  if (targetEra) {
    requestAnimationFrame(() => document.querySelector(`#era-${targetEra}`)?.scrollIntoView({ block: "start", behavior: "instant" }));
  }
}

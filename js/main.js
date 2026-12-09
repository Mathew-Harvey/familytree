import { attachNarratives, buildArchive, generationLabel, geography } from "./gedcom.js";
import { CHAPTERS, chapterById } from "./worlds.js";
import { NODE_H, fitTree, monogram, mountTree, nodeDetail, shortPlace, visibleIds } from "./tree.js";
import { buildKinship } from "./kinship.js";
import { DEPTH_LABELS, REGIONS, ancestorDepth, birthFact, birthPlaceOf, depthOf, fanHasAdoption, mountFan, regionOf, sectorPath } from "./fan.js";
import { mountMap } from "./map.js";
import { eraForYear, loadContent, lifespan, tradesFor } from "./content.js";
import { esc, figure, filmBlock, reel, setCredits, wireFilmPlayer, wireReels } from "./media.js";
import { renderJourney, unwireJourney, wireJourney } from "./journey.js";
import { renderTrade, renderTrades } from "./trades.js";
import { renderLifelines } from "./lifelines.js";
import { lifeHtml } from "./lifeandtimes.js";
import { pauseAmbience, resumeAmbience } from "./ambience.js";
import { createPanZoom, prefersReducedMotion } from "./panzoom.js";
import { captureFan, glowCards, tweenFan, withTransition } from "./motion.js";
import { renderConstellation, wireConstellation } from "./constellation.js";

const main = document.querySelector("#content");
const navToggle = document.querySelector("#nav-toggle");
const siteNav = document.querySelector("#site-nav");

let archive = null;
let kinship = new Map();
let credits = null;
let content = { eras: [], trades: [], lives: new Map(), erasById: new Map(), tradesById: new Map() };
let stopReels = null;
/** The canvas view on screen (tree or fan), when it can answer a route in place. */
let activeView = null;
let questionsMd = "";
let shore = null;
let shoreOn = false;

const WORLD_EVENTS = [
  { sort: 18370701, year: "1837", title: "Civil registration begins in England and Wales", text: "1 July 1837. Births, marriages, and deaths start to be indexed by quarter. Many dates in this archive are those index entries. The index is not a parish register.", chapter: "blean" },
  { sort: 18710402, year: "1871", title: "Census of England and Wales", text: "Taken on 2 April 1871. A Whitstable household in this archive is listed in it. The census is a national count, not a family diary.", chapter: "whitstable" },
  { sort: 19060210, year: "1906", title: "HMS Dreadnought is launched", text: "The ship that reset the naval race. World history in the year a birth in this archive is also recorded. They are not the same event." },
  { sort: 19140728, year: "1914", title: "The First World War begins", text: "Britain entered the war in August 1914. World history, not a service record." },
  { sort: 19181111, year: "1918", title: "The Armistice", text: "11 November 1918. The influenza pandemic was moving through the same years." },
  { sort: 19260504, year: "1926", title: "The General Strike in Britain", text: "May 1926. A national event, not a family one." },
  { sort: 19310101, year: "1931", title: "Last passenger train to Whitstable", text: "Passenger services on the Canterbury and Whitstable Railway ended on 1 January 1931.", chapter: "whitstable" },
  { sort: 19361102, year: "1936", title: "The BBC opens a regular television service", text: "2 November 1936. A birth in this archive is also dated 1936. The two facts share a year and nothing else.", chapter: null },
  { sort: 19390903, year: "1939", title: "The Second World War begins", text: "Britain declared war on 3 September 1939." },
  { sort: 19420215, year: "1942", title: "Singapore falls", text: "15 February 1942. City history. The unverified family story about Singapore does not give a year, and it does not say this.", chapter: "singapore" },
  { sort: 19420504, year: "1942", title: "Exeter is bombed", text: "May 1942, one of the Baedeker raids. Exeter is not a place in the family file.", chapter: "exeter" },
  { sort: 19420601, year: "1942", title: "Canterbury is bombed", text: "The night of 31 May to 1 June 1942. Much of the centre burned. The cathedral stood. City history.", chapter: "canterbury" },
  { sort: 19450508, year: "1945", title: "Victory in Europe", text: "8 May 1945." },
  { sort: 19480705, year: "1948", title: "The National Health Service begins", text: "5 July 1948, in Britain." },
  { sort: 19530201, year: "1953", title: "The North Sea flood", text: "31 January and 1 February 1953. East-coast towns, Whitstable among them, were flooded.", chapter: "whitstable" },
  { sort: 19530602, year: "1953", title: "Coronation of Elizabeth II", text: "2 June 1953." },
  { sort: 19540910, year: "1954", title: "Christchurch runs its last timetabled tram", text: "10 September 1954. A heritage line came back long afterwards.", chapter: "christchurch" },
  { sort: 19600601, year: "1960", title: "Television begins in New Zealand", text: "A national start, not a date from the family file.", chapter: "christchurch" },
  { sort: 19650104, year: "1965", title: "The University of Kent at Canterbury is chartered", text: "4 January 1965. The honorary degree in this archive is dated 1995, thirty years later.", chapter: "canterbury" },
  { sort: 19650809, year: "1965", title: "Singapore becomes an independent republic", text: "9 August 1965. Public history of the city named only in an unverified story.", chapter: "singapore" },
  { sort: 19690720, year: "1969", title: "The first moon landing", text: "20 July 1969. World history." },
  { sort: 19730101, year: "1973", title: "Britain joins the European Communities", text: "1 January 1973." },
  { sort: 20100904, year: "2010", title: "The Darfield earthquake", text: "4 September 2010, Canterbury, New Zealand. A death in this archive is dated 16 August 2010, before this quake.", chapter: "christchurch" },
  { sort: 20110222, year: "2011", title: "The Christchurch earthquake", text: "22 February 2011. Buildings fell, including the cathedral tower. City history.", chapter: "christchurch" },
  { sort: 20200311, year: "2020", title: "Covid-19 is called a pandemic", text: "The World Health Organization’s description, 11 March 2020. World history." },
];

function inline(text) {
  let html = esc(text);
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/https?:\/\/[^\s<]+/g, (url) => {
    const clean = url.replace(/[),.;]+$/, "");
    const trail = url.slice(clean.length);
    return `<a href="${clean}" rel="noopener noreferrer">${clean}</a>${trail}`;
  });
  return html;
}

function renderMd(markdown) {
  const lines = String(markdown || "").split(/\n/);
  let html = "";
  let list = false;
  const close = () => {
    if (list) {
      html += "</ul>";
      list = false;
    }
  };
  for (const line of lines) {
    if (line.startsWith("- ")) {
      if (!list) {
        html += "<ul>";
        list = true;
      }
      html += `<li>${inline(line.slice(2))}</li>`;
    } else if (!line.trim()) {
      close();
    } else if (line.startsWith("# ")) {
      close();
      html += `<h2>${inline(line.slice(2))}</h2>`;
    } else {
      close();
      html += `<p>${inline(line)}</p>`;
    }
  }
  close();
  return html;
}

function p(id) {
  return archive.byId.get(id);
}

function personLink(id) {
  const person = p(id);
  if (!person) return "";
  const extra = person.qualifier ? ` (${person.qualifier})` : "";
  return `<a href="#/person/${encodeURIComponent(id)}">${esc(person.displayName)}${esc(extra)}</a>`;
}

function badge(level) {
  if (!level) return "";
  return `<span class="badge badge-${esc(level)}">${esc(level)}</span>`;
}

function factHtml(fact) {
  const bits = [];
  if (fact.value && fact.tag !== "BIRT" && fact.tag !== "DEAT" && fact.tag !== "BURI") {
    bits.push(`<p class="fact-value">${esc(fact.value)}</p>`);
  }
  if (fact.date?.display) bits.push(`<p class="fact-value">${esc(fact.date.display)}</p>`);
  if (fact.place) bits.push(`<p class="fact-place">${esc(fact.place)}</p>`);
  if (fact.note) bits.push(`<blockquote>${esc(fact.note)}</blockquote>`);
  const sources = (fact.citations || []).map((citation) => {
    const title = citation.title || "Source";
    const url = citation.urls?.[0];
    const titleHtml = url
      ? `<a href="${esc(url)}" rel="noopener noreferrer">${esc(title)}</a>`
      : esc(title);
    const page = citation.page ? `<span class="fine">${esc(citation.page)}</span>` : "";
    const note = citation.note ? `<span class="fine">${esc(citation.note)}</span>` : "";
    const quote = citation.text ? `<blockquote>${esc(citation.text)}</blockquote>` : "";
    return `<p class="source">${titleHtml}${page}${note}</p>${quote}`;
  }).join("");
  return `<article class="fact">
    <header><h3>${esc(fact.label)}</h3>${badge(fact.confidence)}</header>
    ${bits.join("")}
    <p class="because">${esc(fact.because)}</p>
    ${sources}
  </article>`;
}

function relationsHtml(person) {
  const families = new Map();
  for (const parent of person.parents) {
    if (!families.has(parent.familyId)) families.set(parent.familyId, { pedi: parent.pedi, ids: [] });
    families.get(parent.familyId).ids.push(parent.id);
  }
  const parentBlocks = [...families.values()].map((group) => {
    const label = group.pedi === "adopted" ? "Adoptive parents" : group.pedi === "birth" ? "Birth parents" : "Parents";
    return `<p><span class="rel-label">${label}</span> ${group.ids.map(personLink).join(" and ")}</p>`;
  }).join("");
  const spouses = person.spouses.length
    ? `<p><span class="rel-label">Spouse</span> ${person.spouses.map((item) => personLink(item.id)).join(" · ")}</p>`
    : "";
  const children = person.children.length
    ? `<p><span class="rel-label">Children</span> ${person.children.map((child) => {
      const tag = child.pedi ? ` <span class="fine">(${esc(child.pedi)})</span>` : "";
      return personLink(child.id) + tag;
    }).join(" · ")}</p>`
    : "";
  const siblings = person.siblings.length
    ? `<p><span class="rel-label">Siblings</span> ${person.siblings.map((item) => personLink(item.id)).join(" · ")}</p>`
    : "";
  const steps = person.steps.length
    ? `<p><span class="rel-label">Step</span> ${person.steps.map((item) => personLink(item.id)).join(" · ")} <span class="fine">Shown because ${esc(person.displayName)} is recorded as the spouse of a parent, and is not recorded as the parent.</span></p>`
    : "";
  return `<div class="rels">${parentBlocks}${spouses}${children}${siblings}${steps}</div>`;
}

function worldLinks(person) {
  if (person.living) return "";
  const geo = geography(archive);
  const links = [];
  const seenChapters = new Set();
  for (const marker of geo.markers) {
    if (!marker.hits.some((hit) => hit.personId === person.id)) continue;
    const chapter = CHAPTERS.find((item) => item.placeId === marker.id || item.placeIds?.includes(marker.id));
    if (!chapter || seenChapters.has(chapter.id)) continue;
    seenChapters.add(chapter.id);
    const tone = marker.unverified ? "Unverified story" : marker.countryOnly ? "Country only" : "Recorded place";
    links.push(`<a class="text-link" href="#/world/${chapter.id}">${esc(chapter.title)} <span class="fine">${tone}</span></a>`);
  }
  if (!links.length) {
    return `<p class="fine">No place in the file for ${esc(person.displayName)} matches a chapter.</p>`;
  }
  return `<p class="world-links"><span class="rel-label">Their world</span> ${links.join("")}</p>
    <p class="fine">Those chapters are general history of the place. They are not a claim about a house, a job, or a day.</p>`;
}

function isWallace(person) {
  return person && !person.living && person.givn === "Wallace" && person.surn === "Harvey";
}

function isBrian(person) {
  return person && !person.living && person.surn === "Bishop" && person.givn === "Brian";
}

function degreeConflict() {
  return `<aside class="conflict">
    <h2>A conflict to keep visible</h2>
    <p>Family memory, kept beside this archive, recalls a doctorate from Cambridge. The sourced record in the file is different: an honorary M.A. from the University of Kent at Canterbury in 1995, reported by Times Higher Education on 4 August 1995.</p>
    <p>These are not the same thing. Nothing in these files supports a Cambridge doctorate. Both accounts stay. The honorary Kent degree is the one with a source.</p>
  </aside>`;
}

function brianCaveat() {
  return `<aside class="unverified-box">
    <h2>Family stories, not verified</h2>
    <p>The note in the GEDCOM says the air force, the polytechnic, Singapore, the nuclear tests, and the cause of death were told by the family, and that none of them is verified by a record found so far. This page does not add a unit, a base, a test, or a medical detail.</p>
    <p>Separate from that note, the written record quotes a cemetery occupation: Chef Lecturer. That title is not the same thing as a posting, a polytechnic, or a cause of death.</p>
  </aside>`;
}

function personArticle(person, { compact = false } = {}) {
  const aka = person.aka.length && !person.living
    ? `<p class="aka">Also recorded as ${person.aka.map(esc).join("; ")}.</p>`
    : "";
  const status = person.living
    ? `<p class="person-status">Living. Shown by given name only. Dates and surnames are not in the public file, and none are added here.${person.sharedBirthplace ? ` Born in ${esc(person.sharedBirthplace)}, a place the family chose to share.` : ""}</p>`
    : `<p class="person-status">${esc(person.years)}</p>`;
  const caption = person.narrative?.caption
    ? `<p class="caption-line">The written record heads this entry: ${esc(person.narrative.caption)}.</p>`
    : "";
  const facts = person.publicFacts.map(factHtml).join("");
  const notes = person.publicNotes.map((note) => `
    <article class="fact">
      <header><h3>Note in the GEDCOM</h3>${badge(note.level)}</header>
      <blockquote>${esc(note.text)}</blockquote>
      ${note.because ? `<p class="because">${esc(note.because)}</p>` : ""}
    </article>`).join("");
  const narrative = person.narrative?.body
    ? `<section class="narrative"><h2>In the written record</h2>${renderMd(person.narrative.body)}</section>`
    : "";
  const research = [...person.publicFacts.filter((fact) => fact.confidence !== "confirmed"), ...person.publicNotes.filter((note) => note.level && note.level !== "confirmed")];
  const open = research.length
    ? `<section><h2>Still open</h2><ul class="open-list">${research.map((item) => `<li>${badge(item.level || item.confidence)} ${esc(item.label || "Note")} — ${esc(item.because)}</li>`).join("")}</ul></section>`
    : "";
  const extra = isWallace(person) ? degreeConflict() : isBrian(person) ? brianCaveat() : "";
  const more = compact
    ? `<p><a class="button" href="#/person/${encodeURIComponent(person.id)}">Full record</a></p>`
    : `<p class="back-line"><a href="#/tree/${encodeURIComponent(person.id)}">See ${esc(person.displayName)} on the tree</a></p>`;
  return `<article class="person">
    <p class="kicker">${person.id === archive.rootId ? "The record starts here" : "In the archive"}</p>
    <h1>${esc(person.displayName)}</h1>
    ${kinLine(person, "kin-line")}
    ${person.qualifier ? `<p class="fine">${esc(person.qualifier)}</p>` : ""}
    ${status}
    ${aka}
    ${caption}
    ${extra}
    ${relationsHtml(person)}
    ${worldLinks(person)}
    ${facts || notes ? `<section><h2>Facts</h2><div class="facts">${facts}${notes}</div></section>` : ""}
    ${compact ? "" : narrative}
    ${compact ? "" : lifeHtml(person, content, { badge })}
    ${compact ? "" : open}
    ${more}
  </article>`;
}

function recordedNames(chapter) {
  const geo = geography(archive);
  const ids = [chapter.placeId, ...(chapter.placeIds || [])].filter(Boolean);
  const markers = geo.markers.filter((item) => ids.includes(item.id));
  if (!markers.length) {
    if (chapter.kind === "atlas") return `<p class="place-flag">Nobody in this archive is recorded in ${esc(chapter.title)}. This is general history.</p>`;
    return `<p class="place-flag">No current fact in the file points at this chapter.</p>`;
  }
  const hits = markers.flatMap((marker) => marker.hits);
  const names = hits.map((hit) => `${personLink(hit.personId)} <span class="fine">${esc(hit.fact)}${hit.date ? `, ${esc(hit.date)}` : ""} · ${esc(hit.confidence)}</span>`).join("<br>");
  if (markers.every((marker) => marker.unverified)) {
    return `<p class="place-flag place-flag-guess">Named only in an unverified note. ${names}</p>`;
  }
  if (markers.every((marker) => marker.countryOnly)) {
    return `<p class="place-flag">The file gives the country and no town. ${names}</p>`;
  }
  return `<p class="place-flag">Recorded in the file. ${names}</p>`;
}

function chapterHtml(chapter) {
  const sections = chapter.sections.map((section, index) => `
    <section class="chapter-section" id="${chapter.id}-${index}">
      <div class="chapter-copy">
        <p class="kicker">${esc(section.theme)}</p>
        <h2>${esc(section.heading)}</h2>
        ${section.text.split(/\n\n/).map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}
      </div>
      ${figure(section.image, section.alt, section.caption)}
    </section>`).join("");
  return `<article class="chapter" data-tone="${esc(chapter.tone)}">
    <div class="read-progress" hidden><span></span></div>
    <header class="chapter-hero">
      <p class="kicker">General history · ${esc(chapter.years)}</p>
      <h1>${esc(chapter.title)}</h1>
      <p class="lede">${esc(chapter.region)}</p>
      <p>${esc(chapter.intro)}</p>
      ${recordedNames(chapter)}
      <div class="chapter-tools">
        <button type="button" class="button button-quiet" id="photo-tone">${document.body.classList.contains("photos-natural") ? "Tone the photographs" : "Full colour photographs"}</button>
        <button type="button" class="button button-quiet" id="shore-toggle" aria-pressed="${shoreOn ? "true" : "false"}">${shoreOn ? "Shore sound on" : "Shore sound off"}</button>
      </div>
      <p class="fine">Shore sound is a short recording of waves, off until you ask for it. It is not a historical recording of the place. <a href="#/credits">Credits</a>.</p>
    </header>
    ${filmBlock(chapter.film)}
    ${sections}
    ${filmBlock(chapter.film2)}
    <p class="back-line"><a href="#/worlds">All places</a> · <a href="#/map">Map</a></p>
  </article>`;
}

function familyEvents() {
  const events = [];
  for (const person of archive.people) {
    if (person.living) continue;
    for (const fact of person.publicFacts) {
      if (!fact.date?.sort) continue;
      events.push({
        sort: fact.date.sort,
        year: String(fact.date.year),
        title: `${person.displayName} — ${fact.label.toLowerCase()}`,
        text: [fact.date.display, fact.place, fact.value].filter(Boolean).join(" · "),
        confidence: fact.confidence,
        href: `#/person/${encodeURIComponent(person.id)}`,
        kind: "family",
      });
    }
  }
  return events.sort((a, b) => a.sort - b.sort);
}

function undatedDeaths() {
  return archive.people.filter((person) => !person.living && !person.publicFacts.some((fact) => fact.tag === "DEAT" && fact.date));
}

function setNav(name) {
  const map = { world: "worlds", story: "stories", person: "people", home: "home", trade: "trades" };
  const current = map[name] || name;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (siteNav) siteNav.dataset.open = "false";
  if (navToggle) navToggle.setAttribute("aria-expanded", "false");
}

/** The route in the address, or null for a plain in-page anchor such as #content. */
function route() {
  const raw = location.hash || "#/";
  if (!raw.startsWith("#/")) return null;
  const parts = raw.slice(2).split("/").filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });
  return { name: parts[0] || "home", arg: parts[1] || "", rest: parts[2] || "" };
}

/** Clean-up for the page on screen: listeners, timers, maps. Run before the next page. */
const teardown = (window.__teardown ||= []);
function runTeardown() {
  for (const fn of teardown.splice(0)) {
    try {
      fn();
    } catch {
      /* a page that is already gone */
    }
  }
}

const FACT_VERBS = { BIRT: "born", BAPM: "baptised", CHR: "christened", MARR: "married", DEAT: "died", BURI: "buried" };

function dayDistance(m1, d1, m2, d2) {
  const diff = Math.round((Date.UTC(2001, m2 - 1, d2) - Date.UTC(2001, m1 - 1, d1)) / 86400000);
  const wrapped = ((diff % 365) + 365) % 365;
  return wrapped <= 182 ? wrapped : wrapped - 365;
}

function onThisDayHtml() {
  const today = new Date();
  const month = today.getMonth() + 1;
  const day = today.getDate();
  const hits = [];
  const seen = new Set();
  for (const person of archive.people) {
    if (person.living) continue;
    for (const fact of person.publicFacts) {
      const verb = FACT_VERBS[fact.tag];
      const date = fact.date;
      if (!verb || !date?.year || !date.month || !date.day || date.qualifier) continue;
      const key = `${fact.tag}|${date.sort}|${fact.place || ""}`;
      if (fact.tag === "MARR" && seen.has(key)) continue;
      seen.add(key);
      const dist = dayDistance(month, day, Number(date.month), Number(date.day));
      if (Math.abs(dist) <= 3) hits.push({ person, fact, verb, dist, date });
    }
  }
  if (!hits.length) return "";
  hits.sort((a, b) => Math.abs(a.dist) - Math.abs(b.dist) || a.date.year - b.date.year);
  const exact = hits.filter((hit) => hit.dist === 0);
  const list = (exact.length ? exact : hits).slice(0, 8);
  const longDate = today.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const title = exact.length ? `On this day, ${longDate}` : "This week in the family";
  const items = list.map((hit) => {
    const spouse = hit.fact.tag === "MARR" && hit.person.spouses.length === 1 ? p(hit.person.spouses[0].id) : null;
    const who = spouse ? `${hit.person.displayName} and ${spouse.displayName}` : hit.person.displayName;
    const ago = today.getFullYear() - hit.date.year;
    const when = hit.dist === 0 ? "" : ` · ${hit.date.display}`;
    return `<li><a href="#/person/${encodeURIComponent(hit.person.id)}"><span class="today-year">${hit.date.year}</span><span class="today-what">${esc(who)} ${hit.verb}${hit.fact.place ? `, ${esc(shortPlace(hit.fact.place))}` : ""}<span class="today-ago">${ago} years ago${esc(when)}</span></span></a></li>`;
  }).join("");
  return `<section class="today" aria-label="${esc(title)}">
    <div><p class="kicker">${esc(title)}</p><h2>${exact.length ? "Anniversaries" : "Dates within a few days"}</h2><p class="fine">Only dates the file gives in full.</p></div>
    <ul class="today-list">${items}</ul>
  </section>`;
}

function renderHome() {
  const living = archive.people.filter((person) => person.living).length;
  const deceased = archive.people.length - living;
  const sourced = archive.people.reduce((sum, person) => sum + person.publicFacts.filter((fact) => fact.confidence === "confirmed").length, 0);
  const spans = archive.people.map(lifespan).filter(Boolean);
  const earliest = spans.length ? Math.min(...spans.map((span) => span.start)) : null;
  const heroReel = ["whitstable-dredging-1891.jpg", "singapore-c1880-2.jpg", "canterbury-cathedral-1890.jpg", "rijks-james-ii-faversham-1689.jpg", "whitstable-harbour-1999.jpg"];
  const eraStrip = content.eras.map((era) => `<a class="era-stop era-stop-${esc(era.palette)}" href="#/journey/${esc(era.id)}">
      <span class="era-stop-years">${esc(era.years)}</span>
      <span class="era-stop-title">${esc(era.title)}</span>
    </a>`).join("");
  const tradeStrip = content.trades.slice(0, 7).map((trade) => `<a class="chip" href="#/trade/${esc(trade.id)}">${esc(trade.title)}</a>`).join("");
  return `<section class="hero hero-reel">
    <div class="hero-backdrop">${reelHtml(heroReel)}</div>
    <div class="hero-copy">
      <p class="eyebrow">For Elodie</p>
      <h1>Where you come from</h1>
      <p class="lede">A record of your family made only from the archive set aside for you, and around it, as far as pictures and film can take it, the world each of them lived in: the oyster town, the carpenter's yard, the service cookhouse, the garden city. Where a date is missing, it is missing here. Where a story is only a story, it says so.</p>
      <div class="hero-actions">
        <a class="button" href="#/journey">Walk back through time</a>
        <a class="button button-quiet" href="#/tree">Open the tree</a>
        <a class="button button-quiet" href="#/lifelines">Lifelines</a>
      </div>
    </div>
  </section>
  <section class="stat-row" aria-label="What the archive holds">
    <p class="stat"><strong>${archive.people.length}</strong><span>people in the file</span></p>
    <p class="stat"><strong>${deceased}</strong><span>deceased, shown in full</span></p>
    <p class="stat"><strong>${earliest ?? "—"}</strong><span>the earliest year named</span></p>
    <p class="stat"><strong>${sourced}</strong><span>facts marked confirmed</span></p>
  </section>
  ${onThisDayHtml()}
  <section class="era-strip-wrap">
    <p class="kicker">Nine stops, from now to the 1670s</p>
    <div class="era-strip">${eraStrip}</div>
  </section>
  <section class="card-grid">
    <a class="card" href="#/journey"><h2>The walk back</h2><p>Scroll from Elodie's Christchurch to a Kentish parish under William III. Colour fades to sepia to engraving. Every era says who in the family was alive, with film of the time.</p></a>
    <a class="card" href="#/trades"><h2>The trades</h2><p>Mariner, carpenter, builder and undertaker, farmer at Ash, RAF cook, chef lecturer, historian. What a day was like, what it paid, what it risked.</p></a>
    <a class="card" href="#/tree"><h2>The tree</h2><p>Elodie at the foot, close family around her. Cards are tinted by the era of a birth. Choose anyone and their line to Elodie lights up.</p></a>
    <a class="card" href="#/fan"><h2>The fan</h2><p>Every known ancestor in a half-circle, one ring a generation, coloured by era, by birthplace, or by how much the file knows.</p></a>
    <a class="card" href="#/people"><h2>The people</h2><p>Everyone in the file as a wall of cards: kinship to Elodie, trade, era and how much is recorded, with filters by line, era and place.</p></a>
    <a class="card" href="#/lifelines"><h2>Lifelines</h2><p>Every dated life on one chart, 1670 to 2030, coloured by how sure the dates are.</p></a>
    <a class="card" href="#/worlds"><h2>Places</h2><p>Whitstable, Canterbury, Christchurch, Singapore and the villages: photographs, film and the life of each town.</p></a>
    <a class="card" href="#/story/wallace"><h2>Two stories</h2><p>Wallace Harvey, Whitstable's historian, and Brian Bishop, the chef with a family story about Singapore and the bomb.</p></a>
  </section>
  <section class="how">
    <h2>How to read it</h2>
    <ol>
      <li><strong>Confirmed</strong> means the note says confirmed, or the line cites a record and does not call itself a guess.</li>
      <li><strong>Probable</strong> means the note says probable, or the line is in the file without a source of its own.</li>
      <li><strong>Guess</strong> means the note says guess, or the only citation is a user-contributed tree, or the file calls it an unverified family story.</li>
      <li><strong>Inference</strong>, on the "Life and times" of a person and on the trades, is what the time, place and trade let us reasonably assume. It is always labelled, always says why, and is never shown as a fact.</li>
    </ol>
    <p class="fine">Living people stay as the file has them: a given name, and the word Living. Replacing <code>data/tree-public.ged</code> redraws the site. The trades in the file so far: ${tradeStrip}</p>
  </section>`;
}

function reelHtml(files) {
  return reel(files);
}

function generationName(gen) {
  if (gen === null || gen === undefined || Number.isNaN(gen)) return "Not yet joined to Elodie's line";
  if (gen < 0) return "Younger than Elodie";
  if (gen === 0) return "Elodie's generation";
  if (gen === 1) return "Parents and their generation";
  if (gen === 2) return "Grandparents and their generation";
  if (gen === 3) return "Great-grandparents";
  if (gen === 4) return "Great-great-grandparents";
  return `${gen - 2}× great-grandparents`;
}

function recordDepth(person) {
  if (person.living) return null;
  const facts = person.publicFacts.length;
  const confirmed = person.publicFacts.filter((fact) => fact.confidence === "confirmed").length;
  const notes = person.publicNotes.length;
  const life = content.lives.get(person.id);
  let score = 0;
  if (facts) score += 1;
  if (facts >= 4) score += 1;
  if (confirmed) score += 1;
  if (notes) score += 1;
  if (life) score += 1;
  const words = [`${facts} fact${facts === 1 ? "" : "s"}`];
  if (confirmed) words.push(`${confirmed} confirmed`);
  if (notes) words.push(`${notes} note${notes === 1 ? "" : "s"}`);
  if (life) words.push("life and times written");
  return { score, title: words.join(" · ") };
}

function wallCard(person) {
  const birth = birthFact(person);
  const era = birth?.date?.year ? eraForYear(content, birth.date.year) : null;
  const isRoot = person.id === archive.rootId;
  const kin = isRoot ? "The record starts here" : kinship.get(person.id) || "";
  const trades = tradesFor(content, person.id);
  const life = content.lives.get(person.id);
  const detail = person.living ? (person.sharedBirthplace ? `b. ${shortPlace(person.sharedBirthplace)}` : "") : nodeDetail(person);
  const depth = recordDepth(person);
  const region = regionOf(birthPlaceOf(person));
  const chips = [];
  for (const trade of trades.recorded.slice(0, 2)) chips.push(`<i class="wall-chip">${esc(trade.title)}</i>`);
  if (!trades.recorded.length) for (const trade of trades.inferred.slice(0, 1)) chips.push(`<i class="wall-chip wall-chip-inferred" title="An inference, not a record">${esc(trade.title)}?</i>`);
  if (era) chips.push(`<i class="wall-chip wall-chip-era">${esc(era.title)}</i>`);
  const dots = depth ? `<span class="wall-depth" title="${esc(depth.title)}" aria-label="${esc(depth.title)}">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < depth.score ? "on" : ""}"></i>`).join("")}</span>` : "";
  const searchable = [person.displayName, kin, detail, life?.headline || "", ...trades.recorded.map((trade) => trade.title), region?.label || "", era?.title || ""].join(" ").toLowerCase();
  const classes = ["wall-card", person.living ? "is-living" : "is-deceased"];
  if (isRoot) classes.push("is-root");
  return `<a class="${classes.join(" ")}" href="#/person/${encodeURIComponent(person.id)}"
      data-name="${esc(searchable)}" data-gen="${person.gen ?? ""}" data-era="${era ? esc(era.id) : ""}" data-palette="${era ? esc(era.palette) : ""}"
      data-region="${region ? esc(region.id) : ""}" data-line="${person.living ? "" : esc((person.surn || "").toLowerCase())}"
      data-living="${person.living ? 1 : 0}" data-born="${birth?.date?.year ?? ""}" data-depth="${depth ? depth.score : -1}">
    <span class="wall-mono" aria-hidden="true">${esc(monogram(person))}</span>
    <span class="wall-body">
      ${kin ? `<span class="wall-kin">${esc(kin)}</span>` : ""}
      <span class="wall-name">${esc(person.displayName)}</span>
      <span class="wall-years">${esc(person.qualifier ? `${person.years} · ${person.qualifier}` : person.years)}</span>
      ${detail ? `<span class="wall-detail">${esc(detail)}</span>` : ""}
      ${life ? `<span class="wall-headline">${esc(life.headline)}</span>` : ""}
      ${chips.length ? `<span class="wall-chips">${chips.join("")}</span>` : ""}
    </span>
    ${dots}
  </a>`;
}

function renderPeople() {
  const people = archive.people.slice().sort((a, b) => {
    const ga = a.gen ?? -99;
    const gb = b.gen ?? -99;
    if (gb !== ga) return gb - ga;
    const ya = birthFact(a)?.date?.year ?? 99999;
    const yb = birthFact(b)?.date?.year ?? 99999;
    if (ya !== yb) return ya - yb;
    return a.displayName.localeCompare(b.displayName);
  });
  const groups = [];
  for (const person of people) {
    const key = person.gen ?? null;
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, people: [] };
      groups.push(group);
    }
    group.people.push(person);
  }
  const count = (fn) => {
    const map = new Map();
    for (const person of people) {
      const key = fn(person);
      if (!key) continue;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  };
  const lines = count((person) => (person.living ? "" : person.surn || "")).filter(([, n]) => n >= 2);
  const regions = count((person) => regionOf(birthPlaceOf(person))?.id || "");
  const regionLabel = (id) => REGIONS.find((region) => region.id === id)?.label || "Elsewhere";
  const eras = content.eras.map((era) => [era, people.filter((person) => {
    const year = birthFact(person)?.date?.year;
    return year && eraForYear(content, year)?.id === era.id;
  }).length]).filter(([, n]) => n > 0);
  const living = people.filter((person) => person.living).length;
  const withLives = people.filter((person) => content.lives.get(person.id)).length;
  const trades = new Set();
  for (const person of people) for (const trade of tradesFor(content, person.id).recorded) trades.add(trade.id);
  const wall = groups.map((group) => `<div class="wall-group" data-gen="${group.key ?? ""}"><h2>${esc(generationName(group.key))}</h2><span>${group.people.length}</span></div>${group.people.map(wallCard).join("")}`).join("");
  return `<section class="wall-head">
    <div>
      <p class="kicker">Everyone in the file</p>
      <h1>People</h1>
      <p class="lede">Every person the archive holds, youngest generation first, tinted by the era of their birth. The small dots say how much the file records. Living people keep a given name and their kinship to Elodie, nothing more.</p>
    </div>
    <div class="wall-figures" aria-label="Figures">
      <p><strong>${people.length}</strong>people</p>
      <p><strong>${people.length - living}</strong>deceased, in full</p>
      <p><strong>${lines.length}</strong>family lines</p>
      <p><strong>${withLives}</strong>lives written up</p>
      <p><strong>${trades.size}</strong>trades recorded</p>
    </div>
  </section>
  <div class="wall-tools" id="wall-tools">
    <input id="wall-search" type="search" placeholder="Find a name, a trade, a kinship: cousin, mariner, Whitstable…" aria-label="Find someone" autocomplete="off" spellcheck="false">
    <div class="segmented" role="group" aria-label="Who to show">
      <button type="button" class="is-on" data-who="all">All</button>
      <button type="button" data-who="deceased">Deceased</button>
      <button type="button" data-who="living">Living</button>
    </div>
    <select id="wall-line" aria-label="Family line"><option value="">Every line</option>${lines.map(([line, n]) => `<option value="${esc(line.toLowerCase())}">${esc(line)} (${n})</option>`).join("")}</select>
    <select id="wall-era" aria-label="Era of birth"><option value="">Every era</option>${eras.map(([era, n]) => `<option value="${esc(era.id)}">${esc(era.years)} ${esc(era.title)} (${n})</option>`).join("")}</select>
    <select id="wall-region" aria-label="Region of birth"><option value="">Everywhere</option>${regions.map(([id, n]) => `<option value="${esc(id)}">${esc(regionLabel(id))} (${n})</option>`).join("")}</select>
    <select id="wall-sort" aria-label="Order"><option value="gen">By generation</option><option value="born">By birth year</option><option value="name">By name</option><option value="depth">Most recorded first</option></select>
    <span class="wall-count" id="wall-count">${people.length} people</span>
  </div>
  <div class="wall" id="wall">${wall}<p class="wall-empty" id="wall-empty" hidden>Nobody in the file matches. Clear a filter.</p></div>`;
}

function familySwitch(current, selectedId = "") {
  const selected = selectedId ? p(selectedId) : null;
  const items = [
    ["tree", "Tree", selected ? `#/tree/${encodeURIComponent(selected.id)}` : "#/tree"],
    ["fan", "Fan", selected && selected.parents.length ? `#/fan/${encodeURIComponent(selected.id)}` : "#/fan"],
    ["constellation", "Deep time", selected ? `#/constellation/${encodeURIComponent(selected.id)}` : "#/constellation"],
    ["people", "People", "#/people"],
    ["lifelines", "Lifelines", "#/lifelines"],
  ];
  return `<nav class="hud-card family-switch" aria-label="Ways to see the family">${items.map(([id, label, href]) => `<a href="${href}" data-switch="${id}"${id === current ? ` aria-current="page"` : ""}>${label}</a>`).join("")}</nav>`;
}

function skyCardHtml(person) {
  return `<article class="sky-person">
    <a class="drawer-back sky-close" href="#/constellation" aria-label="Close">✕</a>
    <p class="kicker">${person.living ? "Living" : esc(person.years)}</p>
    <h2>${esc(person.displayName)}</h2>
    ${kinLine(person, "drawer-kinline")}
    <p class="drawer-actions"><a class="button" href="#/person/${encodeURIComponent(person.id)}">Full record</a><a class="button button-quiet" href="#/tree/${encodeURIComponent(person.id)}">On the tree</a>${person.parents.length ? `<a class="button button-quiet" href="#/fan/${encodeURIComponent(person.id)}">Fan</a>` : ""}</p>
  </article>`;
}

function hudHelp(text) {
  return `<details class="hud-help"><summary aria-label="How this works" title="How this works">?</summary><p>${text}</p></details>`;
}

function renderTree(selectedId) {
  const mode = sessionStorage.getItem("tree-mode") || "direct";
  const selected = selectedId ? p(selectedId) : null;
  const shown = visibleIds(archive, mode).size;
  return `<div class="tree-app" id="tree-app" data-drawer="${selected ? "open" : "closed"}" data-sheet="half">
    <div class="tree-viewport" id="tree-viewport" tabindex="0" aria-label="Family tree. Drag to move. Pinch, Ctrl and scroll, or the plus and minus keys zoom. Arrow keys pan.">
      <div class="tree-world" id="tree-world"></div>
    </div>
    <div class="tree-rail" id="tree-rail" aria-hidden="true"></div>
    <div class="tree-hud tree-hud-top" id="tree-hud-top">
      <div class="hud-card hud-title">
        <h1>The tree</h1>
        <p class="hud-count">${shown} of ${archive.people.length} people</p>
        ${hudHelp("Drag to move; pinch or scroll to zoom. Choose anyone to light up the line between them and Elodie. Close family shows every direct line with aunts, uncles and cousins; Everyone shows the whole file.")}
      </div>
      ${familySwitch("tree", selectedId)}
      <div class="hud-card hud-search">
        <input id="tree-search" type="search" placeholder="Find someone" aria-label="Find someone on the tree" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-controls="tree-results" aria-expanded="false">
        <ul id="tree-results" class="hud-results" role="listbox" hidden></ul>
      </div>
      <div class="hud-card segmented hud-modes" role="group" aria-label="Who to show">
        <button type="button" class="mode-btn ${mode === "direct" ? "is-on" : ""}" data-mode="direct" aria-pressed="${mode === "direct"}">Close family</button>
        <button type="button" class="mode-btn ${mode === "full" ? "is-on" : ""}" data-mode="full" aria-pressed="${mode === "full"}">Everyone</button>
      </div>
    </div>
    <div class="tree-hud tree-hud-side" role="group" aria-label="View">
      <button type="button" class="hud-btn" id="zoom-in" aria-label="Zoom in" title="Zoom in">+</button>
      <button type="button" class="hud-btn" id="zoom-out" aria-label="Zoom out" title="Zoom out">−</button>
      <button type="button" class="hud-btn hud-btn-text" id="zoom-fit" title="Back to Elodie">Elodie</button>
      <button type="button" class="hud-btn hud-btn-text" id="zoom-all" title="Show the whole tree">All</button>
    </div>
    <details class="tree-hud tree-legend">
      <summary>Key</summary>
      <ul class="legend">
        <li><i class="swatch swatch-parent"></i> Parent, as recorded</li>
        <li><i class="swatch swatch-birth"></i> Birth parent, where the file says birth</li>
        <li><i class="swatch swatch-adopted"></i> Adoptive parent</li>
        <li><i class="swatch swatch-step"></i> Step</li>
        <li><i class="swatch swatch-couple"></i> Spouses</li>
        <li><i class="swatch swatch-living"></i> Living: given name only</li>
        <li class="legend-note">Cards are tinted by the era of the recorded birth, colour down to engraving.</li>
      </ul>
    </details>
    <aside class="tree-drawer" id="tree-drawer" aria-label="Selected person">
      <div class="drawer-bar" id="drawer-bar">
        <span class="sheet-handle" aria-hidden="true"></span>
        <a class="drawer-back" href="#/tree" id="drawer-close" aria-label="Close">✕</a>
      </div>
      <div class="drawer-body" aria-live="polite">${selected ? drawerHtml(selected, { view: "tree" }) : ""}</div>
    </aside>
  </div>`;
}

function drawerHtml(person, { view = "tree", focusId = "" } = {}) {
  // Kin in the drawer stay in the view: choosing one moves the selection, not the page.
  const inFan = view === "fan" ? new Set([...document.querySelectorAll("#fan-world [data-id]")].map((node) => node.dataset.id)) : null;
  const kinHref = (id) => {
    if (view === "tree") return `#/tree/${encodeURIComponent(id)}`;
    if (view === "fan" && inFan?.has(id)) return `#/fan/${encodeURIComponent(focusId)}/${encodeURIComponent(id)}`;
    return `#/person/${encodeURIComponent(id)}`;
  };
  const kinLink = (id) => {
    const other = p(id);
    if (!other) return "";
    const extra = other.qualifier ? ` (${other.qualifier})` : "";
    return `<a href="${kinHref(id)}">${esc(other.displayName)}${esc(extra)}</a>`;
  };
  const life = content?.lives?.get(person.id);
  const era = (() => {
    const birth = person.living ? null : person.publicFacts.find((fact) => fact.tag === "BIRT" && fact.date?.year);
    return birth ? eraForYear(content, birth.date.year) : null;
  })();
  const head = life
    ? `<p class="drawer-headline">${esc(life.headline)}</p>`
    : "";
  const chips = [];
  const trades = tradesFor(content, person.id);
  for (const trade of trades.recorded) chips.push(`<a class="chip chip-trade" href="#/trade/${esc(trade.id)}">${esc(trade.title)}</a>`);
  for (const trade of trades.inferred) chips.push(`<a class="chip chip-trade chip-inferred" href="#/trade/${esc(trade.id)}" title="An inference, not a record">${esc(trade.title)}?</a>`);
  if (era) chips.push(`<a class="chip chip-era chip-${esc(era.palette)}" href="#/journey/${esc(era.id)}">${esc(era.title)}</a>`);
  const parents = person.parents.map((parent) => `<li>${kinLink(parent.id)}${parent.pedi ? `<span class="fine"> ${esc(parent.pedi)}</span>` : ""}</li>`).join("");
  const spouses = person.spouses.map((spouse) => `<li>${kinLink(spouse.id)}</li>`).join("");
  const children = person.children.map((child) => `<li>${kinLink(child.id)}</li>`).join("");
  const siblings = [];
  for (const parent of person.parents) {
    for (const child of p(parent.id)?.children || []) {
      if (child.id !== person.id && !siblings.includes(child.id)) siblings.push(child.id);
    }
  }
  const siblingHtml = siblings.map((id) => `<li>${kinLink(id)}</li>`).join("");
  const noteCount = person.living ? 0 : person.publicNotes.length;
  const facts = person.living ? "" : person.publicFacts.map((fact) => `<li><span class="drawer-fact-label">${esc(fact.label || fact.tag)}</span><span>${esc([fact.date?.display, fact.place].filter(Boolean).join(", ") || (fact.value === "Y" ? "Yes, date not recorded" : fact.value) || "")}</span>${badge(fact.confidence)}</li>`).join("");
  return `<article class="drawer-person" data-palette="${era ? esc(era.palette) : ""}">
    <p class="kicker">${person.id === archive.rootId ? "The record starts here" : person.living ? "Living" : esc(person.years)}</p>
    <h2>${esc(person.displayName)}</h2>
    ${kinLine(person, "drawer-kinline")}
    ${person.qualifier ? `<p class="fine">${esc(person.qualifier)}</p>` : ""}
    ${head}
    ${chips.length ? `<p class="chip-row">${chips.join("")}</p>` : ""}
    ${person.living ? `<p class="person-status">Shown by given name only. Dates and surname are kept out of the public file.</p>${person.sharedBirthplace ? `<ul class="drawer-facts"><li><span class="drawer-fact-label">Born in</span><span>${esc(person.sharedBirthplace)}</span><span class="fine">shared by the family</span></li></ul>` : ""}` : ""}
    ${facts ? `<ul class="drawer-facts">${facts}</ul>` : ""}
    <div class="drawer-kin">
      ${parents ? `<div><h3>Parents</h3><ul>${parents}</ul></div>` : ""}
      ${spouses ? `<div><h3>Spouse</h3><ul>${spouses}</ul></div>` : ""}
      ${children ? `<div><h3>Children</h3><ul>${children}</ul></div>` : ""}
      ${siblingHtml ? `<div><h3>Siblings</h3><ul>${siblingHtml}</ul></div>` : ""}
    </div>
    ${noteCount ? `<p class="fine">${noteCount} research note${noteCount === 1 ? "" : "s"} in the file, with sources, on the full record.</p>` : ""}
    ${person.living ? "" : life ? `<p class="fine">The full record adds ${life.known?.length || 0} sourced facts, ${life.inferred?.length || 0} labelled inferences${life.vignette ? ", an imagined scene" : ""}${(life.films || []).length ? " and film of the time" : ""}.</p>` : ""}
    <p class="drawer-actions"><a class="button" href="#/person/${encodeURIComponent(person.id)}">Full record${life ? " and life and times" : ""}</a>${person.parents.length && !(view === "fan" && focusId === person.id) ? `<a class="button button-quiet" href="#/fan/${encodeURIComponent(person.id)}">${view === "fan" ? "Centre the fan here" : "Fan of ancestors"}</a>` : ""}${view === "fan" ? `<a class="button button-quiet" href="#/tree/${encodeURIComponent(person.id)}">On the tree</a>` : ""}<a class="button button-quiet" href="#/constellation/${encodeURIComponent(person.id)}">In deep time</a></p>
  </article>`;
}

function kinLine(person, className) {
  if (person.id === archive.rootId) return "";
  const kin = kinship.get(person.id);
  if (!kin) return "";
  return `<p class="${className}">${esc(kin)}${kinship.relativeToRoot?.has(person.id) ? " of Elodie" : ""}</p>`;
}

function renderTimeline() {
  return `<section class="page-head">
    <p class="kicker">Two kinds of event</p>
    <h1>Timeline</h1>
    <p>Family dates come from the GEDCOM. World dates are general history, placed here so a life can be seen against its century. A world event is never a claim that someone in the family was there.</p>
    <div class="timeline-tools">
      <div class="segmented" role="group" aria-label="Which events">
        <button type="button" class="filter-btn is-on" data-filter="all">All</button>
        <button type="button" class="filter-btn" data-filter="family">Family</button>
        <button type="button" class="filter-btn" data-filter="world">World</button>
      </div>
      <label class="slider-label" for="year-slider">Show up to <span id="year-readout">2026</span></label>
      <input id="year-slider" type="range" min="1670" max="2026" value="2026" step="1">
    </div>
  </section>
  <div class="timeline" id="timeline"></div>
  <section>
    <h2>No date in the file</h2>
    <ul class="open-list" id="undated"></ul>
  </section>`;
}

function renderMapPage() {
  const geo = geography(archive);
  const recorded = geo.markers.map((marker) => {
    const people = marker.hits.map((hit) => personLink(hit.personId)).join(", ");
    const kind = marker.unverified ? "unverified story" : marker.countryOnly ? "country only, no town" : "recorded place";
    return `<li><strong>${esc(marker.label)}</strong> <span class="fine">${kind}</span><br>${people}</li>`;
  }).join("");
  const pathList = geo.paths.map((path) => `<li><strong>${esc(path.name)}</strong> — ${path.points.map((point) => esc(point.label)).join(" → ")}. Places recorded for this person, not a traced journey.</li>`).join("");
  const atlas = ATLAS_LINKS();
  return `<section class="page-head">
    <p class="kicker">Only the places in the file</p>
    <h1>Map</h1>
    <p>Markers are places named on a fact that the gazetteer knows, plus Singapore, which appears only in an unverified note and has no line. A line joins two such places recorded for the same deceased person, in the order of those facts. It is not a route. Towns the file names that are not in the gazetteer stay on the person page.</p>
    <label class="check-line"><input type="checkbox" id="atlas-toggle"> Show atlas places <span class="fine">Exeter, Torbay, Epsom, Dunedin. General history. Not family places.</span></label>
  </section>
  <div id="map-canvas" class="map-canvas" role="region" aria-label="Map of recorded places"></div>
  <p id="map-error" class="fine" hidden></p>
  <div class="map-lists">
    <section><h2>In the archive</h2><ul>${recorded}</ul></section>
    <section><h2>Lines</h2><ul>${pathList || "<li>No person has two different places to join.</li>"}</ul></section>
    <section><h2>Atlas, when switched on</h2><ul>${atlas}</ul></section>
  </div>`;
}

function ATLAS_LINKS() {
  return CHAPTERS.filter((chapter) => chapter.kind === "atlas")
    .map((chapter) => `<li><a href="#/world/${chapter.id}">${esc(chapter.title)}</a> — general history, not a family place.</li>`)
    .join("");
}

function renderWorlds() {
  const cards = CHAPTERS.map((chapter) => `<a class="card world-card" href="#/world/${chapter.id}" data-kind="${esc(chapter.kind)}">
    <p class="kicker">${esc(chapter.kind === "atlas" ? "Atlas · not in the file" : chapter.kind === "unverified" ? "Unverified mention" : chapter.kind === "limit" ? "A gap in the file" : "Recorded place")}</p>
    <h2>${esc(chapter.title)}</h2>
    <p>${esc(chapter.region)} · ${esc(chapter.years)}</p>
  </a>`).join("");
  return `<section class="page-head">
    <p class="kicker">General history</p>
    <h1>Their world</h1>
    <p>What a town was like in those years: work, houses, food, the journey, the tools, and the wars. Photographs and films are of the place. None of them is a photograph of this family. A chapter names a person only when the file itself records the place, or, for Singapore, an unverified note.</p>
  </section>
  <div class="card-grid">${cards}</div>`;
}

function renderStories() {
  return `<section class="page-head">
    <p class="kicker">Two records, told carefully</p>
    <h1>Stories</h1>
    <p>These pages gather what the archive already says. They add the conflict about a degree, because the family remembers one thing and the source says another. They do not add a life that is not in the file.</p>
  </section>
  <div class="card-grid">
    <a class="card" href="#/story/wallace"><h2>Wallace Harvey</h2><p>Whitstable, Canterbury, the honorary Kent M.A., and a Cambridge doctorate that is not in the sources.</p></a>
    <a class="card" href="#/story/brian"><h2>Brian Bishop</h2><p>A confirmed death and burial in Christchurch. Family stories the file marks as unverified.</p></a>
  </div>`;
}

function renderStory(which) {
  const person = which === "brian"
    ? archive.people.find(isBrian)
    : archive.people.find(isWallace);
  if (!person) {
    return `<section class="page-head"><h1>Not in this file</h1><p>The current GEDCOM does not contain that person. The story is not shown, because the site does not keep a biography the file has dropped.</p></section>`;
  }
  return personArticle(person);
}

function renderQuestions(markdown) {
  const rows = [];
  for (const person of archive.people) {
    if (person.living) continue;
    for (const fact of person.publicFacts) {
      if (fact.confidence === "confirmed") continue;
      const detail = [fact.value === "Y" ? "" : fact.value, fact.date?.display, fact.place].filter(Boolean).join(", ") || (fact.value === "Y" ? "Date not recorded" : "");
      rows.push(`<li>${badge(fact.confidence)} ${personLink(person.id)} — ${esc(fact.label)}${detail ? `: ${esc(detail)}` : ""}. ${esc(fact.because)}</li>`);
    }
    for (const note of person.publicNotes) {
      if (!note.level || note.level === "confirmed") continue;
      rows.push(`<li>${badge(note.level)} ${personLink(person.id)} — note. ${esc(note.because)}</li>`);
    }
  }
  rows.push(`<li>${badge("guess")} <a href="#/story/wallace">Wallace Harvey</a> — family memory of a Cambridge doctorate disagrees with the sourced honorary M.A. from Kent in 1995. The doctorate is not in the files.</li>`);
  return `<section class="page-head">
    <p class="kicker">What is not settled</p>
    <h1>Open questions</h1>
    ${renderMd(markdown)}
  </section>
  <section>
    <h2>Visible in this public copy</h2>
    <p>The public questions file points back at the private notes. The list below is only what this copy already shows: lines without a firm source, and the degree the family remembers.</p>
    <ul class="open-list">${rows.join("")}</ul>
  </section>`;
}

function renderSources() {
  const items = archive.sources.map((source) => {
    const url = source.urls?.[0];
    const title = url ? `<a href="${esc(url)}" rel="noopener noreferrer">${esc(source.title)}</a>` : esc(source.title);
    return `<article class="fact"><header><h2>${title}</h2></header>
      ${source.publ ? `<p>${esc(source.publ)}</p>` : ""}
      ${source.text ? `<blockquote>${esc(source.text)}</blockquote>` : ""}
      ${source.note ? `<p class="fine">${esc(source.note)}</p>` : ""}
    </article>`;
  }).join("");
  return `<section class="page-head"><p class="kicker">Cited in the GEDCOM</p><h1>Sources</h1><p>These are the source records in the file. A fact is confirmed when one of them is attached, or when its own note says confirmed.</p></section><div class="facts">${items}</div>`;
}

function renderAbout() {
  return `<section class="page-head">
    <p class="kicker">For the next person who tends this</p>
    <h1>How the record works</h1>
    <p>The browser reads <code>data/tree-public.ged</code> when the page loads. People, links, dates, and places come from that file. The written entries come from <code>data/people-public.md</code>. Nothing is typed in by hand as a relative.</p>
    <h2>Living people</h2>
    <p>Anyone whose note says Living is shown by given name only. Dates and a surname on that record are not displayed, even if a future file still holds them. A place is shown for a living person only where the note says the family chose to share a birthplace, and then only the birthplace. A surname the public file kept is shown. So is a death, including <code>DEAT Y</code>, a note that says deceased, or a birth or baptism before 1900.</p>
    <h2>Confidence</h2>
    <p>Confirmed, probable, and guess are read from the wording already in the file. “Confirmed” in a note, or a source cited on the line, is confirmed. “Per family”, or a line with no source, is probable. A note that says the story is not verified is a guess.</p>
    <h2>Adopted, birth, and step</h2>
    <p>PEDI adopted and PEDI birth are drawn as different lines. A step line is not a new fact. It means the person is the spouse of a parent and is not recorded as a parent.</p>
    <h2>Places</h2>
    <p>The map and the “recorded” chapters use place strings from the file. Atlas chapters are general history of towns the wider project asked to portray. They stay unattached unless a fact names them. Singapore is attached only as an unverified mention.</p>
    <p><a href="README.md">Read the repository README</a> for how to replace the GEDCOM and how the files are laid out.</p>
  </section>`;
}

function renderCredits() {
  if (!credits) return `<section class="page-head"><h1>Credits</h1><p>The credits file did not load.</p></section>`;
  const images = credits.images.map((image) => {
    const page = image.page || image.commons;
    const where = image.source ? `${esc(image.source)}. ` : "";
    const label = image.source ? "Source page" : "Commons page";
    return `<li><strong>${esc(image.file)}</strong> — ${esc(image.title || "")}. ${esc(image.creator)}. ${where}${esc(image.license)}.${image.date ? ` ${esc(image.date)}.` : ""} <a href="${esc(page)}" rel="noopener noreferrer">${label}</a></li>`;
  }).join("");
  const audio = credits.audio;
  return `<section class="page-head">
    <p class="kicker">Pictures and sound</p>
    <h1>Credits</h1>
    <p>Every picture is general history. None is a picture of this family. Photographs come from Wikimedia Commons; prints, drawings and early photographs from Wellcome Collection and the Rijksmuseum, all public domain or CC0. Films are embedded from British Pathé, British Movietone and Archives New Zealand on YouTube, and from the Internet Archive, and load only when played. Full notes are in <a href="assets/CREDITS.md">assets/CREDITS.md</a>.</p>
    <h2>Sound</h2>
    <p>${esc(audio.title)}, by ${esc(audio.creator)}. ${esc(audio.license)}. <a href="${esc(audio.commons)}" rel="noopener noreferrer">Source</a>. ${esc(audio.note)}</p>
    <h2>Pictures</h2>
    <ul class="open-list">${images}</ul>
  </section>`;
}

let lastRouteName = "";

function render() {
  const current = route();
  if (!current) return;
  const { name, arg, rest } = current;
  // A tree link to someone outside Close family opens Everyone, so they are on it.
  if (name === "tree" && arg && p(arg) && !visibleIds(archive, sessionStorage.getItem("tree-mode") || "direct").has(arg)) sessionStorage.setItem("tree-mode", "full");
  const from = lastRouteName;
  lastRouteName = name;
  const fanBefore = name === "fan" && from === "fan" ? captureFan() : null;
  if (name === "fan" && from !== "fan" && fanGrowFrom === null) fanGrowFrom = 0;
  const swap = () => {
    runTeardown();
    activeView = null;
    setNav(name === "home" ? "home" : name);
    let html = "";
    if (name === "home" || name === "") html = renderHome();
    else if (name === "people") html = renderPeople();
    else if (name === "person") html = p(arg) ? personArticle(p(arg)) : missing();
    else if (name === "tree") html = renderTree(arg);
    else if (name === "fan") html = renderFan(arg, rest);
    else if (name === "constellation") html = renderConstellation(arg, { familySwitch: (id) => familySwitch("constellation", id), hudHelp });
    else if (name === "timeline") html = renderTimeline();
    else if (name === "map") html = renderMapPage();
    else if (name === "worlds") html = renderWorlds();
    else if (name === "world") html = chapterById(arg) ? chapterHtml(chapterById(arg)) : missing();
    else if (name === "stories") html = renderStories();
    else if (name === "story") html = renderStory(arg);
    else if (name === "questions") html = renderQuestions(questionsMd);
    else if (name === "sources") html = renderSources();
    else if (name === "about") html = renderAbout();
    else if (name === "credits") html = renderCredits();
    else if (name === "journey") html = renderJourney(archive, content, personLink);
    else if (name === "trades") html = renderTrades(archive, content, personLink);
    else if (name === "trade") html = renderTrade(arg, archive, content, personLink, badge) || missing();
    else if (name === "lifelines") html = renderLifelines(archive, content);
    else html = missing();
    if (name !== "journey") unwireJourney();
    document.body.classList.toggle("in-tree", name === "tree" || name === "fan" || name === "constellation");
    document.body.classList.toggle("in-wall", name === "people");
    if (stopReels) {
      stopReels();
      stopReels = null;
    }
    main.innerHTML = html;
    const heading = main.querySelector("h1");
    if (heading) heading.setAttribute("tabindex", "-1");
    wire(name, arg, rest);
    if (fanBefore) tweenFan(document.querySelector("#fan-world"), fanBefore, sectorPath);
    if (name !== "world") pauseShore();
    else if (shoreOn) playShore();
    if (name === "journey") resumeAmbience();
    else pauseAmbience();
    // Back returns to where the reader was; anything else starts at the top.
    const saved = history.state?.scrollY;
    window.scrollTo({ top: typeof saved === "number" && name !== "tree" && name !== "fan" ? saved : 0, behavior: "instant" });
    const title = heading?.textContent.trim();
    document.title = name === "home" || !title ? "For Elodie · The family record" : `${title} · For Elodie`;
    if (heading && from && from !== name) heading.focus({ preventScroll: true });
  };
  // Pages morph into one another; inside the tree or the fan, the view itself moves instead.
  if (from && from !== name) withTransition(swap, name);
  else swap();
}

function missing() {
  return `<section class="page-head"><h1>Not in this archive</h1><p>That page is not in the file. <a href="#/">Return to the record</a>.</p></section>`;
}

/** A link that names no one in the file says so, rather than quietly showing someone else. */
function noticeUnknown(appSelector, ids) {
  const missing = ids.filter((id) => id && !p(id));
  const app = document.querySelector(appSelector);
  if (!missing.length || !app) return;
  const note = document.createElement("p");
  note.className = "view-notice";
  note.setAttribute("role", "status");
  note.textContent = "That link names no one in this archive, so the view starts with Elodie.";
  app.append(note);
  const timer = setTimeout(() => note.remove(), 7000);
  teardown.push(() => clearTimeout(timer));
}

function wire(name, arg, rest) {
  if (name === "tree") noticeUnknown("#tree-app", [arg]);
  if (name === "fan") noticeUnknown("#fan-app", [arg, rest]);
  if (name === "constellation") noticeUnknown("#sky-app", [arg]);
  if (name === "home") stopReels = wireReels(main, { interval: 6000 });
  if (name === "people") wirePeople();
  if (name === "fan") wireFan(arg, rest);
  if (name === "tree") wireTree(arg);
  if (name === "constellation") {
    wireConstellation(arg, { archive, content, kinship, cardHtml: skyCardHtml, onLeave: (fn) => teardown.push(fn), setView: (view) => { activeView = view; } });
    claimLinks(document.querySelector("#sky-app"));
  }
  if (name === "timeline") wireTimeline();
  if (name === "map") wireMap();
  if (name === "world") wireChapter();
  if (name === "journey") wireJourney(arg);
  if (name === "trade" || name === "person" || name === "story") stopReels = wireReels(main);
}

function wirePeople() {
  const wall = document.querySelector("#wall");
  const search = document.querySelector("#wall-search");
  const whoButtons = [...document.querySelectorAll("#wall-tools [data-who]")];
  const line = document.querySelector("#wall-line");
  const era = document.querySelector("#wall-era");
  const region = document.querySelector("#wall-region");
  const sort = document.querySelector("#wall-sort");
  const countOut = document.querySelector("#wall-count");
  const empty = document.querySelector("#wall-empty");
  const original = [...wall.children].filter((node) => node !== empty);
  const cards = original.filter((node) => node.classList.contains("wall-card"));
  const groups = original.filter((node) => node.classList.contains("wall-group"));
  const header = document.querySelector(".site-header");
  document.querySelector("#wall-tools").style.setProperty("--header-h", `${header ? header.offsetHeight + 8 : 72}px`);
  let who = "all";
  const saved = sessionStorage.getItem("wall-state");
  if (saved) {
    try {
      const state = JSON.parse(saved);
      who = state.who || "all";
      search.value = state.q || "";
      line.value = state.line || "";
      era.value = state.era || "";
      region.value = state.region || "";
      sort.value = state.sort || "gen";
    } catch { /* ignore a bad saved state */ }
  }
  const apply = () => {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const okWho = who === "all" || (who === "living" ? card.dataset.living === "1" : card.dataset.living === "0");
      const okLine = !line.value || card.dataset.line === line.value;
      const okEra = !era.value || card.dataset.era === era.value;
      const okRegion = !region.value || card.dataset.region === region.value;
      const okQuery = !query || card.dataset.name.includes(query);
      const ok = okWho && okLine && okEra && okRegion && okQuery;
      card.hidden = !ok;
      if (ok) shown += 1;
    }
    const byGen = sort.value === "gen";
    if (byGen) {
      for (const node of original) wall.insertBefore(node, empty);
      for (const group of groups) {
        let next = group.nextElementSibling;
        let visible = 0;
        while (next && next.classList.contains("wall-card")) {
          if (!next.hidden) visible += 1;
          next = next.nextElementSibling;
        }
        group.hidden = visible === 0;
        group.querySelector("span").textContent = String(visible);
      }
    } else {
      for (const group of groups) group.hidden = true;
      const key = (card) => {
        if (sort.value === "name") return card.querySelector(".wall-name").textContent;
        if (sort.value === "born") return card.dataset.born ? Number(card.dataset.born) : 99999;
        return -Number(card.dataset.depth);
      };
      const ordered = cards.slice().sort((a, b) => {
        const ka = key(a);
        const kb = key(b);
        if (ka < kb) return -1;
        if (ka > kb) return 1;
        return a.querySelector(".wall-name").textContent.localeCompare(b.querySelector(".wall-name").textContent);
      });
      for (const card of ordered) wall.insertBefore(card, empty);
    }
    empty.hidden = shown > 0;
    countOut.textContent = `${shown} of ${cards.length} people`;
    whoButtons.forEach((button) => button.classList.toggle("is-on", button.dataset.who === who));
    sessionStorage.setItem("wall-state", JSON.stringify({ who, q: search.value, line: line.value, era: era.value, region: region.value, sort: sort.value }));
  };
  search.addEventListener("input", apply);
  for (const control of [line, era, region, sort]) control.addEventListener("change", apply);
  for (const button of whoButtons) {
    button.addEventListener("click", () => {
      who = button.dataset.who;
      apply();
    });
  }
  apply();
}

/** Rings to draw for a fan centred on someone: remembered per person, within the file's depth. */
function fanGenerations(focus) {
  const maxDepth = Math.max(1, ancestorDepth(archive, focus.id));
  const stored = Number(sessionStorage.getItem(`fan-gens:${focus.id}`));
  return { maxDepth, gens: Math.min(maxDepth, Math.max(2, stored || Math.min(window.innerWidth <= 700 ? 4 : 6, maxDepth))) };
}

function renderFan(focusArg, selectedArg) {
  const mode = sessionStorage.getItem("fan-mode") || "era";
  const line = sessionStorage.getItem("fan-line") || "raised";
  const focus = p(focusArg) || p(archive.rootId);
  const selected = selectedArg ? p(selectedArg) : null;
  const depth = ancestorDepth(archive, focus.id);
  const { gens } = fanGenerations(focus);
  const adoption = fanHasAdoption(archive, focus.id, gens);
  const isRoot = focus.id === archive.rootId;
  return `<div class="tree-app fan-app" id="fan-app" data-mode="${esc(mode)}" data-drawer="${selected ? "open" : "closed"}" data-sheet="half">
    <div class="tree-viewport" id="fan-viewport" tabindex="0" aria-label="Ancestor fan. Drag to move. Pinch, Ctrl and scroll, or the plus and minus keys zoom.">
      <div class="tree-world" id="fan-world"></div>
    </div>
    <div class="tree-hud tree-hud-top" id="fan-hud-top">
      <div class="hud-card hud-title">
        <h1>The fan</h1>
        <p class="hud-count">${isRoot ? "Elodie's ancestors" : `Centred on ${esc(focus.givn || focus.displayName)}`} · ${depth} generation${depth === 1 ? "" : "s"}</p>
        ${hudHelp("Each ring is a generation, the father's side to the left. Colour is data: the era of a birth, where it happened, or how much the file records. Choose a name for details; double-click or double-tap to centre the fan on them.")}
      </div>
      ${familySwitch("fan", selected ? selected.id : isRoot ? "" : focus.id)}
      <div class="hud-card segmented hud-modes" role="group" aria-label="Colour by">
        <button type="button" class="mode-btn ${mode === "era" ? "is-on" : ""}" data-fan-mode="era" aria-pressed="${mode === "era"}">Era</button>
        <button type="button" class="mode-btn ${mode === "region" ? "is-on" : ""}" data-fan-mode="region" aria-pressed="${mode === "region"}">Birthplace</button>
        <button type="button" class="mode-btn ${mode === "depth" ? "is-on" : ""}" data-fan-mode="depth" aria-pressed="${mode === "depth"}"><span class="wide-only">What we know</span><span class="narrow-only">Records</span></button>
      </div>
      ${adoption ? `<div class="hud-card segmented hud-modes hud-line" role="group" aria-label="Where a child was adopted, follow">
        <button type="button" class="mode-btn ${line === "raised" ? "is-on" : ""}" data-fan-line="raised" aria-pressed="${line === "raised"}" title="Follow the family that adopted and raised the child">Adoptive<span class="wide-only"> line</span></button>
        <button type="button" class="mode-btn ${line === "birth" ? "is-on" : ""}" data-fan-line="birth" aria-pressed="${line === "birth"}" title="Follow the birth parents the file records">Birth<span class="wide-only"> line</span></button>
      </div>` : ""}
      ${isRoot ? "" : `<a class="hud-card hud-link" href="#/fan">Back to Elodie</a>`}
    </div>
    <div class="tree-hud tree-hud-side" role="group" aria-label="View">
      <div class="hud-rings" role="group" aria-label="Generations shown">
        <button type="button" class="hud-btn" id="gens-less" aria-label="One fewer generation" title="One fewer generation">−</button>
        <span class="hud-rings-count" id="gens-count">${gens}</span>
        <button type="button" class="hud-btn" id="gens-more" aria-label="One more generation" title="One more generation">+</button>
      </div>
      <button type="button" class="hud-btn" id="zoom-in" aria-label="Zoom in" title="Zoom in">+</button>
      <button type="button" class="hud-btn" id="zoom-out" aria-label="Zoom out" title="Zoom out">−</button>
      <button type="button" class="hud-btn hud-btn-text" id="zoom-fit" title="Fit the fan">Fit</button>
    </div>
    <div class="tree-hud fan-key-strip" id="fan-legend" aria-live="polite"></div>
    <aside class="tree-drawer" id="tree-drawer" aria-label="Selected person">
      <div class="drawer-bar" id="drawer-bar">
        <span class="sheet-handle" aria-hidden="true"></span>
        <a class="drawer-back" href="#/fan/${encodeURIComponent(focus.id)}" id="drawer-close" aria-label="Close">✕</a>
      </div>
      <div class="drawer-body" aria-live="polite">${selected ? drawerHtml(selected, { view: "fan", focusId: focus.id }) : ""}</div>
    </aside>
  </div>`;
}

const ERA_COLOURS = {
  // One hue per era, so neighbours never share a brown; each keeps light labels at 4.5:1 or better.
  now: "#277489",
  "late-century": "#2a6676",
  postwar: "#a84a33",
  wars: "#58697a",
  edwardian: "#8f6620",
  victorian: "#56703a",
  georgian: "#86475b",
  "early-georgian": "#5e4f86",
  stuart: "#5a4632",
};
const REGION_COLOURS = { kent: "#2a7f9b", devon: "#c2603f", canada: "#5f8a3c", nz: "#7a5aa6", australia: "#d9a441", ireland: "#4f9e8a", england: "#8a6232", other: "#6d6258" };
const DEPTH_COLOURS = ["#3a3028", "#6a4b2e", "#a9742f", "#e0a24a"];

function fanLegend(mode, counts) {
  const row = (colour, label, n, title = "", extra = "") => `<li${title ? ` title="${esc(title)}"` : ""}><i class="swatch${extra}" style="background:${colour}"></i><span>${esc(label)}</span><b>${n}</b></li>`;
  const living = counts.get("living") ? row("#4a4036", "Living", counts.get("living"), "Living: no dates or places shown unless the family shared one", " swatch-living-fan") : "";
  if (mode === "era") {
    const rows = content.eras.filter((era) => counts.get(era.id)).map((era) => row(ERA_COLOURS[era.id] || "#3a3028", era.years, counts.get(era.id), era.title));
    return `<p class="kicker">Era of birth</p><ul class="legend">${rows.join("")}${counts.get("none") ? row("#2a221c", "No year", counts.get("none"), "No year of birth in the file", " swatch-none") : ""}${living}</ul>`;
  }
  if (mode === "region") {
    const rows = REGIONS.filter((region) => counts.get(region.id)).map((region) => row(REGION_COLOURS[region.id], region.label, counts.get(region.id)));
    return `<p class="kicker">Born in</p><ul class="legend">${rows.join("")}${counts.get("other") ? row(REGION_COLOURS.other, "Elsewhere", counts.get("other")) : ""}${counts.get("none") ? row("#2a221c", "No place", counts.get("none"), "No place of birth in the file", " swatch-none") : ""}${living}</ul>`;
  }
  return `<p class="kicker" title="Dated or placed facts on the record, not the written entries">What the file records</p><ul class="legend">${DEPTH_LABELS.map((label, i) => (counts.get(String(i)) ? row(DEPTH_COLOURS[i], label, counts.get(String(i))) : "")).join("")}${living}</ul>`;
}

/** Set by the controls that rebuild the fan, so the new drawing can grow or glide into place. */
let fanGrowFrom = null;

function wireFan(focusArg, selectedArg) {
  const app = document.querySelector("#fan-app");
  const world = document.querySelector("#fan-world");
  const viewport = document.querySelector("#fan-viewport");
  const drawer = document.querySelector("#tree-drawer");
  const drawerBody = drawer.querySelector(".drawer-body");
  const header = document.querySelector(".site-header");
  app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
  const focus = p(focusArg) || p(archive.rootId);
  const { maxDepth, gens } = fanGenerations(focus);
  const line = sessionStorage.getItem("fan-line") || "raised";
  const growFrom = fanGrowFrom;
  fanGrowFrom = null;
  const size = mountFan(world, archive, content, focus.id, gens, { selectedId: selectedArg || null, kinship, line, growFrom });
  let current = selectedArg && p(selectedArg) ? selectedArg : "";

  const legend = document.querySelector("#fan-legend");
  const drawLegend = () => {
    const mode = app.dataset.mode;
    const attr = mode === "era" ? "era" : mode === "region" ? "region" : "depth";
    const counts = new Map();
    for (const node of world.querySelectorAll(`.fan-sector[data-${attr}]`)) {
      const value = node.dataset[attr];
      counts.set(value, (counts.get(value) || 0) + 1);
    }
    legend.innerHTML = fanLegend(mode, counts);
  };
  drawLegend();
  for (const button of app.querySelectorAll("[data-fan-mode]")) {
    button.addEventListener("click", () => {
      app.dataset.mode = button.dataset.fanMode;
      sessionStorage.setItem("fan-mode", button.dataset.fanMode);
      app.querySelectorAll("[data-fan-mode]").forEach((other) => {
        other.classList.toggle("is-on", other === button);
        other.setAttribute("aria-pressed", String(other === button));
      });
      drawLegend();
    });
  }
  for (const button of app.querySelectorAll("[data-fan-line]")) {
    button.addEventListener("click", () => {
      if (button.dataset.fanLine === line) return;
      sessionStorage.setItem("fan-line", button.dataset.fanLine);
      render();
    });
  }
  const setGens = (next) => {
    sessionStorage.setItem(`fan-gens:${focus.id}`, String(next));
    if (next > gens) fanGrowFrom = gens;
    render();
  };
  document.querySelector("#gens-more").addEventListener("click", () => setGens(Math.min(maxDepth, gens + 1)));
  document.querySelector("#gens-less").addEventListener("click", () => setGens(Math.max(2, gens - 1)));
  document.querySelector("#gens-more").disabled = gens >= maxDepth;
  document.querySelector("#gens-less").disabled = gens <= 2;

  const close = () => {
    history.replaceState(history.state, "", `#/fan/${encodeURIComponent(focus.id)}`);
    select("");
  };
  const recentre = (id) => {
    if (!id || id === focus.id) return;
    location.hash = `#/fan/${encodeURIComponent(id)}`;
  };
  const pz = createPanZoom(viewport, world, {
    min: 0.2,
    // Deep rings carry small type: let the reader zoom far enough to read it.
    max: gens > 8 ? 24 : gens > 6 ? 14 : 5,
    freeArea: freeAreaFor(app, viewport),
    onTap: (event) => {
      if (!event.target.closest(".fan-sector, .fan-centre") && app.dataset.drawer === "open") close();
    },
    onDoubleTap: (event, point) => {
      const sector = event.target.closest(".fan-sector");
      if (sector) recentre(sector.dataset.id);
      else pz.zoomAt(point.x, point.y, 1.5, { animate: true, duration: 340 });
    },
  });
  const fit = (animate = false) => pz.fitBox({ x: 0, y: 0, width: size.width, height: size.height }, { pad: 12, maxK: 1.6, minK: 0.2, animate, duration: 520 });
  const nodeFor = (id) => (id === focus.id ? world.querySelector(".fan-centre") : world.querySelector(`.fan-sector[data-id="${CSS.escape(id)}"]`));
  /** Glide just far enough that a sector sits inside the visible band. */
  const reveal = (id, animate = true) => {
    const node = nodeFor(id);
    const slice = node?.querySelector(".fan-slice");
    if (!slice) return;
    const box = slice.getBBox();
    const free = pz.area();
    const { x, y, k } = pz.state;
    const sx = x + (box.x + box.width / 2) * k;
    const sy = y + (box.y + box.height / 2) * k;
    const margin = 24;
    if (sx > free.left + margin && sx < free.right - margin && sy > free.top + margin && sy < free.bottom - margin) return;
    pz.centreOn(box.x + box.width / 2, box.y + box.height / 2, k, { animate, duration: 520 });
  };
  const updateSwitch = (id) => {
    const target = p(id || (focus.id !== archive.rootId ? focus.id : ""));
    const treeLink = app.querySelector('[data-switch="tree"]');
    if (treeLink) treeLink.href = target ? `#/tree/${encodeURIComponent(target.id)}` : "#/tree";
  };
  function select(id) {
    current = id && p(id) ? id : "";
    world.querySelectorAll(".is-selected").forEach((node) => node.classList.remove("is-selected"));
    updateSwitch(current);
    if (!current) {
      app.dataset.drawer = "closed";
      return;
    }
    nodeFor(current)?.classList.add("is-selected");
    const wasOpen = app.dataset.drawer === "open";
    drawerBody.innerHTML = drawerHtml(p(current), { view: "fan", focusId: focus.id });
    drawerBody.scrollTop = 0;
    app.dataset.drawer = "open";
    if (!wasOpen) app.dataset.sheet = "half";
    // Wait a frame for the drawer to take its place, then keep the person in view.
    requestAnimationFrame(() => requestAnimationFrame(() => reveal(current)));
  }
  activeView = {
    accepts: (next) => next.name === "fan" && (p(next.arg) || p(archive.rootId)).id === focus.id,
    show: (next) => select(next.rest),
  };
  const onEscape = (event) => {
    if (event.key === "Escape" && app.dataset.drawer === "open") close();
  };
  document.addEventListener("keydown", onEscape);
  teardown.push(() => document.removeEventListener("keydown", onEscape));
  claimLinks(app);
  wireSheet(app, drawer, close);
  fit(false);
  if (current) requestAnimationFrame(() => reveal(current, false));
  updateSwitch(current);

  document.querySelector("#zoom-in").addEventListener("click", () => pz.zoomBy(1.3));
  document.querySelector("#zoom-out").addEventListener("click", () => pz.zoomBy(1 / 1.3));
  document.querySelector("#zoom-fit").addEventListener("click", () => fit(true));
  world.addEventListener("focusin", (event) => {
    const node = event.target.closest(".fan-sector, .fan-centre");
    if (node) reveal(node.dataset.id);
  });
  viewport.addEventListener("scroll", () => { viewport.scrollLeft = 0; viewport.scrollTop = 0; });
  activeView.resize = () => {
    app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
    fit(false);
    if (current) reveal(current, false);
  };
}

/** Hash → route, for links that a view can answer without being rebuilt. */
function routeOf(href) {
  const hash = decodeURIComponent(String(href || "#/").replace(/^#/, ""));
  const parts = hash.split("/").filter(Boolean);
  return { name: parts[0] || "home", arg: parts[1] || "", rest: parts[2] || "" };
}

/**
 * The tree and the fan answer a change of selection in place: the drawer and the
 * highlight change, the view glides, and the Back button is not filled with people.
 */
function claimLinks(app) {
  app.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#/']");
    if (!link || !activeView) return;
    const href = link.getAttribute("href");
    const next = routeOf(href);
    if (!activeView.accepts(next)) return;
    event.preventDefault();
    history.replaceState(history.state, "", href);
    activeView.show(next);
  });
}

/** Mobile bottom sheet: a handle to drag up for more, or down to close. */
function wireSheet(app, drawer, onClose) {
  const bar = drawer.querySelector(".drawer-bar");
  let start = null;
  bar.addEventListener("pointerdown", (event) => {
    if (window.innerWidth > 900 || event.target.closest("a, button")) return;
    start = { y: event.clientY, sheet: app.dataset.sheet };
    bar.setPointerCapture(event.pointerId);
  });
  bar.addEventListener("pointermove", (event) => {
    if (!start) return;
    const dy = event.clientY - start.y;
    drawer.style.transform = `translateY(${Math.max(-40, dy)}px)`;
  });
  const end = (event) => {
    if (!start) return;
    const dy = event.clientY - start.y;
    drawer.style.transform = "";
    if (dy < -40) app.dataset.sheet = "full";
    else if (dy > 70) {
      if (start.sheet === "full") app.dataset.sheet = "half";
      else onClose();
    } else if (Math.abs(dy) < 6) app.dataset.sheet = app.dataset.sheet === "full" ? "half" : "full";
    start = null;
  };
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
}

/** The visible band of a canvas view: below the top controls, left of the drawer, above the sheet. */
function freeAreaFor(app, viewport, { left = 0 } = {}) {
  return () => {
    const box = viewport.getBoundingClientRect();
    const narrow = window.innerWidth <= 900;
    const open = app.dataset.drawer === "open";
    const hud = app.querySelector(".tree-hud-top");
    const drawer = app.querySelector(".tree-drawer");
    const keyStrip = app.querySelector(".fan-key-strip");
    let top = 12;
    if (hud && !(narrow && open)) top = Math.max(top, hud.getBoundingClientRect().bottom - box.top + 10);
    let right = box.width - 8;
    let bottom = box.height - 12;
    // The drawer may still be sliding in: use its resting size, not where it is this frame.
    if (open && drawer) {
      if (narrow) bottom = Math.min(bottom, box.height - drawer.offsetHeight - 8);
      else right = Math.min(right, box.width - drawer.offsetWidth - 8);
    }
    // The zoom column on the right, and the fan's key strip along the foot.
    const side = app.querySelector(".tree-hud-side");
    if (side?.offsetParent && !narrow) right = Math.min(right, side.getBoundingClientRect().left - box.left - 8);
    if (side?.offsetParent && narrow && !open) bottom = Math.min(bottom, side.getBoundingClientRect().top - box.top - 6);
    if (keyStrip?.offsetParent) bottom = Math.min(bottom, keyStrip.getBoundingClientRect().top - box.top - 6);
    return { left: narrow ? 6 : left, top, right, bottom: Math.max(top + 80, bottom) };
  };
}

/** Draw the highlighted line generation by generation, from Elodie outward. */
function drawLineage(paths, genOf) {
  if (prefersReducedMotion()) return;
  const ordered = paths.filter((path) => path.classList.contains("link-parent") || path.classList.contains("link-birth") || path.classList.contains("link-adopted"));
  if (!ordered.length) return;
  const gens = ordered.map((path) => genOf(path));
  const low = Math.min(...gens);
  ordered.forEach((path, i) => {
    const length = path.getTotalLength?.() || 0;
    if (!length || !path.animate) return;
    path.style.strokeDasharray = `${length}`;
    const animation = path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
      duration: 460,
      delay: 80 + (gens[i] - low) * 150,
      easing: "cubic-bezier(0.3, 0.7, 0.2, 1)",
      fill: "backwards",
    });
    animation.onfinish = () => { path.style.strokeDasharray = ""; };
  });
}

function wireTree(selectedId) {
  const app = document.querySelector("#tree-app");
  const world = document.querySelector("#tree-world");
  const viewport = document.querySelector("#tree-viewport");
  const rail = document.querySelector("#tree-rail");
  const drawer = document.querySelector("#tree-drawer");
  const drawerBody = drawer.querySelector(".drawer-body");
  const header = document.querySelector(".site-header");
  const setHeight = () => app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
  setHeight();
  const mode = sessionStorage.getItem("tree-mode") || "direct";
  const shownIds = visibleIds(archive, mode);
  let current = "";
  const layout = mountTree(world, archive, mode, (id) => {
    const href = `#/tree/${encodeURIComponent(id)}`;
    history.replaceState(history.state, "", href);
    select(id);
  }, { kinship });
  world.querySelectorAll(".tree-node[data-born]").forEach((anchor) => {
    const era = eraForYear(content, Number(anchor.dataset.born));
    if (era) anchor.dataset.palette = era.palette;
  });
  world.querySelectorAll(".tree-node").forEach((anchor) => anchor.setAttribute("draggable", "false"));
  const railText = (gen) => {
    if (gen === 0) return "Elodie's generation";
    if (gen === 1) return "Parents";
    if (gen === 2) return "Grandparents";
    if (gen === 3) return "Great-grandparents";
    return `${gen - 2}× great-grandparents`;
  };
  rail.innerHTML = layout.labels.map((label) => `<span class="rail-label" data-y="${label.y}">${esc(railText(label.gen))}</span>`).join("");
  const railLabels = [...rail.querySelectorAll(".rail-label")];
  const nodeById = new Map(layout.nodes.map((node) => [node.id, node]));
  const anchors = new Map([...world.querySelectorAll(".tree-node")].map((anchor) => [anchor.dataset.id, anchor]));
  const links = [...world.querySelectorAll(".link")];

  const ancestorsOf = (id) => {
    const set = new Set();
    const stack = [id];
    while (stack.length) {
      for (const parent of p(stack.pop())?.parents || []) {
        if (!set.has(parent.id)) { set.add(parent.id); stack.push(parent.id); }
      }
    }
    return set;
  };
  const descendantsOf = (id) => {
    const set = new Set();
    const stack = [id];
    while (stack.length) {
      for (const child of p(stack.pop())?.children || []) {
        if (!set.has(child.id)) { set.add(child.id); stack.push(child.id); }
      }
    }
    return set;
  };
  const rootLine = ancestorsOf(archive.rootId);
  rootLine.add(archive.rootId);
  const highlightKin = (id) => {
    const kin = ancestorsOf(id);
    kin.add(id);
    for (const below of descendantsOf(id)) if (rootLine.has(below)) kin.add(below);
    world.classList.add("has-focus");
    for (const [key, anchor] of anchors) {
      anchor.classList.toggle("is-kin", kin.has(key));
      anchor.classList.toggle("is-selected", key === id);
    }
    const lit = [];
    for (const path of links) {
      const from = (path.dataset.from || "").split("+");
      const on = kin.has(path.dataset.to || "") && from.some((item) => kin.has(item));
      path.classList.toggle("is-kin", on);
      if (on) lit.push(path);
    }
    drawLineage(lit, (path) => p(path.dataset.to)?.gen ?? 0);
    const selectedGen = p(id)?.gen ?? 0;
    const lowest = Math.min(selectedGen, ...[...kin].map((key) => p(key)?.gen ?? selectedGen));
    glowCards([...kin].filter((key) => key !== id).map((key) => anchors.get(key)).filter(Boolean), (card) => (p(card.dataset.id)?.gen ?? 0) - lowest, { step: 150, delay: 380 });
  };
  const clearKin = () => {
    world.classList.remove("has-focus");
    world.querySelectorAll(".is-kin, .is-selected").forEach((item) => item.classList.remove("is-kin", "is-selected"));
  };

  // View: pan, zoom, level of detail, and generation labels that move with the tree.
  let lod = "";
  const onView = (view) => {
    const next = view.k < 0.42 ? "far" : view.k < 0.68 ? "mid" : "near";
    if (next !== lod) { lod = next; world.dataset.lod = next; }
    const height = viewport.clientHeight;
    // On a phone the cards reach the left edge, so the label sits in the gap above its row.
    const lift = viewport.clientWidth <= 600 ? -(NODE_H / 2) * view.k - 14 : 0;
    for (const label of railLabels) {
      const y = view.y + Number(label.dataset.y) * view.k + lift;
      label.style.transform = `translateY(${y.toFixed(1)}px)`;
      label.hidden = y < 70 || y > height - 20;
    }
  };
  const close = () => {
    history.replaceState(history.state, "", "#/tree");
    select("");
  };
  const pz = createPanZoom(viewport, world, {
    min: 0.1,
    max: 2.5,
    onChange: onView,
    freeArea: freeAreaFor(app, viewport, { left: 150 }),
    onTap: (event) => {
      if (!event.target.closest(".tree-node") && app.dataset.drawer === "open") close();
    },
    onDoubleTap: (event, point) => {
      if (event.target.closest(".tree-node")) return;
      pz.zoomAt(point.x, point.y, 1.6, { animate: true, duration: 360 });
    },
  });
  const homeView = (animate) => {
    // Readable from the start: Elodie near the foot, names at 13 px or more.
    const root = nodeById.get(archive.rootId) || layout.nodes[0];
    const free = pz.area();
    const k = Math.max(0.82, Math.min(1, (free.height - 40) / (root.h * 5)));
    return pz.set({ k, x: free.cx - (root.x + root.w / 2) * k, y: free.bottom - 24 - (root.y + root.h) * k }, { animate });
  };
  const flyTo = (id) => {
    const node = nodeById.get(id);
    if (!node) return;
    const k = Math.max(pz.state.k, 0.85);
    pz.centreOn(node.x + node.w / 2, node.y + node.h / 2, k, { animate: true, duration: 680 });
  };
  const updateSwitch = (id) => {
    const target = id ? p(id) : null;
    const fanLink = app.querySelector('[data-switch="fan"]');
    const treeLink = app.querySelector('[data-switch="tree"]');
    if (fanLink) fanLink.href = target && target.parents.length ? `#/fan/${encodeURIComponent(target.id)}` : "#/fan";
    if (treeLink) treeLink.href = target ? `#/tree/${encodeURIComponent(target.id)}` : "#/tree";
  };
  function select(id, { fly = true } = {}) {
    if (id && !p(id)) {
      // No such person: say nothing more here (the notice has), and keep the plain tree.
      history.replaceState(history.state, "", "#/tree");
      id = "";
    }
    if (id && !shownIds.has(id) && sessionStorage.getItem("tree-mode") !== "full") {
      // Not in Close family: show everyone, then choose them.
      sessionStorage.setItem("tree-mode", "full");
      history.replaceState(history.state, "", `#/tree/${encodeURIComponent(id)}`);
      render();
      return;
    }
    const changed = id !== current;
    current = id || "";
    updateSwitch(current);
    if (!current) {
      app.dataset.drawer = "closed";
      clearKin();
      return;
    }
    const wasOpen = app.dataset.drawer === "open";
    if (changed || !drawerBody.innerHTML) drawerBody.innerHTML = drawerHtml(p(current), { view: "tree" });
    drawerBody.scrollTop = 0;
    app.dataset.drawer = "open";
    if (!wasOpen) app.dataset.sheet = "half";
    highlightKin(current);
    if (fly) requestAnimationFrame(() => flyTo(current));
  }

  activeView = {
    accepts: (next) => next.name === "tree",
    show: (next) => select(next.arg || ""),
  };
  claimLinks(app);
  wireSheet(app, drawer, close);

  if (selectedId) {
    homeView(false);
    select(selectedId, { fly: false });
    if (current) requestAnimationFrame(() => flyTo(current));
  } else {
    homeView(false);
    clearKin();
  }

  document.querySelector("#zoom-in").addEventListener("click", () => pz.zoomBy(1.25));
  document.querySelector("#zoom-out").addEventListener("click", () => pz.zoomBy(1 / 1.25));
  document.querySelector("#zoom-fit").addEventListener("click", () => homeView(true));
  document.querySelector("#zoom-all").addEventListener("click", () => {
    pz.fitBox({ x: 0, y: 0, width: layout.width, height: layout.height }, { pad: 24, maxK: 1, minK: 0.1, animate: true, duration: 700 });
  });
  document.querySelectorAll(".mode-btn[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.mode === mode) return;
      sessionStorage.setItem("tree-mode", button.dataset.mode);
      render();
    });
  });

  // Search
  const search = document.querySelector("#tree-search");
  const results = document.querySelector("#tree-results");
  const everyone = archive.people.map((person) => ({ id: person.id, name: person.displayName, years: person.years, key: `${person.displayName} ${person.qualifier || ""} ${kinship.get(person.id) || ""}`.toLowerCase() }));
  // A combobox: the list follows typing, arrow keys move through it, Enter chooses.
  let active = -1;
  const options = () => [...results.querySelectorAll("[role=option]")];
  const setOpen = (open) => {
    results.hidden = !open;
    search.setAttribute("aria-expanded", String(open));
    if (!open) { active = -1; search.removeAttribute("aria-activedescendant"); }
  };
  const highlight = (index) => {
    const list = options();
    if (!list.length) return;
    active = (index + list.length) % list.length;
    list.forEach((option, i) => option.setAttribute("aria-selected", String(i === active)));
    search.setAttribute("aria-activedescendant", list[active].id);
    list[active].scrollIntoView({ block: "nearest" });
  };
  const showResults = () => {
    const query = search.value.trim().toLowerCase();
    if (!query) { results.innerHTML = ""; setOpen(false); return; }
    const hits = everyone.filter((item) => item.key.includes(query)).slice(0, 8);
    results.innerHTML = hits.length
      ? hits.map((item, i) => `<li role="option" id="tree-hit-${i}" aria-selected="false" data-id="${esc(item.id)}"><span>${esc(item.name)}</span><span class="fine">${esc(item.years)}</span></li>`).join("")
      : `<li class="hud-none" role="presentation">No one by that name in the file.</li>`;
    active = -1;
    search.removeAttribute("aria-activedescendant");
    setOpen(true);
  };
  const choose = (id) => {
    setOpen(false);
    search.value = "";
    search.blur();
    history.replaceState(history.state, "", `#/tree/${encodeURIComponent(id)}`);
    select(id);
  };
  search.addEventListener("input", showResults);
  search.addEventListener("focus", showResults);
  search.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (results.hidden) showResults();
      highlight(active + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter") {
      const option = options()[Math.max(0, active)];
      if (option) { event.preventDefault(); choose(option.dataset.id); }
    } else if (event.key === "Escape") {
      setOpen(false);
      search.blur();
    }
  });
  results.addEventListener("pointerdown", (event) => event.preventDefault());
  results.addEventListener("click", (event) => {
    const option = event.target.closest("[role=option][data-id]");
    if (option) choose(option.dataset.id);
  });
  app.addEventListener("click", (event) => {
    if (!event.target.closest(".hud-search")) setOpen(false);
  }, { capture: true });
  const onEscape = (event) => {
    if (event.key === "Escape" && app.dataset.drawer === "open" && !event.target.closest("input")) close();
  };
  document.addEventListener("keydown", onEscape);
  teardown.push(() => document.removeEventListener("keydown", onEscape));
  // Pan and zoom are transforms: the viewport itself must never scroll, even when focus moves.
  viewport.addEventListener("scroll", () => { viewport.scrollLeft = 0; viewport.scrollTop = 0; });
  world.addEventListener("focusin", (event) => {
    const id = event.target.closest?.(".tree-node")?.dataset.id;
    const node = id ? nodeById.get(id) : null;
    if (!node) return;
    const free = pz.area();
    const { x, y, k } = pz.state;
    const left = x + node.x * k;
    const top = y + node.y * k;
    if (left < free.left || top < free.top || left + node.w * k > free.right || top + node.h * k > free.bottom) {
      pz.centreOn(node.x + node.w / 2, node.y + node.h / 2, k, { animate: true, duration: 320 });
    }
  });
  activeView.resize = () => {
    setHeight();
    if (current) flyTo(current);
    else homeView(false);
  };
}

function wireTimeline() {
  const family = familyEvents();
  const world = WORLD_EVENTS.map((event) => ({ ...event, kind: "world" }));
  const all = [...family, ...world].sort((a, b) => a.sort - b.sort);
  const list = document.querySelector("#timeline");
  const slider = document.querySelector("#year-slider");
  const readout = document.querySelector("#year-readout");
  let filter = "all";
  const draw = () => {
    const limit = Number(slider.value);
    readout.textContent = String(limit);
    list.innerHTML = all.map((event) => {
      const hidden = (filter !== "all" && event.kind !== filter) || Math.floor(event.sort / 10000) > limit;
      const body = event.href ? `<a href="${event.href}">${esc(event.title)}</a>` : esc(event.title);
      const chapter = event.chapter ? ` <a class="fine" href="#/world/${event.chapter}">Place chapter</a>` : "";
      return `<article class="event event-${event.kind}" ${hidden ? "hidden" : ""}>
        <p class="event-year">${esc(event.year)}</p>
        <div>
          <h2>${body}${event.confidence ? ` ${badge(event.confidence)}` : ""}</h2>
          <p>${esc(event.text)}${chapter}</p>
          <p class="fine">${event.kind === "family" ? "From the archive" : "World history"}</p>
        </div>
      </article>`;
    }).join("");
  };
  document.querySelectorAll(".filter-btn").forEach((button) => {
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      document.querySelectorAll(".filter-btn").forEach((item) => item.classList.toggle("is-on", item === button));
      draw();
    });
  });
  slider.addEventListener("input", draw);
  draw();
  const undated = document.querySelector("#undated");
  const people = undatedDeaths();
  undated.innerHTML = people.length
    ? people.map((person) => `<li>${personLink(person.id)} — ${esc(person.years)}</li>`).join("")
    : "<li>Every death in the file has a date.</li>";
}

async function wireMap() {
  const canvas = document.querySelector("#map-canvas");
  const error = document.querySelector("#map-error");
  const toggle = document.querySelector("#atlas-toggle");
  try {
    const handle = await mountMap(canvas, archive);
    toggle.addEventListener("change", () => handle.setAtlas(toggle.checked));
    requestAnimationFrame(() => handle.map.invalidateSize());
  } catch (err) {
    error.hidden = false;
    error.textContent = "The map tiles did not load. The lists below are the same places, in words.";
  }
}

let chapterScroll = null;

function wireChapter() {
  if (chapterScroll) {
    document.removeEventListener("scroll", chapterScroll);
    chapterScroll = null;
  }
  const tone = document.querySelector("#photo-tone");
  const shoreButton = document.querySelector("#shore-toggle");
  tone?.addEventListener("click", () => {
    document.body.classList.toggle("photos-natural");
    const natural = document.body.classList.contains("photos-natural");
    localStorage.setItem("photos-natural", natural ? "1" : "0");
    tone.textContent = natural ? "Tone the photographs" : "Full colour photographs";
  });
  shoreButton?.addEventListener("click", () => {
    shoreOn = !shoreOn;
    sessionStorage.setItem("shore", shoreOn ? "on" : "off");
    shoreButton.setAttribute("aria-pressed", shoreOn ? "true" : "false");
    shoreButton.textContent = shoreOn ? "Shore sound on" : "Shore sound off";
    if (shoreOn) playShore();
    else pauseShore();
  });
  const article = document.querySelector(".chapter");
  const bar = article?.querySelector(".read-progress span");
  const progress = article?.querySelector(".read-progress");
  if (progress && bar && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    progress.hidden = false;
    const onScroll = () => {
      const rect = article.getBoundingClientRect();
      const total = article.offsetHeight - window.innerHeight;
      const seen = Math.min(1, Math.max(0, -rect.top / (total || 1)));
      bar.style.transform = `scaleX(${seen})`;
    };
    chapterScroll = onScroll;
    document.addEventListener("scroll", chapterScroll, { passive: true });
    onScroll();
  }
}

function playShore() {
  if (!shore) {
    shore = new Audio("assets/audio/shore.mp3");
    shore.loop = true;
    shore.volume = 0.35;
  }
  shore.play().catch(() => {});
}

function pauseShore() {
  shore?.pause();
}

wireFilmPlayer(() => {
  pauseShore();
  pauseAmbience();
});

navToggle?.addEventListener("click", () => {
  const open = siteNav.dataset.open !== "true";
  siteNav.dataset.open = open ? "true" : "false";
  navToggle.setAttribute("aria-expanded", open ? "true" : "false");
});

window.addEventListener("hashchange", () => {
  clearTimeout(scrollSave);
  const next = route();
  if (!next) return;
  if (activeView?.accepts(next)) {
    activeView.show(next);
    return;
  }
  render();
});

// Remember how far down each page the reader was, for Back.
history.scrollRestoration = "manual";
let scrollSave = 0;
window.addEventListener("scroll", () => {
  clearTimeout(scrollSave);
  scrollSave = setTimeout(() => {
    if (document.body.classList.contains("in-tree")) return;
    history.replaceState({ ...(history.state || {}), scrollY: Math.round(window.scrollY) }, "");
  }, 150);
}, { passive: true });

// One resize handler: the canvas views refit, everything else reflows by itself.
let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => activeView?.resize?.(), 120);
});

async function boot() {
  if (localStorage.getItem("photos-natural") === "1") document.body.classList.add("photos-natural");
  shoreOn = sessionStorage.getItem("shore") === "on";
  main.innerHTML = `<p class="loading">Reading the archive…</p>`;
  try {
    const [gedcom, peopleMd, questions, creditFile] = await Promise.all([
      fetch("data/tree-public.ged", { cache: "no-cache" }).then((response) => {
        if (!response.ok) throw new Error("GEDCOM");
        return response.text();
      }),
      fetch("data/people-public.md", { cache: "no-cache" }).then((response) => response.text()),
      fetch("data/open-questions-public.md", { cache: "no-cache" }).then((response) => response.text()),
      fetch("assets/credits.json", { cache: "no-cache" }).then((response) => response.json()).catch(() => null),
    ]);
    archive = attachNarratives(buildArchive(gedcom), peopleMd);
    kinship = buildKinship(archive);
    questionsMd = questions;
    credits = creditFile;
    setCredits(creditFile);
    content = await loadContent();
    if (!archive.rootId) throw new Error("Elodie is not in the file.");
    render();
  } catch (error) {
    main.innerHTML = `<section class="page-head"><h1>The archive did not open</h1><p>${esc(error.message || "Unknown error")}. The page expected <code>data/tree-public.ged</code> beside it.</p></section>`;
  }
}

boot();

import { attachNarratives, buildArchive, generationLabel, geography } from "./gedcom.js";
import { CHAPTERS, chapterById } from "./worlds.js";
import { fitTree, monogram, mountTree, nodeDetail, shortPlace, visibleIds } from "./tree.js";
import { buildKinship } from "./kinship.js";
import { DEPTH_LABELS, REGIONS, ancestorDepth, birthFact, birthPlaceOf, depthOf, mountFan, regionOf } from "./fan.js";
import { mapAreas, mountMap, peopleAt, unmountMap } from "./map.js";
import { eraForYear, loadContent, lifespan, tradesFor } from "./content.js";
import { esc, figure, filmBlock, reel, setCredits, setSwitch, switchButton, trackHeaderHeight, wireFilmPlayer, wireReels } from "./media.js";
import { renderJourney, unwireJourney, wireJourney } from "./journey.js";
import { renderTrade, renderTrades } from "./trades.js";
import { renderLifelines } from "./lifelines.js";
import { lifeHtml } from "./lifeandtimes.js";
import { pauseAmbience, resumeAmbience } from "./ambience.js";

const main = document.querySelector("#content");
const navToggle = document.querySelector("#nav-toggle");
const siteNav = document.querySelector("#site-nav");

let archive = null;
let kinship = new Map();
let credits = null;
let content = { eras: [], trades: [], lives: new Map(), erasById: new Map(), tradesById: new Map() };
let stopReels = null;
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
  // One link per person, however many of their facts name the place. The facts are in the link's tooltip.
  const people = new Map();
  let facts = 0;
  for (const marker of markers) {
    for (const person of peopleAt(marker)) {
      if (!people.has(person.personId)) people.set(person.personId, []);
      people.get(person.personId).push(...person.facts.map((hit) => `${hit.fact.toLowerCase()}${hit.date ? ` ${hit.date}` : ""} (${hit.confidence})`));
      facts += person.facts.length;
    }
  }
  const names = [...people.entries()].map(([id, list]) => {
    const person = p(id);
    if (!person) return "";
    const extra = person.qualifier ? ` (${person.qualifier})` : "";
    return `<a href="#/person/${encodeURIComponent(id)}" title="${esc(list.join("; "))}">${esc(person.displayName)}${esc(extra)}</a>`;
  }).filter(Boolean);
  const count = `${facts} ${facts === 1 ? "fact" : "facts"} about ${people.size} ${people.size === 1 ? "person" : "people"}`;
  const list = names.length > 8
    ? `<details class="place-names"><summary>Show the ${people.size} names</summary><p>${names.join(", ")}</p></details>`
    : ` <span class="place-names">${names.join(", ")}</span>`;
  if (markers.every((marker) => marker.unverified)) {
    return `<div class="place-flag place-flag-guess"><p><strong>Named only in an unverified note</strong>: ${count}.${names.length > 8 ? "" : list}</p>${names.length > 8 ? list : ""}</div>`;
  }
  if (markers.every((marker) => marker.countryOnly)) {
    return `<div class="place-flag"><p><strong>The file gives the country and no town</strong>: ${count}.${names.length > 8 ? "" : list}</p>${names.length > 8 ? list : ""}</div>`;
  }
  return `<div class="place-flag"><p><strong>Recorded here in the file</strong>: ${count}.${names.length > 8 ? "" : list}</p>${names.length > 8 ? list : ""}</div>`;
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
    <div class="chapter-top">
    <header class="chapter-hero">
      <p class="kicker">General history · ${esc(chapter.years)}</p>
      <h1>${esc(chapter.title)}</h1>
      <p class="lede">${esc(chapter.region)}</p>
      <p>${esc(chapter.intro)}</p>
      ${recordedNames(chapter)}
      <div class="chapter-tools">
        ${switchButton("photo-tone", "Pictures in full colour", document.body.classList.contains("photos-natural"))}
        ${switchButton("shore-toggle", "Shore sound", shoreOn)}
      </div>
      <p class="fine">Shore sound is a short recording of waves, off until you ask for it. It is not a historical recording of the place. <a href="#/credits">Credits</a>.</p>
    </header>
    ${filmBlock(chapter.film)}
    </div>
    ${sections}
    ${filmBlock(chapter.film2)}
    <p class="back-line"><a href="#/worlds">All places</a> · <a href="#/map">Map</a></p>
  </article>`;
}

function familyEvents() {
  // A marriage is on both spouses' records. It is one event here, naming both.
  const events = [];
  const marriages = new Map();
  for (const person of archive.people) {
    if (person.living) continue;
    for (const fact of person.publicFacts) {
      if (!fact.date?.sort) continue;
      if (fact.tag === "MARR") {
        const key = `${fact.date.sort}|${fact.place || ""}`;
        const known = marriages.get(key);
        if (known) {
          if (!known.people.includes(person)) known.people.push(person);
          continue;
        }
        const event = { sort: fact.date.sort, year: String(fact.date.year), fact, people: [person], confidence: fact.confidence, kind: "family" };
        marriages.set(key, event);
        events.push(event);
        continue;
      }
      events.push({ sort: fact.date.sort, year: String(fact.date.year), fact, people: [person], confidence: fact.confidence, kind: "family" });
    }
  }
  // Where only one spouse's copy carries the date, name the other from the family record,
  // but never a living spouse: no dates are shown against the living.
  for (const event of marriages.values()) {
    if (event.people.length > 1) continue;
    const [person] = event.people;
    const family = archive.families.find((item) => item.marriage?.date?.sort === event.sort && (item.husb === person.id || item.wife === person.id));
    const other = family && p(family.husb === person.id ? family.wife : family.husb);
    if (other && !other.living) event.people.push(other);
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

function route() {
  const hash = decodeURIComponent((location.hash || "#/").replace(/^#/, ""));
  const parts = hash.split("/").filter(Boolean);
  return { name: parts[0] || "home", arg: parts[1] || "", rest: parts[2] || "" };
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
  hits.sort((a, b) => Math.abs(a.dist) - Math.abs(b.dist) || a.date.year - b.date.year);
  const exact = hits.filter((hit) => hit.dist === 0);
  const list = (exact.length >= 2 ? exact : hits).slice(0, 8);
  // One date is not a strip.
  if (list.length < 2) return "";
  const onlyToday = list.every((hit) => hit.dist === 0);
  const longDate = today.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const title = onlyToday ? `On this day, ${longDate}` : "This week in the family";
  const item = (hit) => {
    const spouse = hit.fact.tag === "MARR" && hit.person.spouses.length === 1 ? p(hit.person.spouses[0].id) : null;
    const who = spouse ? `${hit.person.displayName} and ${spouse.displayName}` : hit.person.displayName;
    // The anniversary can fall in next year (late December) or last year (early January).
    const anniversary = new Date(today.getFullYear(), today.getMonth(), today.getDate() + hit.dist);
    const ago = anniversary.getFullYear() - hit.date.year;
    const when = hit.dist === 0 ? `${ago} years ago today` : `${ago} years on ${anniversary.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`;
    return `<a href="#/person/${encodeURIComponent(hit.person.id)}"><span class="today-year">${hit.date.year}</span><span class="today-what">${esc(who)} ${hit.verb}${hit.fact.place ? `, ${esc(shortPlace(hit.fact.place))}` : ""}<span class="today-ago">${esc(when)}</span></span></a>`;
  };
  if (list.length === 2) {
    return `<section class="today today-line" aria-label="${esc(title)}">
      <p class="kicker">${esc(title)}</p>
      <ul class="today-list">${list.map((hit) => `<li>${item(hit)}</li>`).join("")}</ul>
    </section>`;
  }
  return `<section class="today" aria-label="${esc(title)}">
    <div><p class="kicker">${esc(title)}</p><h2>${onlyToday ? "Anniversaries" : "Dates within a few days"}</h2><p class="fine">Only dates the file gives in full.</p></div>
    <ul class="today-list">${list.map((hit) => `<li>${item(hit)}</li>`).join("")}</ul>
  </section>`;
}

function renderHome() {
  const living = archive.people.filter((person) => person.living).length;
  const deceased = archive.people.length - living;
  // A marriage sits on both spouses' records: count it once.
  const counted = new Set();
  let confirmed = 0;
  for (const person of archive.people) {
    for (const fact of person.publicFacts) {
      if (fact.confidence !== "confirmed") continue;
      if (fact.tag === "MARR") {
        const key = `${fact.date?.sort ?? fact.date?.display ?? ""}|${fact.place || ""}`;
        if (counted.has(key)) continue;
        counted.add(key);
      }
      confirmed += 1;
    }
  }
  const spans = archive.people.map(lifespan).filter(Boolean);
  const earliest = spans.length ? Math.min(...spans.map((span) => span.recordedStart)) : null;
  const latest = content.eras[0]?.to ?? new Date().getFullYear();
  // Generations on file: the longest line of parent links up from Elodie.
  const depth = new Map([[archive.rootId, 0]]);
  const queue = [archive.rootId];
  while (queue.length) {
    const id = queue.shift();
    for (const parent of p(id)?.parents || []) {
      if (depth.has(parent.id)) continue;
      depth.set(parent.id, depth.get(id) + 1);
      queue.push(parent.id);
    }
  }
  const generations = Math.max(0, ...depth.values());
  // Large landscape pictures only: the hero is screen-wide.
  const heroReel = ["canterbury-cathedral-1890.jpg", "singapore-c1880-2.jpg", "lyttelton-nz.jpg", "christchurch-square-c1910.jpg"];
  const eraStrip = content.eras.map((era) => {
    const image = (era.images || [])[0];
    return `<a class="era-stop era-stop-${esc(era.palette)}" data-palette="${esc(era.palette)}" href="#/journey/${esc(era.id)}">
      ${image ? `<img src="assets/images/${esc(image)}" alt="" loading="lazy" decoding="async">` : ""}
      <span class="era-stop-years">${esc(era.years)}</span>
      <span class="era-stop-title">${esc(era.title)}</span>
    </a>`;
  }).join("");
  const tradeStrip = content.trades.slice(0, 7).map((trade) => `<a class="chip" href="#/trade/${esc(trade.id)}">${esc(trade.title)}</a>`).join("");
  const card = (href, title, text) => `<a class="card" href="${href}"><h2>${title}</h2><p>${text}</p><span class="card-cue" aria-hidden="true">Open <span class="card-arrow">→</span></span></a>`;
  return `<section class="hero hero-reel">
    <div class="hero-backdrop">${reelHtml(heroReel)}</div>
    <div class="hero-copy">
      <p class="eyebrow">${esc(latest)} back to ${esc(earliest ?? "")}${generations ? ` · ${generations} generations on file` : ""}</p>
      <h1>Where you come from</h1>
      <p class="lede">A record of your family made only from the archive set aside for you, and around it the world each of them lived in: the oyster town, the carpenter's yard, the service cookhouse, the garden city.</p>
      <div class="hero-doors">
        <a class="hero-door" href="#/journey">
          <span class="hero-door-title">Walk back through time <span class="card-arrow" aria-hidden="true">→</span></span>
          <span class="hero-door-line">Nine stops, from Elodie's Christchurch to a Kentish parish in the 1670s.</span>
        </a>
        <a class="hero-door" href="#/constellation">
          <span class="hero-door-title">Fly through deep time <span class="card-arrow" aria-hidden="true">→</span></span>
          <span class="hero-door-line">Every person in the file at once, in 3D: the nearer, the more recent. Fly in to go back.</span>
        </a>
      </div>
      <div class="hero-actions">
        <a class="button button-quiet" href="#/tree">Open the tree</a>
        <a class="button button-quiet" href="#/lifelines">Lifelines</a>
      </div>
      <p class="hero-note">Where a date is missing, it is missing here. Where a story is only a story, it says so.</p>
    </div>
  </section>
  ${onThisDayHtml()}
  <section class="stat-row" aria-label="What the record holds">
    <p class="stat"><strong>${archive.people.length}</strong><span>people in the family record</span></p>
    <p class="stat"><strong>${deceased}</strong><span>who have died, and are shown in full</span></p>
    <p class="stat"><strong>${earliest ?? "—"}</strong><span>the earliest year anyone is recorded</span></p>
    <p class="stat"><strong>${confirmed}</strong><span>facts backed by a record</span></p>
  </section>
  <section class="era-strip-wrap">
    <p class="kicker">Nine stops, from now to the 1670s</p>
    <div class="era-strip">${eraStrip}</div>
  </section>
  <section class="card-grid card-grid-home">
    ${card("#/journey", "The walk back", "Scroll from Elodie's Christchurch to a Kentish parish under William III. Colour fades to sepia to engraving. Every era says who in the family was alive, with film of the time.")}
    ${card("#/trades", "The trades", "Mariner, carpenter, builder and undertaker, farmer at Ash, RAF cook, chef lecturer, historian. What a day was like, what it paid, what it risked.")}
    ${card("#/tree", "The tree", "Elodie at the foot, close family around her. Cards are tinted by the era of a birth. Choose anyone and their line to Elodie lights up.")}
    ${card("#/fan", "The fan", "Every known ancestor in a half-circle, one ring a generation, coloured by era, by birthplace, or by how much the file knows.")}
    ${card("#/people", "The people", "Everyone in the file as a wall of cards: kinship to Elodie, trade, era and how much is recorded, with filters by line, era and place.")}
    ${card("#/lifelines", "Lifelines", "Every dated life on one chart, 1670 to 2030, with what is recorded drawn solid and what is assumed drawn faint.")}
    ${card("#/worlds", "Places", "Whitstable, Canterbury, Christchurch, Singapore and the villages: photographs, film and the life of each town.")}
    ${card("#/stories", "Two stories", "Wallace Harvey, Whitstable's historian, and Brian Bishop, the chef with a family story about Singapore and the bomb.")}
  </section>
  <section class="how">
    <h2>How to read it</h2>
    <ol>
      <li><strong>Confirmed</strong> means the note says confirmed, or the line cites a record and does not call itself a guess.</li>
      <li><strong>Probable</strong> means the note says probable, or the line is in the file without a source of its own.</li>
      <li><strong>Guess</strong> means the note says guess, or the only citation is a user-contributed tree, or the file calls it an unverified family story.</li>
      <li><strong>Inference</strong>, on the "Life and times" of a person and on the trades, is what the time, place and trade let us reasonably assume. It is always labelled, always says why, and is never shown as a fact.</li>
    </ol>
    <p class="fine">Living people stay as the file has them: a given name, and the word Living. <a href="#/about">How the record is kept</a>.</p>
    <p class="fine">The trades in the file so far: ${tradeStrip}</p>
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

function renderTree(selectedId) {
  const mode = sessionStorage.getItem("tree-mode") || "direct";
  const selected = selectedId ? p(selectedId) : null;
  const shown = visibleIds(archive, mode).size;
  return `<div class="tree-app" id="tree-app" data-drawer="${selected ? "open" : "closed"}">
    <div class="tree-viewport" id="tree-viewport" tabindex="0" aria-label="Family tree. Drag to move. Scroll or pinch to zoom. Plus and minus keys also zoom. Arrow keys pan.">
      <div class="tree-world" id="tree-world"></div>
    </div>
    <div class="tree-rail" id="tree-rail" aria-hidden="true"></div>
    <div class="tree-hud tree-hud-top">
      <div class="hud-card hud-title">
        <p class="kicker">Rooted at Elodie</p>
        <h1>The tree</h1>
        <p class="hud-hint">${shown} of ${archive.people.length} people. Drag to move, scroll to zoom, choose anyone to light up the line between them and Elodie. Close family shows every direct line plus aunts, uncles and cousins; Everyone shows the whole file.</p>
      </div>
      <div class="hud-card hud-search">
        <input id="tree-search" type="search" placeholder="Find someone…" aria-label="Find someone on the tree" autocomplete="off" spellcheck="false">
        <ul id="tree-results" class="hud-results" role="listbox" hidden></ul>
      </div>
      <div class="hud-card segmented hud-modes" role="group" aria-label="Who to show">
        <button type="button" class="mode-btn ${mode === "direct" ? "is-on" : ""}" data-mode="direct">Close family</button>
        <button type="button" class="mode-btn ${mode === "full" ? "is-on" : ""}" data-mode="full">Everyone</button>
      </div>
    </div>
    <div class="tree-hud tree-hud-side">
      <button type="button" class="hud-btn" id="zoom-in" aria-label="Zoom in" title="Zoom in">+</button>
      <button type="button" class="hud-btn" id="zoom-out" aria-label="Zoom out" title="Zoom out">−</button>
      <button type="button" class="hud-btn hud-btn-text" id="zoom-fit" title="Centre on Elodie">Elodie</button>
      <button type="button" class="hud-btn hud-btn-text" id="zoom-all" title="Fit the whole tree">All</button>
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
    <aside class="tree-drawer" id="tree-drawer" aria-label="Selected person" aria-live="polite">
      <div class="drawer-bar">
        <a class="drawer-back" href="#/tree" id="drawer-close" aria-label="Close">✕</a>
      </div>
      <div class="drawer-body">${selected ? drawerHtml(selected) : ""}</div>
    </aside>
  </div>`;
}

function drawerHtml(person) {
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
  const parents = person.parents.map((parent) => `<li>${personLink(parent.id)}<span class="fine"> ${esc(parent.pedi || "parent")}</span></li>`).join("");
  const spouses = person.spouses.map((spouse) => `<li>${personLink(spouse.id)}</li>`).join("");
  const children = person.children.map((child) => `<li>${personLink(child.id)}</li>`).join("");
  const siblings = [];
  for (const parent of person.parents) {
    for (const child of p(parent.id)?.children || []) {
      if (child.id !== person.id && !siblings.includes(child.id)) siblings.push(child.id);
    }
  }
  const siblingHtml = siblings.map((id) => `<li>${personLink(id)}</li>`).join("");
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
    <p class="drawer-actions"><a class="button" href="#/person/${encodeURIComponent(person.id)}">Full record${life ? " and life and times" : ""}</a>${person.parents.length ? `<a class="button button-quiet" href="#/fan/${encodeURIComponent(person.id)}">Fan of ancestors</a>` : ""}${location.hash.startsWith("#/fan") ? `<a class="button button-quiet" href="#/tree/${encodeURIComponent(person.id)}">On the tree</a>` : ""}</p>
  </article>`;
}

function kinLine(person, className) {
  if (person.id === archive.rootId) return "";
  const kin = kinship.get(person.id);
  return kin ? `<p class="${className}">${esc(kin)} of Elodie</p>` : "";
}

function renderTimeline() {
  const first = 1670;
  const last = new Date().getFullYear();
  return `<section class="page-head">
    <p class="kicker">Two kinds of event</p>
    <h1>Timeline</h1>
    <p>Family dates come from the GEDCOM. World dates are general history, placed here so a life can be seen against its century. A world event is never a claim that someone in the family was there.</p>
  </section>
  <div class="tl-wrap" id="tl-wrap">
    <div class="timeline-tools" id="tl-tools">
      <div class="segmented" role="group" aria-label="Which events">
        <button type="button" class="filter-btn is-on" data-filter="all" aria-pressed="true">All</button>
        <button type="button" class="filter-btn" data-filter="family" aria-pressed="false">Family</button>
        <button type="button" class="filter-btn" data-filter="world" aria-pressed="false">World</button>
      </div>
      <div class="tl-range" role="group" aria-label="Years">
        <label for="tl-from">From</label>
        <input id="tl-from" type="number" inputmode="numeric" min="${first}" max="${last}" step="1" value="${first}">
        <label for="tl-to">to</label>
        <input id="tl-to" type="number" inputmode="numeric" min="${first}" max="${last}" step="1" value="${last}">
      </div>
      <p class="tl-count" id="tl-count" aria-live="polite"></p>
    </div>
    <div class="timeline" id="timeline"></div>
  </div>
  <section>
    <h2>No date in the file</h2>
    <ul class="open-list" id="undated"></ul>
  </section>`;
}

function renderMapPage() {
  const geo = geography(archive);
  const areas = mapAreas(geo.markers);
  const recorded = geo.markers.map((marker) => {
    const people = peopleAt(marker).map((person) => personLink(person.personId)).join(", ");
    const kind = marker.unverified ? "unverified story" : marker.countryOnly ? "country only, no town" : "recorded place";
    return `<li><strong>${esc(marker.label)}</strong> <span class="fine">${kind}</span><br>${people}</li>`;
  }).join("");
  const pathList = geo.paths.map((path) => `<li><strong>${esc(path.name)}</strong>: ${path.points.map((point) => esc(point.label)).join(" → ")}</li>`).join("");
  const atlas = CHAPTERS.filter((chapter) => chapter.kind === "atlas").map((chapter) => `<li><a href="#/world/${chapter.id}">${esc(chapter.title)}</a></li>`).join("");
  const areaButtons = [
    ...areas.map((area, index) => `<button type="button" class="filter-btn ${index === 0 ? "is-on" : ""}" data-map-area="${esc(area.id)}" aria-pressed="${index === 0 ? "true" : "false"}">${esc(area.label)}${area.unverified ? " (story)" : ""} <span class="fine">${area.people.size}</span></button>`),
    `<button type="button" class="filter-btn" data-map-area="all" aria-pressed="false">Everywhere</button>`,
  ].join("");
  return `<section class="page-head">
    <p class="kicker">Only the places in the file</p>
    <h1>Map</h1>
    <p>Markers are places named on a fact that the gazetteer knows, plus Singapore, which appears only in an unverified note and has no line. A line joins two such places recorded for the same deceased person, in the order of those facts. It is not a route. Towns the file names that are not in the gazetteer stay on the person page.</p>
    <ul class="map-key" aria-label="Key">
      <li><i class="map-swatch map-swatch-place"></i> A place in the file (bigger: more people)</li>
      <li><i class="map-swatch map-swatch-line"></i> Places of one person, joined in order</li>
      <li><i class="map-swatch map-swatch-country"></i> Country only, no town</li>
      <li><i class="map-swatch map-swatch-story"></i> Unverified family story</li>
      <li><i class="map-swatch map-swatch-atlas"></i> Atlas place, general history</li>
    </ul>
    <div class="map-tools">
      <div class="segmented map-areas" role="group" aria-label="Show on the map">${areaButtons}</div>
      <label class="map-toggle" for="atlas-toggle"><input type="checkbox" id="atlas-toggle"> <span>Show atlas places <span class="fine">Exeter, Torbay, Epsom, Dunedin. General history, not family places.</span></span></label>
    </div>
  </section>
  <div id="map-canvas" class="map-canvas" role="region" aria-label="Map of recorded places"></div>
  <p id="map-error" class="fine" hidden></p>
  <div class="map-lists">
    <section><h2>In the archive</h2><ul>${recorded}</ul></section>
    <section><h2>Lines</h2><p class="fine">Each line joins the places recorded for one person, in the order of the facts. None is a traced journey.</p><ul>${pathList || "<li>No person has two different places to join.</li>"}</ul></section>
    <section><h2>Atlas, when switched on</h2><p class="fine">General history. Nobody in the file is recorded in these places.</p><ul>${atlas}</ul></section>
  </div>`;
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

function render() {
  const { name, arg, rest } = route();
  setNav(name === "home" ? "home" : name);
  let html = "";
  if (name === "home" || name === "") html = renderHome();
  else if (name === "people") html = renderPeople();
  else if (name === "person") html = p(arg) ? personArticle(p(arg)) : missing();
  else if (name === "tree") html = renderTree(arg);
  else if (name === "fan") html = renderFan(arg, rest);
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
  document.body.classList.toggle("in-tree", name === "tree" || name === "fan");
  document.body.classList.toggle("in-wall", name === "people");
  if (stopReels) {
    stopReels();
    stopReels = null;
  }
  main.innerHTML = html;
  const heading = main.querySelector("h1");
  if (heading) heading.setAttribute("tabindex", "-1");
  wire(name, arg, rest);
  if (name !== "world") pauseShore();
  else if (shoreOn) playShore();
  if (name === "journey") resumeAmbience();
  else pauseAmbience();
  if (name !== "home") window.scrollTo({ top: 0, behavior: "instant" });
}

function missing() {
  return `<section class="page-head"><h1>Not in this archive</h1><p>That page is not in the file. <a href="#/">Return to the record</a>.</p></section>`;
}

function wire(name, arg, rest) {
  if (name === "home") stopReels = wireReels(main, { interval: 6000 });
  if (name === "people") wirePeople();
  if (name === "fan") wireFan(arg, rest);
  if (name === "tree") wireTree(arg);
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

function renderFan(focusArg, selectedArg) {
  const mode = sessionStorage.getItem("fan-mode") || "era";
  const focus = p(focusArg) || p(archive.rootId);
  const selected = selectedArg ? p(selectedArg) : null;
  const depth = ancestorDepth(archive, focus.id);
  return `<div class="tree-app fan-app" id="fan-app" data-mode="${esc(mode)}" data-drawer="${selected ? "open" : "closed"}">
    <div class="tree-viewport" id="fan-viewport" tabindex="0" aria-label="Ancestor fan. Drag to move. Scroll to zoom. Choose a name for details.">
      <div class="tree-world" id="fan-world"></div>
    </div>
    <div class="tree-hud tree-hud-top">
      <div class="hud-card hud-title">
        <p class="kicker">${focus.id === archive.rootId ? "Rooted at Elodie" : `Centred on ${esc(focus.givn || focus.displayName)}`}</p>
        <h1>The fan</h1>
        <p class="hud-hint">${depth} generation${depth === 1 ? "" : "s"} of ancestors in the file. Each ring is a generation, father's side to the left. Colour is data: the era of a birth, where it happened, or how much the file records. Choose a name for details; double-click to centre the fan there.</p>
      </div>
      <div class="hud-card segmented hud-modes" role="group" aria-label="Colour by">
        <button type="button" class="mode-btn ${mode === "era" ? "is-on" : ""}" data-fan-mode="era">Era</button>
        <button type="button" class="mode-btn ${mode === "region" ? "is-on" : ""}" data-fan-mode="region">Birthplace</button>
        <button type="button" class="mode-btn ${mode === "depth" ? "is-on" : ""}" data-fan-mode="depth">What we know</button>
      </div>
      ${focus.id === archive.rootId ? `<a class="hud-card hud-link" href="#/tree">Open the tree</a>` : `<a class="hud-card hud-link" href="#/fan">Back to Elodie</a>`}
    </div>
    <div class="tree-hud tree-hud-side">
      <button type="button" class="hud-btn" id="zoom-in" aria-label="Zoom in" title="Zoom in">+</button>
      <button type="button" class="hud-btn" id="zoom-out" aria-label="Zoom out" title="Zoom out">−</button>
      <button type="button" class="hud-btn hud-btn-text" id="zoom-fit" title="Fit the fan">Fit</button>
      <button type="button" class="hud-btn hud-btn-text" id="gens-more" title="One more generation">+ ring</button>
      <button type="button" class="hud-btn hud-btn-text" id="gens-less" title="One fewer generation">− ring</button>
    </div>
    <details class="tree-hud tree-legend fan-legend" id="fan-legend-box"${sessionStorage.getItem("fan-key") === "open" ? " open" : ""}>
      <summary>Key</summary>
      <div id="fan-legend"></div>
    </details>
    <aside class="tree-drawer" id="tree-drawer" aria-label="Selected person" aria-live="polite">
      <div class="drawer-bar">
        <a class="drawer-back" href="#/fan/${encodeURIComponent(focus.id)}" id="drawer-close" aria-label="Close">✕</a>
      </div>
      <div class="drawer-body">${selected ? drawerHtml(selected) : ""}</div>
    </aside>
  </div>`;
}

function fanLegend(mode, counts) {
  const row = (colour, label, n) => `<li><i class="swatch" style="background:${colour}"></i><span>${esc(label)}</span>${n !== undefined ? `<span class="fine"> ${n}</span>` : ""}</li>`;
  if (mode === "era") {
    const colours = { colour: "#2a7f9b", kodachrome: "#b8573c", silver: "#6b7681", sepia: "#9a6c35", engraving: "#5a4632" };
    return `<p class="kicker">Era of birth</p><ul class="legend">${content.eras.map((era) => row(colours[era.palette] || "#3a3028", `${era.years} ${era.title}`, counts.get(era.palette) || undefined)).join("")}${row("#3a3028", "No year in the file")}${row("#4a4036", "Living: no dates shown")}</ul>`;
  }
  if (mode === "region") {
    const colours = { kent: "#2a7f9b", devon: "#c2603f", canada: "#5f8a3c", nz: "#7a5aa6", australia: "#d9a441", ireland: "#4f9e8a", england: "#8a6232", other: "#6d6258" };
    return `<p class="kicker">Where they were born</p><ul class="legend">${REGIONS.map((region) => row(colours[region.id], region.label, counts.get(region.id) || 0)).join("")}${row("#3a3028", "No place in the file", counts.get("none") || 0)}</ul>`;
  }
  const colours = ["#3a3028", "#6a4b2e", "#a9742f", "#e0a24a"];
  return `<p class="kicker">How much the file records</p><ul class="legend">${DEPTH_LABELS.map((label, i) => row(colours[i], label, counts.get(String(i)) || 0)).join("")}</ul><p class="legend-note">Dated or placed facts on the record, not the written entries.</p>`;
}

function wireFan(focusArg, selectedArg) {
  const app = document.querySelector("#fan-app");
  const world = document.querySelector("#fan-world");
  const viewport = document.querySelector("#fan-viewport");
  const drawer = document.querySelector("#tree-drawer");
  const header = document.querySelector(".site-header");
  const setHeight = () => app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
  setHeight();
  const focus = p(focusArg) || p(archive.rootId);
  const maxDepth = Math.max(1, ancestorDepth(archive, focus.id));
  const stored = Number(sessionStorage.getItem("fan-gens"));
  const gens = Math.min(maxDepth, Math.max(2, stored || Math.min(window.innerWidth <= 700 ? 4 : 6, maxDepth)));
  const size = mountFan(world, archive, content, focus.id, gens, { selectedId: selectedArg || null, kinship });
  const svg = world.querySelector("svg");

  const legend = document.querySelector("#fan-legend");
  const legendBox = document.querySelector("#fan-legend-box");
  legendBox.addEventListener("toggle", () => sessionStorage.setItem("fan-key", legendBox.open ? "open" : "closed"));
  const drawLegend = () => {
    const mode = app.dataset.mode;
    const attr = mode === "era" ? "palette" : mode === "region" ? "region" : "depth";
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
      app.querySelectorAll("[data-fan-mode]").forEach((other) => other.classList.toggle("is-on", other === button));
      drawLegend();
    });
  }
  document.querySelector("#gens-more").addEventListener("click", () => {
    sessionStorage.setItem("fan-gens", String(Math.min(maxDepth, gens + 1)));
    render();
  });
  document.querySelector("#gens-less").addEventListener("click", () => {
    sessionStorage.setItem("fan-gens", String(Math.max(2, gens - 1)));
    render();
  });
  document.querySelector("#gens-more").disabled = gens >= maxDepth;
  document.querySelector("#gens-less").disabled = gens <= 2;

  // Pan and zoom.
  const state = { x: 0, y: 0, k: 1 };
  const apply = () => {
    world.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.k})`;
  };
  const drawerInset = () => (app.dataset.drawer === "open" && window.innerWidth > 900 ? drawer.offsetWidth : 0);
  const fit = () => {
    const w = viewport.clientWidth - drawerInset();
    const h = viewport.clientHeight;
    const narrow = window.innerWidth <= 700;
    const k = narrow
      ? Math.max(0.3, Math.min(1.1, (h - 230) / size.height))
      : Math.max(0.2, Math.min(2, Math.min((w - 40) / size.width, (h - 150) / size.height)));
    state.k = k;
    state.x = narrow ? w / 2 - size.cx * k : (w - size.width * k) / 2;
    state.y = narrow ? Math.max(150, h - size.height * k - 70) : Math.max(96, (h - size.height * k) / 2 + 30);
    apply();
  };
  const zoomAt = (factor, px, py) => {
    const k = Math.max(0.2, Math.min(4, state.k * factor));
    const ratio = k / state.k;
    state.x = px - (px - state.x) * ratio;
    state.y = py - (py - state.y) * ratio;
    state.k = k;
    apply();
  };
  fit();
  document.querySelector("#zoom-in").addEventListener("click", () => zoomAt(1.3, viewport.clientWidth / 2, viewport.clientHeight / 2));
  document.querySelector("#zoom-out").addEventListener("click", () => zoomAt(1 / 1.3, viewport.clientWidth / 2, viewport.clientHeight / 2));
  document.querySelector("#zoom-fit").addEventListener("click", fit);
  viewport.addEventListener("wheel", (event) => {
    event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    if (event.ctrlKey || Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      zoomAt(event.deltaY < 0 ? 1.1 : 1 / 1.1, event.clientX - rect.left, event.clientY - rect.top);
    } else {
      state.x -= event.deltaX;
      apply();
    }
  }, { passive: false });
  let drag = null;
  viewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, ox: state.x, oy: state.y, moved: false };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    if (drag.moved) {
      state.x = drag.ox + dx;
      state.y = drag.oy + dy;
      apply();
    }
  });
  const endDrag = () => { drag = null; };
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  world.addEventListener("click", (event) => {
    if (drag?.moved) {
      event.preventDefault();
    }
  }, true);
  viewport.addEventListener("click", (event) => {
    if (event.target === viewport || event.target === world || event.target === svg || event.target.classList?.contains("fan-ring")) {
      if (app.dataset.drawer === "open") location.hash = `#/fan/${focus.id}`;
    }
  });
  world.addEventListener("dblclick", (event) => {
    const sector = event.target.closest(".fan-sector");
    if (sector) {
      event.preventDefault();
      location.hash = `#/fan/${sector.dataset.id}`;
    }
  });
  viewport.addEventListener("keydown", (event) => {
    if (event.key === "+" || event.key === "=") zoomAt(1.2, viewport.clientWidth / 2, viewport.clientHeight / 2);
    if (event.key === "-") zoomAt(1 / 1.2, viewport.clientWidth / 2, viewport.clientHeight / 2);
    if (event.key === "Escape" && app.dataset.drawer === "open") location.hash = `#/fan/${focus.id}`;
  });
  if (selectedArg) {
    const node = world.querySelector(`[data-id="${CSS.escape(selectedArg)}"]`);
    if (node) node.querySelector(".fan-slice")?.scrollIntoView?.({ block: "nearest" });
  }
}

function wireTree(selectedId) {
  const app = document.querySelector("#tree-app");
  const world = document.querySelector("#tree-world");
  const viewport = document.querySelector("#tree-viewport");
  const rail = document.querySelector("#tree-rail");
  const drawer = document.querySelector("#tree-drawer");
  const header = document.querySelector(".site-header");
  const setHeight = () => app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
  setHeight();
  window.addEventListener("resize", setHeight, { once: true });
  const mode = sessionStorage.getItem("tree-mode") || "direct";
  const layout = mountTree(world, archive, mode, (id) => {
    if (location.hash !== `#/tree/${id}`) location.hash = `#/tree/${id}`;
  }, { kinship });
  world.querySelectorAll(".tree-node[data-born]").forEach((anchor) => {
    const era = eraForYear(content, Number(anchor.dataset.born));
    if (era) anchor.dataset.palette = era.palette;
  });
  const railText = (gen) => {
    if (gen <= 3) return generationLabel(gen);
    if (gen === 4) return "Great-great-grandparents";
    return `${gen - 2}× great-grandparents`;
  };
  rail.innerHTML = layout.labels.map((label) => `<span class="rail-label" data-y="${label.y}">${esc(railText(label.gen))}</span>`).join("");
  const railLabels = [...rail.querySelectorAll(".rail-label")];
  const ancestorsOf = (id) => {
    const set = new Set();
    const stack = [id];
    while (stack.length) {
      const current = p(stack.pop());
      if (!current) continue;
      for (const parent of current.parents) {
        if (!set.has(parent.id)) {
          set.add(parent.id);
          stack.push(parent.id);
        }
      }
    }
    return set;
  };
  const descendantsOf = (id) => {
    const set = new Set();
    const stack = [id];
    while (stack.length) {
      const current = p(stack.pop());
      if (!current) continue;
      for (const child of current.children) {
        if (!set.has(child.id)) {
          set.add(child.id);
          stack.push(child.id);
        }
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
    world.querySelectorAll(".tree-node").forEach((anchor) => anchor.classList.toggle("is-kin", kin.has(anchor.dataset.id)));
    world.querySelectorAll(".link").forEach((path) => {
      const from = (path.dataset.from || "").split("+");
      const to = path.dataset.to || "";
      path.classList.toggle("is-kin", kin.has(to) && from.some((item) => kin.has(item)));
    });
  };
  const clearKin = () => {
    world.classList.remove("has-focus");
    world.querySelectorAll(".is-kin, .is-selected").forEach((item) => item.classList.remove("is-kin", "is-selected"));
  };
  const drawerInset = () => (app.dataset.drawer === "open" && window.innerWidth > 900 ? drawer.offsetWidth : 0);
  const state = { ...fitTree(viewport, layout, archive.rootId, { inset: drawerInset() }) };
  let animating = 0;
  const apply = () => {
    world.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.k})`;
    for (const label of railLabels) {
      const y = state.y + Number(label.dataset.y) * state.k;
      label.style.transform = `translateY(${y}px)`;
      label.hidden = y < 0 || y > viewport.clientHeight;
    }
  };
  const animate = () => {
    world.classList.add("is-animating");
    clearTimeout(animating);
    animating = setTimeout(() => world.classList.remove("is-animating"), 520);
  };
  const zoomAt = (mx, my, next) => {
    const k = Math.min(2.5, Math.max(0.12, next));
    state.x = mx - ((mx - state.x) * k) / state.k;
    state.y = my - ((my - state.y) * k) / state.k;
    state.k = k;
    apply();
  };
  const focusNode = (id, { zoom = true } = {}) => {
    const node = layout.nodes.find((item) => item.id === id);
    if (!node) return;
    animate();
    if (zoom) state.k = Math.max(state.k, 0.8);
    const width = viewport.clientWidth - drawerInset();
    state.x = width * 0.5 - (node.x + node.w / 2) * state.k;
    state.y = viewport.clientHeight * 0.5 - (node.y + node.h / 2) * state.k;
    apply();
    viewport.querySelectorAll(".tree-node").forEach((anchor) => {
      anchor.classList.toggle("is-selected", anchor.dataset.id === id);
    });
    highlightKin(id);
  };
  apply();
  if (selectedId) requestAnimationFrame(() => focusNode(selectedId));
  const centre = () => ({ x: (viewport.clientWidth - drawerInset()) / 2, y: viewport.clientHeight / 2 });
  document.querySelector("#zoom-in").addEventListener("click", () => { animate(); zoomAt(centre().x, centre().y, state.k * 1.2); });
  document.querySelector("#zoom-out").addEventListener("click", () => { animate(); zoomAt(centre().x, centre().y, state.k / 1.2); });
  document.querySelector("#zoom-fit").addEventListener("click", () => {
    animate();
    Object.assign(state, fitTree(viewport, layout, archive.rootId, { inset: drawerInset() }));
    apply();
  });
  document.querySelector("#zoom-all").addEventListener("click", () => {
    animate();
    Object.assign(state, fitTree(viewport, layout, archive.rootId, { all: true, inset: drawerInset() }));
    apply();
  });
  document.querySelectorAll(".mode-btn").forEach((button) => {
    button.addEventListener("click", () => {
      sessionStorage.setItem("tree-mode", button.dataset.mode);
      render();
    });
  });
  // Search
  const search = document.querySelector("#tree-search");
  const results = document.querySelector("#tree-results");
  const everyone = archive.people.map((person) => ({ id: person.id, name: person.displayName, years: person.years, key: `${person.displayName} ${person.qualifier || ""}`.toLowerCase() }));
  const showResults = () => {
    const query = search.value.trim().toLowerCase();
    if (!query) { results.hidden = true; results.innerHTML = ""; return; }
    const hits = everyone.filter((item) => item.key.includes(query)).slice(0, 8);
    results.innerHTML = hits.length
      ? hits.map((item) => `<li role="option"><button type="button" data-id="${esc(item.id)}"><span>${esc(item.name)}</span><span class="fine">${esc(item.years)}</span></button></li>`).join("")
      : `<li class="hud-none">No one by that name in the file.</li>`;
    results.hidden = false;
  };
  search.addEventListener("input", showResults);
  search.addEventListener("focus", showResults);
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const first = results.querySelector("button[data-id]");
      if (first) first.click();
    }
    if (event.key === "Escape") { results.hidden = true; search.blur(); }
  });
  results.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-id]");
    if (!button) return;
    const id = button.dataset.id;
    results.hidden = true;
    search.value = "";
    if (!visibleIds(archive, sessionStorage.getItem("tree-mode") || "direct").has(id)) sessionStorage.setItem("tree-mode", "full");
    if (location.hash === `#/tree/${id}`) render();
    else location.hash = `#/tree/${id}`;
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".hud-search")) results.hidden = true;
  }, { capture: true });
  // Pointer: drag, pinch, wheel, keys
  const pointers = new Map();
  let moved = false;
  viewport.addEventListener("pointerdown", (event) => {
    if (event.target.closest && event.target.closest(".tree-node")) return;
    viewport.focus({ preventScroll: true });
    viewport.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved = false;
    world.classList.remove("is-animating");
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    const previous = [...pointers.entries()].map(([id, point]) => ({ id, ...point }));
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved = true;
    if (pointers.size === 1) {
      const before = previous.find((point) => point.id === event.pointerId);
      state.x += event.clientX - before.x;
      state.y += event.clientY - before.y;
      apply();
    } else if (pointers.size === 2 && previous.length === 2) {
      const dist = (pts) => Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const after = [...pointers.values()];
      const before = previous.map((point) => ({ x: point.x, y: point.y }));
      const rect = viewport.getBoundingClientRect();
      const midX = (after[0].x + after[1].x) / 2 - rect.left;
      const midY = (after[0].y + after[1].y) / 2 - rect.top;
      const ratio = dist(before) ? dist(after) / dist(before) : 1;
      zoomAt(midX, midY, state.k * ratio);
    }
  });
  const release = (event) => {
    pointers.delete(event.pointerId);
    if (!moved && event.type === "pointerup" && !event.target.closest(".tree-node") && app.dataset.drawer === "open") {
      // A tap on empty canvas closes the drawer.
      location.hash = "#/tree";
    }
  };
  viewport.addEventListener("pointerup", release);
  viewport.addEventListener("pointercancel", release);
  viewport.addEventListener("dblclick", (event) => {
    if (event.target.closest(".tree-node")) return;
    const rect = viewport.getBoundingClientRect();
    animate();
    zoomAt(event.clientX - rect.left, event.clientY - rect.top, state.k * 1.6);
  });
  viewport.addEventListener("wheel", (event) => {
    event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    if (event.ctrlKey || Math.abs(event.deltaY) > Math.abs(event.deltaX) * 2 && !event.shiftKey) {
      zoomAt(event.clientX - rect.left, event.clientY - rect.top, state.k * (event.deltaY < 0 ? 1.08 : 0.92));
    } else {
      state.x -= event.deltaX;
      state.y -= event.shiftKey ? event.deltaY : 0;
      apply();
    }
  }, { passive: false });
  viewport.addEventListener("keydown", (event) => {
    const c = centre();
    if (event.key === "+" || event.key === "=") zoomAt(c.x, c.y, state.k * 1.12);
    if (event.key === "-" || event.key === "_") zoomAt(c.x, c.y, state.k / 1.12);
    const step = 60;
    if (event.key === "ArrowLeft") state.x += step;
    if (event.key === "ArrowRight") state.x -= step;
    if (event.key === "ArrowUp") state.y += step;
    if (event.key === "ArrowDown") state.y -= step;
    if (event.key.startsWith("Arrow")) {
      event.preventDefault();
      apply();
    }
    if (event.key === "Escape" && app.dataset.drawer === "open") location.hash = "#/tree";
  });
  if (!selectedId) clearKin();
}

function wireTimeline() {
  trackHeaderHeight();
  const family = familyEvents();
  const world = WORLD_EVENTS.map((event) => ({ ...event, kind: "world" }));
  const all = [...family, ...world].sort((a, b) => a.sort - b.sort);
  const list = document.querySelector("#timeline");
  const wrap = document.querySelector("#tl-wrap");
  const tools = document.querySelector("#tl-tools");
  const fromInput = document.querySelector("#tl-from");
  const toInput = document.querySelector("#tl-to");
  const count = document.querySelector("#tl-count");
  const lo = Number(fromInput.min);
  const hi = Number(toInput.max);
  let filter = "all";
  // Decade headings stick under the sticky filter bar.
  const syncTools = () => wrap.style.setProperty("--tl-tools-h", `${tools.offsetHeight}px`);
  syncTools();
  const observer = "ResizeObserver" in window ? new ResizeObserver(syncTools) : null;
  observer?.observe(tools);
  const names = (people) => people.map((person) => personLink(person.id)).join(" and ");
  const row = (event, showYear) => {
    const year = `<span class="tl-year">${showYear ? esc(event.year) : `<span class="visually-hidden">${esc(event.year)}</span>`}</span>`;
    if (event.kind === "world") {
      const chapter = event.chapter ? ` <a class="tl-chapter" href="#/world/${event.chapter}">Place chapter</a>` : "";
      return `<li class="tl-event tl-world">${year}<span class="tl-body"><span class="tl-tag">World</span> <strong class="tl-title">${esc(event.title)}</strong> <span class="tl-meta">${esc(event.text)}</span>${chapter}</span></li>`;
    }
    const { fact } = event;
    const verb = FACT_VERBS[fact.tag] || fact.label.toLowerCase();
    const detail = [fact.date.display !== String(fact.date.year) ? fact.date.display : "", fact.place, fact.tag === "MARR" ? "" : fact.value].filter(Boolean).join(" · ");
    return `<li class="tl-event tl-family">${year}<span class="tl-body"><span class="tl-title">${names(event.people)} ${esc(verb)}</span>${detail ? ` <span class="tl-meta">${esc(detail)}</span>` : ""} ${badge(event.confidence)}</span></li>`;
  };
  const draw = () => {
    let from = Math.round(Number(fromInput.value) || lo);
    let to = Math.round(Number(toInput.value) || hi);
    from = Math.min(Math.max(lo, from), hi);
    to = Math.min(Math.max(lo, to), hi);
    if (from > to) [from, to] = [to, from];
    const shown = all.filter((event) => {
      const year = Math.floor(event.sort / 10000);
      return (filter === "all" || event.kind === filter) && year >= from && year <= to;
    });
    const decades = new Map();
    for (const event of shown) {
      const decade = Math.floor(Math.floor(event.sort / 10000) / 10) * 10;
      if (!decades.has(decade)) decades.set(decade, []);
      decades.get(decade).push(event);
    }
    list.innerHTML = shown.length ? [...decades.entries()].map(([decade, events]) => {
      let previous = "";
      const rows = events.map((event) => {
        const html = row(event, event.year !== previous);
        previous = event.year;
        return html;
      }).join("");
      return `<section class="tl-decade" aria-labelledby="tl-${decade}"><h2 class="tl-decade-head" id="tl-${decade}">${decade}s</h2><ol class="tl-list">${rows}</ol></section>`;
    }).join("") : `<p class="tl-empty">No events between ${from} and ${to} for this choice.</p>`;
    count.textContent = `${shown.length} ${shown.length === 1 ? "event" : "events"}, ${from} to ${to}`;
  };
  document.querySelectorAll(".filter-btn").forEach((button) => {
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      document.querySelectorAll(".filter-btn").forEach((item) => {
        item.classList.toggle("is-on", item === button);
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      draw();
    });
  });
  fromInput.addEventListener("change", draw);
  toInput.addEventListener("change", draw);
  fromInput.addEventListener("input", () => { if (String(fromInput.value).length === 4) draw(); });
  toInput.addEventListener("input", () => { if (String(toInput.value).length === 4) draw(); });
  draw();
  window.addEventListener("hashchange", () => observer?.disconnect(), { once: true });
  const undated = document.querySelector("#undated");
  const people = undatedDeaths();
  undated.innerHTML = people.length
    ? people.map((person) => `<li>${personLink(person.id)} — ${esc(person.years)}</li>`).join("")
    : "<li>Every death in the file has a date.</li>";
}

async function wireMap() {
  trackHeaderHeight();
  const canvas = document.querySelector("#map-canvas");
  const error = document.querySelector("#map-error");
  const toggle = document.querySelector("#atlas-toggle");
  const areaButtons = [...document.querySelectorAll("[data-map-area]")];
  try {
    const handle = await mountMap(canvas, archive);
    // Left the page while the library loaded: drop the map at once.
    if (!canvas.isConnected) return unmountMap();
    toggle.addEventListener("change", () => handle.setAtlas(toggle.checked));
    areaButtons.forEach((button) => button.addEventListener("click", () => {
      areaButtons.forEach((item) => {
        item.classList.toggle("is-on", item === button);
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      handle.show(button.dataset.mapArea);
    }));
    requestAnimationFrame(() => handle.show());
    // One Leaflet map at a time: remove this one when the route changes.
    window.addEventListener("hashchange", () => {
      if (!canvas.isConnected) unmountMap();
    }, { once: true });
  } catch (err) {
    error.hidden = false;
    error.textContent = "The map did not load. The lists below are the same places, in words.";
  }
}

let chapterScroll = null;

function wireChapter() {
  if (chapterScroll) {
    document.removeEventListener("scroll", chapterScroll);
    chapterScroll = null;
  }
  trackHeaderHeight();
  const tone = document.querySelector("#photo-tone");
  const shoreButton = document.querySelector("#shore-toggle");
  tone?.addEventListener("click", () => {
    const natural = document.body.classList.toggle("photos-natural");
    localStorage.setItem("photos-natural", natural ? "1" : "0");
    setSwitch(tone, natural);
  });
  shoreButton?.addEventListener("click", () => {
    shoreOn = !shoreOn;
    sessionStorage.setItem("shore", shoreOn ? "on" : "off");
    setSwitch(shoreButton, shoreOn);
    if (shoreOn) playShore();
    else pauseShore();
  });
  const article = document.querySelector(".chapter");
  const bar = article?.querySelector(".read-progress span");
  const progress = article?.querySelector(".read-progress");
  if (progress && bar && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    progress.hidden = false;
    const stop = () => {
      document.removeEventListener("scroll", onScroll);
      if (chapterScroll === onScroll) chapterScroll = null;
    };
    const onScroll = () => {
      // The listener removes itself once the chapter is no longer on the page.
      if (!article.isConnected) return stop();
      const rect = article.getBoundingClientRect();
      const total = article.offsetHeight - window.innerHeight;
      const seen = Math.min(1, Math.max(0, -rect.top / (total || 1)));
      bar.style.transform = `scaleX(${seen})`;
    };
    chapterScroll = onScroll;
    document.addEventListener("scroll", chapterScroll, { passive: true });
    window.addEventListener("hashchange", () => { if (!article.isConnected) stop(); }, { once: true });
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

window.addEventListener("hashchange", render);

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

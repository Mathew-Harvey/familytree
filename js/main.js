import { attachNarratives, buildArchive, geography } from "./gedcom.js";
import { CHAPTERS, chapterById } from "./worlds.js";
import { fitTree, mountTree } from "./tree.js";
import { mountMap } from "./map.js";
import { eraForYear, loadContent, lifespan } from "./content.js";
import { esc, figure, filmBlock, reel, setCredits, wireFilmPlayer, wireReels } from "./media.js";
import { renderJourney, unwireJourney, wireJourney } from "./journey.js";
import { renderTrade, renderTrades } from "./trades.js";
import { renderLifelines } from "./lifelines.js";
import { lifeHtml } from "./lifeandtimes.js";
import { pauseAmbience, resumeAmbience } from "./ambience.js";

const main = document.querySelector("#content");
const navToggle = document.querySelector("#nav-toggle");
const siteNav = document.querySelector("#site-nav");

let archive = null;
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
    ? `<p class="person-status">Living. Shown by given name only. Dates, places, and surnames are not in the public file, and none are added here.</p>`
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

function route() {
  const hash = decodeURIComponent((location.hash || "#/").replace(/^#/, ""));
  const parts = hash.split("/").filter(Boolean);
  return { name: parts[0] || "home", arg: parts[1] || "" };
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
    <p class="stat"><strong>${deceased}</strong><span>with dates and places shown</span></p>
    <p class="stat"><strong>${earliest ?? "—"}</strong><span>the earliest year named</span></p>
    <p class="stat"><strong>${sourced}</strong><span>facts marked confirmed</span></p>
  </section>
  <section class="era-strip-wrap">
    <p class="kicker">Nine stops, from now to the 1670s</p>
    <div class="era-strip">${eraStrip}</div>
  </section>
  <section class="card-grid">
    <a class="card" href="#/journey"><h2>The walk back</h2><p>Scroll from Elodie's Christchurch to a Kentish parish under William III. Colour fades to sepia to engraving. Every era says who in the family was alive, with film of the time.</p></a>
    <a class="card" href="#/trades"><h2>The trades</h2><p>Mariner, carpenter, builder and undertaker, farmer at Ash, RAF cook, chef lecturer, historian. What a day was like, what it paid, what it risked.</p></a>
    <a class="card" href="#/tree"><h2>The tree</h2><p>Elodie at the foot. Nodes are tinted by the era of a birth. Choose anyone and their line to Elodie lights up.</p></a>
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

function renderPeople() {
  const cards = archive.people
    .slice()
    .sort((a, b) => b.gen - a.gen || a.displayName.localeCompare(b.displayName))
    .map((person) => `<a class="person-card ${person.living ? "is-living" : "is-deceased"}" href="#/person/${encodeURIComponent(person.id)}" data-name="${esc(person.displayName.toLowerCase())}">
      <span class="person-card-name">${esc(person.displayName)}</span>
      <span class="person-card-meta">${esc(person.qualifier ? `${person.years} · ${person.qualifier}` : person.years)}</span>
    </a>`).join("");
  return `<section class="page-head">
    <p class="kicker">Everyone in the file</p>
    <h1>People</h1>
    ${renderMd(archive.peoplePreamble || "")}
    <label class="search-label" for="people-search">Find a given name</label>
    <input id="people-search" type="search" placeholder="Elodie, Wallace, Brian" autocomplete="off">
  </section>
  <div class="people-list" id="people-list">${cards}</div>`;
}

function renderTree(selectedId) {
  const mode = sessionStorage.getItem("tree-mode") || "direct";
  const selected = selectedId ? p(selectedId) : null;
  return `<section class="page-head tree-head">
    <p class="kicker">Rooted at Elodie</p>
    <h1>The tree</h1>
    <p>Elodie is at the foot. Parents stand above her, and their parents above them. A solid line is a parent as recorded. A green line is the birth link the file marks, and a double line is the adoptive one. A dashed line is a step relationship: spouse of a parent, not recorded as a parent. Living people are given names only. Each card is tinted by the era of the birth it records, from full colour down to the engraved brown of the 1600s. Choose anyone and the line between them and Elodie lights up. Drag the chart, or scroll while the pointer is over it, to reach the branches off to either side.</p>
  </section>
  <div class="tree-toolbar">
    <div class="segmented" role="group" aria-label="Who to show">
      <button type="button" class="mode-btn ${mode === "full" ? "is-on" : ""}" data-mode="full">Whole archive</button>
      <button type="button" class="mode-btn ${mode === "direct" ? "is-on" : ""}" data-mode="direct">Elodie’s lines</button>
    </div>
    <div class="zoom-btns">
      <button type="button" id="zoom-in" aria-label="Zoom in">+</button>
      <button type="button" id="zoom-out" aria-label="Zoom out">−</button>
      <button type="button" id="zoom-fit">Fit Elodie</button>
    </div>
  </div>
  <div class="tree-layout">
    <div class="tree-viewport" id="tree-viewport" tabindex="0" aria-label="Family tree. Drag to move. Scroll to zoom. Plus and minus keys also zoom.">
      <div class="tree-world" id="tree-world"></div>
    </div>
    <aside class="tree-panel" id="tree-panel" aria-live="polite">
      ${selected ? personArticle(selected, { compact: true }) : `<div class="panel-empty"><h2>Choose someone</h2><p>Start with Elodie, at the bottom, or search the <a href="#/people">list of people</a>.</p></div>`}
    </aside>
  </div>
  <ul class="legend">
    <li><i class="swatch swatch-parent"></i> Parent, as recorded</li>
    <li><i class="swatch swatch-birth"></i> Birth parent, where the file says birth</li>
    <li><i class="swatch swatch-adopted"></i> Adoptive parent</li>
    <li><i class="swatch swatch-step"></i> Step</li>
    <li><i class="swatch swatch-couple"></i> Spouses</li>
  </ul>`;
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
    <p>Markers are places named on a fact, plus Singapore, which appears only in an unverified note and has no line. A line joins two places recorded for the same deceased person, in the order of those facts. It is not a route. The archive does not name Canada or Australia, so no path runs through them.</p>
    <label class="check-line"><input type="checkbox" id="atlas-toggle"> Show atlas places <span class="fine">Totnes, Newton Abbot, Exeter, Torbay, Teignmouth, Epsom, Dunedin, Vancouver. General history. Not family places.</span></label>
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
  const places = [
    ["totnes", "Totnes"],
    ["newton-abbot", "Newton Abbot"],
    ["exeter", "Exeter"],
    ["torbay", "Torbay"],
    ["teignmouth", "Teignmouth"],
    ["epsom", "Epsom"],
    ["dunedin", "Dunedin"],
    ["vancouver", "Vancouver"],
  ];
  return places.map(([id, label]) => `<li><a href="#/world/${id}">${label}</a> — not recorded as a family place.</li>`).join("");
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
      const detail = [fact.value, fact.date?.display, fact.place].filter(Boolean).join(", ");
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
    <p>Anyone whose note says Living, and anyone with no death recorded and no note that says Deceased, is shown by given name only. Surnames, dates, and places on those records are not displayed, even if a future file accidentally still holds them.</p>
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
  const { name, arg } = route();
  setNav(name === "home" ? "home" : name);
  let html = "";
  if (name === "home" || name === "") html = renderHome();
  else if (name === "people") html = renderPeople();
  else if (name === "person") html = p(arg) ? personArticle(p(arg)) : missing();
  else if (name === "tree") html = renderTree(arg);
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
  if (stopReels) {
    stopReels();
    stopReels = null;
  }
  main.innerHTML = html;
  const heading = main.querySelector("h1");
  if (heading) heading.setAttribute("tabindex", "-1");
  wire(name, arg);
  if (name !== "world") pauseShore();
  else if (shoreOn) playShore();
  if (name === "journey") resumeAmbience();
  else pauseAmbience();
  if (name !== "home") window.scrollTo({ top: 0, behavior: "instant" });
}

function missing() {
  return `<section class="page-head"><h1>Not in this archive</h1><p>That page is not in the file. <a href="#/">Return to the record</a>.</p></section>`;
}

function wire(name, arg) {
  if (name === "home") stopReels = wireReels(main, { interval: 6000 });
  if (name === "people") wireSearch();
  if (name === "tree") wireTree(arg);
  if (name === "timeline") wireTimeline();
  if (name === "map") wireMap();
  if (name === "world") wireChapter();
  if (name === "journey") wireJourney(arg);
  if (name === "trade" || name === "person" || name === "story") stopReels = wireReels(main);
}

function wireSearch() {
  const input = document.querySelector("#people-search");
  const cards = [...document.querySelectorAll(".person-card")];
  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    for (const card of cards) {
      card.hidden = query && !card.dataset.name.includes(query);
    }
  });
}

function wireTree(selectedId) {
  const world = document.querySelector("#tree-world");
  const viewport = document.querySelector("#tree-viewport");
  const mode = sessionStorage.getItem("tree-mode") || "direct";
  const layout = mountTree(world, archive, mode, (id) => {
    if (location.hash !== `#/tree/${id}`) location.hash = `#/tree/${id}`;
  });
  world.querySelectorAll(".tree-node[data-born]").forEach((anchor) => {
    const era = eraForYear(content, Number(anchor.dataset.born));
    if (era) anchor.dataset.palette = era.palette;
  });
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
  const view = fitTree(viewport, layout, archive.rootId);
  const state = { ...view };
  const apply = () => {
    world.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.k})`;
  };
  const zoomAt = (mx, my, next) => {
    const k = Math.min(2.5, Math.max(0.3, next));
    state.x = mx - ((mx - state.x) * k) / state.k;
    state.y = my - ((my - state.y) * k) / state.k;
    state.k = k;
    apply();
  };
  const focusNode = (id) => {
    const node = layout.nodes.find((item) => item.id === id);
    if (!node) return;
    state.k = Math.max(state.k, 0.85);
    state.x = viewport.clientWidth * 0.38 - (node.x + node.w / 2) * state.k;
    state.y = viewport.clientHeight * 0.45 - (node.y + node.h / 2) * state.k;
    apply();
    viewport.querySelectorAll(".tree-node").forEach((anchor) => {
      anchor.classList.toggle("is-selected", anchor.dataset.id === id);
    });
    highlightKin(id);
  };
  apply();
  if (selectedId) focusNode(selectedId);
  document.querySelector("#zoom-in").addEventListener("click", () => zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, state.k * 1.15));
  document.querySelector("#zoom-out").addEventListener("click", () => zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, state.k / 1.15));
  document.querySelector("#zoom-fit").addEventListener("click", () => {
    const next = fitTree(viewport, layout, archive.rootId);
    state.x = next.x;
    state.y = next.y;
    state.k = next.k;
    apply();
  });
  document.querySelectorAll(".mode-btn").forEach((button) => {
    button.addEventListener("click", () => {
      sessionStorage.setItem("tree-mode", button.dataset.mode);
      const keep = route().arg;
      render();
      if (keep && location.hash === `#/tree/${keep}`) {
        /* render already used the new mode */
      }
    });
  });
  const pointers = new Map();
  viewport.addEventListener("pointerdown", (event) => {
    if (event.target.closest && event.target.closest(".tree-node")) return;
    viewport.focus();
    viewport.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    const previous = [...pointers.entries()].map(([id, point]) => ({ id, ...point }));
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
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
  const release = (event) => pointers.delete(event.pointerId);
  viewport.addEventListener("pointerup", release);
  viewport.addEventListener("pointercancel", release);
  viewport.addEventListener("wheel", (event) => {
    event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    zoomAt(event.clientX - rect.left, event.clientY - rect.top, state.k * (event.deltaY < 0 ? 1.08 : 0.92));
  }, { passive: false });
  viewport.addEventListener("keydown", (event) => {
    if (event.key === "+" || event.key === "=") zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, state.k * 1.12);
    if (event.key === "-" || event.key === "_") zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, state.k / 1.12);
    const step = 40;
    if (event.key === "ArrowLeft") state.x += step;
    if (event.key === "ArrowRight") state.x -= step;
    if (event.key === "ArrowUp") state.y += step;
    if (event.key === "ArrowDown") state.y -= step;
    if (event.key.startsWith("Arrow")) {
      event.preventDefault();
      apply();
    }
  });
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

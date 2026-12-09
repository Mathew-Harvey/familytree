import { attachNarratives, buildArchive, generationLabel, geography } from "./gedcom.js";
import { CHAPTERS, chapterById } from "./worlds.js";
import { fitTree, monogram, mountTree, nodeDetail, shortPlace, visibleIds } from "./tree.js";
import { buildKinship } from "./kinship.js";
import { DEPTH_LABELS, REGIONS, ancestorDepth, birthFact, birthPlaceOf, depthOf, mountFan, regionOf } from "./fan.js";
import { mountMap } from "./map.js";
import { eraForYear, loadContent, lifespan, tradesFor } from "./content.js";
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

/** Inline markdown: `code`, [links](url), bare URLs, **bold**, *italic* and ~~struck~~ text. */
function inline(text) {
  const kept = [];
  const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
  let html = esc(text);
  html = html.replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code}</code>`));
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => keep(`<a href="${url}" rel="noopener noreferrer">${label}</a>`));
  html = html.replace(/https?:\/\/[^\s<\u0000]+/g, (url) => {
    const clean = url.replace(/[),.;:]+$/, "");
    return keep(`<a class="md-url" href="${clean}" rel="noopener noreferrer">${clean}</a>`) + url.slice(clean.length);
  });
  html = html.replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/~~([^~]+?)~~/g, "<s>$1</s>");
  html = html.replace(/(^|[^\w*])\*(?!\s)([^*]+?)\*(?!\w)/g, "$1<em>$2</em>");
  return html.replace(/\u0000(\d+)\u0000/g, (_, index) => kept[Number(index)]);
}

function mdTable(rows) {
  const cells = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
  const body = rows.filter((row) => !/^\s*\|?\s*:?-{3,}/.test(row));
  if (!body.length) return "";
  const [head, ...rest] = body;
  return `<div class="md-table-wrap"><table class="md-table">
    <thead><tr>${cells(head).map((cell) => `<th scope="col">${inline(cell)}</th>`).join("")}</tr></thead>
    <tbody>${rest.map((row) => `<tr>${cells(row).map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

/**
 * Block markdown for the written record and the research notes: headings (# to ######),
 * paragraphs, bullet and numbered lists (nested by indentation), simple tables, rules and quotes.
 * `level` is the heading level that a single # becomes. It never makes an h1: a page has one.
 */
function renderMd(markdown, { level = 2 } = {}) {
  const lines = String(markdown || "").replace(/\r/g, "").replace(/\t/g, "  ").split("\n");
  let html = "";
  let para = [];
  let table = [];
  const lists = [];
  let gap = false;
  const flushPara = () => {
    if (para.length) html += `<p>${inline(para.join(" "))}</p>`;
    para = [];
  };
  const flushTable = () => {
    if (table.length) html += mdTable(table);
    table = [];
  };
  const closeLists = (indent = -1) => {
    while (lists.length && lists[lists.length - 1].indent > indent) html += `</li></${lists.pop().tag}>`;
  };
  for (const line of lines) {
    const item = line.match(/^(\s*)([-*+]|\d{1,3}[a-z]?[.)])\s+(.*)$/);
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (!line.trim()) {
      flushPara();
      flushTable();
      gap = true;
      continue;
    }
    if (/^\s*\|/.test(line)) {
      flushPara();
      closeLists();
      table.push(line);
      gap = false;
      continue;
    }
    flushTable();
    if (heading) {
      flushPara();
      closeLists();
      const tag = `h${Math.min(6, Math.max(2, level + heading[1].length - 1))}`;
      html += `<${tag}>${inline(heading[2].trim())}</${tag}>`;
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flushPara();
      closeLists();
      html += "<hr>";
    } else if (item) {
      flushPara();
      const indent = item[1].length;
      const ordered = !/^[-*+]$/.test(item[2]);
      const tag = ordered ? "ol" : "ul";
      closeLists(indent);
      const top = lists[lists.length - 1];
      if (top && top.indent === indent && top.tag !== tag) {
        html += `</li></${lists.pop().tag}>`;
      }
      const current = lists[lists.length - 1];
      if (!current || current.indent < indent) {
        html += ordered ? `<ol class="md-ol">` : "<ul>";
        lists.push({ indent, tag });
      } else {
        html += "</li>";
      }
      const marker = ordered ? `<span class="md-num">${esc(item[2].replace(/\)$/, "."))}</span> ` : "";
      html += `<li>${marker}${inline(item[3])}`;
    } else if (lists.length && !gap && /^\s+/.test(line)) {
      html += ` ${inline(line.trim())}`;
    } else if (/^\s*>\s?/.test(line)) {
      flushPara();
      closeLists();
      html += `<blockquote><p>${inline(line.replace(/^\s*>\s?/, ""))}</p></blockquote>`;
    } else {
      closeLists();
      para.push(line.trim());
    }
    gap = false;
  }
  flushPara();
  flushTable();
  closeLists();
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

function factValue(fact) {
  const parts = [];
  if (fact.value && fact.value !== "Y" && fact.tag !== "BIRT" && fact.tag !== "DEAT" && fact.tag !== "BURI") parts.push(esc(fact.value));
  if (fact.date?.display) parts.push(esc(fact.date.display));
  if (fact.place) parts.push(`<span class="record-place">${esc(fact.place)}</span>`);
  if (!parts.length) return fact.value === "Y" ? "Recorded, no date given" : "No detail in the file";
  return parts.join(" ");
}

/** One row of the record: label, value and confidence, with the reason and the sources folded under it. */
function factHtml(fact) {
  const citations = fact.citations || [];
  const sources = citations.map((citation) => {
    const title = citation.title || "Source";
    const url = citation.urls?.[0];
    const titleHtml = url ? `<a href="${esc(url)}" rel="noopener noreferrer">${esc(title)}</a>` : esc(title);
    return `<li>
      <span class="source-cite-title">${titleHtml}</span>
      ${citation.page ? `<span class="source-cite-line">${esc(citation.page)}</span>` : ""}
      ${citation.note ? `<span class="source-cite-line">${esc(citation.note)}</span>` : ""}
      ${citation.text ? `<blockquote>${esc(citation.text)}</blockquote>` : ""}
    </li>`;
  }).join("");
  const count = citations.length ? `${citations.length} source${citations.length === 1 ? "" : "s"}` : "no source of its own";
  return `<li class="record-fact">
    <span class="record-label">${esc(fact.label || fact.tag)}</span>
    <span class="record-value">${factValue(fact)}</span>
    ${badge(fact.confidence)}
    ${fact.note ? `<p class="record-note">${esc(fact.note)}</p>` : ""}
    <details class="record-sources">
      <summary>Why ${esc(fact.confidence || "shown")} · ${count}</summary>
      <p class="because">${esc(fact.because)}</p>
      ${sources ? `<ul class="source-cites">${sources}</ul>` : ""}
    </details>
  </li>`;
}

function relationsHtml(person) {
  const groups = [];
  const families = new Map();
  for (const parent of person.parents) {
    if (!families.has(parent.familyId)) families.set(parent.familyId, { pedi: parent.pedi, ids: [] });
    families.get(parent.familyId).ids.push(parent.id);
  }
  for (const group of families.values()) {
    const label = group.pedi === "adopted" ? "Adoptive parents" : group.pedi === "birth" ? "Birth parents" : "Parents";
    groups.push({ label, items: group.ids.map(personLink) });
  }
  if (person.spouses.length) groups.push({ label: person.spouses.length === 1 ? "Spouse" : "Spouses", items: person.spouses.map((item) => personLink(item.id)) });
  if (person.children.length) {
    groups.push({
      label: "Children",
      items: person.children.map((child) => personLink(child.id) + (child.pedi ? ` <span class="fine">(${esc(child.pedi)})</span>` : "")),
    });
  }
  if (person.siblings.length) groups.push({ label: "Siblings", items: person.siblings.map((item) => personLink(item.id)) });
  if (person.steps.length) {
    groups.push({
      label: "Step",
      items: person.steps.map((item) => personLink(item.id)),
      note: `Shown because ${esc(person.displayName)} is recorded as the spouse of a parent, and is not recorded as the parent.`,
    });
  }
  if (!groups.length) return `<p class="fine">No family links are recorded for ${esc(person.displayName)}.</p>`;
  return `<div class="record-kin">${groups.map((group) => `<div>
      <h3 class="record-label">${group.label}</h3>
      <ul>${group.items.map((item) => `<li>${item}</li>`).join("")}</ul>
      ${group.note ? `<p class="fine">${group.note}</p>` : ""}
    </div>`).join("")}</div>`;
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
    const tone = marker.unverified ? "unverified story" : marker.countryOnly ? "country only" : "recorded place";
    links.push(`<li><a class="world-chip${marker.unverified ? " is-unverified" : ""}" href="#/world/${chapter.id}"><span class="world-chip-title">${esc(chapter.title)}</span><span class="world-chip-tone">${tone}</span></a></li>`);
  }
  if (!links.length) return "";
  return `<div class="record-world">
    <h3 class="record-label">Their world</h3>
    <ul class="world-chips">${links.join("")}</ul>
    <p class="fine">General history of the place. Not a claim about a house, a job, or a day.</p>
  </div>`;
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
    <p>The research note on this record says the air force, the polytechnic, Singapore, the nuclear tests, and the cause of death were told by the family, and that none of them is verified by a record found so far. This page does not add a unit, a base, a test, or a medical detail.</p>
    <p>Separate from that note, the written record quotes a cemetery occupation: Chef Lecturer. That title is not the same thing as a posting, a polytechnic, or a cause of death.</p>
  </aside>`;
}

function personActions(person, { jump = false } = {}) {
  const id = encodeURIComponent(person.id);
  const actions = [`<a class="button button-quiet" href="#/tree/${id}">On the tree</a>`];
  // On a phone the record follows the story, so offer a way straight to it.
  if (jump) actions.unshift(`<a class="button button-quiet person-jump" href="#/person/${id}" data-jump="record-title">The record</a>`);
  if (person.parents.length) actions.push(`<a class="button button-quiet" href="#/fan/${id}">Fan of ancestors</a>`);
  if (!person.living && person.publicFacts.some((fact) => fact.date?.sort)) actions.push(`<a class="button button-quiet" href="#/timeline">In the timeline</a>`);
  return `<p class="person-actions">${actions.join("")}</p>`;
}

function researchNotesHtml(person) {
  if (person.living || !person.publicNotes.length) return "";
  const items = person.publicNotes.map((note) => `<li>
      <p class="note-meta">${badge(note.level)}${note.because ? `<span class="fine">${esc(note.because)}</span>` : ""}</p>
      <blockquote>${esc(note.text)}</blockquote>
    </li>`).join("");
  return `<section class="research-notes">
    <h2>Research notes</h2>
    <p class="fine">Notes the researchers wrote on this record. Each says how sure it is. A note is not a fact until a source settles it.</p>
    <ul class="note-list">${items}</ul>
  </section>`;
}

function personArticle(person, { compact = false } = {}) {
  const isRoot = person.id === archive.rootId;
  const birth = person.living ? null : birthFact(person);
  const era = birth?.date?.year ? eraForYear(content, birth.date.year) : null;
  const kicker = isRoot ? "The record starts here" : person.living ? "Living" : person.years;
  const aka = person.aka.length && !person.living
    ? `<p class="aka">Also recorded as ${person.aka.map(esc).join("; ")}.</p>`
    : "";
  const status = person.living
    ? `<p class="person-status">Shown by given name only. Dates and surnames are not in the public file, and none are added here.${person.sharedBirthplace ? ` Born in ${esc(person.sharedBirthplace)}, a place the family chose to share.` : ""}</p>`
    : "";
  const caption = person.narrative?.caption
    ? `<p class="caption-line">The written record heads this entry: ${esc(person.narrative.caption)}.</p>`
    : "";
  const facts = person.publicFacts.map(factHtml).join("");
  const extra = isWallace(person) ? degreeConflict() : isBrian(person) ? brianCaveat() : "";
  const narrative = person.narrative?.body && !person.living
    ? `<section class="narrative"><h2>In the written record</h2>${renderMd(person.narrative.body, { level: 3 })}</section>`
    : "";
  const story = compact ? "" : [extra, lifeHtml(person, content, { badge }), narrative, researchNotesHtml(person)].join("").trim();
  const record = `<aside class="person-record" aria-labelledby="record-title">
      <h2 class="record-title" id="record-title" tabindex="-1">The record</h2>
      ${facts ? `<p class="fine">From the family file. Open a line to see why it is marked as it is, and its sources.</p><ul class="record-facts">${facts}</ul>` : ""}
      <h3 class="record-head">Family</h3>
      ${relationsHtml(person)}
      ${worldLinks(person)}
    </aside>`;
  return `<article class="person"${era ? ` data-palette="${esc(era.palette)}"` : ""}>
    <header class="person-hero">
      <p class="kicker">${esc(kicker)}</p>
      <h1>${esc(person.displayName)}</h1>
      ${kinLine(person, "kin-line")}
      ${person.qualifier ? `<p class="fine">${esc(person.qualifier)}</p>` : ""}
      ${status}
      ${aka}
      ${caption}
      ${personActions(person, { jump: Boolean(story) })}
    </header>
    <div class="person-grid${story ? "" : " is-record-only"}">
      ${story ? `<div class="person-story">${story}</div>` : ""}
      ${record}
    </div>
    <p class="back-line"><a href="#/people">Everyone in the file</a> · <a href="#/questions">Open questions</a></p>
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

// The top bar has five places and a More menu. Several routes live under one of them:
// the tree, the fan, the people, a person, the lifelines and deep time are all "Family".
const NAV_SECTION = {
  "": "home", home: "home",
  tree: "family", fan: "family", people: "family", person: "family", lifelines: "family", constellation: "family",
  world: "worlds", worlds: "worlds",
  story: "stories", stories: "stories",
  trade: "trades", trades: "trades",
};
const NAV_PAGE = { "": "home", world: "worlds", story: "stories", trade: "trades" };

function setNav(name) {
  const section = NAV_SECTION[name] || name;
  const page = NAV_PAGE[name] || name;
  let moreCurrent = false;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const key = link.dataset.nav;
    if (key === page || (key === "family" && page === "tree")) link.setAttribute("aria-current", "page");
    else if (key === section) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
    if (link.hasAttribute("aria-current") && link.closest(".nav-more-list")) moreCurrent = true;
  });
  document.querySelectorAll("[data-sub], [data-foot]").forEach((link) => {
    if ((link.dataset.sub || link.dataset.foot) === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const more = document.querySelector(".nav-more");
  if (more) more.dataset.current = moreCurrent ? "true" : "false";
  closeMore(false);
  closeMenu(false);
}

const navMoreToggle = document.querySelector("#nav-more-toggle");
const navMore = document.querySelector(".nav-more");
const navBackdrop = document.querySelector("#nav-backdrop");
const siteHeader = document.querySelector(".site-header");
const narrowNav = window.matchMedia("(max-width: 900px)");

function menuOpen() {
  return siteNav?.dataset.open === "true";
}

function openMenu() {
  if (!siteNav || !navToggle) return;
  const top = siteHeader ? Math.max(0, siteHeader.getBoundingClientRect().bottom) : 64;
  document.documentElement.style.setProperty("--nav-top", `${Math.round(top)}px`);
  siteNav.dataset.open = "true";
  siteNav.scrollTop = 0;
  navToggle.setAttribute("aria-expanded", "true");
  navToggle.setAttribute("aria-label", "Close the menu");
  navToggle.querySelector(".nav-toggle-text").textContent = "Close";
  if (navBackdrop) navBackdrop.hidden = false;
  document.body.classList.add("nav-open");
  const current = siteNav.querySelector("[aria-current='page']") || siteNav.querySelector("a");
  current?.focus({ preventScroll: true });
}

/** Close the phone menu. Focus goes back to the toggle when asked, or to the page when a link inside was used. */
function closeMenu(restoreFocus = true) {
  if (!siteNav || !navToggle || !menuOpen()) return;
  const focusInside = siteNav.contains(document.activeElement);
  siteNav.dataset.open = "false";
  navToggle.setAttribute("aria-expanded", "false");
  navToggle.removeAttribute("aria-label");
  navToggle.querySelector(".nav-toggle-text").textContent = "Menu";
  if (navBackdrop) navBackdrop.hidden = true;
  document.body.classList.remove("nav-open");
  if (restoreFocus) navToggle.focus();
  else if (focusInside) main.focus({ preventScroll: true });
}

function closeMore(restoreFocus = true) {
  if (!navMoreToggle || navMoreToggle.getAttribute("aria-expanded") !== "true") return;
  navMoreToggle.setAttribute("aria-expanded", "false");
  if (restoreFocus) navMoreToggle.focus();
}

navToggle?.addEventListener("click", () => {
  if (menuOpen()) closeMenu(true);
  else openMenu();
});

navBackdrop?.addEventListener("click", () => closeMenu(true));

navMoreToggle?.addEventListener("click", () => {
  const open = navMoreToggle.getAttribute("aria-expanded") === "true";
  navMoreToggle.setAttribute("aria-expanded", open ? "false" : "true");
  if (!open) navMore.querySelector(".nav-more-list a")?.focus({ preventScroll: true });
});

navMore?.addEventListener("focusout", (event) => {
  if (narrowNav.matches) return;
  if (!navMore.contains(event.relatedTarget)) closeMore(false);
});

document.addEventListener("click", (event) => {
  if (navMore && !navMore.contains(event.target)) closeMore(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (menuOpen()) {
      event.preventDefault();
      closeMenu(true);
    } else if (navMoreToggle?.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      closeMore(true);
    }
    return;
  }
  if (event.key !== "Tab" || !menuOpen()) return;
  // Keep Tab inside the open menu and its toggle.
  const stops = [navToggle, ...siteNav.querySelectorAll("a, button")].filter((node) => node.offsetParent !== null);
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

narrowNav.addEventListener("change", () => {
  closeMenu(false);
  closeMore(false);
});

// In-page jumps on the research notes. The hash belongs to the router, so these never set it.
main.addEventListener("click", (event) => {
  const jump = event.target.closest("[data-jump]");
  if (jump) {
    event.preventDefault();
    const target = document.getElementById(jump.dataset.jump);
    if (!target) return;
    if (target.tagName === "DETAILS") target.open = true;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    (target.querySelector("summary") || target).focus({ preventScroll: true });
    return;
  }
  const all = event.target.closest("[data-md-all]");
  if (all) {
    const open = all.dataset.mdAll === "open";
    main.querySelectorAll("details.md-section").forEach((section) => { section.open = open; });
  }
});

// The skip link moves focus without touching the hash, which the router owns.
document.querySelector("#skip-link")?.addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});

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

/** A generation heading on the People wall. It names the generation, not a kinship: a group holds cousins and in-laws too. */
function generationName(gen) {
  if (gen === null || gen === undefined || Number.isNaN(gen)) return "Not yet joined to Elodie's line";
  if (gen < 0) return "Younger than Elodie";
  if (gen === 0) return "Elodie's generation";
  if (gen === 1) return "Generation of Elodie's parents";
  if (gen === 2) return "Generation of Elodie's grandparents";
  if (gen === 3) return "Generation of Elodie's great-grandparents";
  if (gen === 4) return "Generation of Elodie's great-great-grandparents";
  return `Generation of Elodie's ${gen - 2}× great-grandparents`;
}

/** Kinship text for a person, whether the kinship map holds a string or a structured label. */
function kinText(id) {
  const value = kinship.get(id);
  if (!value) return "";
  if (typeof value === "string") return value;
  return String(value.label || value.text || value.short || value.name || "");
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
  const kin = isRoot ? "The record starts here" : kinText(person.id);
  const trades = tradesFor(content, person.id);
  const life = content.lives.get(person.id);
  const detail = person.living ? (person.sharedBirthplace ? `b. ${shortPlace(person.sharedBirthplace)}` : "") : nodeDetail(person);
  const depth = recordDepth(person);
  const region = regionOf(birthPlaceOf(person));
  // "born 1855" only tells two people of the same name apart; leave it out when the years already say it.
  const bornYear = /^born (\d{3,4})$/.exec(person.qualifier || "")?.[1];
  const qualifier = person.qualifier && !(bornYear && person.years.includes(bornYear)) ? person.qualifier : "";
  const chips = [];
  for (const trade of trades.recorded.slice(0, 2)) chips.push(`<i class="wall-chip">${esc(trade.title)}</i>`);
  if (!trades.recorded.length) for (const trade of trades.inferred.slice(0, 1)) chips.push(`<i class="wall-chip wall-chip-inferred" title="An inference, not a record">${esc(trade.title)}?</i>`);
  if (era) chips.push(`<i class="wall-chip wall-chip-era" title="${esc(`${era.years} · ${era.title}`)}">${esc(era.title)}</i>`);
  const dots = depth
    ? `<span class="wall-depth" role="img" title="${esc(depth.title)}" aria-label="How much the file records: ${esc(depth.title)}">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < depth.score ? "on" : ""}"></i>`).join("")}</span>`
    : "";
  const searchable = [person.displayName, kin, detail, life?.headline || "", ...trades.recorded.map((trade) => trade.title), region?.label || "", era?.title || "", person.living ? "living" : "deceased"].join(" ").toLowerCase();
  const classes = ["wall-card", person.living ? "is-living" : "is-deceased"];
  if (isRoot) classes.push("is-root");
  return `<a class="${classes.join(" ")}" href="#/person/${encodeURIComponent(person.id)}"
      data-name="${esc(searchable)}" data-gen="${person.gen ?? ""}" data-era="${era ? esc(era.id) : ""}" data-palette="${era ? esc(era.palette) : ""}"
      data-region="${region ? esc(region.id) : ""}" data-line="${person.living ? "" : esc((person.surn || "").toLowerCase())}"
      data-living="${person.living ? 1 : 0}" data-born="${birth?.date?.year ?? ""}" data-depth="${depth ? depth.score : -1}">
    <span class="wall-mono" aria-hidden="true">${esc(monogram(person))}</span>
    <span class="wall-body">
      ${kin ? `<span class="wall-kin" title="${esc(kin)}">${esc(kin)}</span>` : ""}
      <span class="wall-name">${esc(person.displayName)}</span>
      <span class="wall-years">${esc(qualifier ? `${person.years} · ${qualifier}` : person.years)}</span>
      ${detail ? `<span class="wall-detail">${esc(detail)}</span>` : ""}
      ${life ? `<span class="wall-headline">${esc(life.headline)}</span>` : ""}
      ${chips.length || dots ? `<span class="wall-foot"><span class="wall-chips">${chips.join("")}</span>${dots}</span>` : ""}
    </span>
  </a>`;
}

/** Tree · Fan · People · Lifelines: four views of the same people. Shared markup, class "family-switch". */
function familySwitch(current) {
  const views = [["tree", "Tree"], ["fan", "Fan"], ["people", "People"], ["lifelines", "Lifelines"]];
  return `<nav class="family-switch" aria-label="Ways to see the family">${views.map(([id, label]) => `<a href="#/${id}"${id === current ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>`;
}

function depthDots(score) {
  return `<span class="wall-depth" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < score ? "on" : ""}"></i>`).join("")}</span>`;
}

function renderPeople() {
  // Youngest generation first: Elodie, then each generation back. People not yet joined to her line come last.
  const people = archive.people.slice().sort((a, b) => {
    const ga = a.gen ?? 999;
    const gb = b.gen ?? 999;
    if (ga !== gb) return ga - gb;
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
  return `<section class="page-head wall-head">
    ${familySwitch("people")}
    <div class="wall-intro">
      <p class="kicker">Everyone in the file</p>
      <h1>People</h1>
      <p class="lede">Every person the archive holds, from Elodie's generation back to the oldest, tinted by the era of their birth. Living people keep a given name and their kinship to Elodie, nothing more.</p>
    </div>
    <div class="wall-figures" aria-label="Figures">
      <p><strong>${people.length}</strong>people</p>
      <p><strong>${people.length - living}</strong>deceased, in full</p>
      <p><strong>${lines.length}</strong>family lines</p>
      <p><strong>${withLives}</strong>lives written up</p>
      <p><strong>${trades.size}</strong>trades recorded</p>
    </div>
  </section>
  <div class="wall-tools" id="wall-tools" data-open="false">
    <div class="wall-find">
      <input id="wall-search" type="search" placeholder="Name, place or trade" aria-label="Find someone by name, trade, place or kinship" autocomplete="off" spellcheck="false">
      <button type="button" class="wall-filter-toggle" id="wall-filter-toggle" aria-expanded="false" aria-controls="wall-filters">Filter<span class="wall-filter-count" id="wall-filter-count"></span></button>
    </div>
    <div class="wall-filters" id="wall-filters">
      <div class="segmented" role="group" aria-label="Who to show">
        <button type="button" data-who="all" aria-pressed="true">All</button>
        <button type="button" data-who="deceased" aria-pressed="false">Deceased</button>
        <button type="button" data-who="living" aria-pressed="false">Living</button>
      </div>
      <select id="wall-line" aria-label="Family line"><option value="">Every line</option>${lines.map(([line, n]) => `<option value="${esc(line.toLowerCase())}">${esc(line)} (${n})</option>`).join("")}</select>
      <select id="wall-era" aria-label="Era of birth"><option value="">Every era</option>${eras.map(([era, n]) => `<option value="${esc(era.id)}">${esc(era.years)} ${esc(era.title)} (${n})</option>`).join("")}</select>
      <select id="wall-region" aria-label="Region of birth"><option value="">Everywhere</option>${regions.map(([id, n]) => `<option value="${esc(id)}">${esc(regionLabel(id))} (${n})</option>`).join("")}</select>
      <select id="wall-sort" aria-label="Order"><option value="gen">By generation</option><option value="born">By birth year</option><option value="name">By name</option><option value="depth">Most recorded first</option></select>
    </div>
    <span class="wall-count" id="wall-count" aria-live="polite">${people.length} people</span>
  </div>
  <p class="wall-legend">${depthDots(3)} <span>How much the file records: a dot each for any facts, four or more facts, a confirmed source, a research note, and a written life and times.</span></p>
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

const STORIES = [
  {
    id: "wallace",
    find: isWallace,
    image: "whitstable-map.jpg",
    alt: "A 1938 plan of Whitstable harbour and the railway",
    caption: "Plan of Whitstable Harbour and the railway, 1938. A map of the town, not a family document.",
    summary: "Whitstable's historian. The file records the honorary Kent M.A. of 1995, with its source, and keeps beside it the family's memory of a Cambridge doctorate that no source supports.",
  },
  {
    id: "brian",
    find: isBrian,
    image: "christchurch-square-c1910.jpg",
    alt: "Cathedral Square, Christchurch, about 1910",
    caption: "Cathedral Square, Christchurch, about 1910. The city, long before he lived there; not a picture of the family.",
    summary: "A confirmed death and burial in Christchurch, and a cemetery occupation, Chef Lecturer. The air force, Singapore and the nuclear tests are family stories the file marks as unverified.",
  },
];

function renderStories() {
  const cards = STORIES.map((story) => {
    const person = archive.people.find(story.find);
    if (!person) return "";
    const kin = kinText(person.id);
    return `<a class="story-card" href="#/story/${story.id}">
      ${figure(story.image, story.alt, story.caption, { className: "plate story-plate" })}
      <span class="story-card-body">
        <span class="kicker">${esc([kin, person.years].filter(Boolean).join(" · "))}</span>
        <span class="story-card-title">${esc(person.displayName)}</span>
        <span class="story-card-text">${esc(story.summary)}</span>
        <span class="story-card-more">Read the record</span>
      </span>
    </a>`;
  }).join("");
  return `<section class="page-head">
    <p class="kicker">Two records, told carefully</p>
    <h1>Stories</h1>
    <p>These pages gather what the archive already says about two people whose lives the family talks about most. They keep a conflict in view where the family remembers one thing and a source says another. They do not add a life that is not in the file.</p>
  </section>
  ${cards ? `<div class="story-grid">${cards}</div>` : `<p>Neither person is in the current file, so no story is shown.</p>`}
  <p class="fine story-note">Pictures on these pages are general history of the places. None is a picture of the family. <a href="#/credits">Picture credits</a>.</p>`;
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

const WITHHELD_LINE = /^\s*-\s*Living \(given name only; details withheld\)\.?\s*$/i;

/** Split the research notes into the opening lines and one section per "## " heading. */
function noteSections(markdown) {
  const pre = [];
  const sections = [];
  let current = null;
  for (const line of String(markdown || "").replace(/\r/g, "").split("\n")) {
    const heading = /^##\s+(.*)$/.exec(line);
    if (heading) {
      current = { title: heading[1].trim(), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else if (!/^#\s/.test(line)) {
      // The page has one title; the file's own "# Open questions" lines are dropped.
      pre.push(line);
    }
  }
  const withheld = (section) => section.lines.every((line) => !line.trim() || /^#{3,}\s/.test(line) || WITHHELD_LINE.test(line));
  return {
    pre: pre.join("\n"),
    sections: sections.filter((section) => !withheld(section)),
    withheld: sections.filter(withheld).length,
  };
}

function renderQuestions(markdown) {
  const rows = [];
  for (const person of archive.people) {
    if (person.living) continue;
    for (const fact of person.publicFacts) {
      if (fact.confidence === "confirmed") continue;
      const detail = [fact.value === "Y" ? "" : fact.value, fact.date?.display, fact.place].filter(Boolean).join(", ") || (fact.value === "Y" ? "Date not recorded" : "");
      rows.push(`<li>${badge(fact.confidence)} ${personLink(person.id)} — ${esc(fact.label)}${detail ? `: ${esc(detail)}` : ""}. <span class="fine">${esc(fact.because)}</span></li>`);
    }
    for (const note of person.publicNotes) {
      if (!note.level || note.level === "confirmed") continue;
      rows.push(`<li>${badge(note.level)} ${personLink(person.id)} — a research note. <span class="fine">${esc(note.because)}</span></li>`);
    }
  }
  rows.push(`<li>${badge("guess")} <a href="#/story/wallace">Wallace Harvey</a> — family memory of a Cambridge doctorate disagrees with the sourced honorary M.A. from Kent in 1995. The doctorate is not in the files.</li>`);
  const notes = noteSections(markdown);
  const sections = notes.sections.map((section, index) => ({ ...section, id: `notes-${index + 1}` }));
  const toc = [...sections.map((section) => [section.id, section.title]), ["notes-visible", "Not settled in this copy"]];
  const details = sections.map((section, index) => `<details class="md-section" id="${section.id}"${index === 0 ? " open" : ""}>
      <summary><h2>${inline(section.title)}</h2></summary>
      <div class="md-body">${renderMd(section.lines.join("\n"), { level: 1 })}</div>
    </details>`).join("");
  return `<section class="page-head">
    <p class="kicker">What is not settled</p>
    <h1>Open questions</h1>
    <p class="lede">These are the researchers' working notes: what has been searched, what was found, and what is still unknown. They were written as the work went, round by round, so they repeat themselves and sometimes change their minds. Nothing in them becomes part of the family record until a source settles it.</p>
  </section>
  <div class="questions">
    <nav class="md-toc" aria-label="Sections of the notes">
      <details class="md-toc-box"${window.matchMedia("(max-width: 900px)").matches ? "" : " open"}>
        <summary class="kicker">In these notes</summary>
        <ol>${toc.map(([id, title]) => `<li><a href="#/questions" data-jump="${id}">${inline(title)}</a></li>`).join("")}</ol>
      </details>
    </nav>
    <div class="md-doc">
      <div class="md-intro">${renderMd(notes.pre, { level: 3 })}</div>
      <p class="md-tools">
        <button type="button" class="button button-quiet" data-md-all="open">Open every section</button>
        <button type="button" class="button button-quiet" data-md-all="close">Close every section</button>
      </p>
      ${details}
      ${notes.withheld ? `<p class="fine md-withheld">${notes.withheld} more section${notes.withheld === 1 ? " is" : "s are"} about living relatives and ${notes.withheld === 1 ? "is" : "are"} withheld from this public copy.</p>` : ""}
      <details class="md-section" id="notes-visible">
        <summary><h2>Not settled in this copy</h2></summary>
        <div class="md-body">
          <p>The notes above point back at the private research. This list is only what the public record already marks: ${rows.length} lines without a firm source, and the degree the family remembers.</p>
          <ul class="open-list">${rows.join("")}</ul>
        </div>
      </details>
    </div>
  </div>`;
}

function renderSources() {
  const items = archive.sources.map((source) => {
    const url = source.urls?.[0];
    const title = url ? `<a href="${esc(url)}" rel="noopener noreferrer">${esc(source.title)}</a>` : esc(source.title);
    return `<li class="source-item">
      <p class="source-title">${title}</p>
      ${source.publ ? `<p class="source-line">${esc(source.publ)}</p>` : ""}
      ${source.text ? `<blockquote>${esc(source.text)}</blockquote>` : ""}
      ${source.note ? `<p class="source-line fine">${esc(source.note)}</p>` : ""}
    </li>`;
  }).join("");
  return `<section class="page-head">
    <p class="kicker">Where the facts come from</p>
    <h1>Sources</h1>
    <p>These are the ${archive.sources.length} records cited in the family file: indexes, censuses, registers, gravestones, newspapers and family recollection. A fact is marked confirmed when one of them is attached to it, or when its own note says confirmed.</p>
  </section>
  <ol class="source-list">${items}</ol>`;
}

function renderAbout() {
  return `<section class="page-head about">
    <p class="kicker">How to read this record</p>
    <h1>How the record works</h1>
    <p class="lede">Everything here about the people comes from one family file, a public copy of the private tree kept for Elodie. The site reads that file each time it opens. Nobody is added by hand, and nothing the file does not say is shown as a fact.</p>
    <h2>Living people</h2>
    <p>Anyone who may still be living is shown by a given name only, with the word Living. Their dates, places and surname stay out of this copy, even if a later file holds them. The one exception is a birthplace the family chose to share, and then only the birthplace.</p>
    <p>Someone is shown in full when the file records a death, when a note says they have died, or when they were born or baptised before 1900.</p>
    <h2>How sure each line is</h2>
    <p>Every fact carries one of three words, read from the wording already in the file. <strong>Confirmed</strong> means a record is cited, or the note says confirmed. <strong>Probable</strong> means the line is in the file without a source of its own, or it is known “per family”. <strong>Guess</strong> means the note calls it a guess or an unverified family story, or the only source is a tree someone else put online.</p>
    <p>On a “Life and times” page and on the trades, an <strong>inference</strong> is what the time, the place and the work let us reasonably assume. It is always labelled, always says why, and is never shown as a fact.</p>
    <h2>Adopted, birth and step</h2>
    <p>Adoptive and birth parents are drawn as different lines on the tree. A step line is not a new fact: it means the person is the spouse of a parent and is not recorded as a parent.</p>
    <h2>Places, pictures and film</h2>
    <p>The map and the place chapters use only places named in the file. Other towns appear as general history and stay unattached unless a fact names them. Singapore is attached only as an unverified mention. Pictures and films show the places and the times. None of them is a picture of the family. <a href="#/credits">Picture credits</a>.</p>
    <h2>What is still open</h2>
    <p>The researchers' working notes, and every line this copy marks as not settled, are on <a href="#/questions">Open questions</a>. The records behind the facts are listed under <a href="#/sources">Sources</a>.</p>
    <details class="for-researchers">
      <summary>For researchers</summary>
      <div>
        <p>The browser reads <code>data/tree-public.ged</code> (GEDCOM 5.5.1) when the page loads. People, links, dates and places come from that file. The written entries come from <code>data/people-public.md</code>, the research notes from <code>data/open-questions-public.md</code>. Eras, trades and each life and times are plain JSON under <code>data/</code>.</p>
        <p>A person is treated as living when a note starts with “Living”. A death, including <code>DEAT Y</code>, a note that says deceased, or a birth or baptism before 1900 shows the person in full. A surname the public file kept is shown. Confidence is read from the notes and citations: a cited source is confirmed, “per family” or no source is probable, an unverified story or a WikiTree-only citation is a guess.</p>
        <p><code>PEDI adopted</code> and <code>PEDI birth</code> are drawn as different lines; a step line is inferred from a parent's spouse who is not recorded as a parent. Map places come from the gazetteer in <code>js/gedcom.js</code>.</p>
        <p>Replacing the GEDCOM redraws the whole site. Run <code>node js/selfcheck.mjs</code> and <code>node scripts/validate.mjs</code> before publishing. <a href="README.md">The repository README</a> describes the files and how to update them.</p>
      </div>
    </details>
  </section>`;
}

function renderCredits() {
  if (!credits) return `<section class="page-head"><h1>Credits</h1><p>The credits file did not load.</p></section>`;
  const images = credits.images.map((image) => {
    const page = image.page || image.commons;
    const where = image.source ? `${esc(image.source)}. ` : "";
    const label = image.source ? "Source page" : "Commons page";
    return `<li><strong>${esc(image.title || image.file)}</strong>. ${esc(image.creator)}. ${where}${esc(image.license)}.${image.date ? ` ${esc(image.date)}.` : ""} <a href="${esc(page)}" rel="noopener noreferrer">${label}</a> <span class="fine">${esc(image.file)}</span></li>`;
  }).join("");
  const audio = credits.audio;
  return `<section class="page-head">
    <p class="kicker">Pictures and sound</p>
    <h1>Credits</h1>
    <p>Every picture is general history. None is a picture of this family. Photographs come from Wikimedia Commons; prints, drawings and early photographs from Wellcome Collection and the Rijksmuseum, all public domain or openly licensed. Films are embedded from British Pathé, British Movietone and Archives New Zealand on YouTube, and from the Internet Archive, and load only when played. Full notes are in <a href="assets/CREDITS.md">assets/CREDITS.md</a>.</p>
  </section>
  <section class="credits">
    ${audio ? `<h2>Sound</h2>
    <p>${esc(audio.title)}, by ${esc(audio.creator)}. ${esc(audio.license)}. <a href="${esc(audio.commons)}" rel="noopener noreferrer">Source</a>. ${esc(audio.note)}</p>` : ""}
    <h2>Pictures</h2>
    <ul class="open-list credit-list">${images}</ul>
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
  return `<section class="page-head"><p class="kicker">Not found</p><h1>Not in this archive</h1><p>That page is not in the file. <a href="#/">Return to the start of the record</a>, or look through <a href="#/people">everyone in the file</a>.</p></section>`;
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
  const tools = document.querySelector("#wall-tools");
  const search = document.querySelector("#wall-search");
  const whoButtons = [...document.querySelectorAll("#wall-tools [data-who]")];
  const line = document.querySelector("#wall-line");
  const era = document.querySelector("#wall-era");
  const region = document.querySelector("#wall-region");
  const sort = document.querySelector("#wall-sort");
  const countOut = document.querySelector("#wall-count");
  const empty = document.querySelector("#wall-empty");
  const filterToggle = document.querySelector("#wall-filter-toggle");
  const filterCount = document.querySelector("#wall-filter-count");
  const original = [...wall.children].filter((node) => node !== empty);
  const cards = original.filter((node) => node.classList.contains("wall-card"));
  const groups = original.filter((node) => node.classList.contains("wall-group"));
  const header = document.querySelector(".site-header");
  tools.style.setProperty("--header-h", `${header ? header.offsetHeight + 8 : 72}px`);
  const whoValues = whoButtons.map((button) => button.dataset.who);
  // A saved value that the current file no longer offers (a line, an era) falls back to the default.
  const pick = (select, value) => {
    select.value = [...select.options].some((option) => option.value === value) ? value : select.options[0].value;
  };
  let who = "all";
  const saved = sessionStorage.getItem("wall-state");
  if (saved) {
    try {
      const state = JSON.parse(saved) || {};
      who = whoValues.includes(state.who) ? state.who : "all";
      search.value = typeof state.q === "string" ? state.q : "";
      pick(line, state.line);
      pick(era, state.era);
      pick(region, state.region);
      pick(sort, state.sort);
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
    countOut.textContent = shown === cards.length ? `${cards.length} people` : `${shown} of ${cards.length} people`;
    whoButtons.forEach((button) => {
      const on = button.dataset.who === who;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    const active = [who !== "all", line.value, era.value, region.value, sort.value !== "gen"].filter(Boolean).length;
    filterCount.textContent = active ? ` · ${active}` : "";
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
  filterToggle.addEventListener("click", () => {
    const open = tools.dataset.open !== "true";
    tools.dataset.open = open ? "true" : "false";
    filterToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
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

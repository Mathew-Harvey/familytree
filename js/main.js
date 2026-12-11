import { attachNarratives, buildArchive, generationLabel, geography } from "./gedcom.js";
import { CHAPTERS, chapterById } from "./worlds.js";
import { NODE_H, fitTree, monogram, mountTree, nodeDetail, shortPlace, visibleIds } from "./tree.js";
import { buildKinship } from "./kinship.js";
import { DEPTH_LABELS, REGIONS, ancestorDepth, birthFact, birthPlaceOf, depthOf, fanHasAdoption, mountFan, regionOf, sectorPath } from "./fan.js";
import { mapAreas, mountMap, peopleAt, unmountMap } from "./map.js";
import { eraForYear, fetchEarly, loadContent, lifespan, tradesFor } from "./content.js";
import { clipScript, filmScript, mountFilm, withImagined } from "./lifefilm.js";
import { creditList, esc, figure, filmBlock, reel, setCredits, setSwitch, switchButton, thumbSrc, trackHeaderHeight, wireFilmPlayer, wireReels } from "./media.js";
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
  { sort: 18290812, year: "1829", title: "Perth is founded", text: "12 August 1829, the capital of the new Swan River Colony, on Whadjuk Noongar country. Elodie was born in Subiaco, Perth, long afterwards.", chapter: "perth-mandurah" },
  { sort: 18430102, year: "1843", title: "The Great Western Railway's works open at Swindon", text: "The works made New Swindon a railway town. The Griffiths and Kemp families in this archive lived there; the file records no railway job for them.", chapter: "swindon" },
  { sort: 18470601, year: "1847", title: "The Famine year at Saint John", text: "Thousands of Irish emigrants reached Saint John, New Brunswick, in 1847, many held on Partridge Island in quarantine. Matthew Glenn, born in Ireland in 1816, came to New Brunswick at a date the file does not give.", chapter: "new-brunswick" },
  { sort: 18370701, year: "1837", title: "Civil registration begins in England and Wales", text: "1 July 1837. Births, marriages, and deaths start to be indexed by quarter. Many dates in this archive are those index entries. The index is not a parish register.", chapter: "blean" },
  { sort: 18670701, year: "1867", title: "Confederation of Canada", text: "1 July 1867. New Brunswick, home of the Glenns of Chipman, is one of the four founding provinces.", chapter: "new-brunswick" },
  { sort: 18710402, year: "1871", title: "Census of England and Wales", text: "Taken on 2 April 1871. A Whitstable household in this archive is listed in it. The census is a national count, not a family diary.", chapter: "whitstable" },
  { sort: 19060210, year: "1906", title: "HMS Dreadnought is launched", text: "The ship that reset the naval race. World history in the year a birth in this archive is also recorded. They are not the same event." },
  { sort: 19140728, year: "1914", title: "The First World War begins", text: "Britain entered the war in August 1914. World history, not a service record." },
  { sort: 19160901, year: "1916", title: "Berlin, Ontario, becomes Kitchener", text: "In the war the town of Berlin took a new name, after Lord Kitchener. Elodie's mother was born there, long afterwards.", chapter: "ontario" },
  { sort: 19181111, year: "1918", title: "The Armistice", text: "11 November 1918. The influenza pandemic was moving through the same years." },
  { sort: 19260504, year: "1926", title: "The General Strike in Britain", text: "May 1926. A national event, not a family one." },
  { sort: 19310101, year: "1931", title: "Last passenger train to Whitstable", text: "Passenger services on the Canterbury and Whitstable Railway ended on 1 January 1931.", chapter: "whitstable" },
  { sort: 19361102, year: "1936", title: "The BBC opens a regular television service", text: "2 November 1936. A birth in this archive is also dated 1936. The two facts share a year and nothing else.", chapter: null },
  { sort: 19390903, year: "1939", title: "The Second World War begins", text: "Britain declared war on 3 September 1939." },
  { sort: 19420215, year: "1942", title: "Singapore falls", text: "15 February 1942. City history. The unverified family story about Singapore does not give a year, and it does not say this.", chapter: "singapore" },
  { sort: 19420504, year: "1942", title: "Exeter is bombed", text: "May 1942, one of the Baedeker raids. Exeter is not a place in the family file.", chapter: "exeter" },
  { sort: 19420601, year: "1942", title: "Canterbury is bombed", text: "The night of 31 May to 1 June 1942. Much of the centre burned. The cathedral stood. City history.", chapter: "canterbury" },
  { sort: 19450508, year: "1945", title: "Victory in Europe", text: "8 May 1945." },
  { sort: 19450912, year: "1945", title: "The Ford strike at Windsor, Ontario", text: "September to December 1945. Its settlement, the Rand formula, shaped Canadian unions for decades. Glenn Stevens had been born in Windsor that July.", chapter: "ontario" },
  { sort: 19480705, year: "1948", title: "The National Health Service begins", text: "5 July 1948, in Britain." },
  { sort: 19530201, year: "1953", title: "The North Sea flood", text: "31 January and 1 February 1953. East-coast towns, Whitstable among them, were flooded.", chapter: "whitstable" },
  { sort: 19530602, year: "1953", title: "Coronation of Elizabeth II", text: "2 June 1953." },
  { sort: 19540910, year: "1954", title: "Christchurch runs its last timetabled tram", text: "10 September 1954. A heritage line came back long afterwards.", chapter: "christchurch" },
  { sort: 19570515, year: "1957", title: "Operation Grapple", text: "Britain's hydrogen bomb trials in the Pacific, 1957 and 1958, run from Christmas Island. The family says Brian Bishop, an RAF cook, was at Britain's nuclear tests, most likely these; no service record has been seen." },
  { sort: 19600601, year: "1960", title: "Television begins in New Zealand", text: "A national start, not a date from the family file.", chapter: "christchurch" },
  { sort: 19650104, year: "1965", title: "The University of Kent at Canterbury is chartered", text: "4 January 1965. The honorary degree in this archive is dated 1995, thirty years later.", chapter: "canterbury" },
  { sort: 19650809, year: "1965", title: "Singapore becomes an independent republic", text: "9 August 1965. Public history of the city named only in an unverified story.", chapter: "singapore" },
  { sort: 19690720, year: "1969", title: "The first moon landing", text: "20 July 1969. World history." },
  { sort: 19730101, year: "1973", title: "Britain joins the European Communities", text: "1 January 1973." },
  { sort: 20100904, year: "2010", title: "The Darfield earthquake", text: "4 September 2010, Canterbury, New Zealand. A death in this archive is dated 16 August 2010, before this quake.", chapter: "christchurch" },
  { sort: 20110222, year: "2011", title: "The Christchurch earthquake", text: "22 February 2011. Buildings fell, including the cathedral tower. City history.", chapter: "christchurch" },
  { sort: 19621122, year: "1962", title: "Perth hosts the Commonwealth Games", text: "The British Empire and Commonwealth Games, Perth, November 1962. City history.", chapter: "perth-mandurah" },
  { sort: 20200311, year: "2020", title: "Covid-19 is called a pandemic", text: "The World Health Organization’s description, 11 March 2020. World history." },
];

/**
 * The researchers' notes name people by their file id (@I17@). On the page each becomes a link
 * with the person's name: where the name already follows the id, the id goes and the name is linked;
 * where it does not, the name takes the id's place. An id the public file does not hold stays as written.
 * Works on escaped text; `keep` holds each link aside so later steps leave it alone.
 */
// Someone who may be living is shown by their given name alone, even where a research note
// writes their full name: "Anthony D Bishop" reads "Anthony". A name that runs on from
// another ("Brian Anthony Bishop") is someone else's, and is left as written.
const livingNameCache = new WeakMap();
function livingNames() {
  if (!archive?.people) return [];
  let list = livingNameCache.get(archive);
  if (list) return list;
  list = [];
  const quote = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const person of archive.people) {
    if (!person.living) continue;
    const given = String(person.givn || person.displayName || "").trim().split(/\s+/)[0];
    if (!given || given.length < 2) continue;
    const surnames = new Set((person.parents || []).map((link) => archive.byId?.get(link.id ?? link)?.surn).filter(Boolean));
    if (person.surn) surnames.add(person.surn);
    for (const surname of surnames) {
      list.push({ given, pattern: new RegExp(`(\\p{Lu}\\p{Ll}+\\s+)?\\b${quote(given)}((?:\\s+\\p{Lu}\\.?(?=\\s)|\\s+\\p{Lu}\\p{Ll}+){0,2})\\s+${quote(surname)}\\b`, "gu") });
    }
  }
  // Given names in the file: only one of these, just before, makes the words someone else's name.
  list.givens = new Set(archive.people.flatMap((person) => String(person.givn || "").split(/\s+/)).filter((word) => word.length > 1));
  livingNameCache.set(archive, list);
  return list;
}

function guardLiving(text) {
  let out = String(text);
  const names = livingNames();
  for (const { given, pattern } of names) {
    out = out.replace(pattern, (whole, before) => (before && names.givens.has(before.trim()) ? whole : `${before || ""}${given}`));
  }
  return out;
}

function linkPeopleIds(html, keep) {
  html = guardLiving(html);
  const word = "[^\\s,;:()<>@\\[\\]*/\\u0000]+";
  const pattern = new RegExp(`@(I\\d+)@((?: ${word}){0,5})`, "g");
  html = html.replace(pattern, (whole, num, after) => {
    const person = archive?.byId?.get(`@${num}@`);
    if (!person) return whole;
    const href = `#/person/${encodeURIComponent(person.id)}`;
    const link = (label) => keep(`<a class="person-ref" href="${href}">${label}</a>`);
    const words = after.trim() ? after.trim().split(" ") : [];
    const first = esc(person.displayName.split(/\s+/)[0] || "").toLowerCase();
    if (words.length && first && words[0].replace(/[.'’]+$/, "").toLowerCase() === first) {
      let count = 1;
      while (count < words.length && /^[A-Z]/.test(words[count])) count += 1;
      const rest = words.slice(count).join(" ");
      // Someone who may be living keeps their given name only, whatever the note wrote after the id.
      const label = person.living ? esc(person.displayName) : words.slice(0, count).join(" ");
      return link(label) + (rest ? ` ${rest}` : "");
    }
    return link(esc(person.displayName)) + after;
  });
  // A family id reads as the couple; a parenthesis holding only a family id says nothing a reader needs.
  html = html.replace(/\s?\(@F\d+@\)/g, (whole) => (familyById(whole.match(/@F\d+@/)[0]) ? "" : whole));
  html = html.replace(/(\b[Ff]amily )?@(F\d+)@/g, (whole, word, num) => {
    const family = familyById(`@${num}@`);
    const names = family ? [family.husb, family.wife].map((id) => archive.byId.get(id)).filter(Boolean) : [];
    if (!names.length) return whole;
    const couple = names.map((person) => keep(`<a class="person-ref" href="#/person/${encodeURIComponent(person.id)}">${esc(person.displayName)}</a>`)).join(" and ");
    return word ? `${word}of ${couple}` : `the family of ${couple}`;
  });
  // A source id becomes a link to that record on the Sources page.
  return html.replace(/@(S\d+)@/g, (whole, num) => {
    const source = archive?.sources?.find((item) => item.id === whole);
    if (!source) return whole;
    // Numbered as the Sources page numbers it.
    return keep(`<a class="source-ref" href="#/sources/${encodeURIComponent(whole)}" title="${esc(source.title)}">source ${archive.sources.indexOf(source) + 1}</a>`);
  });
}

function familyById(id) {
  return (archive?.families || []).find((family) => family.id === id);
}

/** Working labels from the research files that a reader of the page should not see. */
function tidyDraft(text) {
  return String(text || "")
    .replace(/\*\*Story layer \(for the later webpage\):\*\*/gi, "**The story, in brief:**")
    .replace(/^Story layer:\s*/i, "");
}

/** Plain note text, escaped, with its file ids made into links. */
function noteText(text) {
  const kept = [];
  const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
  return linkPeopleIds(esc(text), keep).replace(/\u0000(\d+)\u0000/g, (_, index) => kept[Number(index)]);
}

/** Inline markdown: `code`, [links](url), bare URLs, **bold**, *italic* and ~~struck~~ text. */
function inline(text) {
  const kept = [];
  const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
  let html = esc(text);
  html = html.replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code}</code>`));
  html = linkPeopleIds(html, keep);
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
      ${citation.note ? `<span class="source-cite-line">${noteText(citation.note)}</span>` : ""}
      ${citation.text ? `<blockquote>${esc(citation.text)}</blockquote>` : ""}
    </li>`;
  }).join("");
  const count = citations.length ? `${citations.length} source${citations.length === 1 ? "" : "s"}` : "no source of its own";
  return `<li class="record-fact">
    <span class="record-label">${esc(fact.label || fact.tag)}</span>
    <span class="record-value">${factValue(fact)}</span>
    ${badge(fact.confidence)}
    ${fact.note ? `<p class="record-note">${noteText(tidyDraft(fact.note))}</p>` : ""}
    <details class="record-sources">
      <summary>Why ${esc(fact.confidence || "shown")} · ${count}</summary>
      <p class="because">${esc(fact.because)}</p>
      ${sources ? `<ul class="source-cites">${sources}</ul>` : ""}
    </details>
  </li>`;
}

function relationsHtml(person) {
  // Each relative's name, and a small play button where they have a film.
  const kin = (id) => `${personLink(id)}${filmButton(id, { icon: true, inline: true })}`;
  const groups = [];
  const families = new Map();
  for (const parent of person.parents) {
    if (!families.has(parent.familyId)) families.set(parent.familyId, { pedi: parent.pedi, ids: [] });
    families.get(parent.familyId).ids.push(parent.id);
  }
  for (const group of families.values()) {
    const label = group.pedi === "adopted" ? "Adoptive parents" : group.pedi === "birth" ? "Birth parents" : "Parents";
    groups.push({ label, items: group.ids.map(kin) });
  }
  if (person.spouses.length) groups.push({ label: person.spouses.length === 1 ? "Spouse" : "Spouses", items: person.spouses.map((item) => kin(item.id)) });
  if (person.children.length) {
    groups.push({
      label: "Children",
      items: person.children.map((child) => kin(child.id) + (child.pedi ? ` <span class="fine">(${esc(child.pedi)})</span>` : "")),
    });
  }
  if (person.siblings.length) groups.push({ label: "Siblings", items: person.siblings.map((item) => kin(item.id)) });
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
  actions.push(`<a class="button button-quiet" href="#/constellation/${id}">In deep time</a>`);
  if (!person.living && person.publicFacts.some((fact) => fact.date?.sort)) actions.push(`<a class="button button-quiet" href="#/timeline">In the timeline</a>`);
  actions.push(`<button type="button" class="button button-quiet" data-share-page="${esc(person.displayName)}">Share this page</button>`);
  return `<p class="person-actions">${actions.join("")}</p>`;
}

function researchNotesHtml(person) {
  if (person.living || !person.publicNotes.length) return "";
  const items = person.publicNotes.map((note) => `<li>
      <p class="note-meta">${badge(note.level)}${note.because ? `<span class="fine">${esc(note.because)}</span>` : ""}</p>
      <blockquote>${noteText(tidyDraft(note.text))}</blockquote>
    </li>`).join("");
  return `<section class="research-notes">
    <h2>Research notes</h2>
    <p class="fine">Notes the researchers wrote on this record. Each says how sure it is. A note is not a fact until a source settles it.</p>
    <ul class="note-list">${items}</ul>
  </section>`;
}

/**
 * The person's ten-second film: drawn from the record, with their clip where data/imagined.json
 * has one. The living, and anyone the file cannot date, get their clip alone, or nothing.
 */
const filmCache = new Map();
function filmFor(person) {
  if (!person) return null;
  if (!filmCache.has(person.id)) {
    const drawn = person.living ? null : filmScript(person, { archive, content, kinship, pictures: creditList() });
    filmCache.set(person.id, drawn ? withImagined(drawn, content.imagined) : clipScript(person, content.imagined.get(person.id)));
  }
  return filmCache.get(person.id);
}

// The home page's "Meet them": Elodie's parents and grandparents, in clips made from family photos.
const MEET = ["@I19@", "@I1@", "@I20@", "@I4@", "@I3@"];
function meetPicks() {
  return MEET.map((id) => ({ person: p(id), script: filmFor(p(id)) })).filter(({ person, script }) => person && script);
}

function meetHtml() {
  const picks = meetPicks();
  if (!picks.length) return "";
  const face = (person, script) => {
    const clip = script.imagined?.video;
    if (clip) return `<video src="${esc(clip)}#t=3" muted playsinline preload="metadata" tabindex="-1" aria-hidden="true"></video>`;
    const file = script.shots.find((shot) => !shot.painted)?.file;
    return file ? `<img ${thumbSrc(file)} alt="" loading="lazy" decoding="async">` : "";
  };
  const buttons = picks.map(({ person, script }, i) => {
    const kin = kinship.get(person.id);
    return `<li><button type="button" class="meet-pick" data-meet="${esc(person.id)}" aria-pressed="false" style="--i:${i}">
      <span class="meet-face" data-palette="${esc(script.shots[0]?.palette || script.palette || "")}">${face(person, script)}</span>
      <span class="meet-who"><strong>${esc(person.givn || person.displayName)}</strong><span>${esc(kin ? `${kin}${kinship.relativeToRoot?.has(person.id) ? " of Elodie" : ""}` : "")}</span></span>
    </button></li>`;
  }).join("");
  return `<section class="meet" aria-labelledby="meet-title">
    <div class="meet-copy">
      <p class="kicker">Ten seconds each</p>
      <h2 id="meet-title">Meet them</h2>
      <p>Elodie's mum and dad and three of her grandparents, each brought to life from a family photo by an AI video tool. The words are the ones the family gave; the voices are the AI's. Everyone else in the file has a clip or a short film on their own page.</p>
      <ol class="meet-picks" aria-label="Elodie's parents and grandparents">${buttons}</ol>
      <p class="meet-more"><a href="#/constellation">See everyone in deep time <span class="card-arrow" aria-hidden="true">→</span></a></p>
    </div>
    <div class="meet-film" id="meet-film" aria-live="off"></div>
  </section>`;
}

function wireMeet() {
  const host = document.querySelector("#meet-film");
  const buttons = [...document.querySelectorAll("[data-meet]")];
  if (!host || !buttons.length) return;
  let film = null;
  let seen = false;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (id, { play = false } = {}) => {
    const script = filmFor(p(id));
    if (!script) return;
    film?.destroy();
    host.dataset.palette = script.shots[0]?.palette || script.palette || "";
    film = mountFilm(host, script, { esc });
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.meet === id)));
    // Straight from the tap, not after the pictures load: a phone allows sound only then.
    if (play && !reduce) film.play({ tap: true });
  };
  // A different one each day, so the page changes as it is revisited.
  const day = Math.floor(Date.now() / 86400000);
  show(buttons[day % buttons.length].dataset.meet);
  for (const button of buttons) button.addEventListener("click", () => show(button.dataset.meet, { play: true }));
  teardown.push(() => film?.destroy());
  if (typeof IntersectionObserver !== "function" || reduce) return;
  const watch = new IntersectionObserver((entries) => {
    if (seen || !entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0.6)) return;
    seen = true;
    watch.disconnect();
    film?.ready.then(() => film?.play());
  }, { threshold: [0, 0.6, 1] });
  watch.observe(host);
  teardown.push(() => watch.disconnect());
}

function wirePersonFilm(id) {
  const host = document.querySelector("#person-film");
  const script = filmFor(p(id));
  if (!host || !script) return;
  const film = mountFilm(host, script, { esc });
  teardown.push(() => film.destroy());
  // It plays once, by itself, when it comes into view; after that only when asked.
  if (typeof IntersectionObserver !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const watch = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0.6)) return;
    watch.disconnect();
    film.ready.then(() => film.play());
  }, { threshold: [0, 0.6, 1] });
  watch.observe(host);
  teardown.push(() => watch.disconnect());
}

// One window for any film, opened from a [data-film] button anywhere on the site.
let filmDialog = null;
let dialogFilm = null;
function closeFilmDialog() {
  if (filmDialog?.open) filmDialog.close();
}
function openFilmDialog(id) {
  const person = p(id);
  const script = filmFor(person);
  if (!script) return;
  if (!filmDialog) {
    filmDialog = document.createElement("dialog");
    filmDialog.className = "film-dialog";
    filmDialog.setAttribute("aria-labelledby", "film-dialog-title");
    document.body.append(filmDialog);
    filmDialog.addEventListener("close", () => {
      dialogFilm?.destroy();
      dialogFilm = null;
      filmDialog.replaceChildren();
      // The walk's sound comes back only on the walk.
      if (location.hash.startsWith("#/journey")) resumeAmbience();
    });
    // A click on the dark around the film closes it.
    filmDialog.addEventListener("click", (event) => {
      if (event.target === filmDialog || event.target.classList.contains("film-dialog-body")) closeFilmDialog();
    });
    // Esc belongs to the window while it is open, not to the page under it.
    filmDialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") event.stopPropagation();
    });
    window.addEventListener("hashchange", closeFilmDialog);
  }
  dialogFilm?.destroy();
  // One film at a time: the page's own film waits while this one plays.
  document.querySelectorAll(".film-screen").forEach((screen) => { if (screen.filmControl?.isPlaying) screen.filmControl.pause(); });
  const kin = kinship.get(person.id);
  const kinText = person.id === archive.rootId ? "" : kin ? `${kin}${kinship.relativeToRoot?.has(person.id) ? " of Elodie" : ""}` : "";
  filmDialog.dataset.palette = script.shots[0]?.palette || script.palette || "";
  filmDialog.innerHTML = `<div class="film-dialog-body">
    <button type="button" class="film-dialog-x" aria-label="Close the film"><span aria-hidden="true"></span></button>
    <div class="film-dialog-card">
      <header class="film-dialog-head">
        ${kinText ? `<p class="kicker">${esc(kinText)}</p>` : ""}
        <h2 id="film-dialog-title">${esc(person.displayName)}</h2>
        ${person.years ? `<p class="film-dialog-years">${esc(person.years)}</p>` : ""}
      </header>
      <div class="film-dialog-film"></div>
      <p class="film-dialog-links"><a class="button button-quiet" href="#/person/${encodeURIComponent(person.id)}">Full record</a><a class="button button-quiet" href="#/constellation/${encodeURIComponent(person.id)}">In deep time</a></p>
    </div>
  </div>`;
  dialogFilm = mountFilm(filmDialog.querySelector(".film-dialog-film"), script, { esc });
  filmDialog.querySelector(".film-dialog-x").addEventListener("click", closeFilmDialog);
  pauseAmbience();
  if (!filmDialog.open) filmDialog.showModal();
  filmDialog.querySelector(".film-big")?.focus({ preventScroll: true });
  const film = dialogFilm;
  // Opened by a tap, so it plays straight away, with sound unless Voice was turned off.
  if (!prefersReducedMotion()) film.play({ tap: true });
}

// Share a person's page: the phone's share sheet where there is one, otherwise the link is copied.
document.addEventListener("click", async (event) => {
  const button = event.target.closest?.("[data-share-page]");
  if (!button) return;
  const label = "Share this page";
  const url = location.href;
  if (navigator.share) {
    try { await navigator.share({ title: `${button.dataset.sharePage} · For Elodie`, url }); } catch { /* closed */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    button.textContent = "Link copied";
  } catch {
    button.textContent = "Copy the link from the address bar";
  }
  setTimeout(() => { button.textContent = label; }, 2400);
});

// A small copy that is missing (a picture added without running scripts/thumbs.py): show the full one.
document.addEventListener("error", (event) => {
  const img = event.target;
  if (img instanceof HTMLImageElement && img.dataset.full && img.getAttribute("src") !== img.dataset.full) img.src = img.dataset.full;
}, true);

document.addEventListener("click", (event) => {
  const button = event.target.closest?.("[data-film]");
  if (!button) return;
  event.preventDefault();
  openFilmDialog(button.dataset.film);
});

/** A small "play their film" button, or nothing for the living and the undated. */
function filmButton(id, { label = "Play their film", quiet = false, icon = false, inline = false } = {}) {
  const person = p(id);
  if (!filmFor(person)) return "";
  const name = person.givn || person.displayName;
  if (icon) return `<button type="button" class="film-chip${inline ? " is-inline" : ""}" data-film="${esc(id)}" aria-label="Play ${esc(name)}'s ten-second film"><span aria-hidden="true"></span></button>`;
  return `<button type="button" class="button${quiet ? " button-quiet" : ""} button-film" data-film="${esc(id)}"><span class="button-film-icon" aria-hidden="true"></span>${esc(label)}</button>`;
}

/** What the family told of a living person (their work, a club), from the public notes, without dates or places. */
function familyTells(person) {
  if (!person.living || !person.narrative?.body || person.narrative.heading !== person.displayName) return [];
  return person.narrative.body.split("\n")
    .map((line) => line.replace(/^\s*-\s*/, "").trim())
    .filter((line) => line && !/^living\b|^clip on the site|@I\d+@|\d{4}/i.test(line.replace(/\s*\((?:mat|as told)[^)]*\)\s*\.?$/i, "")))
    .map((line) => line.replace(/\s*\((?:mat|as told)[^)]*\)\s*\.?$/i, "").replace(/\.?$/, "."));
}

// Elodie's page is the front door: each grandparent's line, how far back it reaches, and where it came from.
const COUNTRY_OF = [
  [/wales|anglesey|montgomeryshire|brecknockshire/i, "Wales"],
  [/ireland/i, "Ireland"],
  [/new brunswick|nova scotia|ontario|british columbia|canada/i, "Canada"],
  [/new zealand/i, "New Zealand"],
  [/australia/i, "Australia"],
  [/england|kent|devon|dorset|wiltshire|somerset|gloucestershire|hertfordshire|shropshire|surrey|bristol/i, "England"],
];
function countryOf(place) {
  return COUNTRY_OF.find(([test]) => test.test(place || ""))?.[1] || "";
}
function lineAncestors(startId) {
  const seen = new Map();
  const walk = (id, gen) => {
    if (!id || seen.has(id)) return;
    seen.set(id, gen);
    for (const parent of p(id)?.parents || []) walk(parent.id, gen + 1);
  };
  walk(startId, 0);
  return [...seen.entries()].map(([id, gen]) => ({ person: p(id), gen })).filter((item) => item.person);
}
function earliestYear(person) {
  const years = person.publicFacts.filter((fact) => ["BIRT", "BAPM", "CHR"].includes(fact.tag) && fact.date?.year).map((fact) => fact.date.year);
  return years.length ? Math.min(...years) : null;
}
function rootHub(root) {
  const grand = [];
  for (const parentLink of root.parents) {
    const parent = p(parentLink.id);
    for (const link of parent?.parents || []) {
      const person = p(link.id);
      if (person) grand.push({ person, via: parent, pedi: link.pedi });
    }
  }
  const stories = content.stories || [];
  const cards = grand.map(({ person, via, pedi }) => {
    const line = lineAncestors(person.id);
    const dead = line.filter((item) => !item.person.living);
    const surnames = [...new Set(dead.map((item) => item.person.surn).filter((name) => name && !/unknown/i.test(name)))];
    const oldest = dead.map((item) => ({ ...item, year: earliestYear(item.person) })).filter((item) => item.year).sort((a, b) => a.year - b.year)[0];
    const countries = [...new Set(line.flatMap((item) => [item.person.living ? item.person.sharedBirthplace : birthFact(item.person)?.place, ...item.person.publicFacts.map((fact) => fact.place)]).map(countryOf).filter(Boolean))];
    const ids = new Set(line.map((item) => item.person.id));
    const told = stories.filter((story) => (story.people || []).some((id) => ids.has(id)) && story.id !== "the-lines-meet");
    const role = pedi === "adopted" ? "raised" : pedi === "birth" ? "birth" : "";
    const who = `${via.displayName}'s ${role === "birth" ? "birth " : role === "raised" ? "" : ""}${person.sex === "F" ? "mother" : "father"}`;
    return `<article class="hub-card">
      <p class="kicker">${esc(who)}</p>
      <h3>${personLink(person.id)}${filmFor(person) ? filmButton(person.id, { icon: true, inline: true }) : ""}</h3>
      <p class="fine">${esc(kinText(person.id) || "")}${person.living ? "" : ` · ${esc(person.years)}`}</p>
      ${surnames.length ? `<p><span class="hub-label">Names on this line</span> ${surnames.map(esc).join(", ")}</p>` : ""}
      ${oldest ? `<p><span class="hub-label">Furthest back</span> <a href="#/person/${encodeURIComponent(oldest.person.id)}">${esc(oldest.person.displayName)}</a>, ${esc(oldest.year)}, ${esc(oldest.gen + 2)} generations above Elodie</p>` : ""}
      ${countries.length ? `<p><span class="hub-label">From</span> ${countries.map(esc).join(", ")}</p>` : ""}
      ${told.length ? `<p class="hub-stories">${told.map((story) => `<a href="#/story/${esc(story.id)}">${esc(story.title)}</a>`).join(" · ")}</p>` : ""}
    </article>`;
  }).join("");
  // Ancestors known in each generation. Her mother was adopted, so a generation can hold more than 2ⁿ.
  const depths = new Map();
  for (const item of lineAncestors(root.id)) {
    if (item.gen === 0) continue;
    depths.set(item.gen, (depths.get(item.gen) || 0) + 1);
  }
  const maxGen = Math.max(0, ...depths.keys());
  const bars = Array.from({ length: maxGen }, (_, i) => i + 1).map((gen) => {
    const known = depths.get(gen) || 0;
    const label = gen === 1 ? "Parents" : gen === 2 ? "Grandparents" : gen === 3 ? "Great-grandparents" : `${gen - 2}× great`;
    return `<li><span class="gen-label">${esc(label)}</span><span class="gen-bar"><span style="width:${Math.min(100, (known / Math.max(...depths.values())) * 100)}%"></span></span><span class="gen-count">${known}</span></li>`;
  }).join("");
  const allCountries = [...new Set(lineAncestors(root.id).flatMap((item) => [item.person.living ? item.person.sharedBirthplace : "", ...item.person.publicFacts.map((fact) => fact.place)]).map(countryOf).filter(Boolean))];
  return `<section class="root-hub" aria-labelledby="hub-title">
    <div class="hub-intro">
      <h2 id="hub-title">Where you come from</h2>
      <p>Four grandparents' lines meet in Elodie, and through her mother's adoption, two families on her mother's side: the one that raised Skye and the one she was born into. Between them they reach back ${maxGen} generations, to the 1600s, across ${allCountries.length} countries: ${allCountries.map(esc).join(", ")}.</p>
      <p><a class="button button-film-page" href="#/film">Watch the film: Where you come from</a> <a class="button button-quiet" href="#/stories">Read the stories</a></p>
    </div>
    <div class="hub-grid">${cards}</div>
    <div class="hub-gens">
      <h3>Ancestors found, generation by generation</h3>
      <ol class="gen-bars">${bars}</ol>
      <p class="fine">Counted from the family file, birth and adoptive lines both. A full generation of ancestors doubles each step back; the gaps are people nobody has found yet. <a href="#/questions">Open questions</a>.</p>
    </div>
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
  const tells = familyTells(person);
  const toldHtml = tells.length ? `<p class="person-told"><span class="hub-label">As the family tells it</span> ${tells.map(esc).join(" ")}</p>` : "";
  const caption = person.narrative?.caption
    ? `<p class="caption-line">The written record heads this entry: ${esc(person.narrative.caption)}.</p>`
    : "";
  const facts = person.publicFacts.map(factHtml).join("");
  const extra = isWallace(person) ? degreeConflict() : isBrian(person) ? brianCaveat() : "";
  const narrative = person.narrative?.body && !person.living
    ? `<section class="narrative"><h2>In the written record</h2>${renderMd(tidyDraft(person.narrative.body), { level: 3 })}</section>`
    : "";
  const story = compact ? "" : [isRoot ? rootHub(person) : "", extra, lifeHtml(person, content, { badge }), narrative, researchNotesHtml(person)].join("").trim();
  const record = `<aside class="person-record" aria-labelledby="record-title">
      <h2 class="record-title" id="record-title" tabindex="-1">The record</h2>
      ${facts ? `<p class="fine">From the family file. Open a line to see why it is marked as it is, and its sources.</p><ul class="record-facts">${facts}</ul>` : ""}
      <h3 class="record-head">Family</h3>
      ${relationsHtml(person)}
      ${worldLinks(person)}
    </aside>`;
  const film = compact ? null : filmFor(person);
  return `<article class="person"${era ? ` data-palette="${esc(era.palette)}"` : ""}>
    <header class="person-hero${film ? " has-film" : ""}">
      ${film ? `<div class="person-film" id="person-film" data-palette="${esc(film.shots[0]?.palette || film.palette || "")}"></div>` : ""}
      <p class="kicker">${esc(kicker)}</p>
      <h1>${esc(person.displayName)}</h1>
      ${kinLine(person, "kin-line")}
      ${person.qualifier ? `<p class="fine">${esc(person.qualifier)}</p>` : ""}
      ${status}
      ${toldHtml}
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

// The top bar has five places and a More menu. Several routes live under one of them:
// the tree, the fan, the people, a person and the lifelines are all "Family". Deep time has its own place.
const NAV_SECTION = {
  "": "home", home: "home",
  tree: "family", fan: "family", people: "family", person: "family", lifelines: "family",
  world: "worlds", worlds: "worlds",
  story: "stories", stories: "stories",
  trade: "trades", trades: "trades",
};
const NAV_PAGE = { "": "home", world: "worlds", story: "stories", trade: "trades" };

function setNav(name) {
  const section = NAV_SECTION[name] || name;
  const page = NAV_PAGE[name] || name;
  let moreCurrent = false;
  let topCurrent = false;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const key = link.dataset.nav;
    if (key === page || (key === "family" && page === "tree")) link.setAttribute("aria-current", "page");
    else if (key === section) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
    if (!link.hasAttribute("aria-current")) return;
    if (link.closest(".nav-more-list")) moreCurrent = true;
    else topCurrent = true;
  });
  // Only one top-level item shows where we are: a current top item wins over More.
  if (topCurrent) moreCurrent = false;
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
  // index.html asks early for the first of these when the site opens on the home page.
  const heroReel = ["canterbury-cathedral-1890.jpg", "perth-from-kings-park-2023.jpg", "teignmouth-ness.jpg", "chipman-nb-railway-trestle-2010.jpg", "sidmouth-from-the-cliffs-1832.jpg", "mandurah-peel-inlet-2006.jpg"];
  const eraStrip = content.eras.map((era) => {
    const image = (era.images || [])[0];
    return `<a class="era-stop era-stop-${esc(era.palette)}" data-palette="${esc(era.palette)}" href="#/journey/${esc(era.id)}">
      ${image ? `<img ${thumbSrc(image)} alt="" loading="lazy" decoding="async">` : ""}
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
      <p class="lede">A record of your family made only from the archive set aside for you, and around it the world each of them lived in: an oyster town in Kent, a fishing harbour in Devon, a river village in New Brunswick, a railway town and the Welsh border, a teaching kitchen in Christchurch, and the water at Mandurah, where you swim.</p>
      <div class="hero-doors">
        ${content.film ? `<a class="hero-door hero-door-film" href="#/film">
          <span class="hero-door-title">Watch the film <span class="card-arrow" aria-hidden="true">→</span></span>
          <span class="hero-door-line">Where you come from: ${esc(Math.round(content.film.chapters.reduce((sum, chapter) => sum + (chapter.duration || 0), 0) / 60))} minutes, from the oldest names to the water at Mandurah.</span>
        </a>` : ""}
        <a class="hero-door" href="#/journey">
          <span class="hero-door-title">Walk back through time <span class="card-arrow" aria-hidden="true">→</span></span>
          <span class="hero-door-line">Nine stops, from Elodie's Mandurah to a Kentish parish in the 1670s.</span>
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
  ${meetHtml()}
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
    ${card("#/journey", "The walk back", "Scroll from Elodie's Perth and Mandurah to a Kentish parish under William III. Colour fades to sepia to engraving. Every era says who in the family was alive, with film of the time.")}
    ${card("#/trades", "The trades", "Mariner, carpenter, builder and undertaker, farmer at Ash, RAF cook, chef lecturer, historian. What a day was like, what it paid, what it risked.")}
    ${card("#/tree", "The tree", "Elodie at the foot, close family around her. Cards are tinted by the era of a birth. Choose anyone and their line to Elodie lights up.")}
    ${card("#/fan", "The fan", "Every known ancestor in a half-circle, one ring a generation, coloured by era, by birthplace, or by how much the file knows.")}
    ${card("#/people", "The people", "Everyone in the file as a wall of cards: kinship to Elodie, trade, era and how much is recorded, with filters by line, era and place.")}
    ${card("#/lifelines", "Lifelines", "Every dated life on one chart, 1670 to 2030, with what is recorded drawn solid and what is assumed drawn faint.")}
    ${card("#/worlds", "Places", "Perth and Mandurah, Whitstable, Teignmouth, the Salmon River, the Welsh border, Christchurch and more: photographs, film and the life of each town.")}
    ${card("#/stories", "Stories", "The oyster town, the blind fisherman of Teignmouth, the painters of Sidmouth, the Glenns of the Salmon River, Rhoda the adopted girl, and the rest: every line of the family, told from the record.")}
    ${content.film ? card("#/film", "The film", "Where you come from: the whole family in one telling, from the oldest names in Kent to Elodie in Mandurah, with the clips of the people themselves.") : ""}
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
    ${familySwitch("people", "", { hud: false })}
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

/**
 * Tree · Fan · Deep time · People · Lifelines: views of the same people, carrying the chosen
 * person across. Shared markup, class "family-switch"; on the canvas views it floats as a HUD card.
 */
function familySwitch(current, selectedId = "", { hud = true } = {}) {
  const selected = selectedId ? p(selectedId) : null;
  const items = [
    ["tree", "Tree", selected ? `#/tree/${encodeURIComponent(selected.id)}` : "#/tree"],
    ["fan", "Fan", selected && selected.parents.length ? `#/fan/${encodeURIComponent(selected.id)}` : "#/fan"],
    ["constellation", "Deep time", selected ? `#/constellation/${encodeURIComponent(selected.id)}` : "#/constellation"],
    ["people", "People", "#/people"],
    ["lifelines", "Lifelines", "#/lifelines"],
  ];
  return `<nav class="${hud ? "hud-card " : ""}family-switch" aria-label="Ways to see the family">${items.map(([id, label, href]) => `<a href="${href}" data-switch="${id}"${id === current ? ` aria-current="page"` : ""}>${label}</a>`).join("")}</nav>`;
}

/** Deep time's card: the window onto their world, who they are to Elodie, and where to go next. */
function skyCardHtml(person, { scene = "", detail = "", film = "", era = "" } = {}) {
  const id = encodeURIComponent(person.id);
  return `<article class="sky-person${scene ? " has-scene" : ""}">
    <a class="drawer-back sky-close" href="#/constellation" aria-label="Close">✕</a>
    ${scene}
    <div class="sky-person-text">
      <p class="kicker">${person.living ? "Living" : esc(person.years)}</p>
      <h2>${esc(person.displayName)}</h2>
      ${kinLine(person, "drawer-kinline")}
      ${detail ? `<p class="sky-detail">${esc(detail)}</p>` : ""}
      ${era ? `<p class="sky-era-line">Born into ${esc(era)}</p>` : ""}
    </div>
    ${film ? `<details class="sky-film-wrap"><summary>Archive film of their time</summary>${film}</details>` : ""}
    <p class="drawer-actions"><a class="button" href="#/person/${id}">Full record</a><a class="button button-quiet" href="#/tree/${id}">On the tree</a>${person.parents.length ? `<a class="button button-quiet" href="#/fan/${id}">Fan</a>` : ""}</p>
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
    <aside class="tree-drawer" id="tree-drawer" aria-label="Selected person"${selected ? "" : " inert"}>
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
    <p class="drawer-actions">${filmButton(person.id)}<a class="button${filmFor(person) ? " button-quiet" : ""}" href="#/person/${encodeURIComponent(person.id)}">Full record${life ? " and life and times" : ""}</a>${person.parents.length && !(view === "fan" && focusId === person.id) ? `<a class="button button-quiet" href="#/fan/${encodeURIComponent(person.id)}">${view === "fan" ? "Centre the fan here" : "Fan of ancestors"}</a>` : ""}${view === "fan" ? `<a class="button button-quiet" href="#/tree/${encodeURIComponent(person.id)}">On the tree</a>` : ""}<a class="button button-quiet" href="#/constellation/${encodeURIComponent(person.id)}">In deep time</a></p>
  </article>`;
}

function kinLine(person, className) {
  if (person.id === archive.rootId) return "";
  const kin = kinship.get(person.id);
  if (!kin) return "";
  return `<p class="${className}">${esc(kin)}${kinship.relativeToRoot?.has(person.id) ? " of Elodie" : ""}</p>`;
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

// Written stories, from data/stories.json: one or more for every line of the family.
function storyPeople(story) {
  return (story.people || []).map((id) => p(id)).filter(Boolean);
}

function clock(seconds) {
  const total = Math.max(0, Math.round(seconds || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** The film page: one player that runs the chapters in turn, a chapter list, and what it is made of. */
function renderFilmPage() {
  const film = content.film;
  if (!film) {
    return `<section class="page-head"><p class="kicker">A film for Elodie</p><h1>Where you come from</h1><p>The film is not in this copy of the site yet.</p></section>`;
  }
  let start = 0;
  const chapters = film.chapters.map((chapter, i) => {
    const at = start;
    start += chapter.duration || 0;
    return `<li><button type="button" class="film-chapter" data-chapter="${i}"><span class="film-chapter-time">${clock(at)}</span><span class="film-chapter-title">${esc(chapter.title)}</span>${chapter.years ? `<span class="film-chapter-years">${esc(chapter.years)}</span>` : ""}</button></li>`;
  }).join("");
  const first = film.chapters[0];
  return `<article class="film-page">
    <header class="film-head">
      <p class="kicker">A film for Elodie · ${esc(clock(start))}</p>
      <h1>${esc(film.title || "Where you come from")}</h1>
      ${film.lede ? `<p class="lede">${esc(film.lede)}</p>` : ""}
    </header>
    <div class="film-stage">
      <video id="film-video" controls playsinline preload="metadata" ${film.poster ? `poster="${esc(film.poster)}"` : ""} src="${esc(first.file)}">
        ${first.subtitles ? `<track kind="subtitles" srclang="en" label="English" src="${esc(first.subtitles)}" default>` : ""}
      </video>
      <p class="film-now"><span aria-live="polite"><span class="fine">Chapter <span id="film-chapter-n">1</span> of ${film.chapters.length}</span> <strong id="film-chapter-name">${esc(first.title)}</strong></span>${film.download ? `<a class="film-download" href="${esc(film.download)}" download>Download the whole film${film.downloadNote ? ` <span class="fine">${esc(film.downloadNote)}</span>` : ""}</a>` : ""}</p>
    </div>
    <div class="film-below">
      <section class="film-chapters-wrap" aria-labelledby="film-chapters-title">
        <h2 id="film-chapters-title">Chapters</h2>
        <ol class="film-chapters">${chapters}</ol>
      </section>
      <section class="film-about">
        <h2>How it was made</h2>
        ${(film.about || []).map((text) => `<p>${esc(text)}</p>`).join("")}
        ${(film.credits || []).length ? `<details class="film-credits"><summary>Credits</summary><ul>${film.credits.map((line) => `<li>${esc(line)}</li>`).join("")}</ul></details>` : ""}
      </section>
    </div>
  </article>`;
}

function wireFilmPage() {
  const film = content.film;
  const video = document.querySelector("#film-video");
  if (!film || !video) return;
  let current = 0;
  const buttons = [...document.querySelectorAll(".film-chapter")];
  const load = (i, play) => {
    const chapter = film.chapters[i];
    if (!chapter) return;
    current = i;
    video.querySelectorAll("track").forEach((track) => track.remove());
    video.src = chapter.file;
    if (chapter.subtitles) {
      const track = Object.assign(document.createElement("track"), { kind: "subtitles", srclang: "en", label: "English", src: chapter.subtitles, default: true });
      video.append(track);
    }
    document.querySelector("#film-chapter-n").textContent = String(i + 1);
    document.querySelector("#film-chapter-name").textContent = chapter.title;
    buttons.forEach((button, j) => button.setAttribute("aria-current", String(j === i)));
    if (play) video.play().catch(() => {});
  };
  buttons.forEach((button) => button.addEventListener("click", () => {
    load(Number(button.dataset.chapter), true);
    video.scrollIntoView({ behavior: prefersReducedMotion() ? "instant" : "smooth", block: "center" });
  }));
  video.addEventListener("ended", () => {
    if (current + 1 < film.chapters.length) load(current + 1, true);
  });
  buttons[0]?.setAttribute("aria-current", "true");
  teardown.push(() => { video.pause(); video.removeAttribute("src"); video.load(); });
}

function renderStories() {
  const stories = content.stories || [];
  const cards = stories.map((story) => `<a class="story-card" href="#/story/${esc(story.id)}">
      ${figure(story.image, story.alt, story.caption, { className: "plate story-plate" })}
      <span class="story-card-body">
        <span class="kicker">${esc(story.kicker || "")}</span>
        <span class="story-card-title">${esc(story.title)}</span>
        ${story.line ? `<span class="story-card-line">${esc(story.line)}</span>` : ""}
        <span class="story-card-text">${esc(story.summary || "")}</span>
        <span class="story-card-more">Read the story</span>
      </span>
    </a>`).join("");
  return `<section class="page-head">
    <p class="kicker">${stories.length ? `${stories.length} stories, told carefully` : "Stories"}</p>
    <h1>Stories</h1>
    <p>Where Elodie comes from, line by line: the oyster town and the chalk downs of Kent, the fishing harbour and the resort in Devon, the Salmon River in New Brunswick, the Welsh border, and how they all meet in Mandurah. Every sentence comes from the family file and keeps its certainty: "probably" where the file says probable, "the family says" for a family story. Where a story moves into general history it says so.</p>
    <p><a class="button button-film-page" href="#/film">Watch the film: Where you come from</a></p>
  </section>
  ${cards ? `<div class="story-grid">${cards}</div>` : `<p>No stories are in this copy of the site.</p>`}
  <p class="fine story-note">Pictures on these pages are general history of the places. None is a picture of the family. <a href="#/credits">Picture credits</a>.</p>`;
}

function renderStory(which) {
  const stories = content.stories || [];
  const index = stories.findIndex((story) => story.id === which);
  const story = stories[index];
  if (!story) {
    return `<section class="page-head"><h1>No such story</h1><p>That story is not in this copy of the site. <a href="#/stories">All the stories</a>.</p></section>`;
  }
  const people = storyPeople(story);
  const chips = people.map((person) => `<li>${personLink(person.id)}${filmFor(person) || content.imagined?.has(person.id) ? filmButton(person.id, { icon: true, inline: true }) : ""}<span class="fine">${esc(kinText(person.id) || person.years || "")}</span></li>`).join("");
  const record = story.personId && p(story.personId) ? `<a class="button button-quiet" href="#/person/${encodeURIComponent(story.personId)}">${esc(p(story.personId).displayName)}: the full record</a>` : "";
  const prev = stories[index - 1];
  const next = stories[index + 1];
  return `<article class="story-page">
    <header class="story-head">
      <p class="kicker">${esc(story.kicker || "")}</p>
      <h1>${esc(story.title)}</h1>
      ${story.line ? `<p class="story-line">${esc(story.line)}</p>` : ""}
      <p class="lede">${esc(story.summary || "")}</p>
    </header>
    ${figure(story.image, story.alt, story.caption, { className: "plate story-hero-plate", lazy: false })}
    <div class="story-body">
      <div class="story-text">${story.paragraphs.map((text) => `<p>${esc(text)}</p>`).join("")}</div>
      <aside class="story-aside">
        <h2>People in this story</h2>
        <ul class="story-people">${chips}</ul>
        ${record}
        <p class="fine">Each name opens the person's record, where every fact carries its source and how sure it is.</p>
      </aside>
    </div>
    <nav class="story-nav" aria-label="More stories">
      ${prev ? `<a class="story-nav-prev" href="#/story/${esc(prev.id)}"><span class="fine">Previous</span>${esc(prev.title)}</a>` : "<span></span>"}
      <a class="story-nav-all" href="#/stories">All the stories</a>
      ${next ? `<a class="story-nav-next" href="#/story/${esc(next.id)}"><span class="fine">Next</span>${esc(next.title)}</a>` : `<a class="story-nav-next" href="#/film"><span class="fine">Then</span>Watch the film</a>`}
    </nav>
  </article>`;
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
    return `<li class="source-item" id="source-${esc(source.id.replace(/@/g, ""))}">
      <p class="source-title">${title}</p>
      ${source.publ ? `<p class="source-line">${esc(source.publ)}</p>` : ""}
      ${source.text ? `<blockquote>${esc(source.text)}</blockquote>` : ""}
      ${source.note ? `<p class="source-line fine">${noteText(source.note)}</p>` : ""}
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
    <p>Every picture is general history. None is a picture of this family. Photographs come from Wikimedia Commons; prints, drawings and early photographs from Wellcome Collection and the Rijksmuseum, all public domain or openly licensed. Films are embedded from British Pathé, Archives New Zealand and other archives on YouTube, and from the Internet Archive, and load only when played. Full notes are in <a href="assets/CREDITS.md">assets/CREDITS.md</a>.</p>
  </section>
  <section class="credits">
    ${audio ? `<h2>Sound</h2>
    <p>${esc(audio.title)}, by ${esc(audio.creator)}. ${esc(audio.license)}. <a href="${esc(audio.commons)}" rel="noopener noreferrer">Source</a>. ${esc(audio.note)}</p>` : ""}
    <h2>Pictures</h2>
    <ul class="open-list credit-list">${images}</ul>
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
    else if (name === "film") html = renderFilmPage();
    else if (name === "stories") html = renderStories();
    else if (name === "story") html = renderStory(arg);
    else if (name === "questions") html = renderQuestions(questionsMd);
    else if (name === "sources") html = renderSources();
    else if (name === "about") html = renderAbout();
    else if (name === "credits") html = renderCredits();
    else if (name === "journey") html = renderJourney(archive, content, personLink, (id) => filmButton(id, { icon: true }));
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
  return `<section class="page-head"><p class="kicker">Not found</p><h1>Not in this archive</h1><p>That page is not in the file. <a href="#/">Return to the start of the record</a>, or look through <a href="#/people">everyone in the file</a>.</p></section>`;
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
  if (name === "home") {
    stopReels = wireReels(main, { interval: 6000 });
    wireMeet();
  }
  if (name === "film") wireFilmPage();
  if (name === "people") wirePeople();
  if (name === "fan") wireFan(arg, rest);
  if (name === "tree") wireTree(arg);
  if (name === "constellation") {
    wireConstellation(arg, { archive, content, kinship, filmFor: (id) => filmFor(p(id)), cardHtml: skyCardHtml, onLeave: (fn) => teardown.push(fn), setView: (view) => { activeView = view; } });
    claimLinks(document.querySelector("#sky-app"));
  }
  if (name === "timeline") wireTimeline();
  if (name === "map") wireMap();
  if (name === "world") wireChapter();
  if (name === "journey") wireJourney(arg);
  if (name === "trade" || name === "person" || name === "story") stopReels = wireReels(main);
  if (name === "person") wirePersonFilm(arg);
  if (name === "sources" && arg) {
    // A note's source link lands on that record, marked for a moment.
    const item = document.getElementById(`source-${String(arg).replace(/@/g, "")}`);
    if (item) requestAnimationFrame(() => {
      item.scrollIntoView({ block: "start", behavior: "instant" });
      item.classList.add("is-target");
    });
  }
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
    <aside class="tree-drawer" id="tree-drawer" aria-label="Selected person"${selected ? "" : " inert"}>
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
      setDrawer(app, false);
      return;
    }
    nodeFor(current)?.classList.add("is-selected");
    const wasOpen = app.dataset.drawer === "open";
    drawerBody.innerHTML = drawerHtml(p(current), { view: "fan", focusId: focus.id });
    drawerBody.scrollTop = 0;
    setDrawer(app, true);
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

/**
 * Open or close the person drawer. A closed drawer is inert once it has slid away, so Tab
 * does not land on its hidden links; focus inside it goes back to the canvas.
 */
function setDrawer(app, open) {
  app.dataset.drawer = open ? "open" : "closed";
  const drawer = app.querySelector(".tree-drawer");
  if (!drawer) return;
  clearTimeout(drawer.inertTimer);
  if (open) {
    drawer.inert = false;
    return;
  }
  if (drawer.contains(document.activeElement)) app.querySelector(".tree-viewport")?.focus({ preventScroll: true });
  drawer.inertTimer = setTimeout(() => { if (app.dataset.drawer !== "open") drawer.inert = true; }, 480);
}

/** Phones held upright and small tablets show the drawer as a bottom sheet; a phone on its side keeps the side drawer. */
const sidewaysPhone = window.matchMedia("(max-height: 500px) and (orientation: landscape)");
const sheetDrawer = () => window.innerWidth <= 900 && !sidewaysPhone.matches;

/** Mobile bottom sheet: a handle to drag up for more, or down to close. */
function wireSheet(app, drawer, onClose) {
  const bar = drawer.querySelector(".drawer-bar");
  let start = null;
  bar.addEventListener("pointerdown", (event) => {
    if (!sheetDrawer() || event.target.closest("a, button")) return;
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
    const narrow = sheetDrawer();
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
    // A column of buttons takes the right edge; a row along the foot takes the bottom.
    const sideBox = side?.offsetParent ? side.getBoundingClientRect() : null;
    if (sideBox && (window.innerWidth > 900 || sideBox.height > sideBox.width)) right = Math.min(right, sideBox.left - box.left - 8);
    else if (sideBox && !(narrow && open)) bottom = Math.min(bottom, sideBox.top - box.top - 6);
    if (keyStrip?.offsetParent) bottom = Math.min(bottom, keyStrip.getBoundingClientRect().top - box.top - 6);
    return { left: window.innerWidth <= 900 ? 6 : left, top, right, bottom: Math.max(top + 80, bottom) };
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
  const hudTop = app.querySelector(".tree-hud-top");
  const onView = (view) => {
    const next = view.k < 0.42 ? "far" : view.k < 0.68 ? "mid" : "near";
    if (next !== lod) { lod = next; world.dataset.lod = next; }
    const height = viewport.clientHeight;
    // Cards can pan under the left edge, so each label sits in the gap above its row,
    // and hides once it would slide under the controls at the top.
    const lift = -(NODE_H / 2) * view.k - 14;
    const origin = viewport.getBoundingClientRect().top;
    const top = (hudTop?.getBoundingClientRect().bottom ?? 0) - origin + 6;
    // ...and once it would slide under the Key at the foot.
    const keyTop = app.querySelector(".tree-legend")?.getBoundingClientRect().top;
    const foot = Math.min(height - 20, keyTop ? keyTop - origin - 22 : height);
    for (const label of railLabels) {
      const y = view.y + Number(label.dataset.y) * view.k + lift;
      label.style.transform = `translateY(${y.toFixed(1)}px)`;
      label.hidden = y < Math.max(12, top) || y > foot;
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
    let k = Math.max(0.82, Math.min(1, (free.height - 40) / (root.h * 5)));
    // A short screen (a phone on its side) still shows her parents above her, a little smaller.
    const parentTops = (p(root.id)?.parents || []).map((link) => nodeById.get(link.id ?? link)?.y).filter(Number.isFinite);
    let foot = 24;
    if (parentTops.length) {
      const span = root.y + root.h - Math.min(...parentTops);
      const fits = (free.height - 48) / span;
      if (fits < k) {
        foot = 12;
        k = Math.max(0.5, (free.height - 2 * foot) / span);
      }
    }
    return pz.set({ k, x: free.cx - (root.x + root.w / 2) * k, y: free.bottom - foot - (root.y + root.h) * k }, { animate });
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
      setDrawer(app, false);
      clearKin();
      return;
    }
    const wasOpen = app.dataset.drawer === "open";
    if (changed || !drawerBody.innerHTML) drawerBody.innerHTML = drawerHtml(p(current), { view: "tree" });
    drawerBody.scrollTop = 0;
    setDrawer(app, true);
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
      const chapter = event.chapter && chapterById(event.chapter) ? ` <a class="tl-chapter" href="#/world/${event.chapter}">Place chapter</a>` : "";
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
    // The eras, trades and lives load alongside the record: they do not depend on it.
    const contentReady = loadContent();
    const [gedcom, peopleMd, questions, creditFile] = await Promise.all([
      fetchEarly("data/tree-public.ged").then((response) => {
        if (!response.ok) throw new Error("GEDCOM");
        return response.text();
      }),
      fetchEarly("data/people-public.md").then((response) => response.text()),
      fetchEarly("data/open-questions-public.md").then((response) => response.text()),
      fetchEarly("assets/credits.json").then((response) => response.json()).catch(() => null),
    ]);
    archive = attachNarratives(buildArchive(gedcom), peopleMd);
    kinship = buildKinship(archive);
    questionsMd = questions;
    credits = creditFile;
    setCredits(creditFile);
    content = await contentReady;
    if (!archive.rootId) throw new Error("Elodie is not in the file.");
    render();
  } catch (error) {
    main.innerHTML = `<section class="page-head"><h1>The archive did not open</h1><p>${esc(error.message || "Unknown error")}. The page expected <code>data/tree-public.ged</code> beside it.</p></section>`;
  }
}

boot();

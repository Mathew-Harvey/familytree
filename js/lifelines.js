/**
 * Every recorded life on one chart, 1670 to 2030.
 * A solid bar runs only between dated facts in the GEDCOM. A faded tail is the assumed part of a life
 * (no birth or no death recorded). Living people have no dates here and are listed, not drawn.
 * The chart is HTML, not a fixed-size SVG, so it fits a phone without sideways scrolling.
 */

import { esc, trackHeaderHeight } from "./media.js";
import { ASSUMED_LIFE, eraForYear, lifespan, recordedOnly } from "./content.js";

const START = 1670;
const END = 2030;

const WORLD_TICKS = [
  [1688, "James II flees through Kent"],
  [1793, "War with France; Oyster Company"],
  [1830, "Crab and Winkle railway"],
  [1837, "Civil registration"],
  [1914, "First World War"],
  [1939, "Second World War"],
  [1953, "North Sea flood"],
  [2011, "Christchurch earthquake"],
];

function pct(year) {
  return ((Math.min(END, Math.max(START, year)) - START) / (END - START)) * 100;
}

function pos(from, to) {
  const left = pct(from);
  return `left:${left.toFixed(3)}%;width:${Math.max(0.35, pct(to) - left).toFixed(3)}%`;
}

function confidenceOf(span) {
  const levels = [span.birthConfidence, span.deathConfidence];
  if (levels.includes("guess")) return "guess";
  if (levels.includes("probable")) return "probable";
  return "confirmed";
}

function paletteFor(content, year) {
  return (eraForYear(content, year) || content.eras[content.eras.length - 1])?.palette || "sepia";
}

function describe(person, span) {
  const start = span.from !== null ? `born ${span.from}` : span.baptised !== null ? `baptised ${span.baptised} (no birth recorded; the bar starts at the baptism)` : `first recorded ${span.recordedStart}; no birth recorded`;
  const end = span.to !== null ? `died ${span.to}` : span.buried !== null ? `buried ${span.buried}` : `last recorded ${span.recordedEnd}; no death recorded`;
  const assumed = span.start < span.recordedStart || span.end > span.recordedEnd ? `. The faded part assumes a life of up to ${ASSUMED_LIFE} years` : "";
  return `${start}, ${end}${assumed}`;
}

function yearsLabel(span) {
  const start = span.from !== null ? String(span.from) : span.baptised !== null ? `bapt. ${span.baptised}` : "?";
  const end = span.to !== null ? String(span.to) : span.buried !== null ? `bur. ${span.buried}` : "?";
  return `${start}–${end}`;
}

function rowHtml(person, span, content) {
  const label = `${person.displayName}${person.qualifier ? ` (${person.qualifier})` : ""}`;
  const confidence = confidenceOf(span);
  const palette = paletteFor(content, span.recordedStart);
  const text = describe(person, span);
  const before = span.start < span.recordedStart ? `<span class="lf-tail" style="${pos(span.start, span.recordedStart)}"></span>` : "";
  const after = span.end > span.recordedEnd ? `<span class="lf-tail" style="${pos(span.recordedEnd, span.end)}"></span>` : "";
  const years = yearsLabel(span);
  return `<li><a class="lf-row" data-palette="${esc(palette)}" href="#/person/${encodeURIComponent(person.id)}" title="${esc(`${label}: ${text}. ${confidence} dates.`)}" aria-label="${esc(`${label} ${years}: ${text}. Dates ${confidence}.`)}">
      <span class="lf-name">${esc(label)} <span class="lf-years-inline">${esc(years)}</span></span>
      <span class="lf-track" aria-hidden="true">
        ${before}<span class="lf-bar is-${confidence}" style="${pos(span.recordedStart, span.recordedEnd + 1)}"></span>${after}
        <span class="lf-years" style="left:${pct(Math.max(span.end, span.recordedEnd + 1)).toFixed(3)}%">${esc(years)}</span>
      </span>
    </a></li>`;
}

function markerRow(person, only, content) {
  const label = `${person.displayName}${person.qualifier ? ` (${person.qualifier})` : ""}`;
  const facts = only.facts.map((fact) => `${fact.label.toLowerCase()} ${fact.date.display}`).join("; ");
  const palette = paletteFor(content, only.first);
  const marks = only.facts.map((fact) => `<span class="lf-mark" style="left:${pct(fact.date.year).toFixed(3)}%"></span>`).join("");
  const years = only.facts.map((fact) => `${fact.label.toLowerCase()} ${fact.date.year}`).join(", ");
  return `<li><a class="lf-row lf-row-mark" data-palette="${esc(palette)}" href="#/person/${encodeURIComponent(person.id)}" title="${esc(`${label}: ${facts}. No birth or death recorded.`)}" aria-label="${esc(`${label} ${years}: ${facts}. No birth or death recorded.`)}">
      <span class="lf-name">${esc(label)} <span class="lf-years-inline">${esc(years)}</span></span>
      <span class="lf-track" aria-hidden="true">${marks}<span class="lf-years" style="left:${pct(only.last + 1).toFixed(3)}%">${esc(years)}</span></span>
    </a></li>`;
}

export function renderLifelines(archive, content) {
  trackHeaderHeight();
  const rows = archive.people
    .map((person) => ({ person, span: lifespan(person) }))
    .filter((row) => row.span)
    .sort((a, b) => a.span.start - b.span.start || a.span.recordedStart - b.span.recordedStart);
  const marked = archive.people
    .map((person) => ({ person, only: recordedOnly(person) }))
    .filter((row) => row.only)
    .sort((a, b) => a.only.first - b.only.first);
  // Each band says its years in full where it is wide enough, its first year where it is not, and nothing where even that would not fit.
  const bands = content.eras.map((era) => `<span class="lf-band lf-band-${esc(era.palette)}" style="${pos(era.from, era.to + 1)}" title="${esc(era.title)}, ${esc(era.years)}"><span class="lf-band-full">${esc(era.years)}</span><span class="lf-band-short" aria-hidden="true">${esc(String(era.from))}</span></span>`).join("");
  const grid = [];
  for (let year = 1680; year <= END; year += 10) grid.push(`<span class="lf-line ${year % 50 === 0 ? "is-major" : ""}" style="left:${pct(year).toFixed(3)}%"></span>`);
  const labels = [];
  for (let year = 1700; year < END; year += 50) labels.push(`<span class="lf-label" style="left:${pct(year).toFixed(3)}%">${year}</span>`);
  // Two events a few years apart would sit on top of each other: the later one steps aside, and its dashed line stays true.
  const ticks = WORLD_TICKS.map(([year, label], index) => {
    const before = WORLD_TICKS[index - 1]?.[0];
    const nudge = before !== undefined && year - before < 20 ? " is-nudged" : "";
    return `<span class="lf-world${nudge}" style="left:${pct(year).toFixed(3)}%" title="${year}: ${esc(label)}">${index + 1}</span>`;
  }).join("");
  const tickLines = WORLD_TICKS.map(([year]) => `<span class="lf-world-line" style="left:${pct(year).toFixed(3)}%"></span>`).join("");
  const living = archive.people.filter((person) => person.living).map((person) => person.displayName);
  return `<section class="page-head">
    <p class="kicker">Three and a half centuries</p>
    <h1>Lifelines</h1>
    <p>One bar for each person whose dates are in the file, laid against the eras of the walk back through time. The solid bar runs only between dated facts: a birth (or, where there is none, a baptism) and a death or burial, or the last fact the file dates. Where a birth or a death is missing, a faded tail shows the life the site assumes, up to ${ASSUMED_LIFE} years. That tail is an assumption, not a record. Colour is the era of the first date. The texture is how sure the dates are. Choose a row to open the record.</p>
  </section>
  <div class="lf">
    <div class="lf-head">
      <ul class="lf-key" aria-label="Key">
        <li><i class="lf-swatch is-confirmed"></i> Confirmed dates</li>
        <li><i class="lf-swatch is-probable"></i> Probable</li>
        <li><i class="lf-swatch is-guess"></i> Guess (a user-contributed tree)</li>
        <li><i class="lf-swatch is-tail"></i> Assumed, not recorded</li>
        <li><i class="lf-swatch is-mark"></i> Only a marriage is dated</li>
      </ul>
      <div class="lf-axis" aria-hidden="true">
        <span class="lf-axis-name">Year</span>
        <span class="lf-scale">${bands}${labels.join("")}${ticks}</span>
      </div>
    </div>
    <div class="lf-body">
      <div class="lf-grid" aria-hidden="true">${grid.join("")}${tickLines}</div>
      <ol class="lf-rows" aria-label="Lifespans of ${rows.length + marked.length} people between ${START} and ${END}">
        ${rows.map((row) => rowHtml(row.person, row.span, content)).join("")}
        ${marked.map((row) => markerRow(row.person, row.only, content)).join("")}
      </ol>
    </div>
  </div>
  <section class="lf-notes">
    <h2>World events on the chart</h2>
    <ol class="lf-world-list">${WORLD_TICKS.map(([year, label]) => `<li><span class="lf-world-year">${year}</span> ${esc(label)}</li>`).join("")}</ol>
    <p class="fine">General history, drawn as dashed lines so a life can be read against its century. A world event is not a claim that anyone in the family was there.</p>
    ${marked.length ? `<p class="fine">${marked.length} ${marked.length === 1 ? "person is" : "people are"} dated only by a marriage, so they are drawn as a mark at that year with no bar.</p>` : ""}
    <p class="fine">Living people have no dates in the public file and are not drawn: ${esc(living.join(", "))}.</p>
  </section>`;
}

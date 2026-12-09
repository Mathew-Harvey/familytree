/**
 * Every recorded life on one chart, 1670 to 2030.
 * Bars are drawn only from dates in the GEDCOM. Living people have no dates here and are listed, not drawn.
 */

import { esc } from "./media.js";
import { lifespan } from "./content.js";

const START = 1670;
const END = 2030;
const WIDTH = 1180;
const LEFT = 190;
const RIGHT = 86;
const ROW = 26;
const TOP = 58;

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

function x(year) {
  return LEFT + ((year - START) / (END - START)) * (WIDTH - LEFT - RIGHT);
}

export function renderLifelines(archive, content) {
  const rows = archive.people
    .map((person) => ({ person, span: lifespan(person) }))
    .filter((row) => row.span)
    .sort((a, b) => a.span.start - b.span.start);
  const height = TOP + rows.length * ROW + 40;
  const bands = content.eras.map((era) => `<rect class="era-band era-band-${esc(era.palette)}" x="${x(era.from)}" y="${TOP - 30}" width="${x(era.to + 1) - x(era.from)}" height="${height - TOP + 30}"><title>${esc(era.title)}, ${esc(era.years)}</title></rect>
    <text class="era-band-label" x="${x(era.from) + 4}" y="${TOP - 16}">${esc(era.years)}</text>`).join("");
  const decades = [];
  for (let year = 1680; year <= END; year += 10) {
    const major = year % 50 === 0;
    decades.push(`<line class="grid ${major ? "grid-major" : ""}" x1="${x(year)}" x2="${x(year)}" y1="${TOP}" y2="${height - 30}"></line>${major ? `<text class="axis-label" x="${x(year)}" y="${height - 12}">${year}</text>` : ""}`);
  }
  const ticks = WORLD_TICKS.map(([year, label]) => `<line class="world-tick" x1="${x(year)}" x2="${x(year)}" y1="${TOP - 4}" y2="${height - 30}"><title>${year}: ${esc(label)}</title></line>`).join("");
  const bars = rows.map((row, index) => {
    const y = TOP + index * ROW;
    const { person, span } = row;
    const era = content.eras.find((item) => span.start >= item.from && span.start <= item.to) || content.eras[content.eras.length - 1];
    const x1 = x(span.start);
    const x2 = x(span.end);
    const label = `${person.displayName}${person.qualifier ? ` (${person.qualifier})` : ""}`;
    const years = `${span.from ?? "?"}–${span.to ?? ""}`;
    const estimated = span.from === null || span.to === null;
    const confidence = span.birthConfidence === "guess" || span.deathConfidence === "guess" ? "guess" : span.birthConfidence === "probable" || span.deathConfidence === "probable" ? "probable" : "confirmed";
    return `<a class="life-row" href="#/person/${encodeURIComponent(person.id)}" aria-label="${esc(label)}, ${esc(years)}">
      <text class="life-name" x="${LEFT - 8}" y="${y + 15}">${esc(label)}</text>
      <rect class="life-bar life-bar-${esc(era.palette)} is-${confidence} ${estimated ? "is-open" : ""}" x="${x1}" y="${y + 4}" width="${Math.max(3, x2 - x1)}" height="${ROW - 10}" rx="3"><title>${esc(label)}: ${esc(years)}${estimated ? " (a date is missing; the bar length is an estimate)" : ""}. Click for the record.</title></rect>
      <text class="life-years" x="${x2 + 6}" y="${y + 15}">${esc(years)}</text>
    </a>`;
  }).join("");
  const living = archive.people.filter((person) => person.living).map((person) => person.displayName);
  return `<section class="page-head">
    <p class="kicker">Three and a half centuries</p>
    <h1>Lifelines</h1>
    <p>One bar for each person whose dates are in the file, laid against the eras of the walk back through time. A solid bar runs from a recorded birth to a recorded death. A pale, dashed bar is missing one of those dates and is drawn to an estimated length. Colour is the confidence of the dates: green confirmed, amber probable, red where the only source is a user-contributed tree. Click a bar to open the record.</p>
    <p class="fine">Living people have no dates in the public file and are not drawn: ${esc(living.join(", "))}.</p>
  </section>
  <div class="lifelines-wrap">
    <svg class="lifelines" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" role="img" aria-label="Lifespans of ${rows.length} people between ${START} and ${END}">
      ${bands}
      ${decades.join("")}
      ${ticks}
      ${bars}
    </svg>
  </div>
  <ul class="legend">
    <li><i class="swatch swatch-confirmed"></i> Confirmed dates</li>
    <li><i class="swatch swatch-probable"></i> Probable</li>
    <li><i class="swatch swatch-guess"></i> Guess (user-contributed tree)</li>
    <li><i class="swatch swatch-tick"></i> A world event: ${WORLD_TICKS.map(([year, label]) => `${year} ${label}`).join("; ")}</li>
  </ul>`;
}

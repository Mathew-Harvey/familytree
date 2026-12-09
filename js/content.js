/**
 * Loads the editable content layer: eras, trades and lives.
 * These files are written by hand (or by Grok). The GEDCOM stays the only source of people and dates.
 */

async function getJson(url) {
  try {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function loadContent() {
  const [erasFile, tradesFile, index] = await Promise.all([
    getJson("data/eras.json"),
    getJson("data/trades.json"),
    getJson("data/lives/index.json"),
  ]);
  const lives = new Map();
  const ids = Array.isArray(index?.ids) ? index.ids : [];
  const files = await Promise.all(ids.map((id) => getJson(`data/lives/${encodeURIComponent(id)}.json`)));
  files.forEach((life, i) => {
    if (life && typeof life === "object") lives.set(`@${ids[i]}@`, life);
  });
  const eras = Array.isArray(erasFile?.eras) ? erasFile.eras : [];
  const trades = Array.isArray(tradesFile?.trades) ? tradesFile.trades : [];
  return { eras, trades, lives, erasById: new Map(eras.map((era) => [era.id, era])), tradesById: new Map(trades.map((trade) => [trade.id, trade])) };
}

export function lifespan(person) {
  if (!person || person.living) return null;
  const birth = person.publicFacts.find((fact) => fact.tag === "BIRT" && fact.date?.year);
  const death = person.publicFacts.find((fact) => fact.tag === "DEAT" && fact.date?.year);
  const from = birth?.date.year ?? null;
  const to = death?.date.year ?? null;
  if (from === null && to === null) return null;
  return {
    from,
    to,
    open: to === null,
    // For someone with no recorded death, assume a long life so they still appear in the eras they must have lived through.
    end: to ?? Math.min((from ?? 1900) + 85, 2026),
    start: from ?? Math.max(1670, to - 85),
    birthConfidence: birth?.confidence || "",
    deathConfidence: death?.confidence || "",
  };
}

export function eraForYear(content, year) {
  if (typeof year !== "number") return null;
  return content.eras.find((era) => year >= era.from && year <= era.to) || null;
}

export function peopleInEra(archive, era) {
  const people = [];
  for (const person of archive.people) {
    const span = lifespan(person);
    if (!span) continue;
    if (span.start <= era.to && span.end >= era.from) {
      people.push({ person, span, ageAtStart: span.from !== null ? Math.max(0, era.from - span.from) : null, ageAtEnd: span.from !== null ? Math.min(era.to, span.end) - span.from : null });
    }
  }
  return people.sort((a, b) => (a.span.start - b.span.start));
}

export function tradesFor(content, personId) {
  const recorded = content.trades.filter((trade) => (trade.recordedFor || []).includes(personId));
  const inferred = content.trades.filter((trade) => (trade.inferredFor || []).includes(personId) && !recorded.includes(trade));
  return { recorded, inferred };
}

export function ageIn(span, year) {
  if (!span || span.from === null) return null;
  const age = year - span.from;
  if (age < 0 || (span.to !== null && year > span.to)) return null;
  return age;
}

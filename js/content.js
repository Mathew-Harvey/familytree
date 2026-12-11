/**
 * Loads the editable content layer: eras, trades and lives.
 * These files are written by hand (or by Grok). The GEDCOM stays the only source of people and dates.
 */

/**
 * A file that index.html already asked for while the scripts loaded, or a fresh request.
 * Each early answer is taken once: a response body can be read only once.
 */
export function fetchEarly(url) {
  const files = globalThis.earlyFiles;
  const pending = files?.[url];
  if (!pending) return fetch(url, { cache: "no-cache" });
  delete files[url];
  return pending.then((response) => response || fetch(url, { cache: "no-cache" }));
}

async function getJson(url) {
  try {
    const response = await fetchEarly(url);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function loadContent() {
  // index.html starts the lives too (the index, then each life it names); otherwise fetch them here.
  const early = globalThis.earlyLives;
  globalThis.earlyLives = null;
  const livesList = (early || Promise.resolve(null)).then((list) => list || getJson("data/lives/index.json").then((index) => {
    const ids = Array.isArray(index?.ids) ? index.ids : [];
    return { ids, files: ids.map((id) => getJson(`data/lives/${encodeURIComponent(id)}.json`)) };
  }));
  const [erasFile, tradesFile, imaginedFile, storiesFile, filmFile, list] = await Promise.all([
    getJson("data/eras.json"),
    getJson("data/trades.json"),
    getJson("data/imagined.json"),
    getJson("data/stories.json"),
    getJson("data/film.json"),
    livesList,
  ]);
  const lives = new Map();
  const ids = list?.ids || [];
  const files = await Promise.all(list?.files || []);
  files.forEach((life, i) => {
    if (life && typeof life === "object") lives.set(`@${ids[i]}@`, life);
  });
  const eras = Array.isArray(erasFile?.eras) ? erasFile.eras : [];
  const trades = Array.isArray(tradesFile?.trades) ? tradesFile.trades : [];
  // Clips made elsewhere with an AI video tool, one per person, always labelled as imagined.
  const imagined = new Map(Object.entries(imaginedFile?.people || {})
    .filter(([, entry]) => entry && entry.video && entry.note && entry.credit)
    .map(([key, entry]) => [key.startsWith("@") ? key : `@${key}@`, entry]));
  const stories = Array.isArray(storiesFile?.stories) ? storiesFile.stories.filter((story) => story?.id && Array.isArray(story.paragraphs)) : [];
  // The film "Where you come from": chapters played one after another, with subtitles.
  const film = Array.isArray(filmFile?.chapters) && filmFile.chapters.length ? filmFile : null;
  return { eras, trades, lives, imagined, stories, film, erasById: new Map(eras.map((era) => [era.id, era])), tradesById: new Map(trades.map((trade) => [trade.id, trade])) };
}

/** The longest life the site assumes when a birth or a death is missing. An assumption, never shown as a fact. */
export const ASSUMED_LIFE = 85;
const LAST_YEAR = 2026;

function datedYears(person) {
  return (person.publicFacts || []).filter((fact) => fact.date?.year).map((fact) => fact.date.year);
}

/**
 * What the file says about when someone lived, and what the site assumes around it.
 * recordedStart..recordedEnd is backed by dated facts (birth or baptism to death, burial or the last dated fact).
 * start..end adds the assumption of a life of up to ASSUMED_LIFE years where a birth or a death is missing.
 * People dated only by a marriage (or another single event) get no span; see recordedOnly().
 */
export function lifespan(person) {
  if (!person || person.living) return null;
  const facts = person.publicFacts || [];
  const find = (...tags) => facts.find((fact) => tags.includes(fact.tag) && fact.date?.year);
  const birth = find("BIRT");
  const baptism = find("BAPM", "CHR");
  const death = find("DEAT");
  const burial = find("BURI");
  if (!birth && !baptism && !death && !burial) return null;
  const years = datedYears(person);
  const from = birth?.date.year ?? null;
  const baptised = baptism?.date.year ?? null;
  const to = death?.date.year ?? null;
  const buried = burial?.date.year ?? null;
  const ended = to ?? buried;
  const firstDated = Math.min(...years);
  const recordedStart = from ?? baptised ?? firstDated;
  const recordedEnd = ended ?? Math.max(...years);
  const startEstimated = from !== null ? "" : baptised !== null ? "baptism" : "assumed";
  const start = from ?? baptised ?? Math.max(1670, (ended ?? recordedEnd) - ASSUMED_LIFE);
  const end = ended ?? Math.max(recordedEnd, Math.min(start + ASSUMED_LIFE, LAST_YEAR));
  return {
    from,
    to,
    baptised,
    buried,
    // No recorded death or burial: the end of the bar is an assumption.
    open: ended === null,
    start,
    end,
    recordedStart,
    recordedEnd,
    startEstimated,
    endEstimated: to === null,
    birthConfidence: (birth || baptism)?.confidence || "",
    deathConfidence: (death || burial)?.confidence || "",
  };
}

/** People with dated facts but no birth, baptism, death or burial: usually a marriage, and nothing else. */
export function recordedOnly(person) {
  if (!person || person.living || lifespan(person)) return null;
  const dated = (person.publicFacts || []).filter((fact) => fact.date?.year);
  if (!dated.length) return null;
  const years = dated.map((fact) => fact.date.year);
  return { first: Math.min(...years), last: Math.max(...years), facts: dated };
}

export function eraForYear(content, year) {
  if (typeof year !== "number") return null;
  return content.eras.find((era) => year >= era.from && year <= era.to) || null;
}

/** Everyone whose span (recorded or assumed) touches an era. Kept for callers that want one list. */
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

/**
 * The people of an era, split in two.
 * recorded: dated facts put them alive in these years.
 * possible: only the assumed length of a life does (no birth or no death in the file). An inference.
 */
export function eraPeople(archive, era) {
  const recorded = [];
  const possible = [];
  for (const person of archive.people) {
    const span = lifespan(person);
    if (span) {
      const overlapsRecord = span.recordedStart <= era.to && span.recordedEnd >= era.from;
      const overlapsAssumed = span.start <= era.to && span.end >= era.from;
      if (overlapsRecord) {
        recorded.push({ person, span, fromYear: Math.max(era.from, span.recordedStart), toYear: Math.min(era.to, span.recordedEnd) });
      } else if (overlapsAssumed) {
        possible.push({ person, span, before: span.recordedStart > era.to });
      }
      continue;
    }
    const only = recordedOnly(person);
    if (only && only.first <= era.to && only.last >= era.from) {
      recorded.push({ person, span: null, only, fromYear: Math.max(era.from, only.first), toYear: Math.min(era.to, only.last) });
    }
  }
  const key = (entry) => entry.span ? entry.span.recordedStart : entry.only.first;
  recorded.sort((a, b) => key(a) - key(b));
  possible.sort((a, b) => a.span.start - b.span.start);
  return { recorded, possible };
}

/** Shortest number of generations from the root (Elodie) up to each direct ancestor. */
export function ancestorDepths(archive) {
  const depth = new Map();
  if (!archive?.rootId) return depth;
  depth.set(archive.rootId, 0);
  const queue = [archive.rootId];
  while (queue.length) {
    const id = queue.shift();
    const person = archive.byId.get(id);
    for (const parent of person?.parents || []) {
      if (depth.has(parent.id)) continue;
      depth.set(parent.id, depth.get(id) + 1);
      queue.push(parent.id);
    }
  }
  return depth;
}

/** Direct ancestors born (or baptised) in an era, grouped by generation. Living people have no dates and are never counted. */
export function ancestorsBornIn(archive, era, depths = ancestorDepths(archive)) {
  const byDepth = new Map();
  for (const [id, gen] of depths) {
    if (gen === 0) continue;
    const span = lifespan(archive.byId.get(id));
    const year = span ? (span.from ?? span.baptised) : null;
    if (year === null || year < era.from || year > era.to) continue;
    byDepth.set(gen, (byDepth.get(gen) || 0) + 1);
  }
  return [...byDepth.entries()].sort((a, b) => a[0] - b[0]).map(([gen, count]) => ({ gen, count }));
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

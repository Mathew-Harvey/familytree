// A ten-second film for each person who has died, made in the browser from the
// credited pictures of their time and place and from what their record says.
//
// A silhouette in the dress of their era stands in their world, waves, and says who
// they were in the first person. Every word is built from the file: birth, work,
// marriage, death, and who they are to Elodie, with "probably" and "the file guesses"
// where the record is not sure. The silhouette is imagined and is labelled as such.
// The pictures are of the time and place, never of the person. Nothing is drawn for
// the living. An "imagined" clip made elsewhere (see data/imagined.json) can play in
// the same screen, labelled as AI.
//
// filmScript() is pure and runs in Node too (scripts/video-prompts.mjs uses it).
import { eraForYear, lifespan, tradesFor } from "./content.js";
import { shortPlace } from "./tree.js";

export const FILM_SECONDS = 10;
const TONES = {
  colour: { grey: 0, sepia: 0, sat: 1, con: 1, bri: 1, grain: 0.05, flicker: 0, scratch: 0 },
  kodachrome: { grey: 0, sepia: 0.12, sat: 1.25, con: 1.06, bri: 1, grain: 0.1, flicker: 0.02, scratch: 0 },
  silver: { grey: 1, sepia: 0, sat: 1, con: 1.14, bri: 0.98, grain: 0.17, flicker: 0.05, scratch: 0.12 },
  sepia: { grey: 0, sepia: 0.85, sat: 1, con: 1.07, bri: 0.97, grain: 0.2, flicker: 0.06, scratch: 0.16 },
  engraving: { grey: 1, sepia: 0.35, sat: 1, con: 1.25, bri: 1, grain: 0.15, flicker: 0.04, scratch: 0.08 },
};
const INK = { colour: "#8fd6ee", kodachrome: "#f6a27c", silver: "#dfe6ec", sepia: "#f0c07e", engraving: "#ead6ae" };
const SKY = { colour: "#0b1820", kodachrome: "#1f120d", silver: "#16171a", sepia: "#1d140c", engraving: "#1a130c" };

// Places in the file, and the pictures that show them. Exact places score above regions.
const NZ = /new zealand|christchurch|lyttelton|\boeo\b|dunedin/i;
const PLACES = [
  { key: "whitstable", place: /whitstable|seasalter/i, picture: /whitstable/i },
  { key: "seasalter", place: /seasalter/i, picture: /seasalter/i },
  { key: "blean", place: /\bblean\b(?!.*whitstable)|cosmus/i, picture: /\bblean\b/i },
  { key: "harbledown", place: /harbledown/i, picture: /harbledown/i },
  { key: "canterbury", place: /canterbury|bridge registration/i, picture: /canterbury(?!.*new zealand)/i, notNZ: true },
  { key: "kent-hospital", place: /kent and canterbury hospital/i, picture: /kent and canterbury hospital/i },
  { key: "christchurch", place: /christchurch|lyttelton/i, picture: /christchurch|lyttelton/i, nz: true },
  { key: "dunedin", place: /dunedin/i, picture: /dunedin/i, nz: true },
  { key: "totnes", place: /totnes/i, picture: /totnes/i },
  { key: "teignmouth", place: /teignmouth/i, picture: /teignmouth/i },
  { key: "newton-abbot", place: /newton abbot/i, picture: /newton abbot/i },
  { key: "torquay", place: /torquay|torbay/i, picture: /torquay/i },
  { key: "sidmouth", place: /sidmouth|salcombe regis/i, picture: /sidmouth/i },
  { key: "exeter", place: /exeter/i, picture: /exeter/i },
  { key: "dover", place: /dover/i, picture: /dover/i },
  { key: "margate", place: /margate/i, picture: /margate/i },
  { key: "london", place: /london/i, picture: /london/i },
  { key: "singapore", place: /singapore/i, picture: /singapore/i },
  { key: "vancouver", place: /vancouver/i, picture: /vancouver/i },
  { key: "windsor-ontario", place: /windsor,? ontario/i, picture: /windsor,? ontario/i },
  { key: "kingston", place: /kingston/i, picture: /kingston/i },
  { key: "saint-john", place: /saint john/i, picture: /saint john/i },
  { key: "fredericton", place: /fredericton/i, picture: /fredericton/i },
  { key: "chipman", place: /chipman/i, picture: /chipman/i },
  { key: "swindon", place: /swindon/i, picture: /swindon/i },
  { key: "shrewsbury", place: /shrewsbury/i, picture: /shrewsbury/i },
  { key: "hay", place: /\bhay\b/i, picture: /\bhay[- ]on[- ]wye\b|\bhay, /i },
  { key: "bristol", place: /bristol/i, picture: /bristol/i },
  { key: "cirencester", place: /cirencester/i, picture: /cirencester/i },
  { key: "swanage", place: /swanage/i, picture: /swanage/i },
  { key: "beaumaris", place: /beaumaris|anglesey/i, picture: /beaumaris|anglesey/i },
  // Places only pictures name: a picture of one is never a stand-in for somewhere else.
  { key: "sydney", place: /sydney/i, picture: /sydney/i },
  { key: "edinburgh", place: /edinburgh|newhaven/i, picture: /edinburgh|newhaven/i },
  { key: "scheveningen", place: /scheveningen/i, picture: /scheveningen/i },
  { key: "portsmouth", place: /portsmouth/i, picture: /portsmouth/i },
  { key: "chatham", place: /chatham/i, picture: /chatham/i },
  { key: "greenwich", place: /greenwich/i, picture: /greenwich/i },
  { key: "sheerness", place: /sheerness/i, picture: /sheerness/i },
  { key: "sandwich", place: /sandwich,? kent/i, picture: /sandwich(?!-board| ?man)/i },
  { key: "faversham", place: /faversham/i, picture: /faversham/i },
  { key: "epsom", place: /epsom/i, picture: /epsom/i },
  { key: "tanjong", place: /katong/i, picture: /katong/i },
];
const REGIONS = [
  { key: "kent-country", place: /womenswold|barham|lyminge|tunstall|bekesbourne|woodnesborough|eastry|\bash\b|blean|harbledown|bridge registration/i, picture: /hop|haymakers|threshing|farm on the english coast|farmhouse kitchen/i },
  { key: "kent-coast", place: /whitstable|seasalter|blean registration|margate|dover|herne|faversham/i, picture: /whitstable|oyster|dredg|margate|dover|smuggl|lifeboat|collier|sailor/i },
  { key: "devon", place: /devon|teignmouth|sidmouth|newton abbot|totnes|salcombe|exeter|torquay|east teignmouth|dartmoor/i, picture: /teignmouth|sidmouth|totnes|torquay|exeter|newton abbot|dartmoor/i },
  { key: "new-brunswick", place: /chipman|saint john|new brunswick|queens county|fredericton|quispamsis|nova scotia/i, picture: /new brunswick|st lawrence|emigrants/i },
  { key: "canada", place: /canada|ontario|windsor|kingston|stayner|vancouver|british columbia/i, picture: /canada|vancouver|st lawrence|emigrants/i },
  { key: "nz", place: NZ, picture: /new zealand|christchurch|lyttelton|dunedin/i, nz: true },
];

// What a silhouette wears, by era and sex. Coarse on purpose: a figure of the time, not of them.
const COSTUME = {
  stuart: { M: { hat: "brim", coat: "long", legs: "breeches" }, F: { hat: "coif", skirt: "full", waist: 0.56 } },
  "early-georgian": { M: { hat: "tricorn", coat: "long", legs: "breeches" }, F: { hat: "mob", skirt: "full", waist: 0.56 } },
  georgian: { M: { hat: "tricorn", coat: "tails", legs: "breeches" }, F: { hat: "bonnet", skirt: "column", waist: 0.66 } },
  victorian: { M: { hat: "top", coat: "frock", legs: "trousers" }, F: { hat: "bonnet", skirt: "bell", waist: 0.56 } },
  edwardian: { M: { hat: "bowler", coat: "jacket", legs: "trousers" }, F: { hat: "wide", skirt: "aline", waist: 0.57, bun: true } },
  wars: { M: { hat: "cap", coat: "jacket", legs: "trousers" }, F: { hat: "cloche", skirt: "knee", waist: 0.54 } },
  postwar: { M: { hat: "trilby", coat: "jacket", legs: "trousers" }, F: { hat: "", skirt: "swing", waist: 0.57, hair: "set" } },
  "late-century": { M: { hat: "", coat: "jacket", legs: "trousers" }, F: { hat: "", skirt: "", waist: 0.54, hair: "bob" } },
  now: { M: { hat: "", coat: "jacket", legs: "trousers" }, F: { hat: "", skirt: "", waist: 0.54, hair: "bob" } },
};
const TRADE_HAT = { mariner: "seacap", nurse: "nursecap" };

const NUMBER_WORDS = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

// ---- Words -----------------------------------------------------------------------

export function cleanPlace(place) {
  if (!place) return "";
  let text = shortPlace(place).replace(/\s*\((?:registered|reg\.)[^)]*\)/i, "").trim();
  const district = text.match(/^(.*?) registration district(?: \((.*)\))?(.*)$/i);
  if (district) {
    const [, name, inner, rest] = district;
    if (!inner) text = `the ${name} district${rest}`;
    else if (/^[a-z]/.test(inner)) text = `the ${name} district, ${inner}${rest}`;
    else text = `${inner}, in the ${name} district${rest}`;
  }
  text = text.replace(/\s*\/\s*/g, " and ").replace(/\s+/g, " ").trim();
  if (/^[A-Z][\w.' -]* district\b/.test(text) || /^[^,]*\b(hospital|cemetery|infirmary|workhouse|union)\b/i.test(text)) text = text.startsWith("the ") ? text : `the ${text}`;
  return text;
}

/** "in 1852", "on 28 May 1943", "about 1778": the date as the file has it. */
function when(date) {
  if (!date?.display) return "";
  const display = date.display.trim().replace(/^between (\w+) (\d{4}) and (\w+) \2$/, "between $1 and $3 $2");
  if (/^(about|before|after|est|cal|between|from)\b/i.test(display)) return display;
  return /^\d{1,2}\s/.test(display) ? `on ${display}` : `in ${display}`;
}

/** " in Whitstable, Kent," before a date; nothing where the file has no place. */
function at(place) {
  if (!place) return "";
  return ` in ${place}${place.includes(",") ? "," : ""}`;
}

/** Years apart from a birth year and a death year only: say the decade, not a false exact age. */
function ageWords(years) {
  if (!(years >= 1)) return "";
  const low = years - 1;
  if (years < 20) return `, aged about ${years}`;
  const decade = (n) => ["", "", "twenties", "thirties", "forties", "fifties", "sixties", "seventies", "eighties", "nineties", "hundreds"][Math.floor(n / 10)];
  return decade(low) === decade(years) ? `, in my ${decade(years)}` : `, aged about ${years - (years % 10 === 0 ? 0 : 0)}`;
}

function article(text) {
  return /^[aeiou]/i.test(text) && !/^(uni|one|eu)/i.test(text) ? "an" : "a";
}

function lowerFirst(text) {
  return /^[A-Z][a-z]/.test(text) && !/^(I|English|Royal|Kent|Canterbury|Elodie)\b/.test(text) ? text[0].toLowerCase() + text.slice(1) : text;
}

/** "Carpenter (1871); builder and undertaker" → "a carpenter in 1871, then a builder and undertaker". */
function workPhrase(value) {
  const parts = value.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
    let text = lowerFirst(part.replace(/^later\s+/i, ""));
    const year = text.match(/\s*\((\d{4})\)/);
    if (year) text = text.replace(year[0], "") + ` in ${year[1]}`;
    return /^(a|an|the)\s/i.test(text) ? text : `${article(text)} ${text}`;
  });
  if (!parts.length) return "";
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")}, then ${parts[parts.length - 1]}`;
}

function sure(level, sentence) {
  // The sentence starts "I was …", "I married …" or "I died …".
  if (level === "guess") return `The file guesses ${sentence}`;
  if (level === "probable") return sentence.replace(/^I was /, "I was probably ").replace(/^I (married|died)\b/, "I probably $1");
  return sentence;
}

function noteFor(level) {
  return level === "guess" ? "A guess in the file" : level === "probable" ? "Probable" : "";
}

function spoken(text) {
  return text
    .replace(/(\d+)×/g, (_, n) => `${NUMBER_WORDS[Number(n)] || n} times`)
    .replace(/\bM\.A\./g, "M A")
    .replace(/\s+/g, " ");
}

function kinSentence(person, kinship, rootId) {
  if (person.id === rootId) return "";
  const kin = kinship?.get?.(person.id) || "";
  if (!kin) return "";
  if (kinship.relativeToRoot?.has(person.id)) return `I'm Elodie's ${lowerFirst(kin.replace(/^Birth /, "birth "))}.`;
  return `I was ${lowerFirst(kin)}.`;
}

function kinLabel(person, kinship, rootId) {
  if (person.id === rootId) return "";
  const kin = kinship?.get?.(person.id) || "";
  return kin && kinship.relativeToRoot?.has(person.id) ? `${kin} of Elodie` : kin;
}

// ---- Pictures --------------------------------------------------------------------

export function pictureYear(meta) {
  if (!meta) return null;
  if (typeof meta.year === "number") return meta.year;
  const date = String(meta.date || "");
  const between = date.match(/(\d{4})\D+(\d{4})/);
  if (between) return Math.round((Number(between[1]) + Number(between[2])) / 2);
  const decade = date.match(/\b(\d{3})0s\b/);
  if (decade) return Number(`${decade[1]}5`);
  const year = date.match(/\b(1[5-9]\d{2}|20[0-2]\d)\b/);
  if (year) return Number(year[1]);
  const caption = String(meta.caption || "");
  const capDecade = caption.match(/\b(1[6-9]\d)0s\b/);
  if (capDecade) return Number(`${capDecade[1]}5`);
  const capYear = caption.match(/\b(1[5-9]\d{2}|20[0-2]\d)\b/);
  if (capYear) return Number(capYear[1]);
  const fileYear = String(meta.file || "").match(/(?:^|-)c?(1[5-9]\d{2}|20[0-2]\d)(?:-|\.)/);
  return fileYear ? Number(fileYear[1]) : null;
}

function pictureText(meta) {
  return `${meta.caption || ""} ${meta.title || ""} ${meta.file || ""}`.replace(/-/g, " ");
}

export function placeKeys(place) {
  if (!place) return { exact: [], region: [] };
  const nz = NZ.test(place);
  const exact = PLACES.filter((entry) => entry.place.test(place) && (nz ? entry.nz : !entry.nz)).map((entry) => entry.key);
  const region = REGIONS.filter((entry) => entry.place.test(place) && (nz ? entry.nz : !entry.nz)).map((entry) => entry.key);
  return { exact, region };
}

function picturePlaces(meta) {
  const text = pictureText(meta);
  const nz = /new zealand|christchurch|lyttelton|dunedin/i.test(text);
  return {
    exact: new Set(PLACES.filter((entry) => entry.picture.test(text) && (nz ? entry.nz || !entry.notNZ : !entry.nz)).map((entry) => entry.key)),
    region: new Set(REGIONS.filter((entry) => entry.picture.test(text) && (nz ? entry.nz : !entry.nz)).map((entry) => entry.key)),
  };
}

function hash(text) {
  return [...String(text)].reduce((h, char) => (h * 31 + char.charCodeAt(0)) >>> 0, 7);
}

// Some pictures belong to one kind of moment: a wedding to a marriage, a ward to a
// hospital, a churchyard to a burial. Elsewhere they would say something untrue.
const THEMES = [
  { test: /wedding|newly wed/i, fits: ["marriage"], otherwise: -3 },
  { test: /hospital|ward|nurse|influenza|pensioner/i, fits: ["death"], unless: /hospital|infirmary/i, otherwise: -4 },
  { test: /undertaker|funeral|grave|cemetery/i, fits: ["death", "burial"], otherwise: -2.5 },
  { test: /church|\bst\b|cosmus|alphege|michael|cathedral/i, fits: ["marriage", "death", "burial", "birth"], otherwise: -0.5 },
];

const FACT_BEATS = new Set(["birth", "marriage", "death", "burial", "child", "anchor", "honour"]);

/**
 * The picture for one beat: its place in its time first, then its trade, then its era.
 * A picture of a named place is never used for a beat somewhere else, and a dated
 * picture must be of the beat's own time.
 */
function choosePicture(beat, { pictures, life, era, used, seed, span, personKeys, content }) {
  const own = FACT_BEATS.has(beat.kind) ? beat.keys : personKeys;
  const window = FACT_BEATS.has(beat.kind) || !span ? [beat.year - 30, beat.year + 15] : [span.start - 10, span.end + 5];
  const rank = (meta, { strict }) => {
    if (meta.thumb === false) return null;
    const year = pictureYear(meta);
    const where = picturePlaces(meta);
    const inEra = Boolean(era?.images?.includes(meta.file));
    const forLife = Boolean(life?.images?.includes(meta.file));
    const forTrade = Boolean(beat.trades?.some((trade) => trade.images?.includes(meta.file)));
    const exact = own.exact.some((key) => where.exact.has(key));
    const region = own.region.some((key) => where.region.has(key));
    // A picture of somewhere else is not used, however good.
    if (where.exact.size && !exact && !(beat.kind === "work" && forTrade && !where.exact.size)) return null;
    let modern = false;
    if (year !== null) {
      const timely = year >= window[0] && year <= window[1];
      modern = year >= 1960 && beat.year < year - 40;
      const church = modern && exact && /church|\bst\b|cosmus|alphege|michael/i.test(pictureText(meta)) && FACT_BEATS.has(beat.kind);
      if (!timely && !church) return null;
    } else if (strict && !(inEra || forLife || forTrade)) return null;
    let score = 0;
    if (exact) score += beat.kind === "work" ? 2 : 5;
    else if (region) score += 2.2;
    else if (where.region.size && !region) score -= 1.5;
    if (forTrade) score += beat.kind === "work" ? 7 : 2;
    if (forLife) score += 2.5;
    if (inEra) score += 2;
    if (year !== null) score += Math.max(0, 1 - Math.abs(year - beat.year) / 40);
    const text = pictureText(meta);
    for (const theme of THEMES) {
      if (!theme.test.test(text)) continue;
      const placeSays = theme.unless?.test(beat.place || "");
      const tradeSays = forTrade;
      if (!theme.fits.includes(beat.kind) && !placeSays && !tradeSays) score += theme.otherwise;
      else if (theme.fits.includes(beat.kind)) score += 0.8;
    }
    // A region the person never lived in is not their world.
    if (where.region.size && personKeys.region.length && !personKeys.region.some((key) => where.region.has(key))) {
      if (!forTrade) return null;
    }
    if (strict && score < 2) return null;
    if (!strict && score < -1) return null;
    return { meta, score: score + (hash(`${seed}${meta.file}`) % 100) / 1000, modern };
  };
  const best = (list) => list.filter(Boolean).sort((a, b) => b.score - a.score)[0] || null;
  const fresh = pictures.filter((meta) => !used.has(meta.file));
  let picked = best(fresh.map((meta) => rank(meta, { strict: true })));
  if (picked) return picked;
  // Nothing placed or traded: the era's own pictures, then the nearest era that has some.
  const eras = [...(content.eras || [])].filter((item) => item.images?.length && Math.abs((item.from + item.to) / 2 - beat.year) < 45)
    .sort((a, b) => Math.abs((a.from + a.to) / 2 - beat.year) - Math.abs((b.from + b.to) / 2 - beat.year));
  if (era?.images?.length) eras.unshift(era);
  for (const item of eras) {
    const pool = item.images.map((file) => pictures.find((meta) => meta.file === file)).filter((meta) => meta && !used.has(meta.file));
    picked = best(pool.map((meta) => rank(meta, { strict: false })));
    if (picked) return picked;
  }
  // Last: a picture already shown, framed again.
  const again = best(pictures.filter((meta) => used.has(meta.file)).map((meta) => rank(meta, { strict: false })));
  if (again) return { ...again, again: true };
  const first = pictures.find((meta) => used.has(meta.file));
  return first ? { meta: first, score: 0, modern: false, again: true } : null;
}

function reframe([fx, fy], i) {
  return [clamp01(fx + (i % 2 ? 0.22 : -0.22)), clamp01(fy + (i % 2 ? -0.08 : 0.08))];
}

function clamp01(value) {
  return Math.max(0.05, Math.min(0.95, value));
}

function focusOf(meta) {
  const match = String(meta.focus || "").match(/(\d+)%\s+(\d+)%/);
  return match ? [Number(match[1]) / 100, Number(match[2]) / 100] : [0.5, 0.45];
}

function creditOf(meta) {
  const who = meta.creator && !/^(unknown|wellcome collection)/i.test(meta.creator) ? `${meta.creator}. ` : "";
  return `${who}${meta.source ? `${meta.source}. ` : ""}${meta.license || ""}.`.replace(/\.\./g, ".");
}

// ---- The script ------------------------------------------------------------------

function factsOf(person, tag) {
  return (person.publicFacts || []).filter((fact) => fact.tag === tag);
}

function spouseFor(archive, person, fact) {
  for (const family of archive.families || []) {
    if (!family.marriage || (family.husb !== person.id && family.wife !== person.id)) continue;
    if (family.marriage.date?.year !== fact.date?.year || (family.marriage.place || "") !== (fact.place || "")) continue;
    const other = archive.byId.get(family.husb === person.id ? family.wife : family.husb);
    return other || null;
  }
  return null;
}

/**
 * The film's plan: three shots, each a beat of the record, a picture of its time and
 * place, and one first-person line. Null for the living, or where nothing in the file
 * (theirs or a close relative's) gives a year to set it in.
 */
export function filmScript(person, { archive, content, kinship, pictures = [] }) {
  if (!person || person.living) return null;
  const life = content.lives?.get(person.id) || null;
  const span = lifespan(person);
  const name = /^\[?unknown\]?$/i.test(person.givn || "") ? "" : person.displayName;
  const he = person.sex === "F" ? "her" : person.sex === "M" ? "his" : "their";
  const recordedTrades = tradesFor(content, person.id).recorded;
  const beats = [];

  const birth = factsOf(person, "BIRT").find((fact) => fact.date?.year) || factsOf(person, "BAPM").find((fact) => fact.date?.year) || factsOf(person, "CHR").find((fact) => fact.date?.year);
  if (birth) {
    const place = cleanPlace(birth.place);
    const verb = birth.tag === "BIRT" ? "born" : "baptised";
    const text = `I was ${verb}${at(place)} ${when(birth.date)}.`.replace(/\s+\./, ".");
    beats.push({ kind: "birth", year: birth.date.year, place: birth.place, line: sure(birth.confidence, text), note: noteFor(birth.confidence) });
  }
  const honour = factsOf(person, "EVEN").find((fact) => fact.date?.year && fact.value);
  const work = factsOf(person, "OCCU").find((fact) => fact.value);
  const marriage = factsOf(person, "MARR").find((fact) => fact.date?.year);
  const middle = [];
  if (work) {
    const phrase = workPhrase(work.value);
    const text = work.confidence === "guess" ? `The file guesses I was ${phrase}.` : sure(work.confidence, `I was ${phrase}.`);
    const year = work.date?.year || (span ? Math.round(span.start + Math.min(35, (span.end - span.start) / 2)) : birth?.date?.year ? birth.date.year + 30 : null);
    if (year) middle.push({ kind: "work", year, place: work.place || birth?.place || "", line: text, note: noteFor(work.confidence), trades: recordedTrades });
  }
  if (honour) {
    const what = /honorary/i.test(`${honour.type} ${honour.value}`) ? `I was given ${article(honour.value)} ${lowerFirst(honour.value)}` : `${honour.type || "An event"}: ${honour.value}`;
    middle.push({ kind: "honour", year: honour.date.year, place: honour.place || "", line: `In ${honour.date.year} ${lowerFirst(what)}.`.replace(/^In (\d+) i /, "In $1 I "), note: noteFor(honour.confidence) });
  }
  if (marriage) {
    const spouse = spouseFor(archive, person, marriage);
    const spouseName = spouse && !/^\[?unknown\]?/i.test(spouse.givn || "") ? spouse.displayName : "";
    const place = cleanPlace(marriage.place);
    const text = `I married${spouseName ? ` ${spouseName}` : ""}${at(place)} ${when(marriage.date)}.`;
    middle.push({ kind: "marriage", year: marriage.date.year, place: marriage.place, line: sure(marriage.confidence, text), note: noteFor(marriage.confidence) });
  }
  if (!middle.length) {
    const kids = (person.children || []).map((link) => archive.byId.get(link.id)).filter((child) => child && !child.living)
      .map((child) => ({ child, fact: factsOf(child, "BIRT").find((fact) => fact.date?.year) })).filter((item) => item.fact)
      .sort((a, b) => a.fact.date.year - b.fact.date.year);
    if (kids[0]) {
      const { child, fact } = kids[0];
      const word = child.sex === "F" ? "daughter" : child.sex === "M" ? "son" : "child";
      const place = cleanPlace(fact.place);
      middle.push({ kind: "child", year: fact.date.year, place: fact.place, line: `My ${word} ${child.givn || child.displayName} was born${at(place)} ${when(fact.date)}.`, note: noteFor(fact.confidence) });
    }
  }
  const death = factsOf(person, "DEAT").find((fact) => fact.date?.year) || null;
  const burial = factsOf(person, "BURI").find((fact) => fact.place || fact.date?.year) || null;
  let end = null;
  if (death) {
    const place = cleanPlace(death.place || "");
    const birthYear = birth?.tag === "BIRT" && birth.confidence !== "guess" ? birth.date.year : null;
    const age = birthYear ? ageWords(death.date.year - birthYear) : "";
    const text = `I died${at(place)} ${when(death.date)}${age}.`;
    end = { kind: "death", year: death.date.year, place: death.place || burial?.place || "", line: sure(death.confidence, text), note: noteFor(death.confidence) };
  } else if (burial?.date?.year) {
    const place = cleanPlace(burial.place || "");
    end = { kind: "burial", year: burial.date.year, place: burial.place || "", line: `I was buried${place ? ` at ${place}` : ""} ${when(burial.date)}.`, note: noteFor(burial.confidence) };
  }

  // No dates of their own: set the film by a close relative's, and say so.
  let anchor = "";
  if (!beats.length && !middle.length && !end) {
    const relatives = [
      ...(person.children || []).map((link) => ({ id: link.id, rel: "child" })),
      ...(person.spouses || []).map((link) => ({ id: link.id, rel: "spouse" })),
      ...(person.parents || []).map((link) => ({ id: link.id, rel: "parent" })),
    ];
    for (const { id, rel } of relatives) {
      const other = archive.byId.get(id);
      if (!other || other.living) continue;
      const fact = factsOf(other, "BIRT").find((item) => item.date?.year);
      if (!fact) continue;
      const word = rel === "child" ? (other.sex === "F" ? "daughter" : other.sex === "M" ? "son" : "child")
        : rel === "spouse" ? (other.sex === "F" ? "wife" : other.sex === "M" ? "husband" : "spouse")
          : other.sex === "F" ? "mother" : other.sex === "M" ? "father" : "parent";
      const place = cleanPlace(fact.place);
      middle.push({ kind: "anchor", year: fact.date.year, place: fact.place, line: `The file keeps no dates for me. My ${word} ${other.givn || other.displayName} was born${at(place)} ${when(fact.date)}.`, note: "" });
      anchor = `Set in the time of ${he} ${word}, ${other.displayName}, born ${fact.date.year}.`;
      break;
    }
  }
  beats.push(...middle.slice(0, beats.length ? 1 : 2));
  if (end) beats.push(end);
  if (!beats.length) return null;

  // Three shots: the beats, then the world they lived in where the record runs out.
  const firstYear = beats[0].year;
  const lastYear = beats[beats.length - 1].year;
  const used = new Set();
  const shots = [];
  const lifeFrom = span?.start ?? firstYear;
  const lifeTo = Math.min(span?.end ?? lastYear + 30, end?.year ?? 9999, 2026);
  const worldYear = (i) => {
    if (beats.length === 2) return Math.round((firstYear + lastYear) / 2);
    const lo = Math.max(firstYear, lifeFrom);
    const hi = Math.max(lo, Math.min(lifeTo, lo + 45));
    return Math.round(lo + ((hi - lo) * i) / 3);
  };
  const anyPlace = beats.find((beat) => beat.place)?.place || "";
  const personKeys = { exact: [], region: [] };
  for (const beat of beats) {
    const keys = placeKeys(beat.place);
    personKeys.exact.push(...keys.exact);
    personKeys.region.push(...keys.region);
  }
  for (let i = 0; i < 3; i += 1) {
    const beat = beats[i] || {
      kind: "world",
      // Where the record runs out, the world of their own years.
      year: worldYear(i),
      place: anyPlace,
      line: "",
      note: "",
    };
    beat.keys = placeKeys(beat.kind === "world" ? anyPlace : beat.place);
    const era = eraForYear(content, beat.year) || eraForYear(content, firstYear);
    const picked = choosePicture(beat, { pictures, life, era, used, seed: `${person.id}${i}`, span, personKeys, content });
    if (!picked) continue;
    used.add(picked.meta.file);
    const pictureYearValue = pictureYear(picked.meta);
    let caption = String(picked.meta.caption || picked.meta.title || "").replace(/\.$/, "");
    if (picked.modern && pictureYearValue && !caption.includes(String(pictureYearValue))) caption += `, photographed ${pictureYearValue}`;
    if (beat.kind === "world") beat.line = era ? `My world: ${lowerFirst(era.title)}.` : "My world.";
    shots.push({
      kind: beat.kind,
      year: beat.year,
      file: picked.meta.file,
      focus: picked.again ? reframe(focusOf(picked.meta), i) : focusOf(picked.meta),
      crop: picked.meta.crop || "",
      palette: era?.palette || "sepia",
      era: era ? { id: era.id, title: era.title, years: era.years } : null,
      line: beat.line,
      say: spoken(beat.line),
      note: beat.note,
      caption,
      credit: creditOf(picked.meta),
      commons: picked.meta.commons || "",
      license: picked.meta.license || "",
    });
  }
  if (!shots.length) return null;
  const startEra = eraForYear(content, firstYear) || shots[0].era;
  // They are shown grown: dressed for about thirty, or for the last year the file knows.
  const adultYear = birth ? Math.min(birth.date.year + 30, end?.year ?? 9999) : firstYear;
  const deathEra = end ? eraForYear(content, end.year) : null;
  const trade = recordedTrades[0]?.id || "";
  const intro = name ? `Hello. I'm ${name}.` : `Hello. The file keeps my surname, ${person.surn || "but not my name"}, and not my first name.`;
  const kinLine = kinSentence(person, kinship, archive.rootId);
  const pronoun = person.sex === "F" ? "her" : person.sex === "M" ? "him" : "them";
  return {
    id: person.id,
    name: person.displayName,
    years: person.years || "",
    sex: person.sex === "F" ? "F" : "M",
    kin: kinLabel(person, kinship, archive.rootId),
    intro,
    introSay: spoken(intro),
    kinLine,
    kinSay: spoken(kinLine),
    title: {
      year: birth ? (birth.date.qualifier ? `c. ${birth.date.year}` : String(birth.date.year)) : String(firstYear),
      era: startEra?.title || "",
      place: cleanPlace(beats[0].place || "").replace(/^the /, ""),
    },
    costume: costumeFor((eraForYear(content, adultYear) || startEra || shots[0].era)?.id, person.sex, trade),
    endsInDeath: Boolean(end),
    deathEra: deathEra?.id || "",
    region: placeKeys(anyPlace).region[0] || placeKeys(anyPlace).exact[0] || "",
    voiceLang: voiceLangFor(birth?.place || anyPlace),
    anchor,
    honesty: `A silhouette stands in for ${pronoun}, and speaks the record's facts, not ${he} own words. The pictures are of ${he} time and place, not of ${pronoun}.`,
    shots,
    imagined: null,
  };
}

function costumeFor(eraId, sex, trade) {
  const set = COSTUME[eraId] || COSTUME.victorian;
  const base = { ...(sex === "F" ? set.F : set.M), sex: sex === "F" ? "F" : "M" };
  if (TRADE_HAT[trade] && base.sex === "M" && trade === "mariner") base.hat = TRADE_HAT[trade];
  if (trade === "carpenter" || trade === "builder-undertaker") base.apron = true;
  return base;
}

function voiceLangFor(place) {
  if (!place) return "en-GB";
  if (NZ.test(place)) return "en-NZ";
  if (/canada|new brunswick|nova scotia|ontario|chipman|saint john|fredericton|vancouver|kingston|windsor|stayner|queens county/i.test(place)) return "en-CA";
  if (/ireland/i.test(place)) return "en-IE";
  if (/wales|llan|beaumaris|forden|hay\b|shrewsbury/i.test(place)) return "en-GB";
  return "en-GB";
}

// ---- Drawing ---------------------------------------------------------------------

const toneCache = new Map();
const imageCache = new Map();

function loadImage(src) {
  if (!imageCache.has(src)) {
    imageCache.set(src, new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    }));
  }
  return imageCache.get(src);
}

/** The picture toned once to its era, as the site's other windows are toned. */
async function tonedPicture(file, palette, crop) {
  const key = `${file}|${palette}|${crop}`;
  if (toneCache.has(key)) return toneCache.get(key);
  const job = loadImage(`assets/images/${file}`).then((img) => {
    if (!img) return null;
    const half = crop === "left-half";
    const sw = half ? img.naturalWidth / 2 : img.naturalWidth;
    const sh = img.naturalHeight;
    const scale = Math.min(1, 1400 / Math.max(sw, sh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, sw, sh, 0, 0, canvas.width, canvas.height);
    const tone = TONES[palette] || TONES.sepia;
    if (tone.grey || tone.sepia || tone.sat !== 1 || tone.con !== 1 || tone.bri !== 1) {
      try {
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const px = data.data;
        for (let i = 0; i < px.length; i += 4) {
          let r = px[i] / 255;
          let g = px[i + 1] / 255;
          let b = px[i + 2] / 255;
          if (tone.grey) {
            const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            r = r + (y - r) * tone.grey;
            g = g + (y - g) * tone.grey;
            b = b + (y - b) * tone.grey;
          }
          if (tone.sepia) {
            const sr = 0.393 * r + 0.769 * g + 0.189 * b;
            const sg = 0.349 * r + 0.686 * g + 0.168 * b;
            const sb = 0.272 * r + 0.534 * g + 0.131 * b;
            r += (sr - r) * tone.sepia;
            g += (sg - g) * tone.sepia;
            b += (sb - b) * tone.sepia;
          }
          if (tone.sat !== 1) {
            const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            r = y + (r - y) * tone.sat;
            g = y + (g - y) * tone.sat;
            b = y + (b - y) * tone.sat;
          }
          r = ((r - 0.5) * tone.con + 0.5) * tone.bri;
          g = ((g - 0.5) * tone.con + 0.5) * tone.bri;
          b = ((b - 0.5) * tone.con + 0.5) * tone.bri;
          px[i] = r * 255;
          px[i + 1] = g * 255;
          px[i + 2] = b * 255;
        }
        ctx.putImageData(data, 0, 0);
      } catch {
        // A picture the canvas may not read is drawn as it is.
      }
    }
    return canvas;
  });
  toneCache.set(key, job);
  if (toneCache.size > 24) toneCache.delete(toneCache.keys().next().value);
  return job;
}

let grainTiles = null;
function grain() {
  if (grainTiles) return grainTiles;
  grainTiles = [0, 1, 2, 3].map(() => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 160;
    const ctx = tile.getContext("2d");
    const data = ctx.createImageData(160, 160);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = Math.random() * 255;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    return tile;
  });
  return grainTiles;
}

const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const ease = (t) => 0.5 - Math.cos(Math.PI * clamp(t, 0, 1)) / 2;
const fade = (t, a, b, c, d) => (t <= a || t >= d ? 0 : t < b ? ease((t - a) / (b - a)) : t > c ? 1 - ease((t - c) / (d - c)) : 1);

/** When each part of the ten seconds plays. */
export function timeline(count) {
  const start = 1.0;
  const stop = 8.8;
  const overlap = 0.4;
  const length = (stop - start + overlap * (count - 1)) / count;
  const shots = Array.from({ length: count }, (_, i) => {
    const from = start + i * (length - overlap);
    return { from, to: from + length };
  });
  return { title: [0, 0.15, 0.85, 1.25], shots, end: [8.45, 8.9, 10.5, 11] };
}

function coverDraw(ctx, img, w, h, zoom, fx, fy, alpha, dx = 0, dy = 0) {
  if (!img || alpha <= 0) return;
  const scale = Math.max(w / img.width, h / img.height) * zoom;
  const dw = img.width * scale;
  const dh = img.height * scale;
  const x = clamp(w / 2 - fx * dw, w - dw, 0) + dx;
  const y = clamp(h / 2 - fy * dh, h - dh, 0) + dy;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x, y, dw, dh);
  ctx.globalAlpha = 1;
}

function wrap(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function fitText(ctx, text, font, size, maxWidth, maxLines, minSize) {
  let s = size;
  for (; s >= minSize; s -= 1) {
    ctx.font = font(s);
    const lines = wrap(ctx, text, maxWidth);
    if (lines.length <= maxLines) return { lines, size: s };
  }
  ctx.font = font(minSize);
  const lines = wrap(ctx, text, maxWidth).slice(0, maxLines);
  return { lines, size: minSize };
}

const DISPLAY = (s, weight = 560) => `${weight} ${s}px Fraunces, "Iowan Old Style", Palatino, Georgia, serif`;
const UI = (s, weight = 500) => `${weight} ${s}px "Libre Franklin", "Segoe UI", Arial, sans-serif`;

/**
 * A figure of the time, cut as a silhouette: hat, coat or skirt by era and sex, in
 * profile towards the words. Drawn at (x, feet) with height h. wave: 0..1 raise,
 * swing: -1..1 hand swing. The cut is drawn once into a layer, then lit at the rim.
 */
let figureLayer = null;
let rimLayer = null;
function drawFigure(ctx, costume, x, feet, h, { wave = 0, swing = 0, alpha = 1, rim = "#f0c07e", lean = 0, ground = true }) {
  if (alpha <= 0) return;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  figureLayer ||= document.createElement("canvas");
  rimLayer ||= document.createElement("canvas");
  for (const layer of [figureLayer, rimLayer]) {
    if (layer.width !== W || layer.height !== H) {
      layer.width = W;
      layer.height = H;
    }
  }
  const f = figureLayer.getContext("2d");
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, W, H);
  f.translate(x, feet);
  f.rotate(lean);
  f.scale(h, -h);
  // From here on: units of height, y up from the feet, the face to the right.
  f.fillStyle = "#000";
  const shape = (draw) => {
    f.beginPath();
    draw();
    f.closePath();
    f.fill();
  };
  const limb = (x1, y1, x2, y2, w1, w2) => {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    shape(() => {
      f.moveTo(x1 + nx * w1, y1 + ny * w1);
      f.lineTo(x2 + nx * w2, y2 + ny * w2);
      f.arc(x2, y2, w2, angle + Math.PI / 2, angle - Math.PI / 2, true);
      f.lineTo(x1 - nx * w1, y1 - ny * w1);
      f.arc(x1, y1, w1, angle - Math.PI / 2, angle + Math.PI / 2, true);
    });
  };
  const female = costume.sex === "F";
  const sh = female ? 0.098 : 0.118;
  const waist = female ? costume.waist || 0.56 : 0.52;
  const skirt = female ? costume.skirt : "";
  const longSkirt = female && ["bell", "full", "column", "aline"].includes(skirt);

  // Legs and shoes, unless a long skirt hides them.
  if (!longSkirt) {
    const top = female ? (skirt === "knee" ? 0.33 : skirt === "swing" ? 0.26 : 0.46) : 0.48;
    const breeches = costume.legs === "breeches";
    for (const side of [-1, 1]) {
      const hx = side * 0.042;
      const fx = side * 0.05 + 0.01;
      if (breeches) {
        limb(hx, top, hx + 0.004, 0.27, 0.036, 0.026);
        limb(hx + 0.004, 0.27, fx, 0.035, 0.024, 0.016);
      } else {
        limb(hx, top, fx, 0.035, female ? 0.03 : 0.038, female ? 0.015 : 0.026);
      }
      shape(() => {
        f.moveTo(fx - 0.03, 0.0);
        f.lineTo(fx - 0.028, 0.038);
        f.quadraticCurveTo(fx + 0.02, 0.045, fx + 0.065, 0.012);
        f.quadraticCurveTo(fx + 0.07, 0.0, fx + 0.05, 0.0);
      });
    }
  }
  // Coat or bodice.
  shape(() => {
    f.moveTo(-0.028, 0.84);
    f.quadraticCurveTo(-sh * 0.7, 0.835, -sh, 0.79);
    f.quadraticCurveTo(-sh - 0.012, 0.74, -sh + 0.008, 0.7);
    if (female) {
      f.quadraticCurveTo(-0.08, 0.62, -0.062, waist);
      f.lineTo(0.062, waist);
      f.quadraticCurveTo(0.09, 0.66, sh + 0.004, 0.7);
    } else {
      const coat = costume.coat;
      const hem = coat === "long" ? [0.17, 0.25] : coat === "frock" ? [0.13, 0.3] : coat === "tails" ? [0.1, 0.5] : [0.108, 0.43];
      f.quadraticCurveTo(-0.098, 0.6, -0.094, waist);
      f.quadraticCurveTo(-hem[0] + 0.02, (waist + hem[1]) / 2, -hem[0], hem[1]);
      f.quadraticCurveTo(0, hem[1] - 0.015, hem[0], hem[1]);
      f.quadraticCurveTo(hem[0] - 0.02, (waist + hem[1]) / 2, 0.094, waist);
      f.quadraticCurveTo(0.1, 0.62, sh - 0.004, 0.7);
      if (coat === "tails") {
        f.lineTo(sh - 0.004, 0.7);
      }
    }
    f.quadraticCurveTo(sh + 0.012, 0.74, sh, 0.79);
    f.quadraticCurveTo(sh * 0.7, 0.835, 0.026, 0.84);
  });
  if (!female && costume.coat === "tails") {
    shape(() => {
      f.moveTo(-0.094, waist + 0.01);
      f.quadraticCurveTo(-0.11, 0.38, -0.085, 0.27);
      f.lineTo(-0.035, 0.3);
      f.quadraticCurveTo(-0.04, 0.42, -0.02, waist);
    });
  }
  // Skirts.
  if (female && skirt) {
    const hemWave = (left, right, y) => {
      f.quadraticCurveTo((left + right) / 2, y - 0.012, right, y);
    };
    shape(() => {
      f.moveTo(-0.066, waist + 0.005);
      if (skirt === "bell") {
        f.bezierCurveTo(-0.17, waist - 0.05, -0.27, 0.15, -0.29, 0.005);
        hemWave(-0.29, 0.29, 0.005);
        f.bezierCurveTo(0.27, 0.15, 0.17, waist - 0.05, 0.066, waist + 0.005);
      } else if (skirt === "full") {
        f.bezierCurveTo(-0.13, waist - 0.08, -0.2, 0.12, -0.215, 0.005);
        hemWave(-0.215, 0.215, 0.005);
        f.bezierCurveTo(0.2, 0.12, 0.13, waist - 0.08, 0.066, waist + 0.005);
      } else if (skirt === "column") {
        f.quadraticCurveTo(-0.11, 0.3, -0.12, 0.005);
        hemWave(-0.12, 0.13, 0.005);
        f.quadraticCurveTo(0.11, 0.3, 0.066, waist + 0.005);
      } else if (skirt === "aline") {
        f.quadraticCurveTo(-0.12, 0.25, -0.15, 0.005);
        hemWave(-0.15, 0.2, 0.0);
        f.quadraticCurveTo(0.14, 0.25, 0.066, waist + 0.005);
      } else if (skirt === "knee") {
        f.quadraticCurveTo(-0.1, 0.42, -0.115, 0.3);
        hemWave(-0.115, 0.115, 0.3);
        f.quadraticCurveTo(0.1, 0.42, 0.066, waist + 0.005);
      } else if (skirt === "swing") {
        f.bezierCurveTo(-0.13, waist - 0.06, -0.19, 0.3, -0.2, 0.22);
        hemWave(-0.2, 0.2, 0.22);
        f.bezierCurveTo(0.19, 0.3, 0.13, waist - 0.06, 0.066, waist + 0.005);
      }
    });
  } else if (female) {
    // Trousers in the late century.
    shape(() => {
      f.moveTo(-0.066, waist);
      f.lineTo(0.066, waist);
      f.quadraticCurveTo(0.075, 0.5, 0.07, 0.45);
      f.lineTo(-0.07, 0.45);
      f.quadraticCurveTo(-0.075, 0.5, -0.066, waist);
    });
  }
  // The left arm hangs, a little bent.
  const sL = [-sh + 0.012, 0.775];
  const eL = [-sh - 0.018, 0.62];
  const hL = [-sh - 0.006, 0.47];
  limb(...sL, ...eL, female ? 0.026 : 0.032, female ? 0.02 : 0.025);
  limb(...eL, ...hL, female ? 0.02 : 0.025, female ? 0.016 : 0.02);
  shape(() => f.ellipse(hL[0] + 0.004, hL[1] - 0.012, 0.018, 0.026, 0.15, 0, Math.PI * 2));
  // The right arm lifts to wave: out, up, and the hand swings at the wrist.
  const up = ease(wave);
  const sR = [sh - 0.012, 0.775];
  const upperAngle = (-96 + up * 150) * (Math.PI / 180);
  const eR = [sR[0] + Math.cos(upperAngle) * 0.165, sR[1] + Math.sin(upperAngle) * 0.165];
  const foreAngle = upperAngle + up * ((40 + swing * 24) * (Math.PI / 180)) + (1 - up) * 0.12;
  const hR = [eR[0] + Math.cos(foreAngle) * 0.15, eR[1] + Math.sin(foreAngle) * 0.15];
  limb(...sR, ...eR, female ? 0.026 : 0.032, female ? 0.02 : 0.025);
  limb(...eR, ...hR, female ? 0.02 : 0.025, female ? 0.016 : 0.02);
  // An open hand when waving, fingers together, thumb out.
  const palm = foreAngle;
  f.save();
  f.translate(hR[0], hR[1]);
  f.rotate(palm - Math.PI / 2);
  shape(() => f.ellipse(0, 0.018 + up * 0.008, 0.019, 0.03 + up * 0.008, 0, 0, Math.PI * 2));
  if (up > 0.5) limb(0.012, 0.005, 0.03, 0.022, 0.006, 0.005);
  f.restore();
  // Neck and head in profile: brow, nose, lips, chin.
  shape(() => {
    f.moveTo(-0.026, 0.82);
    f.lineTo(-0.028, 0.86);
    f.bezierCurveTo(-0.07, 0.88, -0.07, 0.975, -0.005, 0.985);
    f.bezierCurveTo(0.035, 0.99, 0.052, 0.965, 0.054, 0.94);
    f.quadraticCurveTo(0.054, 0.925, 0.058, 0.918);
    f.lineTo(0.074, 0.896);
    f.quadraticCurveTo(0.072, 0.888, 0.058, 0.888);
    f.quadraticCurveTo(0.062, 0.88, 0.056, 0.876);
    f.quadraticCurveTo(0.06, 0.868, 0.055, 0.863);
    f.quadraticCurveTo(0.054, 0.85, 0.04, 0.848);
    f.quadraticCurveTo(0.026, 0.846, 0.02, 0.84);
    f.lineTo(0.024, 0.82);
  });
  // Hair.
  if (female && (costume.bun || costume.hat === "bonnet" || costume.hat === "wide" || costume.hat === "mob")) {
    shape(() => f.ellipse(-0.055, 0.93, 0.03, 0.028, 0, 0, Math.PI * 2));
  }
  if (female && costume.hair === "bob") {
    shape(() => {
      f.moveTo(0.03, 0.985);
      f.bezierCurveTo(-0.04, 1.0, -0.085, 0.95, -0.07, 0.86);
      f.quadraticCurveTo(-0.04, 0.85, -0.03, 0.87);
      f.quadraticCurveTo(-0.02, 0.95, 0.045, 0.955);
    });
  }
  if (female && costume.hair === "set") {
    shape(() => f.ellipse(-0.012, 0.955, 0.068, 0.045, -0.15, 0, Math.PI * 2));
    shape(() => f.ellipse(-0.05, 0.9, 0.03, 0.035, 0, 0, Math.PI * 2));
  }
  if (!female && !costume.hat) {
    shape(() => f.ellipse(-0.01, 0.962, 0.058, 0.03, -0.1, 0, Math.PI * 2));
  }
  // Hats.
  const hat = costume.hat;
  const brim = (w, y, t = 0.011, tilt = 0) => shape(() => f.ellipse(0.005, y, w, t, tilt, 0, Math.PI * 2));
  if (hat === "top") {
    brim(0.082, 0.968, 0.011, -0.03);
    shape(() => {
      f.moveTo(-0.047, 0.968);
      f.quadraticCurveTo(-0.052, 1.04, -0.05, 1.105);
      f.quadraticCurveTo(0.005, 1.112, 0.058, 1.105);
      f.quadraticCurveTo(0.06, 1.04, 0.054, 0.968);
    });
  } else if (hat === "bowler") {
    brim(0.075, 0.966, 0.011, -0.04);
    shape(() => f.ellipse(0.004, 0.97, 0.056, 0.062, 0, 0, Math.PI));
  } else if (hat === "tricorn") {
    shape(() => {
      f.moveTo(-0.1, 0.965);
      f.quadraticCurveTo(-0.07, 1.0, -0.055, 1.03);
      f.quadraticCurveTo(0.0, 1.065, 0.06, 1.03);
      f.quadraticCurveTo(0.08, 1.0, 0.11, 0.97);
      f.quadraticCurveTo(0.005, 0.95, -0.1, 0.965);
    });
  } else if (hat === "brim") {
    brim(0.11, 0.966, 0.015, -0.05);
    shape(() => f.ellipse(0.003, 0.972, 0.052, 0.055, 0, 0, Math.PI));
  } else if (hat === "cap" || hat === "seacap") {
    shape(() => {
      f.moveTo(-0.06, 0.958);
      f.bezierCurveTo(-0.07, 1.01, 0.04, 1.02, 0.06, 0.975);
      f.quadraticCurveTo(0.1, 0.968, 0.105, 0.957);
      f.quadraticCurveTo(0.06, 0.95, -0.06, 0.958);
    });
  } else if (hat === "trilby") {
    brim(0.085, 0.966, 0.01, -0.06);
    shape(() => {
      f.moveTo(-0.046, 0.966);
      f.quadraticCurveTo(-0.05, 1.02, -0.035, 1.035);
      f.quadraticCurveTo(0.0, 1.02, 0.04, 1.035);
      f.quadraticCurveTo(0.052, 1.0, 0.05, 0.966);
    });
  } else if (hat === "bonnet") {
    shape(() => {
      f.moveTo(-0.075, 0.86);
      f.bezierCurveTo(-0.1, 0.96, -0.04, 1.02, 0.03, 1.0);
      f.quadraticCurveTo(0.09, 0.99, 0.098, 0.93);
      f.quadraticCurveTo(0.06, 0.95, 0.03, 0.965);
      f.quadraticCurveTo(-0.04, 0.96, -0.045, 0.87);
    });
  } else if (hat === "mob" || hat === "coif") {
    shape(() => f.ellipse(-0.008, 0.96, 0.068, 0.05, -0.1, 0, Math.PI));
    if (hat === "mob") shape(() => f.ellipse(-0.008, 0.955, 0.078, 0.012, -0.1, 0, Math.PI * 2));
    if (hat === "coif") limb(-0.06, 0.95, -0.07, 0.86, 0.012, 0.01);
  } else if (hat === "wide") {
    brim(0.16, 0.972, 0.02, -0.1);
    shape(() => f.ellipse(-0.005, 0.985, 0.06, 0.045, -0.1, 0, Math.PI));
  } else if (hat === "cloche") {
    shape(() => {
      f.moveTo(-0.07, 0.9);
      f.bezierCurveTo(-0.08, 1.02, 0.05, 1.03, 0.068, 0.93);
      f.quadraticCurveTo(0.03, 0.945, -0.02, 0.94);
      f.quadraticCurveTo(-0.05, 0.93, -0.07, 0.9);
    });
  } else if (hat === "nursecap") {
    shape(() => {
      f.moveTo(-0.05, 0.965);
      f.lineTo(-0.04, 1.01);
      f.lineTo(0.035, 1.01);
      f.lineTo(0.05, 0.965);
    });
  }
  f.setTransform(1, 0, 0, 1, 0, 0);

  // The cut, lit: a warm glow behind, a fine light edge on the side facing the lamp.
  const r = rimLayer.getContext("2d");
  r.setTransform(1, 0, 0, 1, 0, 0);
  r.globalCompositeOperation = "source-over";
  r.clearRect(0, 0, W, H);
  r.drawImage(figureLayer, 0, 0);
  r.globalCompositeOperation = "source-in";
  r.fillStyle = rim;
  r.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (ground) {
    const shadow = ctx.createRadialGradient(x, feet, 0, x, feet, h * 0.26);
    shadow.addColorStop(0, "rgba(0,0,0,0.55)");
    shadow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shadow;
    ctx.save();
    ctx.translate(x, feet);
    ctx.scale(1, 0.14);
    ctx.translate(-x, -feet);
    ctx.fillRect(x - h * 0.3, feet - h * 0.3, h * 0.6, h * 0.6);
    ctx.restore();
  }
  ctx.shadowColor = rim;
  ctx.shadowBlur = Math.max(4, h * 0.05);
  ctx.globalAlpha = alpha * 0.55;
  ctx.drawImage(rimLayer, 0, 0);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = alpha * 0.9;
  const edge = Math.max(1, h * 0.006);
  ctx.drawImage(rimLayer, -edge * 0.6, -edge);
  ctx.globalAlpha = alpha;
  // The cut itself: near-black, warmed a touch, so it reads as paper rather than a hole.
  r.globalCompositeOperation = "source-in";
  const fill = r.createLinearGradient(0, feet - h, 0, feet);
  fill.addColorStop(0, "#2a1d14");
  fill.addColorStop(1, "#0d0906");
  r.fillStyle = fill;
  r.fillRect(0, 0, W, H);
  ctx.drawImage(rimLayer, 0, 0);
  ctx.restore();
}

/** A silhouette portrait in an oval, as cut in their century: the film's last frame. */
function drawCameo(ctx, costume, cx, cy, r, alpha, rim) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.78, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#efe4cf";
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.05);
  ctx.strokeStyle = rim;
  ctx.stroke();
  ctx.clip();
  drawFigure(ctx, costume, cx - r * 0.12, cy + r * 3.15, r * 3.5, { wave: 0, alpha: 1, rim: "#efe4cf", ground: false });
  ctx.restore();
}

/**
 * Draw one frame at time t (seconds). `assets` holds the toned pictures.
 * Everything a frame needs is in the script, so a recording is the same film.
 */
function drawFrame(ctx, w, h, t, script, assets, { reduce = false, circle = true } = {}) {
  const plan = timeline(script.shots.length);
  const first = script.shots[0];
  ctx.save();
  ctx.fillStyle = SKY[first.palette] || SKY.sepia;
  ctx.fillRect(0, 0, w, h);
  const weave = reduce ? [0, 0] : [Math.sin(t * 7.3) * w * 0.0012, Math.cos(t * 5.1) * w * 0.0015];

  // Pictures, crossfading, each moving slowly towards its subject.
  let palette = first.palette;
  script.shots.forEach((shot, i) => {
    const span = plan.shots[i];
    const alpha = i === 0 ? fade(t, span.from - 0.35, span.from + 0.25, span.to - 0.4, span.to)
      : fade(t, span.from, span.from + 0.4, i === script.shots.length - 1 ? plan.end[0] : span.to - 0.4, i === script.shots.length - 1 ? plan.end[1] + 0.2 : span.to);
    if (alpha <= 0) return;
    if (alpha > 0.5) palette = shot.palette;
    const p = clamp((t - span.from) / (span.to - span.from), 0, 1);
    const inward = i % 2 === 0;
    const zoom = reduce ? 1.08 : inward ? 1.06 + 0.16 * ease(p) : 1.22 - 0.14 * ease(p);
    const [fx, fy] = shot.focus;
    const drift = reduce ? 0 : (inward ? 1 : -1) * (0.5 - ease(p)) * 0.08;
    coverDraw(ctx, assets.get(shot.file), w, h, zoom, clamp(fx + drift, 0, 1), fy, alpha, weave[0], weave[1]);
  });
  const tone = TONES[palette] || TONES.sepia;
  const ink = INK[palette] || INK.sepia;

  // The title: the year they arrive in, the era, the place.
  const titleAlpha = fade(t, ...plan.title);
  if (titleAlpha > 0) {
    ctx.fillStyle = SKY[first.palette] || SKY.sepia;
    ctx.globalAlpha = Math.min(1, titleAlpha * 1.1);
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = titleAlpha;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = INK[first.palette] || INK.sepia;
    ctx.font = DISPLAY(Math.round(w * 0.2), 600);
    ctx.fillText(script.title.year, w / 2, h * 0.53);
    if (script.title.era) {
      ctx.font = UI(Math.round(w * 0.033), 600);
      ctx.fillStyle = "rgba(255,248,236,0.86)";
      const era = script.title.era.toUpperCase();
      if ("letterSpacing" in ctx) ctx.letterSpacing = `${Math.round(w * 0.004)}px`;
      const fitted = fitText(ctx, era, (s) => UI(s, 600), Math.round(w * 0.032), w * 0.66, 2, Math.round(w * 0.022));
      ctx.font = UI(fitted.size, 600);
      fitted.lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.62 + i * fitted.size * 1.3));
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    }
    if (script.title.place) {
      const fitted = fitText(ctx, script.title.place, (s) => `italic ${DISPLAY(s, 400)}`, Math.round(w * 0.05), w * 0.62, 1, Math.round(w * 0.03));
      ctx.font = `italic ${DISPLAY(fitted.size, 400)}`;
      ctx.fillText(fitted.lines[0], w / 2, h * 0.7);
    }
    ctx.globalAlpha = 1;
  }

  // The silhouette: walks in, waves on hello, stays for their life, and goes at the end.
  const s0 = plan.shots[0];
  const last = plan.shots[plan.shots.length - 1];
  const enter = ease((t - s0.from) / 0.7);
  let figureAlpha = t < s0.from ? 0 : enter;
  if (script.endsInDeath && script.shots.length > 1) figureAlpha *= 1 - ease((t - (last.from + 0.6)) / 1.4);
  figureAlpha *= 1 - ease((t - plan.end[0]) / 0.4);
  const waveIn = fade(t, s0.from + 0.2, s0.from + 0.65, s0.from + 2.1, s0.from + 2.6);
  const figH = h * 0.5;
  const figX = w * 0.3 - (1 - enter) * w * 0.05;
  const feet = h * 0.905;
  const figure = figureAlpha > 0.01;
  if (figure) {
    const swing = reduce ? 0 : Math.sin((t - s0.from) * Math.PI * 3.2);
    const costume = t > last.from && script.deathCostume ? script.deathCostume : script.costume;
    // A pool of light under the figure, so it stands out from any picture.
    const glow = ctx.createRadialGradient(figX, feet - figH * 0.5, figH * 0.05, figX, feet - figH * 0.5, figH * 0.75);
    glow.addColorStop(0, `rgba(255,236,200,${0.22 * figureAlpha})`);
    glow.addColorStop(1, "rgba(255,236,200,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(figX - figH, feet - figH * 1.3, figH * 2, figH * 1.4);
    drawFigure(ctx, costume, figX, feet, figH, { wave: waveIn, swing, alpha: figureAlpha, rim: ink, lean: reduce ? 0 : Math.sin(t * 1.3) * 0.006 });
  }

  // Grain, flicker, scratches, and the dark at the edge of an old lens.
  if (tone.grain > 0) {
    const tiles = grain();
    const frame = reduce ? 0 : Math.floor(t * 12);
    const tile = tiles[frame % tiles.length];
    const pattern = ctx.createPattern(tile, "repeat");
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = tone.grain;
    const off = reduce ? 0 : (frame * 37) % 160;
    ctx.translate(-off, -((frame * 59) % 160));
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w + 320, h + 320);
    ctx.restore();
    if (!reduce && tone.flicker) {
      const flick = (Math.sin(frame * 12.9898) * 43758.5453) % 1;
      ctx.fillStyle = `rgba(0,0,0,${Math.abs(flick) * tone.flicker})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (!reduce && tone.scratch && (frame * 7) % 11 < 2) {
      ctx.strokeStyle = "rgba(255,250,235,0.28)";
      ctx.lineWidth = Math.max(1, w / 900);
      const sx = ((frame * 131) % 97) / 97 * w;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + w * 0.004, h);
      ctx.stroke();
    }
  }
  const vignette = ctx.createRadialGradient(w / 2, h / 2, w * (circle ? 0.28 : 0.35), w / 2, h / 2, w * (circle ? 0.52 : 0.75));
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.6)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  // Words: who is speaking, and the picture's own caption and credit at the top.
  const shotIndex = script.shots.findIndex((_, i) => t >= plan.shots[i].from && t < (i === script.shots.length - 1 ? plan.end[0] : plan.shots[i + 1].from + 0.2));
  if (shotIndex >= 0) {
    const shot = script.shots[shotIndex];
    const span = plan.shots[shotIndex];
    const topBand = ctx.createLinearGradient(0, 0, 0, h * 0.24);
    topBand.addColorStop(0, "rgba(8,6,4,0.62)");
    topBand.addColorStop(1, "rgba(8,6,4,0)");
    ctx.fillStyle = topBand;
    ctx.fillRect(0, 0, w, h * 0.24);
    const capAlpha = fade(t, span.from + 0.2, span.from + 0.6, (shotIndex === script.shots.length - 1 ? plan.end[0] : span.to) - 0.5, shotIndex === script.shots.length - 1 ? plan.end[0] : span.to);
    ctx.globalAlpha = capAlpha;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,248,236,0.92)";
    const cap = fitText(ctx, shot.caption, (s) => UI(s, 500), Math.round(w * 0.026), w * (circle ? 0.56 : 0.8), 2, Math.round(w * 0.018));
    ctx.font = UI(cap.size, 500);
    cap.lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.1 + i * cap.size * 1.25));
    ctx.fillStyle = "rgba(255,248,236,0.66)";
    const credit = fitText(ctx, shot.credit, (s) => UI(s, 400), Math.round(w * 0.02), w * (circle ? 0.5 : 0.8), 1, Math.round(w * 0.015));
    ctx.font = UI(credit.size, 400);
    ctx.fillText(credit.lines[0], w / 2, h * 0.1 + cap.lines.length * cap.size * 1.25 + credit.size * 0.3);
    ctx.globalAlpha = 1;

    // What they say: hello first, then this beat's line.
    const lines = [];
    if (shotIndex === 0) {
      lines.push({ text: script.intro, from: span.from + 0.3, to: span.from + 1.95 });
      if (shot.line) lines.push({ text: shot.line, note: shot.note, from: span.from + 2.0, to: span.to - 0.2 });
    } else if (shot.line) lines.push({ text: shot.line, note: shot.note, from: span.from + 0.35, to: (shotIndex === script.shots.length - 1 ? plan.end[0] : span.to) - 0.1 });
    for (const line of lines) {
      const a = fade(t, line.from, line.from + 0.3, line.to - 0.3, line.to);
      if (a <= 0) continue;
      const left = figure && figureAlpha > 0.3;
      const maxW = left ? w * 0.46 : w * 0.66;
      const x = left ? w * 0.45 : w / 2;
      const fitted = fitText(ctx, line.text, (s) => DISPLAY(s, 520), Math.round(w * 0.054), maxW, 4, Math.round(w * 0.034));
      const lineH = fitted.size * 1.18;
      const blockH = fitted.lines.length * lineH + (line.note ? fitted.size * 0.9 : 0);
      const y0 = h * (left ? 0.6 : 0.7) - blockH / 2;
      // A soft pool of shade behind the words, with no edge to it.
      const cx = left ? x + maxW * 0.45 : x;
      const cy = y0 + blockH / 2;
      const rx = (left ? maxW * 0.75 : maxW * 0.7);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, (blockH + lineH * 1.6) / (2 * rx));
      const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      pool.addColorStop(0, `rgba(8,6,4,${0.62 * a})`);
      pool.addColorStop(0.6, `rgba(8,6,4,${0.42 * a})`);
      pool.addColorStop(1, "rgba(8,6,4,0)");
      ctx.fillStyle = pool;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
      ctx.globalAlpha = a;
      ctx.textAlign = left ? "left" : "center";
      ctx.font = DISPLAY(fitted.size, 520);
      ctx.fillStyle = "#fff8ec";
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = w * 0.01;
      fitted.lines.forEach((text, i) => ctx.fillText(text, x, y0 + (i + 0.8) * lineH));
      if (line.note) {
        ctx.font = UI(Math.round(fitted.size * 0.5), 600);
        ctx.fillStyle = ink;
        ctx.fillText(line.note.toUpperCase(), x, y0 + fitted.lines.length * lineH + fitted.size * 0.6);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  // The last frame: a cut silhouette, the name, and who they are to Elodie.
  const endAlpha = fade(t, ...plan.end);
  if (endAlpha > 0) {
    ctx.globalAlpha = endAlpha;
    ctx.fillStyle = SKY[palette] || SKY.sepia;
    ctx.fillRect(0, 0, w, h);
    drawCameo(ctx, script.costume, w / 2, h * 0.27, h * 0.105, 1, ink);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff8ec";
    const name = fitText(ctx, script.name, (s) => DISPLAY(s, 600), Math.round(w * 0.072), w * 0.72, 2, Math.round(w * 0.045));
    ctx.font = DISPLAY(name.size, 600);
    name.lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.47 + i * name.size * 1.08));
    let y = h * 0.47 + (name.lines.length - 1) * name.size * 1.08 + w * 0.06;
    ctx.font = UI(Math.round(w * 0.036), 500);
    ctx.fillStyle = "rgba(255,248,236,0.86)";
    ctx.fillText(script.years, w / 2, y);
    if (script.kin) {
      y += w * 0.055;
      ctx.font = UI(Math.round(w * 0.034), 600);
      ctx.fillStyle = ink;
      ctx.fillText(script.kin, w / 2, y);
    }
    const honest = fitText(ctx, script.anchor ? `${script.anchor} ${script.honesty}` : script.honesty, (s) => UI(s, 400), Math.round(w * 0.022), w * (circle ? 0.6 : 0.78), 4, Math.round(w * 0.016));
    ctx.font = UI(honest.size, 400);
    ctx.fillStyle = "rgba(255,248,236,0.7)";
    honest.lines.forEach((line, i) => ctx.fillText(line, w / 2, y + w * 0.07 + i * honest.size * 1.35));
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---- Sound -----------------------------------------------------------------------

let audio = null;
function projector() {
  if (audio) return audio;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  const context = new AudioContext();
  const length = context.sampleRate * 2;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    // A soft whirr, with the gate's click at eighteen frames a second.
    const click = (i % Math.round(context.sampleRate / 18)) < 90 ? 0.5 : 0;
    data[i] = (Math.random() * 2 - 1) * (0.12 + click);
  }
  const gain = context.createGain();
  gain.gain.value = 0;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  filter.Q.value = 0.6;
  filter.connect(gain).connect(context.destination);
  let source = null;
  audio = {
    start() {
      if (context.state === "suspended") context.resume();
      if (source) return;
      source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(filter);
      source.start();
      gain.gain.setTargetAtTime(0.05, context.currentTime, 0.2);
    },
    stop() {
      gain.gain.setTargetAtTime(0, context.currentTime, 0.15);
      const old = source;
      source = null;
      if (old) setTimeout(() => old.stop(), 400);
    },
  };
  return audio;
}

function pickVoice(lang, sex) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  if (!voices.length) return null;
  const female = /female|woman|serena|kate|karen|moira|tessa|fiona|susan|hazel|libby|sonia|catherine|samantha|victoria|zira|aria|jenny|natasha|clara/i;
  const male = /\bmale\b|daniel|arthur|oliver|george|ryan|thomas|alex|fred|david|james|guy|liam|william|rishi|gordon/i;
  const want = sex === "F" ? female : male;
  const avoid = sex === "F" ? male : female;
  const score = (voice) => {
    let s = 0;
    if (voice.lang === lang) s += 6;
    else if (voice.lang?.startsWith(lang.slice(0, 2))) s += 2;
    if (lang !== "en-GB" && voice.lang === "en-GB") s += 1;
    if (want.test(voice.name)) s += 4;
    if (avoid.test(voice.name) && !/\bfemale\b/i.test(voice.name) === (sex === "F")) s -= 4;
    if (/google|natural|neural|premium|enhanced/i.test(voice.name)) s += 1;
    return s;
  };
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}

// ---- The player ------------------------------------------------------------------

const SOUND_KEY = "film-sound";
const reduceMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function transcriptHtml(script, esc) {
  const items = script.shots.map((shot, i) => `<li>${i === 0 ? `<q>${esc(script.intro)}</q> ` : ""}${shot.line ? `<q>${esc(shot.line)}</q>` : ""}${shot.note ? ` <span class="badge">${esc(shot.note)}</span>` : ""}
    <span class="fine">Picture: ${shot.commons ? `<a href="${esc(shot.commons)}" rel="noopener noreferrer">${esc(shot.caption)}</a>` : esc(shot.caption)}. ${esc(shot.credit)}</span></li>`).join("");
  return `<ol>${items}${script.kinLine ? `<li><q>${esc(script.kinLine)}</q></li>` : ""}</ol>`;
}

/**
 * Mount a film into `host`. Returns a controller:
 * { el, play(), pause(), restart(), destroy(), ended (Promise per play), isPlaying }.
 * opts: { esc, autoplay, compact, onClose, onEnd, label }
 */
export function mountFilm(host, script, { esc, autoplay = false, compact = false, onClose = null, onEnd = null } = {}) {
  const reduce = reduceMotion();
  const el = document.createElement("figure");
  el.className = `film-screen${compact ? " is-compact" : ""}`;
  el.dataset.state = "loading";
  el.dataset.palette = script.shots[0]?.palette || "";
  const label = `A ten-second film for ${script.name}, made from pictures of ${script.sex === "F" ? "her" : "his"} time`;
  const imagined = script.imagined;
  el.innerHTML = `<div class="film-disc" role="img" aria-label="${esc(label)}">
      <canvas class="film-canvas" aria-hidden="true"></canvas>
      ${imagined?.video ? `<video class="film-video" hidden muted playsinline preload="none"${imagined.poster ? ` poster="${esc(imagined.poster)}"` : ""}></video><span class="film-badge" hidden>Imagined · AI · not a likeness</span>` : ""}
      <svg class="film-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48.5" class="film-ring-track"/><circle cx="50" cy="50" r="48.5" class="film-ring-bar" pathLength="100"/></svg>
      <button type="button" class="film-big" data-act="toggle" aria-label="Play the film"><span aria-hidden="true"></span></button>
    </div>
    <figcaption class="film-bar">
      <span class="film-tools">
        <button type="button" class="film-tool" data-act="toggle">Play</button>
        <button type="button" class="film-tool" data-act="restart">Replay</button>
        <button type="button" class="film-tool" data-act="voice" aria-pressed="false">Voice</button>
        ${imagined?.video ? `<button type="button" class="film-tool" data-act="mode" aria-pressed="false">Imagined clip</button>` : ""}
        <button type="button" class="film-tool" data-act="save">Save video</button>
        ${onClose ? `<button type="button" class="film-tool film-close" data-act="close" aria-label="Close the film">Close</button>` : ""}
      </span>
      <span class="film-honest">${esc(script.honesty)}${script.anchor ? ` ${esc(script.anchor)}` : ""}</span>
      ${compact ? "" : `<details class="film-transcript"><summary>What the film says, and its pictures</summary>${transcriptHtml(script, esc)}</details>`}
      <span class="film-live visually-hidden" aria-live="polite"></span>
    </figcaption>`;
  host.append(el);
  const canvas = el.querySelector(".film-canvas");
  const ctx = canvas.getContext("2d");
  const bar = el.querySelector(".film-ring-bar");
  const live = el.querySelector(".film-live");
  const video = el.querySelector(".film-video");
  const badge = el.querySelector(".film-badge");
  const assets = new Map();
  let t = 0;
  let playing = false;
  let frame = 0;
  let last = 0;
  let alive = true;
  let mode = "archive";
  let spokenUpTo = -1;
  let endResolve = null;
  let ended = new Promise((resolve) => { endResolve = resolve; });
  let size = 0;

  const resize = () => {
    const d = Math.round(el.querySelector(".film-disc").clientWidth || 320);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.min(1080, Math.round(d * ratio));
    if (px === size) return;
    size = px;
    canvas.width = canvas.height = px;
    draw();
  };
  const draw = () => {
    if (!size || !alive) return;
    drawFrame(ctx, size, size, t, script, assets, { reduce });
    bar.style.strokeDashoffset = String(100 - Math.min(100, (t / FILM_SECONDS) * 100));
  };
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  observer?.observe(el.querySelector(".film-disc"));

  // What is said, and when: hello, each beat, and who they are to Elodie.
  const plan = timeline(script.shots.length);
  const cues = [{ at: plan.shots[0].from + 0.3, text: script.introSay }];
  script.shots.forEach((shot, i) => {
    if (shot.say) cues.push({ at: i === 0 ? plan.shots[0].from + 2.0 : plan.shots[i].from + 0.35, text: shot.say });
  });
  if (script.kinSay) cues.push({ at: plan.end[1], text: script.kinSay });
  const voiceOn = () => localStorage.getItem(SOUND_KEY) === "on";
  const speak = (text) => {
    if (!voiceOn() || !window.speechSynthesis || !text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = script.voiceLang;
    const voice = pickVoice(script.voiceLang, script.sex);
    if (voice) utterance.voice = voice;
    utterance.rate = 1.04;
    utterance.pitch = script.sex === "F" ? 1.08 : 0.88;
    window.speechSynthesis.speak(utterance);
  };
  const stopVoice = () => window.speechSynthesis?.cancel?.();

  const setState = (state) => {
    el.dataset.state = state;
    const toggles = el.querySelectorAll('[data-act="toggle"]');
    toggles.forEach((button) => {
      if (button.classList.contains("film-big")) button.setAttribute("aria-label", state === "playing" ? "Pause the film" : "Play the film");
      else button.textContent = state === "playing" ? "Pause" : "Play";
    });
  };
  const loop = (now) => {
    if (!alive || !playing) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    t += dt;
    for (let i = spokenUpTo + 1; i < cues.length; i += 1) {
      if (t >= cues[i].at) {
        spokenUpTo = i;
        speak(cues[i].text);
        live.textContent = cues[i].text;
      }
    }
    if (t >= FILM_SECONDS) {
      t = FILM_SECONDS;
      draw();
      finish();
      return;
    }
    draw();
    frame = requestAnimationFrame(loop);
  };
  const finish = () => {
    playing = false;
    setState("ended");
    if (voiceOn()) audio?.stop();
    endResolve?.();
    onEnd?.();
  };
  const ready = (async () => {
    try {
      await Promise.all([document.fonts?.load?.(DISPLAY(40)), document.fonts?.load?.(UI(20)), document.fonts?.load?.(`italic ${DISPLAY(30, 400)}`)]);
    } catch {
      // Fallback fonts are fine.
    }
    await Promise.all(script.shots.map(async (shot) => {
      assets.set(shot.file, await tonedPicture(shot.file, shot.palette, shot.crop));
    }));
    if (!alive) return;
    resize();
    // A poster: the first picture, with the figure and their hello.
    t = reduce || !autoplay ? plan.shots[0].from + 1.0 : 0;
    draw();
    setState("ready");
  })();

  const play = async () => {
    if (mode === "imagined" && video) return playVideo();
    await ready;
    if (!alive) return;
    if (t >= FILM_SECONDS) {
      t = 0;
      spokenUpTo = -1;
      ended = new Promise((resolve) => { endResolve = resolve; });
    } else if (el.dataset.state === "ready") {
      // From the poster frame, start at the beginning.
      t = 0;
      spokenUpTo = -1;
    }
    playing = true;
    last = 0;
    setState("playing");
    if (voiceOn()) projector()?.start();
    frame = requestAnimationFrame(loop);
  };
  const pause = () => {
    playing = false;
    cancelAnimationFrame(frame);
    stopVoice();
    audio?.stop();
    if (video && !video.hidden) video.pause();
    setState("paused");
  };
  const restart = () => {
    pause();
    t = 0;
    spokenUpTo = -1;
    ended = new Promise((resolve) => { endResolve = resolve; });
    if (video && mode === "imagined") video.currentTime = 0;
    play();
  };
  const playVideo = () => {
    canvas.hidden = true;
    video.hidden = false;
    badge.hidden = false;
    if (!video.src) video.src = script.imagined.video;
    video.onended = () => finish();
    video.ontimeupdate = () => {
      bar.style.strokeDashoffset = String(100 - (video.currentTime / (video.duration || FILM_SECONDS)) * 100);
    };
    setState("playing");
    return video.play().catch(() => setState("paused"));
  };
  const setMode = (next) => {
    pause();
    mode = next;
    const button = el.querySelector('[data-act="mode"]');
    button?.setAttribute("aria-pressed", String(mode === "imagined"));
    if (mode === "archive") {
      if (video) {
        video.hidden = true;
        badge.hidden = true;
      }
      canvas.hidden = false;
      draw();
    }
    play();
  };

  // Saving: the same film drawn again, at full size, into a video file.
  const save = async (button) => {
    if (typeof MediaRecorder !== "function" || !canvas.captureStream) {
      button.textContent = "Saving needs a newer browser";
      return;
    }
    await ready;
    const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    const type = types.find((item) => MediaRecorder.isTypeSupported?.(item)) || "";
    const out = document.createElement("canvas");
    out.width = out.height = 1080;
    const octx = out.getContext("2d");
    const stream = out.captureStream(30);
    const recorder = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 6_000_000 } : undefined);
    const chunks = [];
    recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
    const done = new Promise((resolve) => { recorder.onstop = resolve; });
    button.disabled = true;
    recorder.start(250);
    const began = performance.now();
    await new Promise((resolve) => {
      const step = () => {
        const time = (performance.now() - began) / 1000;
        drawFrame(octx, 1080, 1080, Math.min(FILM_SECONDS, time), script, assets, { reduce: false, circle: false });
        button.textContent = `Saving… ${Math.max(0, Math.ceil(FILM_SECONDS - time))}s`;
        if (time >= FILM_SECONDS + 0.3 || !alive) return resolve();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    recorder.stop();
    await done;
    const blob = new Blob(chunks, { type: recorder.mimeType || type || "video/webm" });
    const ext = /mp4/.test(blob.type) ? "mp4" : "webm";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${script.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "")}-${script.years.replace(/[^0-9]+/g, "-").replace(/^-|-$/g, "")}.${ext}`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    button.disabled = false;
    button.textContent = "Save video";
  };

  el.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const act = button.dataset.act;
    if (act === "toggle") (playing || (video && !video.hidden && !video.paused) ? pause() : play());
    if (act === "restart") restart();
    if (act === "voice") {
      const on = !voiceOn();
      localStorage.setItem(SOUND_KEY, on ? "on" : "off");
      button.setAttribute("aria-pressed", String(on));
      if (!on) {
        stopVoice();
        audio?.stop();
      } else if (playing) projector()?.start();
      if (on && !playing) restart();
    }
    if (act === "mode") setMode(mode === "imagined" ? "archive" : "imagined");
    if (act === "save") save(button);
    if (act === "close") onClose?.();
  });
  el.querySelector('[data-act="voice"]').setAttribute("aria-pressed", String(voiceOn()));
  if (imagined?.video && imagined.default !== false) mode = "imagined";

  if (autoplay && !reduce) ready.then(() => alive && play());
  const control = {
    el,
    ready,
    play,
    pause,
    restart,
    get ended() { return ended; },
    get isPlaying() { return playing; },
    seek(time) {
      t = Math.max(0, Math.min(FILM_SECONDS, time));
      draw();
    },
    destroy() {
      alive = false;
      playing = false;
      cancelAnimationFrame(frame);
      stopVoice();
      audio?.stop();
      observer?.disconnect();
      if (video) {
        video.pause();
        video.removeAttribute("src");
      }
      el.remove();
    },
  };
  el.filmControl = control;
  return control;
}

/** Attach an imagined clip, where data/imagined.json has one for this person. */
export function withImagined(script, imaginedMap) {
  if (!script) return script;
  const entry = imaginedMap?.get?.(script.id);
  if (!entry?.video || !entry.note || !entry.credit) return script;
  return { ...script, imagined: entry };
}

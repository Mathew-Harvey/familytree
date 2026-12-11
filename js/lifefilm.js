// A ten-second film for each person who has died, made in the browser from the
// credited pictures of their time and place and from what their record says.
//
// A silhouette in the dress of their era stands in their world, waves, and says who
// they were in the first person. Every word is built from the file: birth, work,
// marriage, death, and who they are to Elodie, with "probably" and "the file guesses"
// where the record is not sure. The silhouette is imagined and is labelled as such.
// The pictures are of the time and place, never of the person. Nothing is drawn for
// the living. A clip made elsewhere with an AI video tool (see data/imagined.json) can
// play in the same screen, labelled as AI: "imagined" from the record (not a likeness),
// or "photo", made from a family photo of them. Anyone with a clip, living or not, gets
// the same screen; for the living the clip is the whole film (clipScript, mountClip).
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
  // "The Saint John River" runs the length of the province: only the city is Saint John.
  { key: "saint-john", place: /saint john(?! river)/i, picture: /saint john(?! river)/i },
  { key: "fredericton", place: /fredericton/i, picture: /fredericton/i },
  { key: "chipman", place: /chipman/i, picture: /chipman/i },
  { key: "swindon", place: /swindon/i, picture: /swindon/i },
  { key: "shrewsbury", place: /shrewsbury/i, picture: /shrewsbury/i },
  { key: "hay", place: /\bhay\b/i, picture: /\bhay[- ]on[- ]wye\b|\bhay, /i },
  { key: "bristol", place: /bristol/i, picture: /bristol/i },
  { key: "cirencester", place: /cirencester/i, picture: /cirencester/i },
  { key: "swanage", place: /swanage/i, picture: /swanage/i },
  { key: "beaumaris", place: /beaumaris|anglesey/i, picture: /beaumaris|anglesey/i },
  { key: "forden", place: /forden/i, picture: /forden/i },
  // Welshpool is Forden's market town, four miles off: its street may stand for Forden, captioned as Welshpool.
  { key: "welshpool", place: /welshpool|forden/i, picture: /welshpool/i, home: /welshpool/i },
  // Dawlish is the next town up the coast from Teignmouth, three miles off; captioned as Dawlish.
  { key: "dawlish", place: /dawlish|teignmouth/i, picture: /dawlish/i, home: /dawlish/i },
  { key: "stayner", place: /stayner/i, picture: /stayner/i },
  { key: "womenswold", place: /womenswold/i, picture: /womenswold/i },
  { key: "barham", place: /barham/i, picture: /barham/i },
  { key: "auckland", place: /auckland/i, picture: /auckland/i, nz: true },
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
  { key: "kent-country", place: /womenswold|barham|lyminge|tunstall|bekesbourne|woodnesborough|eastry|\bash\b|blean|harbledown|bridge registration/i, picture: /hop|haymakers|threshing|farm on the english coast|farmhouse kitchen|\boast\b/i },
  { key: "kent-coast", place: /whitstable|seasalter|blean registration|margate|dover|herne|faversham/i, picture: /whitstable|oyster|dredg|margate|dover|smuggl|lifeboat|collier|sailor/i },
  { key: "devon", place: /devon|teignmouth|sidmouth|newton abbot|totnes|salcombe|exeter|torquay|east teignmouth|dartmoor/i, picture: /teignmouth|sidmouth|dawlish|totnes|torquay|exeter|newton abbot|dartmoor/i },
  { key: "new-brunswick", place: /chipman|saint john|new brunswick|queens county|fredericton|quispamsis/i, picture: /new brunswick|st lawrence|emigrants/i },
  // Nova Scotia is its own province: a picture of New Brunswick is not where they were born.
  { key: "nova-scotia", place: /nova scotia|halifax/i, picture: /nova scotia|halifax/i },
  { key: "nz", place: NZ, picture: /new zealand|christchurch|lyttelton|dunedin|auckland/i, nz: true },
  { key: "welsh-border", place: /wales|\bhay\b|brecknock|forden|montgomery|shrewsbury|shropshire|anglesey|beaumaris/i, picture: /wales|welsh|hay[- ]on[- ]wye|brecon|shrewsbury|anglesey|beaumaris|snowdon|montgomery|forden/i },
  { key: "west-country", place: /swindon|wiltshire|bristol|gloucester|cirencester|somerset|wincanton|dorset|swanage/i, picture: /swindon|wiltshire|bristol|gloucester|cirencester|somerset|wincanton|dorset|swanage|poole/i },
  { key: "home-counties", place: /london|hertford|waltham|epsom|surrey|greenwich|middlesex/i, picture: /london|hertford|waltham|epsom|surrey|dorking|guildford|greenwich|thames/i },
  // Broad: a county or a country. A picture that names only these fits anyone who lived
  // there, but counts for less than a town or a district, and only in a world shot.
  // The first broad one a picture names is the one it is judged by: Toronto is Ontario's, not all Canada's.
  { key: "kent", place: /\bkent\b/i, picture: /\bkent\b|tenterden|hadlow/i, broad: true },
  { key: "ontario", place: /ontario|windsor|kingston|stayner|simcoe/i, picture: /ontario|toronto/i, broad: true },
  { key: "canada", place: /canada|ontario|windsor|kingston|stayner|vancouver|british columbia/i, picture: /canada|ontario|toronto|vancouver|st lawrence|emigrants/i, broad: true },
  { key: "england", place: /england/i, picture: /\bengland\b|lincoln|poole|dorking|guildford|tenterden|hadlow|\bkent\b/i, broad: true },
];
const BROAD = new Set(REGIONS.filter((entry) => entry.broad).map((entry) => entry.key));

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
// Within an era, dress changed: these refine the era's figure by the year it is dressed for.
// Ordinary working people, not the fashionable: the tricorn went out of everyday wear in the
// 1790s; a working man wore a low felt hat (not a top hat) from the 1830s, a bowler or
// billycock from the 1870s and a cloth cap from the 1890s; women wore the bustle in the
// 1870s and 1880s, full sleeves in the 1890s, mid-calf skirts from 1915 and the cloche
// only in the 1920s. The basis of each is in docs/history-review.md.
const COSTUME_BY_YEAR = [
  { from: 1690, to: 1726, M: { hat: "tricorn" } },
  { from: 1790, to: 1819, M: { hat: "round" } },
  { from: 1820, to: 1836, M: { hat: "round", coat: "jacket", legs: "trousers" } },
  { from: 1775, to: 1794, F: { hat: "mob", skirt: "full", waist: 0.56 } },
  { from: 1825, to: 1836, F: { skirt: "full", waist: 0.58 } },
  { from: 1837, to: 1874, M: { hat: "felt", coat: "jacket" }, F: { skirt: "full" } },
  { from: 1875, to: 1889, F: { hat: "bonnet", skirt: "bustle", waist: 0.56, bun: true } },
  { from: 1877, to: 1882, F: { skirt: "column", waist: 0.56 } },
  { from: 1890, to: 1913, M: { hat: "cap" } },
  { from: 1890, to: 1899, F: { hat: "boater" } },
  { from: 1914, to: 1919, F: { hat: "wide", skirt: "calf", waist: 0.56, bun: true } },
  { from: 1920, to: 1924, F: { skirt: "calf" } },
  { from: 1930, to: 1938, F: { hat: "tilt", skirt: "calf", waist: 0.56 } },
  { from: 1939, to: 1944, F: { hat: "tilt", skirt: "knee", waist: 0.56 } },
  { from: 1960, to: 1964, M: { hat: "" } },
  { from: 1965, to: 1969, F: { skirt: "knee", hair: "set" } },
];
const TRADE_HAT = { mariner: "seacap", fisherman: "seacap", nurse: "nursecap" };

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
  // A neighbouring town's key, lent to a place nearby: its pictures come after the place's own.
  const borrowed = PLACES.filter((entry) => entry.home && exact.includes(entry.key) && !entry.home.test(place)).map((entry) => entry.key);
  return { exact, region, borrowed };
}

// A picture's places are read from its caption once: every film asks about every picture, many times.
const placeCache = new WeakMap();

function picturePlaces(meta) {
  const hit = placeCache.get(meta);
  if (hit) return hit;
  // "Not Devon; the trade she followed at Teignmouth" names where a picture is not.
  const text = pictureText(meta).replace(/\bNot [^.]*(?:\.|$)/g, " ");
  const nz = /new zealand|christchurch|lyttelton|dunedin|auckland/i.test(text);
  const where = {
    exact: new Set(PLACES.filter((entry) => entry.picture.test(text) && (nz ? entry.nz || !entry.notNZ : !entry.nz)).map((entry) => entry.key)),
    region: new Set(REGIONS.filter((entry) => entry.picture.test(text) && (nz ? entry.nz : !entry.nz)).map((entry) => entry.key)),
  };
  if (meta && typeof meta === "object") placeCache.set(meta, where);
  return where;
}

function hash(text) {
  return [...String(text)].reduce((h, char) => (h * 31 + char.charCodeAt(0)) >>> 0, 7);
}

// Some pictures belong to one kind of moment: a wedding to a marriage, a ward to a
// hospital, a churchyard to a burial. Elsewhere they would say something untrue.
// A church or a saint's name; "St" alone is often a street ("High St").
const CHURCH = /church|chapel|cathedral|cosmus|alphege|\bsaint\b|\bst\.? (?:michael|margaret|john|peter|mary|alphege|cosmus|james|nicholas|paul|andrew|george|mildred|dunstan|martin|cuthbert|alban|luke|mark|matthew|thomas)/i;
const THEMES = [
  { test: /wedding|newly wed/i, fits: ["marriage"], otherwise: -3 },
  { test: /hospital|ward|nurse|influenza|pensioner/i, fits: ["death"], unless: /hospital|infirmary/i, otherwise: -4 },
  { test: /undertaker|funeral/i, fits: ["death", "burial"], otherwise: -2.5 },
  // A cemetery says where someone lies: only for a burial, or where the record names one.
  { test: /\bgraves?\b|gravestone|cemetery|churchyard/i, fits: ["burial"], unless: /cemetery|churchyard|\bgrave/i, otherwise: -4 },
  { test: CHURCH, fits: ["marriage", "death", "burial", "birth"], otherwise: -0.5 },
  // A sheet of tradesmen, a caricature, a smuggler, a workshop: scenes of work, not of a birth or a wedding.
  { test: /men of many trades|trades and professions/i, fits: ["work"], otherwise: -3.5 },
  { test: /sailor smoking|smuggler at each stage/i, fits: ["work", "world"], otherwise: -4 },
  { test: /carpenter/i, fits: ["work"], otherwise: -2.5 },
  // A children's ward is no picture for a grown-up's death.
  { test: /children's ward|with two children/i, fits: [], unless: /hospital|infirmary/i, otherwise: -5 },
];

const FACT_BEATS = new Set(["birth", "marriage", "death", "burial", "child", "anchor", "honour"]);

/**
 * The picture for one beat: its place in its time first, then its trade, then its era.
 * A picture of a named place is never used for a beat somewhere else, and a dated
 * picture must be of the beat's own time.
 */
function choosePicture(beat, { pictures, life, era, used, seed, span, personKeys, content }) {
  const own = FACT_BEATS.has(beat.kind) ? beat.keys : beat.near || personKeys;
  const window = FACT_BEATS.has(beat.kind) || !span ? [beat.year - 30, beat.year + 15] : [span.start - 10, span.end + 5];
  const rank = (meta, { strict }) => {
    if (meta.thumb === false) return null;
    const year = pictureYear(meta);
    const where = picturePlaces(meta);
    const inEra = Boolean(era?.images?.includes(meta.file));
    const forLife = Boolean(life?.images?.includes(meta.file));
    const forTrade = Boolean(beat.trades?.some((trade) => trade.images?.includes(meta.file)));
    const exact = own.exact.some((key) => where.exact.has(key));
    const home = own.exact.some((key) => where.exact.has(key) && !own.borrowed?.includes(key));
    // A district outranks a county or country: only a picture that names no district is judged by those.
    const narrow = [...where.region].filter((key) => !BROAD.has(key));
    const nearest = REGIONS.find((entry) => entry.broad && where.region.has(entry.key));
    const judged = narrow.length ? narrow : nearest ? [nearest.key] : [];
    const region = own.region.some((key) => narrow.includes(key));
    const broad = !narrow.length && Boolean(nearest) && own.region.includes(nearest.key);
    // A picture of somewhere else is not used, however good.
    // A picture of their trade may come from elsewhere: it shows the work, captioned as such.
    if (where.exact.size && !exact && !(beat.kind === "work" && forTrade)) return null;
    let modern = false;
    if (year !== null) {
      const timely = year >= window[0] && year <= window[1];
      modern = year >= 1960 && beat.year < year - 40;
      const church = modern && exact && CHURCH.test(pictureText(meta)) && FACT_BEATS.has(beat.kind);
      if (!timely && !church) return null;
      // The world of a year is pictured near that year, not decades from it.
      if (beat.kind === "world" && Math.abs(year - beat.year) > 25) return null;
    } else if (strict && !(inEra || forLife || forTrade)) return null;
    let score = 0;
    if (exact) score += beat.kind === "work" ? 2 : home ? 5 : 3.5;
    else if (region) score += 2.2;
    else if (broad) score += FACT_BEATS.has(beat.kind) ? 0.4 : 1.4;
    else if (narrow.length) score -= 1.5;
    if (forTrade) score += beat.kind === "work" ? 7 : 2;
    if (forLife) score += 2.5;
    if (inEra) score += 2;
    // Near the year counts; for work, a picture of the trade near the year they did it beats a later one.
    if (year !== null) {
      const gap = Math.abs(year - beat.year);
      score += beat.kind === "work" ? Math.max(-2, 2 - gap / 15) : beat.kind === "world" ? Math.max(-1, 1 - gap / 20) : Math.max(0, 1 - gap / 40);
    }
    const text = pictureText(meta);
    for (const theme of THEMES) {
      if (!theme.test.test(text)) continue;
      const placeSays = theme.unless?.test(beat.place || "");
      const tradeSays = forTrade;
      if (!theme.fits.includes(beat.kind) && !placeSays && !tradeSays) score += theme.otherwise;
      else if (theme.fits.includes(beat.kind)) score += 0.8;
    }
    // A region the person never lived in is not their world.
    if (judged.length && !personKeys.region.some((key) => judged.includes(key))) {
      if (!forTrade) return null;
    }
    if (strict && score < 2) return null;
    if (!strict && score < -1) return null;
    return { meta, score: score + (hash(`${seed}${meta.file}`) % 100) / 1000, modern, exact };
  };
  // Among pictures nearly as good as the best, each person gets their own, so siblings' films differ.
  const best = (list) => {
    const sorted = list.filter(Boolean).sort((a, b) => b.score - a.score);
    if (!sorted.length) return null;
    const near = sorted.filter((item) => item.score >= sorted[0].score - 0.9);
    return near[hash(`${seed}|${near.length}`) % near.length];
  };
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
  // Otherwise nothing: the film paints the scene rather than show a picture of another time.
  return again ? { ...again, again: true } : null;
}

// ---- Painted stand-ins --------------------------------------------------------------
// Where the archive has no picture of a place and time, the film paints one: the lie of
// the land, water, the kind of settlement, and the things of the period, at dusk. It is
// captioned as painted. Labels say only what the record's place name already says.
const SCENES = [
  { test: /vancouver|british columbia/i, land: "mountains", water: "sea", town: "city", label: "Vancouver, between the mountains and the sea" },
  { test: /lyttelton/i, land: "hills", water: "sea", town: "town", label: "Lyttelton harbour" },
  { test: /christchurch/i, land: "hills", water: "", town: "town", label: "Christchurch, under the Port Hills" },
  { test: /dunedin/i, land: "hills", water: "sea", town: "town", label: "Dunedin harbour" },
  { test: /new zealand/i, land: "hills", water: "", town: "village", label: "New Zealand" },
  { test: /dover/i, land: "cliffs", water: "sea", town: "town", label: "Dover and its cliffs" },
  { test: /sidmouth|salcombe/i, land: "cliffs", water: "sea", town: "town", label: "Sidmouth and the red cliffs" },
  { test: /whitstable|seasalter|herne|margate|sheerness|faversham/i, land: "low", water: "sea", town: "town", label: "the north Kent coast" },
  { test: /teignmouth|torquay|torbay/i, land: "hills", water: "sea", town: "town", label: "the Devon coast" },
  { test: /swanage/i, land: "hills", water: "sea", town: "town", label: "Swanage bay" },
  { test: /portsmouth|chatham|sandwich/i, land: "low", water: "sea", town: "town", label: "{place} by the water" },
  { test: /beaumaris|anglesey/i, land: "mountains", water: "sea", town: "village", label: "Anglesey, across the water from the mountains" },
  { test: /singapore|katong/i, land: "low", water: "sea", town: "town", palms: true, label: "Singapore by the sea" },
  { test: /saint john|quispamsis|kings county/i, land: "forest", water: "river", town: "village", label: "the Saint John River country, New Brunswick" },
  { test: /nova scotia|halifax/i, land: "forest", water: "sea", town: "village", label: "Nova Scotia" },
  { test: /chipman|queens county|fredericton|new brunswick/i, land: "forest", water: "river", town: "village", label: "the woods and rivers of New Brunswick" },
  { test: /stayner|simcoe/i, land: "flat", water: "", town: "village", label: "farm country in Simcoe County, Ontario" },
  { test: /windsor,? ontario/i, land: "flat", water: "river", town: "town", label: "Windsor, Ontario, on the Detroit River" },
  { test: /kingston/i, land: "flat", water: "sea", town: "town", label: "Kingston, on Lake Ontario" },
  { test: /ontario/i, land: "forest", water: "", town: "village", label: "Ontario" },
  { test: /canada/i, land: "forest", water: "", town: "village", label: "Canada" },
  { test: /\bhay\b|brecknock|forden|montgomery|shrewsbury|shropshire/i, land: "hills", water: "river", town: "village", label: "the hills of the Welsh border" },
  { test: /wales/i, land: "hills", water: "", town: "village", label: "the hills of Wales" },
  { test: /totnes|newton abbot|exeter|dartmoor|devon/i, land: "hills", water: "river", town: "village", label: "the Devon hills" },
  { test: /canterbury|bristol|swindon|london|cirencester|epsom|greenwich|edinburgh/i, land: "low", water: "", town: "city", label: "{place}" },
  { test: /kent|womenswold|barham|lyminge|tunstall|bekesbourne|woodnesborough|eastry|\bash\b|blean|harbledown|bridge/i, land: "low", water: "", town: "village", oast: true, label: "the Kent countryside" },
  { test: /england|wiltshire|gloucester|dorset|somerset/i, land: "low", water: "", town: "village", label: "the English countryside" },
];

function periodOf(year) {
  if (!year || year < 1840) return "old";
  if (year < 1900) return "victorian";
  if (year < 1950) return "between";
  return "modern";
}

/** A painted scene for a place and year: its file key (read by the painter) and its label. */
export function sceneFor(place, year, seed, kind = "world") {
  const text = String(place || "");
  const entry = SCENES.find((item) => item.test.test(text)) || { land: "low", water: "", town: "village", label: "" };
  const town = cleanPlace(text).replace(/^the /, "").split(",")[0].replace(/ district$/, "").trim();
  const label = text ? (entry.label || town || "").replace("{place}", town || "the town") : "";
  const seedValue = hash(`${seed}${text}`) % 100000;
  // The light follows the moment: morning for a birth, dusk or night for a death, the day between.
  const mood = kind === "birth" ? "morning"
    : kind === "death" || kind === "burial" ? (seedValue % 2 ? "dusk" : "night")
      : ["day", "dusk", "overcast"][seedValue % 3];
  const spec = [entry.land, entry.water || "-", entry.town, entry.oast ? "oast" : entry.palms ? "palms" : "-", periodOf(year), seedValue, mood];
  return { file: `painted:${spec.join(":")}`, label };
}

function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paint the scene a `painted:` key describes, at dusk, onto a new canvas. */
function paintScene(key) {
  const [, land, water, town, extra, period, seedText, mood = "dusk"] = key.split(":");
  const LIGHT = {
    morning: { sky: ["#3c5a86", "#8fa6c4", "#f1c9a0", "#fbe6c2"], sun: [0.25, 0.12], glow: "255,240,210", sea: ["#f3dcc0", "#9aa6bb", "#4e5f78"], ground: ["#68664c", "#3e3c2a"], lit: 0.15, cloud: "255,225,200" },
    day: { sky: ["#4d7bb0", "#8db2d6", "#cfdbe0", "#e8e6d6"], sun: [0.3, 0.3], glow: "255,250,230", sea: ["#d8dfe0", "#8aa3b8", "#3f5870"], ground: ["#6d7050", "#40422c"], lit: 0, cloud: "255,255,255" },
    overcast: { sky: ["#6f7680", "#959ba2", "#b8b8b0", "#cfcbbd"], sun: [0.4, 0.2], glow: "235,232,220", sea: ["#c4c3b8", "#868c92", "#47505a"], ground: ["#5e604a", "#37382a"], lit: 0.1, cloud: "120,125,132" },
    dusk: { sky: ["#1c2440", "#58597a", "#d99a70", "#f5cf96"], sun: [0.06, 0.05], glow: "255,236,190", sea: ["#e9c29a", "#8a8095", "#3d4459"], ground: ["#5c5a46", "#3b3828"], lit: 0.45, cloud: "255,200,160" },
    night: { sky: ["#05081a", "#111a36", "#2a3456", "#3c4664"], sun: [0.32, 0.1], glow: "220,230,255", sea: ["#59647e", "#2c3450", "#141a2c"], ground: ["#23251e", "#141510"], lit: 0.8, cloud: "120,130,170", moon: true },
  }[mood] || null;
  const rand = rng(Number(seedText) || 7);
  const W = 1000;
  const H = 1000;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const horizon = H * (land === "mountains" ? 0.6 : 0.58);
  const shore = water === "sea" ? H * 0.76 : horizon;
  const light = LIGHT;
  // Far land takes the colour of the air: bluer by day, nearly black at night.
  const air = { day: ["#8fa2b8", 0.25], morning: ["#c8b0b8", 0.15], overcast: ["#9a9ea4", 0.3], night: ["#0a0f22", 0.62] }[mood];
  const tint = (hex) => {
    if (!air) return hex;
    const a = parseInt(hex.slice(1), 16);
    const b = parseInt(air[0].slice(1), 16);
    const mix = (shift) => Math.round(((a >> shift) & 255) * (1 - air[1]) + ((b >> shift) & 255) * air[1]);
    return `rgb(${mix(16)},${mix(8)},${mix(0)})`;
  };
  const sunX = W * (0.6 + rand() * 0.2);
  const sunY = horizon - H * (light.sun[0] + rand() * light.sun[1]);

  // Sky by the light of the moment, a sun or a moon, long clouds.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, light.sky[0]);
  sky.addColorStop(0.45, light.sky[1]);
  sky.addColorStop(0.8, light.sky[2]);
  sky.addColorStop(1, light.sky[3]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 2);
  if (light.moon) {
    for (let i = 0; i < 140; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.6})`;
      ctx.fillRect(rand() * W, rand() * horizon * 0.85, 1.5 + rand() * 1.2, 1.5 + rand() * 1.2);
    }
  }
  if (mood !== "overcast") {
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, W * (light.moon ? 0.25 : 0.42));
    sunGlow.addColorStop(0, `rgba(${light.glow},0.95)`);
    sunGlow.addColorStop(0.08, `rgba(${light.glow},0.6)`);
    sunGlow.addColorStop(0.4, `rgba(${light.glow},0.14)`);
    sunGlow.addColorStop(1, `rgba(${light.glow},0)`);
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, W, horizon);
    ctx.fillStyle = light.moon ? "#f2f0e6" : "#fff4d8";
    ctx.beginPath();
    ctx.arc(sunX, sunY, W * (light.moon ? 0.022 : 0.028), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < (mood === "overcast" ? 14 : 7); i += 1) {
    const cx = rand() * W;
    const cy = H * (0.08 + rand() * 0.34);
    const rx = W * (0.12 + rand() * 0.22);
    const ry = H * (0.012 + rand() * 0.018);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    const lit = mood === "dusk" ? (cy > H * 0.25 ? "255,200,160" : "190,170,190") : light.cloud;
    cloud.addColorStop(0, `rgba(${lit},${mood === "overcast" ? 0.6 : 0.42})`);
    cloud.addColorStop(1, `rgba(${lit},0)`);
    ctx.fillStyle = cloud;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }

  // A ridge line from summed waves.
  const ridge = (base, amp, freq, phase, jag = 0) => {
    const points = [];
    for (let x = -10; x <= W + 10; x += 8) {
      const u = x / W;
      let y = Math.sin(u * freq + phase) * 0.55 + Math.sin(u * freq * 2.3 + phase * 1.7) * 0.3 + Math.sin(u * freq * 5.1 + phase * 0.6) * 0.15;
      if (jag) y += (rand() - 0.5) * jag;
      points.push([x, base - amp * (0.5 + y * 0.5)]);
    }
    return points;
  };
  const fillRidge = (points, bottom, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(points[0][0], bottom);
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.lineTo(points[points.length - 1][0], bottom);
    ctx.closePath();
    ctx.fill();
  };

  // Far land.
  if (land === "mountains") {
    const far = [];
    let y = horizon - H * 0.12;
    for (let x = -20; x <= W + 20; x += 18) {
      y += (rand() - 0.5) * H * 0.05;
      y = Math.max(horizon - H * 0.3, Math.min(horizon - H * 0.06, y));
      far.push([x, y]);
    }
    fillRidge(far, horizon + 2, tint("#6d6f8c"));
    ctx.strokeStyle = "rgba(255,240,230,0.55)";
    ctx.lineWidth = 3;
    for (let i = 1; i < far.length - 1; i += 1) {
      if (far[i][1] < far[i - 1][1] && far[i][1] < far[i + 1][1] && far[i][1] < horizon - H * 0.16) {
        ctx.beginPath();
        ctx.moveTo(far[i][0] - 14, far[i][1] + 12);
        ctx.lineTo(far[i][0], far[i][1] + 1);
        ctx.lineTo(far[i][0] + 12, far[i][1] + 10);
        ctx.stroke();
      }
    }
    fillRidge(ridge(horizon, H * 0.08, 9, rand() * 6), horizon + 2, tint("#4a4c66"));
  } else if (land === "hills" || land === "cliffs") {
    fillRidge(ridge(horizon, H * 0.1, 5, rand() * 6), horizon + 2, tint("#7a7890"));
    fillRidge(ridge(horizon + 2, H * 0.055, 7, rand() * 6), horizon + 2, tint("#5a5d66"));
  } else if (land === "forest") {
    fillRidge(ridge(horizon, H * 0.04, 4, rand() * 6), horizon + 2, tint("#6a6c80"));
  } else {
    fillRidge(ridge(horizon, H * 0.018, 6, rand() * 6), horizon + 2, tint("#77768a"));
  }

  // Water and land below the horizon.
  const groundTop = water === "sea" ? shore : horizon;
  if (water === "sea") {
    const sea = ctx.createLinearGradient(0, horizon, 0, shore);
    sea.addColorStop(0, light.sea[0]);
    sea.addColorStop(0.35, light.sea[1]);
    sea.addColorStop(1, light.sea[2]);
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, W, shore - horizon + 2);
    ctx.strokeStyle = `rgba(${light.glow},${mood === "overcast" ? 0.25 : 0.7})`;
    for (let i = 0; i < 70; i += 1) {
      const d = rand();
      const y = horizon + (shore - horizon) * d * d;
      const len = W * (0.01 + d * 0.05) * (0.5 + rand());
      const x = sunX + (rand() - 0.5) * W * (0.04 + d * 0.22);
      ctx.globalAlpha = 0.25 + (1 - d) * 0.5;
      ctx.lineWidth = 1 + d * 2;
      ctx.beginPath();
      ctx.moveTo(x - len / 2, y);
      ctx.lineTo(x + len / 2, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (land === "cliffs") {
      // Cliffs on the left, catching the last light.
      ctx.fillStyle = "#b9a58e";
      ctx.beginPath();
      ctx.moveTo(0, horizon - H * 0.09);
      ctx.lineTo(W * 0.24, horizon - H * 0.07);
      ctx.lineTo(W * 0.3, horizon + H * 0.04);
      ctx.lineTo(W * 0.34, shore);
      ctx.lineTo(0, shore);
      ctx.fill();
      ctx.fillStyle = "#4b4a3c";
      ctx.fillRect(0, horizon - H * 0.1, W * 0.25, H * 0.016);
    }
    // A boat of the period.
    const bx = W * (0.62 + rand() * 0.22);
    const by = horizon + (shore - horizon) * 0.3;
    const s = H * 0.05;
    ctx.fillStyle = "#2a2630";
    ctx.beginPath();
    ctx.moveTo(bx - s * 0.7, by);
    ctx.lineTo(bx + s * 0.7, by);
    ctx.lineTo(bx + s * 0.5, by + s * 0.16);
    ctx.lineTo(bx - s * 0.55, by + s * 0.16);
    ctx.fill();
    if (period === "between") {
      ctx.fillRect(bx - s * 0.35, by - s * 0.22, s * 0.6, s * 0.22);
      ctx.fillRect(bx - s * 0.05, by - s * 0.5, s * 0.14, s * 0.3);
      ctx.fillStyle = "rgba(90,80,90,0.35)";
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.arc(bx + s * (0.05 - i * 0.22), by - s * (0.6 + i * 0.08), s * (0.08 + i * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillRect(bx - s * 0.02, by - s * 1.3, s * 0.04, s * 1.3);
      ctx.beginPath();
      if (period === "modern") {
        ctx.moveTo(bx + s * 0.03, by - s * 1.25);
        ctx.lineTo(bx + s * 0.55, by - s * 0.08);
        ctx.lineTo(bx + s * 0.03, by - s * 0.08);
      } else {
        ctx.moveTo(bx - s * 0.03, by - s * 1.2);
        ctx.lineTo(bx - s * 0.6, by - s * 0.75);
        ctx.lineTo(bx - s * 0.62, by - s * 0.1);
        ctx.lineTo(bx - s * 0.03, by - s * 0.1);
        ctx.moveTo(bx + s * 0.03, by - s * 1.1);
        ctx.lineTo(bx + s * 0.45, by - s * 0.1);
        ctx.lineTo(bx + s * 0.03, by - s * 0.1);
      }
      ctx.fill();
    }
  }
  const ground = ctx.createLinearGradient(0, groundTop, 0, H);
  ground.addColorStop(0, light.ground[0]);
  ground.addColorStop(0.35, light.ground[1]);
  ground.addColorStop(1, "#16140e");
  ctx.fillStyle = ground;
  ctx.fillRect(0, groundTop, W, H - groundTop);
  if (water !== "sea") {
    // Fields running to the horizon.
    ctx.strokeStyle = "rgba(30,28,18,0.55)";
    for (let i = 0; i < 7; i += 1) {
      const y = horizon + (H - horizon) * Math.pow((i + 1) / 8, 1.8);
      ctx.lineWidth = 1 + i * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, y + (rand() - 0.5) * 10);
      ctx.bezierCurveTo(W * 0.3, y + (rand() - 0.5) * 20, W * 0.7, y + (rand() - 0.5) * 20, W, y + (rand() - 0.5) * 10);
      ctx.stroke();
    }
  }
  if (water === "river") {
    // A river winding in from the distance, holding the sky.
    const river = ctx.createLinearGradient(0, horizon, 0, H);
    river.addColorStop(0, light.sea[0]);
    river.addColorStop(1, light.sea[2]);
    ctx.fillStyle = river;
    const x0 = W * (0.55 + rand() * 0.15);
    ctx.beginPath();
    ctx.moveTo(x0 - 4, horizon + 1);
    ctx.bezierCurveTo(x0 - W * 0.2, horizon + H * 0.1, x0 + W * 0.25, horizon + H * 0.2, W * 0.45, H);
    ctx.lineTo(W * 0.95, H);
    ctx.bezierCurveTo(x0 + W * 0.4, horizon + H * 0.2, x0 - W * 0.1, horizon + H * 0.1, x0 + 6, horizon + 1);
    ctx.fill();
  }

  // Trees along the horizon: spruce in the north woods, rounded crowns elsewhere.
  const treeLine = (count, y0, size, colour, spruce) => {
    ctx.fillStyle = colour;
    for (let i = 0; i < count; i += 1) {
      const x = rand() * W;
      const h = size * (0.6 + rand() * 0.8);
      ctx.beginPath();
      if (spruce) {
        ctx.moveTo(x, y0 - h);
        ctx.lineTo(x + h * 0.22, y0);
        ctx.lineTo(x - h * 0.22, y0);
      } else {
        ctx.ellipse(x, y0 - h * 0.45, h * 0.42, h * 0.45, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  };
  if (land === "forest") {
    treeLine(90, horizon + 3, H * 0.07, "#3c3f44", true);
    treeLine(50, horizon + H * 0.03, H * 0.1, "#2b2d2c", true);
  } else if (water !== "sea") {
    treeLine(26, horizon + 3, H * 0.035, "#4b4a4a", false);
  }

  // The settlement on the skyline, with lit windows.
  const settle = { village: [7, 0.035], town: [16, 0.05], city: [26, 0.07] }[town] || [7, 0.035];
  const left = water === "sea" ? 0 : W * 0.04;
  const right = water === "sea" ? W * 0.55 : W * 0.96;
  const base = water === "sea" ? shore - H * 0.005 : horizon + H * 0.012;
  const smoke = [];
  const buildings = [];
  for (let i = 0; i < settle[0]; i += 1) buildings.push(left + (right - left) * ((i + rand() * 0.6) / settle[0]));
  const spireAt = buildings[Math.floor(buildings.length * (0.3 + rand() * 0.4))];
  for (const x of buildings) {
    const tall = period === "modern" && town === "city" && rand() < 0.35;
    const bw = W * (0.025 + rand() * 0.03);
    const bh = H * settle[1] * (tall ? 2.6 + rand() * 1.4 : 0.6 + rand() * 0.6);
    ctx.fillStyle = "#26211d";
    ctx.fillRect(x, base - bh, bw, bh);
    if (period !== "modern" || rand() < 0.5) {
      ctx.beginPath();
      ctx.moveTo(x - bw * 0.08, base - bh);
      ctx.lineTo(x + bw / 2, base - bh - bw * 0.45);
      ctx.lineTo(x + bw * 1.08, base - bh);
      ctx.fill();
      if (period !== "modern") {
        ctx.fillRect(x + bw * 0.7, base - bh - bw * 0.45, bw * 0.12, bw * 0.3);
        if (period !== "old" && rand() < 0.5) smoke.push([x + bw * 0.76, base - bh - bw * 0.5]);
      }
    }
    ctx.fillStyle = "#ffcf85";
    for (let k = 0; k < 3; k += 1) {
      if (rand() < light.lit) ctx.fillRect(x + bw * (0.18 + rand() * 0.6), base - bh * (0.25 + rand() * 0.55), Math.max(2, bw * 0.12), Math.max(2, bh * 0.08));
    }
  }
  if (spireAt != null) {
    // A church: a stone tower and spire in Britain, a timber spire in Canada, a cathedral in a city.
    const sw = W * (town === "city" ? 0.04 : 0.026);
    const sh = H * (town === "city" ? 0.11 : 0.07);
    ctx.fillStyle = "#211c19";
    ctx.fillRect(spireAt, base - sh, sw, sh);
    ctx.beginPath();
    ctx.moveTo(spireAt - sw * 0.05, base - sh);
    ctx.lineTo(spireAt + sw / 2, base - sh - sh * 0.9);
    ctx.lineTo(spireAt + sw * 1.05, base - sh);
    ctx.fill();
  }
  if (extra === "oast") {
    // An oast house: the round kiln and white cowl of the Kent hop farms.
    const ox = W * (0.66 + rand() * 0.2);
    const ow = W * 0.04;
    const oh = H * 0.05;
    ctx.fillStyle = "#2a221d";
    ctx.fillRect(ox, base - oh, ow, oh);
    ctx.fillRect(ox + ow, base - oh * 0.7, ow * 1.6, oh * 0.7);
    ctx.beginPath();
    ctx.moveTo(ox - ow * 0.05, base - oh);
    ctx.lineTo(ox + ow / 2, base - oh - ow * 1.3);
    ctx.lineTo(ox + ow * 1.05, base - oh);
    ctx.fill();
    ctx.fillStyle = "#e9dfcf";
    ctx.beginPath();
    ctx.moveTo(ox + ow * 0.32, base - oh - ow * 1.18);
    ctx.lineTo(ox + ow * 0.5, base - oh - ow * 1.5);
    ctx.lineTo(ox + ow * 0.74, base - oh - ow * 1.2);
    ctx.fill();
  }
  if (extra === "palms") {
    ctx.strokeStyle = "#221d1a";
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i += 1) {
      const px = W * (0.6 + i * 0.09);
      const top = shore - H * (0.12 + rand() * 0.06);
      ctx.beginPath();
      ctx.moveTo(px, shore + 4);
      ctx.quadraticCurveTo(px + 10, (shore + top) / 2, px + 6, top);
      ctx.stroke();
      for (let f = 0; f < 6; f += 1) {
        const a = -Math.PI / 2 + (f - 2.5) * 0.55;
        ctx.beginPath();
        ctx.moveTo(px + 6, top);
        ctx.quadraticCurveTo(px + 6 + Math.cos(a) * 30, top + Math.sin(a) * 18, px + 6 + Math.cos(a) * 46, top + 16);
        ctx.stroke();
      }
    }
  }
  for (const [x, y] of smoke) {
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = `rgba(120,110,120,${0.22 - i * 0.035})`;
      ctx.beginPath();
      ctx.arc(x + i * 7, y - i * 9, 4 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Poles and wires once the telegraph and the grid arrive.
  if (period === "between" || period === "modern") {
    ctx.strokeStyle = "#1b1813";
    ctx.fillStyle = "#1b1813";
    const poles = [];
    for (let i = 0; i < 5; i += 1) {
      const d = i / 4;
      const x = W * (0.98 - d * 0.42);
      const y = H * (0.98 - d * 0.3);
      const h = H * (0.36 - d * 0.27);
      poles.push([x, y - h, h]);
      ctx.lineWidth = Math.max(1.5, 7 - d * 5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - h);
      ctx.stroke();
      ctx.fillRect(x - h * 0.12, y - h * 0.97, h * 0.24, Math.max(1.5, h * 0.018));
    }
    ctx.lineWidth = 1.2;
    for (const off of [-0.1, 0.1]) {
      ctx.beginPath();
      for (let i = 0; i < poles.length - 1; i += 1) {
        const [x1, y1, h1] = poles[i];
        const [x2, y2, h2] = poles[i + 1];
        const ax = x1 + off * h1;
        const ay = y1 + h1 * 0.03;
        const bx = x2 + off * h2;
        const by = y2 + h2 * 0.03;
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 12, bx, by);
      }
      ctx.stroke();
    }
  }

  // Grass in the foreground, darkest at the bottom.
  ctx.strokeStyle = "rgba(14,12,8,0.75)";
  for (let i = 0; i < 260; i += 1) {
    const x = rand() * W;
    const y = H * (0.86 + rand() * 0.16);
    const len = H * (0.015 + rand() * 0.035);
    ctx.lineWidth = 1 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 10, y - len * 0.6, x + (rand() - 0.5) * 16, y - len);
    ctx.stroke();
  }
  return canvas;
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

// World events from data/eras.json, and where in the world each one matters.
const EVENT_PLACES = [
  { test: /whitstable|canterbury|kent|faversham|crab and winkle|oyster/i, place: /kent|whitstable|canterbury|seasalter|blean|herne|faversham|margate|dover|womenswold|barham|lyminge|ash\b|eastry|bridge|harbledown/i },
  { test: /canada|new brunswick|chipman|halifax/i, place: /canada|ontario|new brunswick|nova scotia|british columbia|vancouver/i },
  { test: /christchurch|new zealand/i, place: /new zealand|christchurch|lyttelton|dunedin/i },
  { test: /singapore|malayan/i, place: /singapore|malaya|katong/i },
  { test: /britain|national service|coronation|general strike|reform act|civil registration|census|education act|queen victoria|dreadnought|great exhibition|grapple|north sea flood|swing riots|jacobite|george ii|glorious revolution|james ii|great storm|act of union|american war|french wars|seven years/i, place: /england|wales|scotland|kent|devon|dorset|wiltshire|gloucester|london|bristol|swindon|shrewsbury|brecknock|montgomery|anglesey/i },
];
const THE_EVENT = /^(First|Second|Great|Glorious|Jacobite|American|French|Seven|Moon|Coronation|General|Malayan|North|Salk|Halifax|Canterbury|Reform|Swing|Oyster|Education|Confederation|Act|Christchurch|Census|Last)\b/;

function worldEvent(content, year, { lo, hi, where, used }) {
  const events = [];
  for (const era of content.eras || []) {
    for (const text of era.worldEvents || []) {
      const decade = text.match(/\b(1[6-9]\d|20[0-2])0s\b/);
      const found = text.match(/\b(1[6-9]\d{2}|20[0-2]\d)\b/);
      const at = found ? Number(found[1]) : decade ? Number(`${decade[1]}5`) : null;
      if (!at || at < lo || at > hi || used.has(text)) continue;
      const scope = EVENT_PLACES.find((item) => item.test.test(text));
      if (scope && !scope.place.test(where)) continue;
      events.push({ text, year: at });
    }
  }
  // Paperwork (a census, registration) only when nothing livelier falls near.
  const dull = (item) => (/census|civil registration/i.test(item.text) ? 14 : 0);
  events.sort((a, b) => Math.abs(a.year - year) + dull(a) - (Math.abs(b.year - year) + dull(b)));
  const event = events.find((item) => Math.abs(item.year - year) <= 25);
  if (!event) return null;
  let phrase = event.text.replace(/^Census, (\d{4})$/, "the $1 census");
  if (phrase !== event.text) return { ...event, phrase };
  if (/Act\b/.test(phrase) && !/^Act\b/.test(phrase) && !/^(Britain)/.test(phrase)) phrase = `the ${phrase}`;
  else if (THE_EVENT.test(phrase)) phrase = `the ${phrase === phrase.toUpperCase() ? phrase : phrase.replace(/^Last\b/, "last")}`;
  else if (/^(Influenza|Civil|A)\b/.test(phrase)) phrase = lowerFirst(phrase);
  return { ...event, phrase };
}

// Era titles that suit anyone of the time; the rest are written from the Kent family's side.
const GENERIC_ERAS = new Set(["now", "late-century", "postwar", "wars"]);
const KENT = /kent|whitstable|seasalter|blean|canterbury|harbledown|womenswold|barham|\bash\b|eastry|bridge|herne|faversham|lyminge|tunstall|bekesbourne|woodnesborough|margate|dover/i;
function eraFits(era, where) {
  return GENERIC_ERAS.has(era.id) || KENT.test(where || "");
}

/** "I was born …" as said about someone, for a child who died young. */
function thirdPerson(line, givenName, sex) {
  if (!line) return line;
  const she = sex === "F" ? "she" : sex === "M" ? "he" : "they";
  const her = sex === "F" ? "her" : sex === "M" ? "his" : "their";
  const cap = (word) => word[0].toUpperCase() + word.slice(1);
  let text = line
    .replace(/\bI'm\b/g, `${she} is`)
    .replace(/\bI was\b/g, `${she} ${she === "they" ? "were" : "was"}`)
    .replace(/\bI\b/g, she)
    .replace(/\bMy\b/g, cap(her))
    .replace(/\bmy\b/g, her)
    .replace(/\bme\b/g, sex === "F" ? "her" : sex === "M" ? "him" : "them");
  if (givenName) text = text.replace(new RegExp(`\\b${she}\\b`), givenName);
  return text[0].toUpperCase() + text.slice(1);
}

function decadeWords(year) {
  if (!year) return "a time the file does not date";
  return year >= 2020 ? "the 2020s" : `the ${Math.floor(year / 10) * 10}s`;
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
    const named = String(work.value).match(/\b(1[5-9]\d{2}|20[0-2]\d)\b/);
    const year = work.date?.year || (named ? Number(named[1]) : null) || (span ? Math.round(span.start + Math.min(35, (span.end - span.start) / 2)) : birth?.date?.year ? birth.date.year + 30 : null);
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
  let againCount = 0;
  const lifeFrom = span?.start ?? firstYear;
  const lifeTo = Math.min(span?.end ?? lastYear + 30, end?.year ?? 9999, 2026);
  // The world shots fall inside their life: between the beats, or spread across their years.
  const worldYear = (i, count) => {
    if (beats.length === 2) return Math.round((firstYear + lastYear) / 2);
    const lo = end && beats.length === 1 ? (span?.start ?? end.year - 50) : Math.max(firstYear, lifeFrom);
    const hi = end && beats.length === 1 ? end.year : Math.max(lo, Math.min(lifeTo, lo + 45));
    return Math.round(lo + ((hi - lo) * i) / (count + 1));
  };
  const anyPlace = beats.find((beat) => beat.place)?.place || "";
  // Where they were around a given year: the place of the nearest fact in time that names one.
  const placeNear = (year) => beats.filter((beat) => beat.place).sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))[0]?.place || "";
  const personKeys = { exact: [], region: [] };
  for (const beat of beats) {
    const keys = placeKeys(beat.place);
    personKeys.exact.push(...keys.exact);
    personKeys.region.push(...keys.region);
  }
  // Where the record runs out, the world of their own years, before the end of their life.
  const plan = [...beats];
  while (plan.length < 3) {
    const world = { kind: "world", year: 0, place: anyPlace, line: "", note: "" };
    if (end && plan[plan.length - 1] === end) plan.splice(plan.length - 1, 0, world);
    else plan.push(world);
  }
  let worldIndex = 0;
  const worldCount = plan.filter((beat) => beat.kind === "world").length;
  for (const beat of plan) {
    if (beat.kind !== "world") continue;
    worldIndex += 1;
    beat.year = worldYear(worldIndex, worldCount);
    if (end && beat.year > end.year) beat.year = end.year;
  }
  // What the world shots say: a dated event of their lifetime and their part of the world,
  // or the era's own name, never the same line twice.
  const saidEras = new Set();
  const usedEvents = new Set();
  const lifeLo = span?.start ?? (end ? end.year - 60 : firstYear - 10);
  const lifeHi = end?.year ?? Math.min(lifeTo, lifeLo + 80);
  const where = beats.map((beat) => beat.place || "").join(" | ");
  for (const beat of plan) {
    if (beat.kind !== "world") continue;
    const event = worldEvent(content, beat.year, { lo: birth ? lifeLo + 5 : Math.max(lifeLo + 5, firstYear), hi: lifeHi, where, used: usedEvents });
    const era = eraForYear(content, beat.year);
    if (event) {
      usedEvents.add(event.text);
      beat.year = event.year;
      beat.line = `My world: ${event.phrase}.`;
    } else if (era && !saidEras.has(era.id) && eraFits(era, where)) {
      saidEras.add(era.id);
      beat.line = `My world: ${lowerFirst(era.title)}.`;
    } else {
      beat.line = `My world: ${decadeWords(beat.year)}.`;
    }
  }
  // In the order they happened; the birth (or the first thing known) still comes first.
  const firstBeat = plan[0];
  plan.sort((a, b) => (a === firstBeat ? -1 : b === firstBeat ? 1 : a.year - b.year));
  // The facts choose their pictures first, so a world shot never takes the picture of the
  // place a birth or marriage happened; the film still plays in the order they happened.
  const order = [0, 1, 2].sort((a, b) => Number(!FACT_BEATS.has(plan[a].kind)) - Number(!FACT_BEATS.has(plan[b].kind)) || a - b);
  let decided = 0;
  for (const i of order) {
    const beat = plan[i];
    decided += 1;
    beat.keys = placeKeys(beat.kind === "world" ? anyPlace : beat.place);
    // A world or work shot is pictured where they were nearest that year, as far as the file shows.
    if (!FACT_BEATS.has(beat.kind)) {
      const near = beat.kind === "world" || !beat.place ? placeNear(beat.year) : beat.place;
      beat.near = near ? placeKeys(near) : null;
    }
    const era = eraForYear(content, beat.year) || eraForYear(content, firstYear);
    let picked = choosePicture(beat, { pictures, life, era, used, seed: `${person.id}${i}`, span, personKeys, content });
    // A picture is shown twice in one film only for a fact in its own named place, once.
    if (picked?.again && (againCount >= 1 || decided < 3 || !picked.exact || !FACT_BEATS.has(beat.kind))) picked = null;
    if (!picked) {
      // No picture of this place and time: a painted stand-in, labelled as one.
      const scene = sceneFor(beat.kind === "world" ? placeNear(beat.year) : beat.place, beat.year, `${person.id}${i}`, beat.kind);
      shots[i] = {
        kind: beat.kind,
        year: beat.year,
        file: scene.file,
        painted: true,
        focus: [0.5, 0.55],
        crop: "",
        palette: era?.palette || "sepia",
        era: era ? { id: era.id, title: era.title, years: era.years } : null,
        line: beat.line,
        say: spoken(beat.line),
        note: beat.note,
        caption: scene.label ? `Painted for this film: ${scene.label}, ${decadeWords(beat.year)}` : `Painted for this film: ${decadeWords(beat.year)}, somewhere the file does not name`,
        credit: "A stand-in. No photograph of this place and time is in the archive yet.",
        commons: "",
        license: "",
      };
      continue;
    }
    if (picked.again) againCount += 1;
    used.add(picked.meta.file);
    const pictureYearValue = pictureYear(picked.meta);
    let caption = String(picked.meta.caption || picked.meta.title || "").replace(/\.$/, "");
    if (picked.modern && pictureYearValue && !caption.includes(String(pictureYearValue))) caption += `, photographed ${pictureYearValue}`;
    shots[i] = {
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
    };
  }
  if (!shots.length) return null;
  // A child who died young is not given an imagined grown-up figure, or words of their own.
  const young = Boolean(span && span.end - span.start < 18);
  if (young) {
    shots.forEach((shot, i) => {
      shot.line = thirdPerson(shot.line, i === 0 ? person.givn || name : "", person.sex);
      shot.say = spoken(shot.line);
    });
  }
  const startEra = eraForYear(content, firstYear) || shots[0].era;
  // They are shown grown: dressed for about thirty, or for the last year the file knows.
  const adultYear = birth ? Math.min(birth.date.year + 30, end?.year ?? 9999) : firstYear;
  const deathEra = end ? eraForYear(content, end.year) : null;
  const trade = recordedTrades[0]?.id || "";
  const intro = young ? `This is ${name || "a child whose name the file does not keep"}.`
    : name ? `Hello. I'm ${name}.` : `Hello. The file keeps my surname, ${person.surn || "but not my name"}, and not my first name.`;
  const kinLine = young ? thirdPerson(kinSentence(person, kinship, archive.rootId), "", person.sex) : kinSentence(person, kinship, archive.rootId);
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
      era: startEra && eraFits(startEra, beats.map((beat) => beat.place || "").join(" | ")) ? startEra.title : "",
      place: cleanPlace(beats[0].place || "").replace(/^the /, ""),
    },
    costume: costumeFor((eraForYear(content, adultYear) || startEra || shots[0].era)?.id, person.sex, trade, adultYear),
    endsInDeath: Boolean(end),
    deathEra: deathEra?.id || "",
    region: placeKeys(anyPlace).region[0] || placeKeys(anyPlace).exact[0] || "",
    voiceLang: voiceLangFor(birth?.place || anyPlace),
    anchor,
    young,
    honesty: young
      ? `The words are the record's. The pictures are of ${he} time and place, not of ${pronoun}.`
      : `A silhouette stands in for ${pronoun}, and speaks the record's facts, not ${he} own words. The pictures are of ${he} time and place, not of ${pronoun}.`,
    shots,
    imagined: null,
  };
}

export function costumeFor(eraId, sex, trade, year) {
  const set = COSTUME[eraId] || COSTUME.victorian;
  const key = sex === "F" ? "F" : "M";
  const base = { ...set[key], sex: key };
  if (Number.isFinite(year)) {
    for (const rule of COSTUME_BY_YEAR) if (rule[key] && year >= rule.from && year <= rule.to) Object.assign(base, rule[key]);
  }
  // A seaman's cap for the men of the sea, a nurse's cap for the nurse.
  if (TRADE_HAT[trade] && (key === "M") === (trade !== "nurse")) base.hat = TRADE_HAT[trade];
  // A farm labourer's smock frock reaches the knee, like a long coat.
  if (trade === "farm-labourer" && key === "M" && (!Number.isFinite(year) || year < 1890)) Object.assign(base, { coat: "long", hat: "felt" });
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
  const source = file.startsWith("painted:") ? Promise.resolve(paintScene(file)) : loadImage(`assets/images/${file}`);
  const job = source.then((img) => {
    if (!img) return null;
    const half = crop === "left-half";
    const sw = half ? (img.naturalWidth || img.width) / 2 : img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    const scale = Math.min(1, 1400 / Math.max(sw, sh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, sw, sh, 0, 0, canvas.width, canvas.height);
    const tone = TONES[palette] || TONES.sepia;
    canvas.brightness = 0.45;
    {
      try {
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const px = data.data;
        // How light the picture is where the words go (the lower right), so the shade under them can match.
        let sum = 0;
        let count = 0;
        const cw = canvas.width;
        const x0 = Math.floor(cw * 0.4);
        const y0 = Math.floor(canvas.height * 0.4);
        for (let y = y0; y < canvas.height * 0.95; y += 6) {
          for (let x = x0; x < cw; x += 6) {
            const k = (y * cw + x) * 4;
            sum += (0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]) / 255;
            count += 1;
          }
        }
        if (count) canvas.brightness = sum / count;
        if (!(tone.grey || tone.sepia || tone.sat !== 1 || tone.con !== 1 || tone.bri !== 1)) throw new Error("no tone");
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
  const all = wrap(ctx, text, maxWidth);
  const lines = all.slice(0, maxLines);
  // Cut short: say so, rather than end mid-sentence.
  if (all.length > maxLines && lines.length) {
    let last = lines[lines.length - 1];
    while (last.includes(" ") && ctx.measureText(`${last}…`).width > maxWidth) last = last.replace(/\s+\S+$/, "");
    lines[lines.length - 1] = `${last.replace(/[,;:.]$/, "")}…`;
  }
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
  // The figure is cut on a layer just big enough for it (hat, waving hand and lean included),
  // not the whole frame: the glow and the blur behind it cost by the pixel, every frame.
  const bx = Math.floor(x - h * 0.8);
  const by = Math.floor(feet - h * 1.35);
  const W = Math.ceil(h * 1.6);
  const H = Math.ceil(h * 1.47);
  figureLayer ||= document.createElement("canvas");
  rimLayer ||= document.createElement("canvas");
  for (const layer of [figureLayer, rimLayer]) {
    if (layer.width < W || layer.height < H) {
      layer.width = Math.max(layer.width, W);
      layer.height = Math.max(layer.height, H);
    }
  }
  const f = figureLayer.getContext("2d");
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, figureLayer.width, figureLayer.height);
  f.translate(x - bx, feet - by);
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
  const longSkirt = female && ["bell", "full", "column", "aline", "bustle"].includes(skirt);

  // Legs and shoes, unless a long skirt hides them.
  if (!longSkirt) {
    const top = female ? (skirt === "knee" ? 0.33 : skirt === "swing" ? 0.26 : skirt === "calf" ? 0.2 : 0.46) : 0.48;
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
      } else if (skirt === "bustle") {
        // The 1870s and 1880s: flat in front, drawn back and held out behind (the figure faces right).
        f.bezierCurveTo(-0.17, waist + 0.03, -0.24, waist - 0.04, -0.2, waist - 0.16);
        f.quadraticCurveTo(-0.15, 0.2, -0.17, 0.005);
        hemWave(-0.17, 0.12, 0.005);
        f.quadraticCurveTo(0.1, 0.28, 0.066, waist + 0.005);
      } else if (skirt === "calf") {
        // 1915 to the early 1920s, and the 1930s: to the middle of the calf.
        f.quadraticCurveTo(-0.11, 0.35, -0.125, 0.17);
        hemWave(-0.125, 0.125, 0.17);
        f.quadraticCurveTo(0.11, 0.35, 0.066, waist + 0.005);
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
  if (female && (costume.bun || ["bonnet", "wide", "mob", "boater", "tilt"].includes(costume.hat))) {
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
  } else if (hat === "round") {
    // The round hat of 1790-1836: a tall crown a little wider at the top, a narrow brim.
    brim(0.074, 0.968, 0.011, -0.03);
    shape(() => {
      f.moveTo(-0.044, 0.968);
      f.lineTo(-0.05, 1.05);
      f.quadraticCurveTo(0.005, 1.058, 0.06, 1.05);
      f.lineTo(0.052, 0.968);
    });
  } else if (hat === "felt") {
    // A working man's low-crowned felt hat (wideawake or billycock), 1830s-1880s.
    brim(0.092, 0.966, 0.012, -0.05);
    shape(() => {
      f.moveTo(-0.046, 0.966);
      f.quadraticCurveTo(-0.05, 1.02, -0.03, 1.03);
      f.quadraticCurveTo(0.005, 1.036, 0.04, 1.03);
      f.quadraticCurveTo(0.056, 1.02, 0.052, 0.966);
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
  } else if (hat === "boater") {
    // The 1890s straw boater: a flat brim and a low flat crown, worn on pinned-up hair.
    brim(0.1, 0.982, 0.01, -0.06);
    shape(() => {
      f.moveTo(-0.05, 0.982);
      f.lineTo(-0.048, 1.022);
      f.lineTo(0.056, 1.016);
      f.lineTo(0.054, 0.978);
    });
  } else if (hat === "tilt") {
    // A small hat tipped over one eye, the 1930s and 1940s.
    shape(() => f.ellipse(0.01, 0.99, 0.07, 0.014, -0.22, 0, Math.PI * 2));
    shape(() => f.ellipse(0.0, 0.998, 0.04, 0.028, -0.22, 0, Math.PI));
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
  r.clearRect(0, 0, rimLayer.width, rimLayer.height);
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
  ctx.drawImage(rimLayer, 0, 0, W, H, bx, by, W, H);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = alpha * 0.9;
  const edge = Math.max(1, h * 0.006);
  ctx.drawImage(rimLayer, 0, 0, W, H, bx - edge * 0.6, by - edge, W, H);
  ctx.globalAlpha = alpha;
  // The cut itself: near-black, warmed a touch, so it reads as paper rather than a hole.
  r.globalCompositeOperation = "source-in";
  const fill = r.createLinearGradient(0, feet - h - by, 0, feet - by);
  fill.addColorStop(0, "#2a1d14");
  fill.addColorStop(1, "#0d0906");
  r.fillStyle = fill;
  r.fillRect(0, 0, W, H);
  ctx.drawImage(rimLayer, 0, 0, W, H, bx, by, W, H);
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
function drawFrame(ctx, w, h, t, script, assets, { reduce = false, circle = true, poster = false, textScale = 1 } = {}) {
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
  let figureAlpha = t < s0.from || script.young ? 0 : enter;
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
    // On a small screen the picture's caption and credit are drawn larger, so they can be read,
    // with a line more each, and the shade behind them reaches as far as they do.
    const roomy = circle && textScale > 1.1;
    const bandH = h * (roomy ? 0.3 : 0.24);
    const topBand = ctx.createLinearGradient(0, 0, 0, bandH);
    const topLift = clamp(((assets.get(shot.file)?.brightness ?? 0.45) - 0.38) * 0.9, 0, 0.25);
    topBand.addColorStop(0, `rgba(8,6,4,${0.62 + topLift})`);
    if (roomy) topBand.addColorStop(0.55, `rgba(8,6,4,${0.4 + topLift})`);
    topBand.addColorStop(1, "rgba(8,6,4,0)");
    ctx.fillStyle = topBand;
    ctx.fillRect(0, 0, w, bandH);
    const capAlpha = fade(t, span.from + 0.2, span.from + 0.6, (shotIndex === script.shots.length - 1 ? plan.end[0] : span.to) - 0.5, shotIndex === script.shots.length - 1 ? plan.end[0] : span.to);
    ctx.globalAlpha = capAlpha;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,248,236,0.92)";
    const cap = fitText(ctx, shot.caption, (s) => UI(s, 500), Math.round(w * 0.026 * textScale), w * (circle ? 0.54 : 0.8), roomy ? 3 : 2, Math.round(w * 0.018 * textScale));
    ctx.font = UI(cap.size, 500);
    // Lower in the circle when larger, where the disc is wide enough for the line.
    const capTop = h * (0.1 + (circle ? (textScale - 1) * 0.05 : 0));
    cap.lines.forEach((line, i) => ctx.fillText(line, w / 2, capTop + i * cap.size * 1.25));
    ctx.fillStyle = "rgba(255,248,236,0.66)";
    const credit = fitText(ctx, shot.credit, (s) => UI(s, 400), Math.round(w * 0.02 * textScale), w * (circle ? 0.5 + (textScale - 1) * 0.15 : 0.8), roomy ? 2 : 1, Math.round(w * 0.015 * textScale));
    ctx.font = UI(credit.size, 400);
    credit.lines.forEach((line, i) => ctx.fillText(line, w / 2, capTop + cap.lines.length * cap.size * 1.25 + credit.size * (0.3 + i * 1.25)));
    ctx.globalAlpha = 1;

    // What they say: hello first, then this beat's line.
    const lines = [];
    if (shotIndex === 0) {
      lines.push({ text: script.intro, from: span.from + 0.3, to: span.from + 1.95 });
      if (shot.line) lines.push({ text: shot.line, note: shot.note, from: span.from + 2.0, to: span.to - 0.2 });
    } else if (shot.line) lines.push({ text: shot.line, note: shot.note, from: span.from + 0.35, to: (shotIndex === script.shots.length - 1 ? plan.end[0] : span.to) - 0.1 });
    // The poster leaves the words to the play button's side of things: they start when it plays.
    for (const line of poster ? [] : lines) {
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
      // Deeper over a light picture (a map, a snow scene), lighter over a dark one.
      const lift = clamp(((assets.get(shot.file)?.brightness ?? 0.45) - 0.38) * 1.1, 0, 0.3);
      pool.addColorStop(0, `rgba(8,6,4,${(0.62 + lift) * a})`);
      pool.addColorStop(0.6, `rgba(8,6,4,${(0.42 + lift) * a})`);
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
    if (script.young) {
      // For a child: a small light, not a figure.
      const light = ctx.createRadialGradient(w / 2, h * 0.27, 0, w / 2, h * 0.27, h * 0.1);
      light.addColorStop(0, "rgba(255,244,220,0.95)");
      light.addColorStop(0.18, "rgba(255,226,170,0.55)");
      light.addColorStop(1, "rgba(255,226,170,0)");
      ctx.fillStyle = light;
      ctx.fillRect(w / 2 - h * 0.1, h * 0.17, h * 0.2, h * 0.2);
    } else {
      drawCameo(ctx, script.costume, w / 2, h * 0.27, h * 0.105, 1, ink);
    }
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
    // Called from a tap: a phone keeps a sound context silent until a tap wakes it.
    wake() {
      if (context.state === "suspended") context.resume();
    },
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
// The visitor's choice of sound: "on" or "off" once they have chosen, nothing before.
const soundPref = () => {
  try { return localStorage.getItem(SOUND_KEY); } catch { return null; }
};
const setSoundPref = (on) => {
  try { localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch { /* private mode: for this page only */ }
};
// A phone plays sound only from a tap, so every tap that asks for sound comes here first:
// it lets the page's sound play even with the phone's silent switch on (iPhone, Safari 16.4
// and later), wakes the sound context, and speaks one silent word, after which iOS lets
// the film's voice speak on its own as the film runs.
let speechWoken = false;
function wakeSound() {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older browsers */ }
  projector()?.wake();
  const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
  if (speechWoken || !synth || typeof SpeechSynthesisUtterance !== "function") return;
  speechWoken = true;
  const hush = new SpeechSynthesisUtterance(" ");
  hush.volume = 0;
  synth.speak(hush);
}
const reduceMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function transcriptHtml(script, esc) {
  const items = script.shots.map((shot, i) => `<li>${i === 0 ? `<q>${esc(script.intro)}</q> ` : ""}${shot.line ? `<q>${esc(shot.line)}</q>` : ""}${shot.note ? ` <span class="badge">${esc(shot.note)}</span>` : ""}
    <span class="fine">Picture: ${shot.commons ? `<a href="${esc(shot.commons)}" rel="noopener noreferrer">${esc(shot.caption)}</a>` : esc(shot.caption)}. ${esc(shot.credit)}</span></li>`).join("");
  const clip = script.imagined?.video ? `<p class="fine"><strong>${esc(clipLabels(script.imagined, script.sex).fine)}</strong> ${esc(script.imagined.note)} ${esc(script.imagined.credit)}</p>` : "";
  return `<ol>${items}${script.kinLine ? `<li><q>${esc(script.kinLine)}</q></li>` : ""}</ol>${clip}`;
}

/**
 * Mount a film into `host`. Returns a controller:
 * { el, play(), pause(), restart(), destroy(), ended (Promise per play), isPlaying }.
 * opts: { esc, autoplay, compact, onClose, onEnd, label }
 */
/** What a clip is called on the site: made from a family photo, or imagined from the record. */
export function clipLabels(entry, sex) {
  const her = sex === "F" ? "her" : "his";
  if (entry?.kind === "photo") {
    return {
      badge: "From a family photo · AI",
      button: "Photo clip",
      fine: "Clip from a family photo · AI.",
      honest: `An AI video tool brought a family photo of ${sex === "F" ? "her" : "him"} to life. The words are the ones the family gave, not a recording of ${her} voice.`,
    };
  }
  return {
    badge: "Imagined · AI · not a likeness",
    button: "Imagined clip",
    fine: "Imagined clip · AI · not a likeness.",
    honest: `An AI video tool imagined this ${entry?.who || (sex === "F" ? "woman" : "man")} of ${her} time and place from the record's facts: not a likeness, and nothing in it is evidence.`,
  };
}

/**
 * A film that is only a clip: for someone the file draws no film for (the living), who has
 * a clip in data/imagined.json. mountFilm plays it in the same screen as every other film.
 */
export function clipScript(person, entry) {
  if (!person || !entry?.video || !entry.note || !entry.credit) return null;
  return {
    id: person.id,
    name: person.displayName,
    sex: person.sex === "F" ? "F" : "M",
    clipOnly: true,
    palette: "colour",
    shots: [],
    honesty: clipLabels(entry, person.sex).honest,
    anchor: "",
    imagined: entry,
  };
}

export function mountFilm(host, script, { esc, autoplay = false, compact = false, onClose = null, onEnd = null } = {}) {
  if (script?.clipOnly) return mountClip(host, script, { esc, autoplay, compact, onClose, onEnd });
  const reduce = reduceMotion();
  const el = document.createElement("figure");
  el.className = `film-screen${compact ? " is-compact" : ""}`;
  el.dataset.state = "loading";
  el.dataset.palette = script.shots[0]?.palette || "";
  const label = `A ten-second film for ${script.name}, made from pictures of ${script.sex === "F" ? "her" : "his"} time`;
  const imagined = script.imagined;
  el.innerHTML = `<div class="film-disc">
      <canvas class="film-canvas" role="img" aria-label="${esc(label)}"></canvas>
      ${imagined?.video ? `<video class="film-video" hidden muted playsinline preload="none"${imagined.poster ? ` poster="${esc(imagined.poster)}"` : ""}></video><span class="film-badge" hidden>${esc(clipLabels(imagined, script.sex).badge)}</span>` : ""}
      <svg class="film-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48.5" class="film-ring-track"/><circle cx="50" cy="50" r="48.5" class="film-ring-bar" pathLength="100"/></svg>
      <button type="button" class="film-big" data-act="toggle" aria-label="Play the film"><span aria-hidden="true"></span></button>
    </div>
    <figcaption class="film-bar">
      <span class="film-tools">
        <button type="button" class="film-tool" data-act="toggle">Play</button>
        <button type="button" class="film-tool" data-act="restart">Replay</button>
        <button type="button" class="film-tool" data-act="voice" aria-pressed="false">Voice</button>
        ${imagined?.video ? `<button type="button" class="film-tool" data-act="mode" aria-pressed="false">${esc(clipLabels(imagined, script.sex).button)}</button>` : ""}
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
  let textScale = 1;

  const resize = () => {
    const d = Math.round(el.querySelector(".film-disc").clientWidth || 320);
    textScale = Math.max(1, Math.min(1.4, 420 / d));
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.min(1080, Math.round(d * ratio));
    if (px === size) return;
    size = px;
    canvas.width = canvas.height = px;
    draw();
  };
  const draw = () => {
    if (!size || !alive) return;
    const poster = el.dataset.state === "ready" || el.dataset.state === "loading";
    drawFrame(ctx, size, size, t, script, assets, { reduce, poster, textScale });
    bar.style.strokeDashoffset = poster ? "100" : String(100 - Math.min(100, (t / FILM_SECONDS) * 100));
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
  const voiceOn = () => soundPref() === "on";
  // Voice shows whether the film can be heard: a clip a browser made play silent shows off.
  const showVoice = () => {
    const heard = mode === "imagined" && video && !video.hidden ? !video.muted : voiceOn();
    el.querySelector('[data-act="voice"]')?.setAttribute("aria-pressed", String(heard));
  };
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
  // A tap on Play means to hear it, unless the visitor has turned Voice off.
  const tapSound = () => {
    if (soundPref() === null) setSoundPref(true);
    if (voiceOn()) wakeSound();
  };
  const tapPlay = () => {
    tapSound();
    return play();
  };
  const restart = () => {
    pause();
    t = 0;
    spokenUpTo = -1;
    ended = new Promise((resolve) => { endResolve = resolve; });
    if (video && mode === "imagined") video.currentTime = 0;
    play();
  };
  // The line under the film says what is showing: the silhouette, or the imagined clip.
  const honest = el.querySelector(".film-honest");
  const honestFilm = honest?.textContent || "";
  const honestClip = clipLabels(script.imagined, script.sex).honest;
  const playVideo = () => {
    canvas.hidden = true;
    video.hidden = false;
    badge.hidden = false;
    if (honest) honest.textContent = honestClip;
    if (!video.src) video.src = script.imagined.video;
    // The clip's own sound plays when Voice is on, as the film's voice does.
    video.muted = !voiceOn();
    video.onended = () => finish();
    video.ontimeupdate = () => {
      bar.style.strokeDashoffset = String(100 - (video.currentTime / (video.duration || FILM_SECONDS)) * 100);
    };
    setState("playing");
    showVoice();
    // A browser may refuse sound before a tap: then it plays silent, and Voice turns the sound on.
    return video.play().catch(() => {
      if (video.muted) return setState("paused");
      video.muted = true;
      showVoice();
      return video.play().catch(() => setState("paused"));
    });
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
      if (honest) honest.textContent = honestFilm;
      canvas.hidden = false;
      draw();
    }
    play();
  };

  // Saving: the same film drawn again, at full size, into a video file.
  // On a phone that can share files, the finished video goes to the share sheet (Save Video, or a
  // message to the family) on the next press: the sheet needs a fresh tap, and ten seconds of
  // drawing outlast the first one.
  let shareable = null;
  const shareSaved = async (button) => {
    const file = shareable;
    shareable = null;
    button.textContent = "Save video";
    try {
      await navigator.share({ files: [file], title: `${script.name}, ${script.years}` });
    } catch (error) {
      if (error?.name !== "AbortError") download(file);
    }
  };
  const download = (blob) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = blob.name || "film.webm";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  };
  const save = async (button) => {
    if (shareable) return shareSaved(button);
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
    const kind = (recorder.mimeType || type || "video/webm").split(";")[0];
    const ext = /mp4/.test(kind) ? "mp4" : "webm";
    const name = `${script.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "")}-${script.years.replace(/[^0-9]+/g, "-").replace(/^-|-$/g, "")}.${ext}`;
    const file = new File(chunks, name, { type: kind });
    button.disabled = false;
    const phone = window.matchMedia("(pointer: coarse)").matches;
    if (phone && navigator.canShare?.({ files: [file] })) {
      shareable = file;
      button.textContent = "Share or save it";
      button.focus();
      return;
    }
    download(file);
    button.textContent = "Save video";
  };

  el.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const act = button.dataset.act;
    const running = playing || (video && !video.hidden && !video.paused);
    const silent = video && mode === "imagined" && !video.hidden ? video.muted : !voiceOn();
    // A tap on a film playing silently by itself starts it again with sound (unless Voice is off).
    if (act === "toggle" && running && silent && button.classList.contains("film-big") && soundPref() !== "off") {
      tapSound();
      restart();
      return;
    }
    if (act === "toggle") (running ? pause() : tapPlay());
    if (act === "restart") {
      tapSound();
      restart();
    }
    if (act === "voice") {
      // From what can be heard now, not from the setting: a clip a browser made silent turns on.
      const clipShowing = video && mode === "imagined" && !video.hidden;
      const on = clipShowing ? video.muted || video.paused : !voiceOn();
      setSoundPref(on);
      if (on) wakeSound();
      button.setAttribute("aria-pressed", String(on));
      if (video && mode === "imagined") {
        // An imagined clip carries its own sound: Voice turns it on or off without starting again.
        video.muted = !on;
        if (on && (video.hidden || video.paused)) restart();
      } else {
        if (!on) {
          stopVoice();
          audio?.stop();
        } else if (playing) projector()?.start();
        if (on && !playing) restart();
      }
    }
    if (act === "mode") setMode(mode === "imagined" ? "archive" : "imagined");
    if (act === "save") save(button);
    if (act === "close") onClose?.();
  });
  showVoice();
  if (imagined?.video && imagined.default !== false) {
    mode = "imagined";
    el.querySelector('[data-act="mode"]')?.setAttribute("aria-pressed", "true");
  }

  if (autoplay && !reduce) ready.then(() => alive && play());
  const control = {
    el,
    ready,
    // play({ tap: true }) from a visitor's tap: with sound, unless they turned Voice off.
    play: ({ tap = false } = {}) => (tap ? tapPlay() : play()),
    pause,
    restart: ({ tap = false } = {}) => {
      if (tap) tapSound();
      return restart();
    },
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

/**
 * The same screen as mountFilm, for a film that is only a clip (see clipScript): the
 * clip plays in the disc with its badge, and Voice turns its sound on and off.
 */
function mountClip(host, script, { esc, autoplay = false, compact = false, onClose = null, onEnd = null } = {}) {
  const labels = clipLabels(script.imagined, script.sex);
  const el = document.createElement("figure");
  el.className = `film-screen is-clip${compact ? " is-compact" : ""}`;
  el.dataset.state = "ready";
  el.dataset.palette = script.palette;
  el.innerHTML = `<div class="film-disc">
      <video class="film-video" muted playsinline preload="metadata" aria-label="${esc(`A ten-second clip of ${script.name}`)}"${script.imagined.poster ? ` poster="${esc(script.imagined.poster)}"` : ""}></video>
      <span class="film-badge">${esc(labels.badge)}</span>
      <svg class="film-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48.5" class="film-ring-track"/><circle cx="50" cy="50" r="48.5" class="film-ring-bar" pathLength="100"/></svg>
      <button type="button" class="film-big" data-act="toggle" aria-label="Play the film"><span aria-hidden="true"></span></button>
    </div>
    <figcaption class="film-bar">
      <span class="film-tools">
        <button type="button" class="film-tool" data-act="toggle">Play</button>
        <button type="button" class="film-tool" data-act="restart">Replay</button>
        <button type="button" class="film-tool" data-act="voice" aria-pressed="false">Voice</button>
        ${onClose ? `<button type="button" class="film-tool film-close" data-act="close" aria-label="Close the film">Close</button>` : ""}
      </span>
      <span class="film-honest">${esc(labels.honest)}</span>
      ${compact ? "" : `<details class="film-transcript"><summary>About this clip</summary><p class="fine"><strong>${esc(labels.fine)}</strong> ${esc(script.imagined.note)} ${esc(script.imagined.credit)}</p></details>`}
    </figcaption>`;
  host.append(el);
  const video = el.querySelector(".film-video");
  const bar = el.querySelector(".film-ring-bar");
  const voiceOn = () => soundPref() === "on";
  const showVoice = () => el.querySelector('[data-act="voice"]')?.setAttribute("aria-pressed", String(!video.muted));
  let alive = true;
  let playing = false;
  let endResolve = null;
  let ended = new Promise((resolve) => { endResolve = resolve; });
  video.src = script.imagined.video;
  bar.style.strokeDashoffset = "100";
  const setState = (state) => {
    el.dataset.state = state;
    el.querySelectorAll('[data-act="toggle"]').forEach((button) => {
      if (button.classList.contains("film-big")) button.setAttribute("aria-label", state === "playing" ? "Pause the film" : "Play the film");
      else button.textContent = state === "playing" ? "Pause" : "Play";
    });
  };
  video.ontimeupdate = () => {
    bar.style.strokeDashoffset = String(100 - (video.currentTime / (video.duration || FILM_SECONDS)) * 100);
  };
  video.onended = () => {
    playing = false;
    setState("ended");
    endResolve?.();
    onEnd?.();
  };
  const play = () => {
    if (!alive) return Promise.resolve();
    if (video.ended) ended = new Promise((resolve) => { endResolve = resolve; });
    video.muted = !voiceOn();
    playing = true;
    setState("playing");
    showVoice();
    // A browser may refuse sound before a tap: then it plays silent, and Voice turns the sound on.
    return video.play().catch(() => {
      if (video.muted) {
        playing = false;
        return setState("paused");
      }
      video.muted = true;
      showVoice();
      return video.play().catch(() => { playing = false; setState("paused"); });
    });
  };
  // A tap on Play means to hear it, unless the visitor has turned Voice off.
  const tapPlay = () => {
    if (soundPref() === null) setSoundPref(true);
    if (voiceOn()) wakeSound();
    return play();
  };
  const pause = () => {
    playing = false;
    video.pause();
    setState("paused");
  };
  const restart = () => {
    video.currentTime = 0;
    ended = new Promise((resolve) => { endResolve = resolve; });
    return play();
  };
  el.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button || !el.contains(button)) return;
    const act = button.dataset.act;
    // A tap on a clip playing silently by itself starts it again with sound (unless Voice is off).
    if (act === "toggle" && playing && video.muted && button.classList.contains("film-big") && soundPref() !== "off") {
      if (soundPref() === null) setSoundPref(true);
      wakeSound();
      restart();
      return;
    }
    if (act === "toggle") (playing ? pause() : tapPlay());
    if (act === "restart") {
      if (soundPref() === null) setSoundPref(true);
      if (voiceOn()) wakeSound();
      restart();
    }
    if (act === "voice") {
      // From what can be heard now, not from the setting: a clip a browser made silent turns on.
      const on = video.muted || !playing;
      setSoundPref(on);
      if (on) wakeSound();
      video.muted = !on;
      showVoice();
      if (on && !playing) restart();
    }
    if (act === "close") onClose?.();
  });
  el.querySelector('[data-act="voice"]').setAttribute("aria-pressed", String(voiceOn()));
  const ready = Promise.resolve();
  if (autoplay && !reduceMotion()) play();
  const control = {
    el,
    ready,
    // play({ tap: true }) from a visitor's tap: with sound, unless they turned Voice off.
    play: ({ tap = false } = {}) => (tap ? tapPlay() : play()),
    pause,
    restart: ({ tap = false } = {}) => {
      if (tap && soundPref() === null) setSoundPref(true);
      if (tap && voiceOn()) wakeSound();
      return restart();
    },
    get ended() { return ended; },
    get isPlaying() { return playing; },
    seek(time) { video.currentTime = Math.max(0, time); },
    destroy() {
      alive = false;
      playing = false;
      video.pause();
      video.removeAttribute("src");
      el.remove();
    },
  };
  el.filmControl = control;
  return control;
}

#!/usr/bin/env node
/**
 * Writes docs/video-prompts.md: one ten-second video prompt for each person in the
 * file who has died, for an AI video tool (Google Flow, Grok Imagine or similar), built from the
 * same facts as the site's own film. Nothing for the living.
 *
 * Run: node scripts/video-prompts.mjs
 *
 * The prompts ask for an ordinary person of the time, place and trade, never a
 * likeness: no picture of any of these people is in the file. Every clip made from
 * them is shown on the site as "Imagined · AI · not a likeness" (see GROK.md).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { attachNarratives, buildArchive } from "../js/gedcom.js";
import { buildKinship } from "../js/kinship.js";
import { lifespan, tradesFor } from "../js/content.js";
import { cleanPlace, filmScript, pictureYear, placeKeys } from "../js/lifefilm.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const json = (path) => JSON.parse(read(path));

const archive = attachNarratives(buildArchive(read("data/tree-public.ged")), read("data/people-public.md"));
const kinship = buildKinship(archive);
const eras = json("data/eras.json").eras;
const trades = json("data/trades.json").trades;
const ids = json("data/lives/index.json").ids;
const lives = new Map(ids.map((id) => [`@${id}@`, json(`data/lives/${id}.json`)]));
const content = { eras, trades, lives, erasById: new Map(eras.map((era) => [era.id, era])) };
const pictures = json("assets/credits.json").images;
// People who already have a clip made from a family photo need no imagined one.
const photoClips = new Set(Object.entries(json("data/imagined.json").people || {}).filter(([, entry]) => entry.kind === "photo").map(([id]) => `@${id}@`));

// The look of the clip, by the year it is set in: no photograph before photography (a painting
// or engraving to 1839), the early photograph to the 1850s, silent film only 1914-1929, colour
// home movies only from the 1950s, video from the 1980s.
const LOOKS = [
  [1789, "the look of an eighteenth-century engraving or painting gently brought to life: muted earth colours, fine line texture, soft daylight"],
  [1839, "the look of an early nineteenth-century watercolour or engraving gently brought to life: soft washes of colour, fine line texture, soft daylight"],
  [1859, "the look of an early photograph of the 1840s or 1850s brought to life: soft brown calotype tones, soft focus, still daylight"],
  [1899, "the look of a Victorian photograph brought to life: warm sepia tone, soft edges, faint grain"],
  [1913, "the look of an Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain"],
  [1929, "the look of black-and-white silent film of the 1910s or 1920s: silver grain, gentle flicker, slightly fast movement"],
  [1949, "the look of black-and-white film of the 1930s or 1940s: silver grain, natural movement"],
  [1964, "the look of a 1950s or early 1960s colour home movie: warm, saturated Kodachrome colour, soft grain"],
  [1979, "the look of a 1960s or 1970s Super 8 colour home movie: warm, slightly faded colour, soft grain"],
  [1999, "the look of a home video camcorder of the 1980s or 1990s: soft video colour"],
  [9999, "the look of a modern colour home video: natural light, steady camera"],
];
const lookFor = (year) => LOOKS.find(([to]) => year <= to)[1];

// Settings by place, as the record names them. General on purpose.
const SETTING = [
  ["whitstable", "the shingle shore of Whitstable, Kent: tarred weatherboard sheds, oyster boats drawn up on the beach, a grey North Sea sky"],
  ["seasalter", "a small flint parish church by the marshes at Seasalter, Kent"],
  ["blean", "a flint parish church in woodland and orchards at Blean, near Canterbury, Kent"],
  ["harbledown", "a hillside village church at Harbledown, above Canterbury, Kent"],
  ["kent-hospital", "the old Kent and Canterbury Hospital, Canterbury"],
  ["canterbury", "a street of old timber-framed houses in Canterbury, Kent, the cathedral towers above the roofs"],
  ["christchurch", "a street in Christchurch, New Zealand, the Port Hills behind"],
  ["dunedin", "a hilly street in Dunedin, New Zealand"],
  ["totnes", "Fore Street in Totnes, Devon, running down to the River Dart"],
  ["teignmouth", "the beach at Teignmouth, Devon, with fishing boats on the sand and the red sandstone Ness behind"],
  ["newton-abbot", "a market-town street in Newton Abbot, Devon"],
  ["torquay", "the harbour at Torquay, Devon"],
  ["sidmouth", "the seafront at Sidmouth, Devon, red cliffs behind"],
  ["exeter", "a street near the cathedral in Exeter, Devon"],
  ["chipman", "a farm clearing by a river near Chipman, New Brunswick: a wooden farmhouse, spruce woods"],
  ["saint-john", "the harbour of Saint John, New Brunswick, wooden ships at the wharves"],
  ["fredericton", "a tree-lined street in Fredericton, New Brunswick, by the Saint John River"],
  ["windsor-ontario", "a street in Windsor, Ontario"],
  ["kingston", "a limestone street in Kingston, Ontario"],
  ["vancouver", "a Vancouver street with the North Shore mountains behind"],
  ["singapore", "Singapore harbour, with junks and warehouses"],
  ["swindon", "a terraced street in Swindon, Wiltshire, near the railway works"],
  ["shrewsbury", "a street of old houses in Shrewsbury, Shropshire"],
  ["hay", "the small border town of Hay, in the Welsh hills"],
  ["bristol", "the quays of Bristol harbour"],
  ["cirencester", "the market place at Cirencester, Gloucestershire"],
  ["swanage", "the bay at Swanage, Dorset"],
  ["beaumaris", "the seafront at Beaumaris, Anglesey"],
  ["london", "a London street"],
  ["kent-country", "the chalk downs of east Kent: hop gardens, cornfields and a flint farmhouse"],
  ["kent-coast", "the north Kent coast: shingle, mudflats and small sailing boats"],
  ["devon", "a south Devon town by the sea: red earth, green hills"],
  ["new-brunswick", "a farm by a river in New Brunswick, Canada, spruce woods behind"],
  ["canada", "a small-town street in Ontario, Canada"],
  ["nz", "a street in a New Zealand town"],
];
const settingFor = (place) => {
  const keys = placeKeys(place || "");
  const all = [...keys.exact, ...keys.region];
  for (const [key, text] of SETTING) if (all.includes(key)) return text;
  if (/wales|montgomeryshire|brecknockshire|cardiganshire|llan|forden/i.test(place || "")) return "a village in the hills of mid Wales";
  return "";
};

// Everyday clothes of ordinary working people, by year, sex and region. Most of this family
// were labourers, fishermen, servants and tradesmen: not the fashionable, and not in their best.
// Recorded work has its own working clothes (RECORD work.dress), which come first.
const DRESS = {
  england: {
    M: [
      [1689, "a broad-brimmed felt hat, a long plain coat over a waistcoat, a linen shirt, breeches, stockings and buckled shoes"],
      [1789, "a plain three-cornered felt hat, a long-skirted coat, waistcoat, linen shirt and neckcloth, breeches, stockings and buckled shoes"],
      [1819, "a round felt hat, a plain short coat, waistcoat, neckcloth, breeches, stockings and buckled shoes"],
      [1844, "a round low-crowned felt hat, a short jacket, waistcoat, a neckerchief and trousers"],
      [1869, "a low-crowned felt hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers"],
      [1889, "a hard felt billycock (bowler) hat, a short jacket, waistcoat, a collarless shirt with a neckerchief, and trousers"],
      [1913, "a cloth cap, a jacket, waistcoat, a collarless shirt with a neckerchief, and trousers"],
      [1929, "a flat cap, a jacket and waistcoat, a shirt with collar and tie, and trousers"],
      [1944, "a flat cap, a well-worn jacket, a pullover, a shirt and tie, and trousers"],
      [1959, "a trilby hat, a loose-cut suit, a shirt and tie"],
      [1969, "a sports jacket, a pullover, an open-necked shirt and grey trousers, his hair short"],
      [1979, "a wide-collared shirt, a knitted pullover and flared trousers, his hair longer, with sideburns"],
      [9999, "everyday casual clothes of the time"],
    ],
    F: [
      [1729, "a white linen coif, a kerchief over the shoulders, a laced bodice, an apron and a long full skirt"],
      [1789, "a white linen cap, a kerchief crossed over the shoulders, a laced bodice, an apron and a long full skirt"],
      [1819, "a high-waisted gown of printed cotton, a white cap, a shawl over the shoulders and an apron"],
      [1839, "a cotton gown with full sleeves, a white cap under a plain bonnet, a shawl and an apron"],
      [1869, "a long plain dress with a fitted bodice and a full skirt (no hoops), a shawl, an apron and a close bonnet over a white cap"],
      [1876, "a dark fitted bodice buttoned to the neck, a long skirt drawn back over a small bustle, an apron, and a small hat over pinned-up hair"],
      [1882, "a dark close-fitting bodice buttoned to the neck, a long narrow skirt, an apron, and a small hat over pinned-up hair"],
      [1889, "a dark fitted bodice buttoned to the neck, a long skirt drawn back over a small bustle, an apron, and a small hat over pinned-up hair"],
      [1899, "a blouse with full sleeves at the shoulder and a high collar, a long plain skirt, an apron, and hair pinned up under a small straw hat"],
      [1913, "a high-collared blouse, a long dark skirt, an apron, and a wide-brimmed straw hat over pinned-up hair"],
      [1919, "a blouse and long jacket, a mid-calf skirt, laced boots, and a brimmed hat over pinned-up hair"],
      [1929, "a cloche hat and a loose, low-waisted dress below the knee"],
      [1938, "a calf-length dress with a fitted waist, a cardigan, and a small hat tipped over waved hair"],
      [1945, "a plain knee-length dress, a cardigan, and a headscarf over rolled hair"],
      [1959, "a 1950s cotton dress with a fitted waist and a full skirt, a cardigan, and set hair"],
      [1969, "a simple 1960s knee-length dress and a cardigan, her hair set"],
      [1979, "a 1970s blouse with a wide collar and a midi skirt or flared trousers"],
      [9999, "everyday casual clothes of the time"],
    ],
  },
  // Farm and woods families of the Saint John and Salmon River country, New Brunswick.
  nb: {
    M: [
      [1879, "a wide-brimmed felt hat, a homespun wool shirt, braces, wool trousers and heavy boots"],
      [1919, "a soft felt hat, a wool work shirt, a waistcoat, braces, wool trousers and heavy boots"],
      [1949, "a peaked cap, a plaid wool work shirt, braces, work trousers and boots"],
      [9999, "a peaked cap, a plaid flannel shirt, work trousers and boots"],
    ],
    F: [
      [1879, "a plain long dress of homespun, a full apron, a shawl, and a white cap over pinned-up hair"],
      [1913, "a long plain cotton dress with a high neck, a full apron, and hair pinned up"],
      [1929, "a cotton house dress to the mid-calf, an apron, and hair pinned up"],
      [1949, "a cotton print house dress, a cardigan and an apron, her hair waved"],
      [9999, "a 1950s cotton shirtwaist dress and a cardigan, her hair set"],
    ],
  },
  // Town people of Ontario and New Zealand in the twentieth century.
  town: {
    M: [
      [1949, "a fedora hat, a broad-shouldered 1940s suit, a shirt and tie"],
      [1959, "a fedora hat, a 1950s suit, a shirt and tie"],
      [1969, "a narrow-lapelled jacket, a white shirt and a thin tie, his hair short"],
      [1979, "a wide-collared shirt and a 1970s casual jacket, his hair longer, with sideburns"],
      [9999, "everyday casual clothes of the time"],
    ],
    F: [
      [1949, "a 1940s dress with padded shoulders and a knee-length skirt, her hair rolled"],
      [1959, "a 1950s dress with a fitted waist and a full skirt, her hair set"],
      [1969, "a short A-line 1960s dress, her hair back-combed"],
      [1979, "a 1970s blouse with a wide collar and flared trousers"],
      [9999, "everyday casual clothes of the time"],
    ],
  },
};
// Country women did not wear the bustle at work: a plain bodice and skirt, apron and shawl.
const RURAL = /womenswold|wymynswold|barham|bekesbourne|lyminge|woodnesborough|blean|harbledown|salcombe regis|llandyssil|forden|wales/i;
const dressFor = (year, sex, place) => {
  if (sex === "F" && year >= 1870 && year <= 1889 && RURAL.test(place || "")) return "a dark bodice buttoned to the neck, a long plain skirt, a full apron, a shawl, and a white cap or sunbonnet over pinned-up hair";
  const region = /new brunswick|chipman|queens county|nova scotia|fredericton|saint john/i.test(place || "") ? "nb"
    : year >= 1940 && /ontario|windsor|kingston|canad|new zealand|christchurch|dunedin/i.test(place || "") ? "town" : "england";
  return DRESS[region][sex === "F" ? "F" : "M"].find(([to]) => year <= to)[1];
};

// A greeting of the time: "hello" as an everyday greeting is a habit of the telephone age
// (from the 1880s, and common face to face only in the twentieth century).
const greetingFor = (year) => (year < 1900 ? "Good day." : "Hello.");
// What is heard in a street of the time: no motor traffic before about 1905.
const streetSounds = (year) => (year < 1905 ? "footsteps and a horse and cart in the distance; no motor traffic" : year < 1950 ? "footsteps and the quiet sounds of a street of the time" : "the quiet sounds of a street of the time");

// What each person did, as the record gives it, and where and when the clip is best set.
// The spoken job comes only from here. Each `work` entry rests on the person's own record
// (GEDCOM OCCU line or note, a census, a register entry, an obituary): never on a trade
// held by the family, and never on an inference in data/trades.json `inferredFor` or a
// life file's `inferred[]`. A person with no `work` says instead what work was common in
// their place and time (data/common-work.json), in general words.
//
//   work.say      what they say they were, in the order the record gives it
//   work.detail   what they wear or hold for that work (only for recorded work)
//   work.dress    working clothes for that trade, in place of the era's best clothes
//   work.source   where the record says so; work.confidence: confirmed, probable or guess
//   place         where the clip is set and the town spoken, when the record puts them
//                 somewhere other than their birthplace at the age of the clip
//   from          where they came from, said before "here in <place>"
//   here          true when they lived at `place` but were not born there
//   year, age     when the clip is set, and their age then, when the default is wrong
//   name          the name spoken, when the file's name is uncertain or a placeholder
//   recent        true when they died within living memory but the file has no date
//   basis         why the place, year, name or flag is set
const RECORD = {
  "@I5@": {
    work: { say: "a chef lecturer", dress: "a chef's white jacket and checked trousers", source: "Christchurch City Council cemeteries database, interment 143387: occupation Chef Lecturer. The air-force cook is a family story, not a record.", confidence: "confirmed" },
    place: "Christchurch, New Zealand", here: true, year: 1975, accent: "a plain English accent from Kent in the south-east of England (he grew up in England and came to New Zealand as a grown man), not a New Zealand accent",
    basis: "Cemetery record: 44 years in New Zealand at his death in 2010, so in New Zealand from about 1966. A chef lecturer in the 1970s and 1980s. Born in England (probably Blean, Kent, 1936), so after nine years in New Zealand he still speaks as an Englishman.",
  },
  "@I6@": { year: 1956, basis: "Married at Totnes in 1956, aged 18; born in the Totnes district in 1937. The clip is set before she left Devon." },
  "@I7@": {
    name: "Phil Harvey", place: "Whitstable, Kent, England", year: 1965, age: 30, recent: true,
    basis: "Philip E Harvey, born Dec quarter 1935, Blean district, mother's maiden name Child (FreeBMD, confirmed in data/people-public.md). Death not found, probably after 1999: within living memory.",
  },
  "@I14@": {
    work: { say: "a carpenter, builder and undertaker, and a local historian", dress: "shirt sleeves, a waistcoat and a tie", detail: "He wears a carpenter's apron.", source: "GEDCOM OCCU; Archaeologia Cantiana 122 obituary (apprenticed carpenter); CCA-U467 (joined his grandfather's building and undertaking firm, bought the undertaking business 1945); KAS obituary (Whitstable Historical Society 1947, books 1971-1993).", confidence: "confirmed" },
    year: 1950, setting: "a builder's yard in a back street of Whitstable, Kent: stacked timber, a workbench, weatherboard and brick houses behind",
    basis: "By 1950 he held the firm and had founded the Historical Society, so all four words are true at the clip's date.",
  },
  "@I15@": { place: "Whitstable, Kent, England", here: true, accent: "a plain south-east English accent of Surrey and Kent, not a polished or RP voice", basis: "Wife of Wallace Harvey of Whitstable from 1934 (FreeBMD, Blean). Her birth was at Epsom, Surrey (probable)." },
  "@I17@": { place: "Whitstable, Kent, England", here: true, basis: "1911 census, Whitstable (FamilySearch, S19). Born at Womenswold." },
  "@I21@": {
    work: { say: "in data centre security", source: "Mat, 10 Dec 2026 (people-public.md); GEDCOM OCCU 'Data centre security'.", confidence: "probable" },
    place: "", year: 2000, age: 55, accent: "a Canadian accent", setting: "a quiet street in an Ontario town",
    basis: "A clip made from a family photo is on the site. Data centre security is work of his later years, so the clip would be set about 2000, not 1975; where he lived then is not in the file (his funeral was at Stayner, Ontario).",
  },
  "@I32@": { place: "Newton Abbot, Devon, England", here: true, age: 24, basis: "Married in the Newton Abbot district in 1924. Born at St Thomas, Exeter, in 1900 (probable)." },
  "@I33@": { place: "Teignmouth, Devon, England", age: 23, basis: "Born Teignmouth in 1901 (1911 census, S27); 'Newton Abbot' is only the registration district." },
  "@I37@": { name: "Brian Bishop's father", place: "Kent, England", here: true, year: 1936, age: 30, recent: true, setting: "a street of brick terraced houses in a small town in north Kent, in winter", basis: "Brian's father; his first name is not known. Brian was born on 24 February 1936 (Find a Grave; the CCC cemetery record agrees on his age), probably in the Blean district, which takes in Whitstable (FreeBMD 1936 Q2, mother's maiden name Stevenson: probable). The clip is set in Kent in 1936, the year of Brian's birth; his age is a guess. data/people-public.md still lists Brian's parents as living; the GEDCOM presumes them dead by age (they would be over 110)." },
  "@I38@": { name: "Brian Bishop's mother", place: "Kent, England", here: true, year: 1936, age: 28, recent: true, setting: "a street of brick terraced houses in a small town in north Kent, in winter", basis: "Brian's mother; her first name is not known, and Stevenson is her maiden name from the FreeBMD birth index (Blean, 1936 Q2: probable, leaning confirmed). The clip is set in Kent in 1936, the year of Brian's birth; her age is a guess." },
  "@I39@": {
    work: { say: "a carpenter, then a builder and undertaker", dress: "shirt sleeves rolled up, a waistcoat, a collarless shirt, cord trousers and a low felt hat", detail: "He wears a carpenter's apron, sawdust on his sleeves.", source: "1871 census (FreeCEN): carpenter, 18. CCA-U467: builder and undertaker.", confidence: "confirmed" },
    setting: "a builder's yard in a back street of Whitstable, Kent: stacked timber, a sawpit and a workbench, weatherboard cottages behind",
  },
  "@I41@": {
    work: { say: "a mariner", detail: "He has the weathered look of a working sailor.", dress: "a knitted cap, a thick knitted jersey, a short blue jacket and wide canvas trousers", source: "1871 census (FreeCEN): mariner, 63.", confidence: "confirmed" },
  },
  "@I50@": { year: 1705, basis: "She died in 1707: the clip is set two years before, at 28." },
  "@I51@": {
    work: { say: "a farm labourer", detail: "A cornfield and a hay-rick behind him.", dress: "a smock frock over a waistcoat, cord trousers and a low felt hat", source: "1871 census, Telegraph Cottages, Barham and Womenswold (FreeCEN): agricultural labourer, 27, with his widowed mother Rebecca.", confidence: "probable" },
    place: "Womenswold, Kent, England",
  },
  "@I52@": {
    work: { say: "a servant", dress: "a plain print dress, a white apron and a white cap", source: "1871 census, Barham (FamilySearch VF8G-33J): Fanny Jenner, servant, born Tunstall about 1846. That she is Charles Harvey's wife is probable (Round 11).", confidence: "probable" },
    place: "Barham, Kent, England", from: "Tunstall", year: 1871, age: 25,
    basis: "Five years before her marriage at Womenswold, next to Barham.",
  },
  "@I53@": { place: "Womenswold, Kent, England", basis: "In the household of Charles and Fanny at Wymynswold in the 1891 census." },
  "@I54@": { place: "Womenswold, Kent, England", basis: "In the household of Charles and Fanny at Wymynswold in the 1891 census." },
  "@I55@": { place: "Womenswold, Kent, England", basis: "In the household of Charles and Fanny at Wymynswold in the 1891 census." },
  "@I56@": { place: "Womenswold, Kent, England", basis: "In the household at Wymynswold in 1891. The Ruth with Charles at Whitstable in 1911 may be his sister Ruth (born 1851) instead, so Whitstable is not used." },
  "@I57@": { place: "Womenswold, Kent, England", basis: "In the household at Wymynswold in 1891. The Israel with Charles at Whitstable in 1911 may be his uncle Israel (born 1855) instead, so Whitstable is not used." },
  "@I58@": {
    work: { say: "a bricklayer", dress: "shirt sleeves, a waistcoat, cord trousers and a cloth cap", detail: "A half-built brick wall behind him, a trowel in his other hand.", source: "Marriage, Sidmouth, 26 January 1891 (FreeREG): brick layer, 24; his father William Holmes, brick layer.", confidence: "confirmed" },
    year: 1891, age: 24, setting: "a street of new brick villas going up in Sidmouth, Devon, the red cliffs beyond",
    basis: "Aged 24 at his marriage at Sidmouth in January 1891.",
  },
  "@I59@": { year: 1891, age: 22, basis: "Only her baptism (1868) is dated, so the default set the clip in the year she was a baby. Set at her marriage at Sidmouth in 1891." },
  "@I60@": {
    work: { say: "a fisherman", detail: "Nets and a small boat beside him.", dress: "a knitted guernsey, canvas trousers and a cloth cap", source: "1891 census, Park Street, West Teignmouth (FreeCEN): fisherman, 26.", confidence: "confirmed" },
    place: "Teignmouth, Devon, England", basis: "Born East Teignmouth; at West Teignmouth in 1891. One town.",
  },
  "@I61@": { place: "Teignmouth, Devon, England", from: "Beaumaris", here: true, basis: "1891 census, West Teignmouth: wife of Charles, born Beaumaris. Married at Newton Abbot district in 1886." },
  "@I62@": {
    work: { say: "a hawker, then a fisherman", detail: "Nets and a small boat beside him.", dress: "a knitted guernsey, canvas trousers, sea boots and a knitted cap", source: "Censuses (FreeCEN): hawker, 19, in 1851; fisherman, blind, in 1861 and 1871, East Teignmouth.", confidence: "confirmed" },
  },
  "@I63@": {
    work: { say: "a dealer in fish", dress: "a print dress with a full apron, a shawl crossed over the chest, and a white cap", detail: "A basket of fish on her arm.", source: "1871 census, Ivy Lane, East Teignmouth (FreeCEN): dealer in fish, 36, born Swanage, Dorset.", confidence: "confirmed" },
    place: "Teignmouth, Devon, England", here: true, year: 1871, age: 36,
    basis: "Swanage is only her birthplace; the record finds her dealing in fish at Teignmouth.",
  },
  "@I64@": {
    work: { say: "a tailoress", detail: "She holds a needle and a half-sewn jacket.", source: "1841 census, East Hayes, West Teignmouth (FreeCEN): tailoress, 35. In 1851 she is a 'hawker's wife', which is her husband's trade, not hers. The fish dealer in data/trades.json is her daughter-in-law Ellen.", confidence: "confirmed" },
    place: "Teignmouth, Devon, England", here: true, year: 1841, age: 35,
    setting: "a cottage doorway in a narrow street of West Teignmouth, Devon, the river and boats beyond",
    dress: "a plain cotton dress with a fitted bodice, a white cap, a small shawl pinned across the chest and an apron",
  },
  "@I65@": {
    work: { say: "a painter", detail: "He carries a paint pot and a brush, his apron spotted with paint.", source: "FreeREG: painter at his marriage (1849) and his daughters' baptisms (1868, 1869); 1881 census, Mill Street, Sidmouth: painter, 52. Not a bricklayer: that was his son-in-law William Henry Holmes.", confidence: "probable" },
  },
  "@I66@": { place: "Sidmouth, Devon, England", from: "Salcombe Regis", here: true, basis: "Married William Radford in 1849; at Eastern Town and Mill Street, Sidmouth, 1868-1881." },
  "@I67@": {
    work: { say: "a farm labourer", detail: "A cornfield and a hay-rick behind him.", dress: "a smock frock over a waistcoat, cord trousers and a low felt hat", source: "FreeREG, Woodnesborough, 1832: 'labourer' at his son's baptism; 1871 census: his widow is 'widow of agricultural labourer'.", confidence: "probable" },
    place: "Womenswold, Kent, England", basis: "Censuses 1841-1861 at Womenswold. The file's birthplace 'Lyminge or Womenswold' is not a place to say aloud.",
  },
  "@I68@": { place: "Womenswold, Kent, England", from: "Lyminge", here: true, basis: "With Isaac at Womenswold in the 1841-1861 censuses; born Lyminge (1871 census)." },
  "@I69@": { place: "Womenswold, Kent, England", basis: "In the household at Womenswold, 1851 census." },
  "@I70@": {
    work: { say: "a barmaid at the Powell Arms", dress: "a print dress, a white apron and a white cap", detail: "She holds a pewter tankard.", source: "1861 census, Birchington, Powell Arms (FreeCEN): Mercy Harvey, servant (barmaid), 22, born Barham, with Sarah A Harvey, 15. Probably the same sisters.", confidence: "probable" },
    place: "Birchington, Kent, England", year: 1861, age: 22,
  },
  "@I71@": { place: "Womenswold, Kent, England", basis: "In the household at Womenswold, 1851 census." },
  "@I72@": { place: "Womenswold, Kent, England", basis: "In the household at Womenswold, 1851 and 1861 censuses." },
  "@I73@": { name: "James Harvey", place: "Womenswold, Kent, England", basis: "The index page has both 'James Head' and 'James Mead' Harvey; which is this brother is not known (GEDCOM), so the middle name is not spoken." },
  "@I74@": {
    work: { say: "a servant at the Powell Arms", dress: "a plain print dress, a white apron and a white cap", source: "1861 census, Birchington, Powell Arms (FreeCEN): Sarah A Harvey, servant, 15, born Womenswold. Probably the same sister as Mercy.", confidence: "probable" },
    place: "Birchington, Kent, England", year: 1861, age: 15,
  },
  "@I75@": { place: "Womenswold, Kent, England", basis: "In the household at Womenswold, 1851 census." },
  "@I76@": { place: "Womenswold, Kent, England", basis: "In the household at Womenswold, 1851-1871 censuses." },
  "@I77@": { place: "Womenswold, Kent, England", basis: "In the household at Womenswold, 1861 census." },
  "@I78@": { place: "Whitstable, Kent, England", here: true, basis: "1911 census, Whitstable: 'Olive Warner', child, in her father Charles's household (XW69-7WL)." },
  "@I79@": {
    work: { say: "a nurse", dress: "a nurse's white uniform and cap", source: "Obituary, The Daily Gleaner, 30 May 2005: registered nurse at Woodstock NB, Windsor ON, then Head Nurse of Pediatrics at the Victoria Public Hospital, Fredericton, from 1960.", confidence: "confirmed" },
    place: "Fredericton, New Brunswick, Canada", here: true, year: 1962,
    basis: "She was born at Chipman but nursed at Woodstock, Windsor and Fredericton, never at Chipman.",
  },
  "@I80@": { place: "Windsor, Ontario, Canada", here: true, year: 1945, basis: "His son Glenn was born at Windsor in July 1945 (obituary). His own birthplace is not known." },
  "@I82@": { place: "Chipman, New Brunswick, Canada", from: "Saint John", here: true, basis: "Born and died at Saint John; married in 1907 and raised ten children at Chipman, 1908-1929." },
  "@I84@": { place: "Chipman, New Brunswick, Canada", here: true, accent: "a Maritime Canadian accent", basis: "Mother of Leslie Glenn, born Chipman 1883; the file gives her birthplace only as 'Canada', so the default setting was a street in Ontario." },
  "@I85@": { place: "Chipman, New Brunswick, Canada", from: "Ireland", here: true, year: 1850, accent: "a strong rural Irish accent of the north of Ireland, unmistakably Irish, not American or Canadian", basis: "His son Joseph was born at Chipman in November 1849; he is buried there. Born in Ireland in 1816, so at 34 his voice is still Irish." },
  "@I86@": { place: "Chipman, New Brunswick, Canada", from: "Nova Scotia", here: true, year: 1850, basis: "Her son Joseph was born at Chipman in 1849; she died there in 1903." },
  "@I90@": { place: "Chipman, New Brunswick, Canada", basis: "Born 'New Brunswick'; one of Leslie and Bella's ten children of Chipman; died at Chipman." },
  "@I91@": { place: "Chipman, New Brunswick, Canada", basis: "Born 'New Brunswick'; one of Leslie and Bella's ten children of Chipman." },
  "@I95@": { place: "Chipman, New Brunswick, Canada", basis: "Born Queens County, the county of Chipman; one of Leslie and Bella's ten children." },
  "@I96@": { place: "Chipman, New Brunswick, Canada", year: 1950, recent: true, basis: "No dates. A daughter of Leslie and Bella, whose children were born 1908-1929; living at Hampton NB in 2005, so within living memory." },
  "@I97@": { place: "Chipman, New Brunswick, Canada", year: 1950, recent: true, basis: "No dates. A son of Leslie and Bella, whose children were born 1908-1929; died before 2005. The default year, 1883, was before his parents were born." },
  "@I99@": { place: "Womenswold, Kent, England", basis: "In Isaac's household at Womenswold, 1841 census." },
  "@I100@": { place: "Womenswold, Kent, England", here: true, basis: "Father of Isaac, baptised at Womenswold in 1806." },
  "@I101@": { place: "Womenswold, Kent, England", here: true, basis: "Mother of Isaac, baptised at Womenswold in 1806; 'Sarah Beer of Womenswold' in the 1802 banns (guess)." },
  "@I102@": {
    place: "Womenswold, Kent, England", year: 1833, here: true,
    basis: "Only his baptism is known: Womenswold, 20 January 1833, son of Isaac and Rebecca (FreeREG, S45). He is not in his parents' household in 1841, so he probably died as a child. So his clip is his christening: his mother holds him and says the one thing the record gives. A grown man in 1863 would be a guess shown as fact.",
    prompt: [
      "A young mother of the 1830s holds up her baby son at the door of a small flint village church in Womenswold, Kent, on a winter's day in January 1833.",
      "",
      "Subject: an ordinary young countrywoman of about twenty, in a plain dark wool gown, a shawl crossed over her shoulders and a close white cap under a plain straw bonnet, holding a baby in a long white christening gown and a knitted shawl. An anonymous face of the time, not a likeness of any real person.",
      "",
      "Setting: the porch of a small flint village church, in a churchyard on the chalk downs of east Kent; bare trees and a grey winter sky. In the background, not with her: a farm cart in the lane and a flint barn.",
      "",
      "Action: She looks down at the baby, then turns to the camera with a shy smile. In a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice, she says: \"This is our Isaac. He was christened today, here at Womenswold.\" She rocks the baby gently.",
      "",
      "Camera: medium shot at eye level, a slow steady push-in, with her and the baby kept in the centre of the frame.",
      "",
      "Style: the look of a hand-coloured early photograph come to life: soft, muted, slightly faded colour, gentle grain. Clothes, buildings and objects true to the 1830s.",
      "",
      "Audio: her voice, with a broad Kentish country accent; a little wind and rooks in the trees. No music.",
      "",
      "No on-screen text, captions, subtitles or watermarks. Nothing modern.",
    ].join("\n"),
  },
  "@I103@": { year: 1965, age: 20, accent: "a soft Welsh border accent of the Wye valley, gently lilting", setting: "a street of a small Welsh town", basis: "Born in Wales in 1945, probably in the Hay district, where his parents had married in 1935 and lived (so his accent is that of the Welsh border there); buried at Stayner, Ontario. When he left Wales is not known, so the clip is set at 20, in Wales. His parents married at Hay in 1935 and his mother died there in 1964 (FreeBMD, probable)." },
  "@I107@": {
    work: { say: "a gardener at Howletts", detail: "He holds a spade and wears a gardener's green baize apron.", dress: "shirt sleeves, a waistcoat, cord trousers and a low felt hat", source: "FreeREG, Bekesbourne baptisms 1847-1859: Samuel Jenner, gardener, of Howletts.", confidence: "probable" },
    place: "Bekesbourne, Kent, England", here: true, year: 1850, age: 27,
    setting: "the walled kitchen garden of a country house at Bekesbourne, near Canterbury, Kent: fruit trees trained on old brick walls, rows of vegetables",
    basis: "Born about 1823 (Round 17, probable). The default setting (Hay, in Wales) and a Welsh accent came from an unrelated picture caption.",
  },
  "@I108@": { place: "Bekesbourne, Kent, England", here: true, basis: "Wife of Samuel Jenner of Howletts; buried at Bekesbourne 1854. Her birthplace is not known." },
  "@I109@": {
    work: { say: "a painter", dress: "a round felt hat, a short jacket, waistcoat, a neckerchief and trousers", detail: "He carries a paint pot and a brush, his apron spotted with paint.", source: "FreeREG: 'William Radford, painter' at his son's baptism (1828) and his son's marriage (1849).", confidence: "confirmed" },
  },
  "@I110@": { place: "Sidmouth, Devon, England", here: true, basis: "Mother at her son's baptism at Sidmouth, 1828; witness at his marriage, 1849." },
  "@I111@": {
    work: { say: "a labourer", source: "FreeREG, Salcombe Regis: 'William Denner, labourer' at his daughter's baptism (1828) and her marriage (1849).", confidence: "probable" },
    dress: "a smock frock, breeches and a round felt hat",
  },
  "@I115@": {
    work: { say: "a shoemaker", detail: "He wears a leather apron and holds a half-made boot.", dress: "shirt sleeves, a waistcoat and a cloth cap", source: "FreeREG, Beaumaris, baptism of Ann Jane Hope, 12 October 1865: father Robert Hope, shoemaker, of the Green.", confidence: "probable" },
    setting: "the Green at Beaumaris, Anglesey: the castle walls on one side, the Menai Strait and the mountains of Snowdonia across the water",
  },
  "@I121@": { place: "Forden, Montgomeryshire, Wales", here: true, accent: "a Welsh border accent of Montgomeryshire, soft and close to Shropshire speech", basis: "Born at Seaforth, Lancashire (1891 census), but raised from a baby at Llandyssil (Forden district); married there 1912; son John born Forden 1913. Shrewsbury is only where she died, in 1983." },
  "@I122@": { year: 1933, age: 20, basis: "Born Forden 1913; married at Hay in 1935, where he then lived. The clip is set at Forden before he married." },
  "@I123@": { year: 1934, age: 19, basis: "Born Swindon 1915; married at Hay in 1935. The clip is set at Swindon before she married." },
  "@I104@": { asked: "Mat asked for a clip of everyone in the tree (11 Dec 2026).", place: "Ontario, Canada", year: 1986, age: 14,
    setting: "a quiet residential street in a small Ontario town in the mid-1980s, clapboard houses and maple trees",
    dress: "mid-1980s teenage clothes: jeans, a loose sweatshirt and white sneakers",
    basis: "Died in 1987 aged 15 and buried at Stayner, Ontario (Find a Grave 269493309). She died young, so she says only her name; the clip is set the year before, at 14, in an Ontario town." },
  "@I124@": { place: "Ontario, Canada", here: true, year: 1950, age: 35, recent: true, accent: "a Canadian accent", setting: "a quiet residential street in a small Ontario town, clapboard houses and maple trees", basis: "Carol's mother, named by Mat (9 Dec 2026). No place or date is in the record: Carol and her sister Daphne (born 1939, died at Kingston, Ontario) are Canadian, and Carol lived at Stayner, Ontario, so the clip is set in an Ontario town in 1950, when both her daughters were born; her age is a guess. A photo clip would be better if the family has one: they gave one of her husband." },
  "@I125@": { recent: true, basis: "Presumed deceased (guess): father of a woman born in the 1940s, so probably died within living memory. Place unknown." },
  "@I126@": { place: "Swindon, Wiltshire, England", from: "Wincanton", here: true, basis: "At Swindon in 1891 and 1901; married and died there." },
  "@I127@": { place: "Swindon, Wiltshire, England", here: true, accent: "a West Country accent", basis: "Born Waltham Cross 1886; at Swindon from 1891 (aged 4); married and died there." },
  "@I128@": {
    work: { say: "a shoemaker", detail: "He wears a leather apron and holds a half-made boot.", dress: "shirt sleeves, a waistcoat and a cloth cap", source: "1891 census, 21 Rushy Platt, Swindon (FreeCEN): shoemaker, 30, born Bristol.", confidence: "probable" },
    place: "Swindon, Wiltshire, England", from: "Bristol", here: true,
  },
  "@I129@": { name: "Alice Griffiths", place: "Swindon, Wiltshire, England", here: true, year: 1891, basis: "Wife of John Griffiths at Swindon in 1891 and 1901; her maiden name is unknown, so she speaks her married name." },
  "@I130@": { name: "Tomozine Kemp", place: "Swindon, Wiltshire, England", basis: "Born Swindon; Mrs Kemp until she married Charles White in 1889; maiden name unknown." },
  "@I132@": { place: "Llandyssil, Montgomeryshire, Wales", here: true, year: 1880, basis: "Husband of Mary Matilda Owen of Llandyssil; their daughter Ellen was born about 1876 (1891 census). He died before 1891, when Mary was a widow. His birthplace and age are not known." },
  "@I133@": { place: "", setting: "a quiet residential street in a Canadian town", basis: "Her birthplace is not in the file. She moved to Kingston only at 82, so 'from Kingston' was wrong." },
};

const commonWork = json("data/common-work.json").entries.map((entry) => ({ ...entry, test: new RegExp(entry.place, "i") }));
const commonFor = (place, sex, year) => commonWork.find((entry) => entry.test.test(place || "") && (!entry.sex || entry.sex === sex) && year >= entry.from && year <= entry.to) || null;

// Settings named by a place the film's gazetteer does not know.
const LOCAL_SETTING = [
  [/birchington/i, "the square at Birchington, near Margate, on the north Kent coast: flint cottages and a coaching inn"],
  [/bekesbourne/i, "a lane at Bekesbourne, near Canterbury, Kent: hop gardens, a flint church and the park of a country house"],
  [/barham/i, "the village of Barham on the chalk downs of east Kent: flint cottages, cornfields and the downs behind"],
  [/salcombe regis/i, "the combe at Salcombe Regis, near Sidmouth, Devon: a small stone church, red-earth fields and green hills running down to the sea"],
  [/llandyssil/i, "the parish of Llandyssil, near Montgomery, in the Welsh border hills: small hill farms, hedged fields and a stone church"],
];

const words = (text) => text.split(/\s+/).filter(Boolean).length;

// Every recorded trade or OCCU line must have a spoken form above, and nothing else may.
const checks = [];
for (const person of archive.people) {
  if (person.living) continue;
  const rec = RECORD[person.id];
  const occu = person.publicFacts.some((fact) => fact.tag === "OCCU");
  const traded = tradesFor(content, person.id).recorded.length > 0;
  if ((occu || traded) && !rec?.work) checks.push(`${person.id} ${person.displayName}: the record gives work but RECORD has no 'work' for them`);
}
for (const id of Object.keys(RECORD)) if (!archive.byId.has(id)) checks.push(`${id}: in RECORD but not in the GEDCOM`);
else if (archive.byId.get(id).living) checks.push(`${id}: in RECORD but living`);

// Accents are by where a person grew up (their birthplace, or a record's "from"), not where
// they died. Each is named plainly and broadly, as an ordinary person of the place spoke:
// a video model asked only for "a Kentish accent" tended to give a polished, RP voice.
const ACCENTS = [
  [/new zealand|christchurch|dunedin|lyttelton|auckland|taranaki/i, "a New Zealand accent"],
  [/new brunswick|nova scotia|chipman|saint john|fredericton|quispamsis/i, "a Maritime Canadian accent, from New Brunswick"],
  [/ontario|canada|vancouver|british columbia/i, "a Canadian accent"],
  [/anglesey|beaumaris/i, "a North Wales accent, lilting and Welsh"],
  // Eastern Montgomeryshire and the Wye valley round Hay were English-speaking border country
  // by the 1800s: their speech is soft and close to Shropshire and Herefordshire, not a strong lilt.
  [/forden|llandyssil|montgomery|welshpool/i, "a Welsh border accent of Montgomeryshire, soft and close to Shropshire speech"],
  [/\bhay\b|brecknock|radnor/i, "a soft Welsh border accent of the Wye valley, gently lilting"],
  [/wales|\bllan/i, "a lilting Welsh accent"],
  [/shrewsbury|shropshire/i, "a Shropshire accent"],
  [/devon|sidmouth|teignmouth|totnes|newton abbot|torquay|exeter|salcombe/i, "a broad Devon accent, a rolling West Country burr"],
  [/kent|whitstable|canterbury|blean|seasalter|harbledown|dover|margate|faversham|womenswold|barham|sandwich|lyminge|tunstall|bekesbourne|woodnesborough|birchington/i, "a broad Kentish country accent, the plain working speech of east Kent, not a polished or RP voice"],
  [/swindon|wiltshire|bristol|gloucester|cirencester|somerset|wincanton|dorset|swanage/i, "a broad West Country burr"],
  [/london|middlesex|surrey|hertford|greenwich|epsom/i, "a London accent"],
  [/singapore/i, "an English accent"],
  [/lancashire|seaforth|cheshire|liverpool/i, "a Lancashire accent"],
  [/edinburgh|scotland/i, "a Scottish accent"],
  [/ireland|cork|dublin/i, "an Irish accent"],
];
const accentFor = (place) => ACCENTS.find(([test]) => test.test(place || ""))?.[1] || "";

// Lines written from each person's record, to say something true and particular about them.
const CLIP_LINES = (() => {
  try { return JSON.parse(readFileSync(new URL("../data/clip-lines.json", import.meta.url), "utf8")).lines || {}; } catch { return {}; }
})();
const flow = [];
const out = [];
const lines = [];
let count = 0;
let living = 0;
let held = 0;
for (const person of archive.people) {
  if (person.living) {
    living += 1;
    continue;
  }
  const script = filmScript(person, { archive, content, kinship, pictures });
  if (!script) continue;
  const rec = RECORD[person.id] || {};
  const work = rec.work || null;
  const span = lifespan(person);
  const first = script.shots[0];
  // A painted stand-in is never a start frame: only a real, credited picture is.
  // It must also show about the clip's own time: a photograph of 1900 is no start for a clip of 1722.
  const startFrame = script.shots.find((shot) => !shot.painted) || null;
  const birthPlace = (person.publicFacts.find((fact) => fact.tag === "BIRT" && fact.place) || person.publicFacts.find((fact) => fact.place))?.place || "";
  const place = rec.place ?? birthPlace;
  const sex = script.sex;
  // Grown, about thirty, and never in or after the year they died.
  const defaultYear = span?.from ? Math.min(span.from + 30, (span.to ?? 2026) - 2) : first.year;
  const year = rec.year || defaultYear;
  const frameYear = startFrame ? pictureYear(pictures.find((meta) => meta.file === startFrame.file) || {}) : null;
  const frame = startFrame && frameYear && Math.abs(frameYear - year) <= 20 ? startFrame : null;
  const grown = !(span?.from && span?.to && span.to - span.from < 18);
  if (grown && span?.to && year > span.to) checks.push(`${person.id} ${script.name}: the clip year ${year} is after their death (${span.to})`);
  if (grown && span?.from && year < span.from + 15) checks.push(`${person.id} ${script.name}: the clip year ${year} is before they were grown`);
  const dress = work?.dress || rec.dress || dressFor(year, sex, `${place} ${rec.setting || ""}`);
  const detail = work?.detail || "";
  // The age in the clip is the age in its year, wherever the record gives a birth year.
  const age = rec.age ?? (span?.from ? year - span.from : null);
  const adult = age !== null ? `about ${age} years old` : "an adult";
  const who = sex === "F" ? (age !== null && age < 18 ? "girl" : "woman") : (age !== null && age < 18 ? "boy" : "man");
  const recent = rec.recent || Boolean(span?.to && span.to >= 1990);
  // A child who died young gets no clip, unless the family asked for one (rec.asked).
  const young = span?.from && span?.to && span.to - span.from < 18 && !rec.asked;
  // A clip that should not be made: a family photo clip exists, or the record cannot carry one.
  const hold = photoClips.has(person.id) ? "A clip made from a family photo is already on the site (data/imagined.json), so no imagined clip is needed." : rec.hold || "";
  count += 1;
  const look = lookFor(year);
  const he = sex === "F" ? "she" : "he";
  const his = sex === "F" ? "her" : "his";
  const him = sex === "F" ? "her" : "him";
  const He = he[0].toUpperCase() + he.slice(1);
  // A registration district is no one's home town: say the county instead ("from Kent").
  const town = (cleanPlace(place || "").split(",").map((part) => part.trim()).find((part) => part && !/district|registration|cemetery|churchyard|crematorium|burial/i.test(part)) || "").replace(/^the /i, "");
  const common = work || rec.asked ? null : commonFor(place, sex, year);
  const settingBase = rec.setting || LOCAL_SETTING.find(([test]) => test.test(place))?.[1] || settingFor(place) || (rec.place === undefined ? settingFor(script.shots.map((shot) => shot.caption).join(" ")) : "") || "a street or field of the time and region";
  const setting = common ? `${settingBase}. In the background, not with ${him}: ${common.background}` : settingBase;
  const named = rec.name || (script.name && !/\[|unknown/i.test(script.name));
  // Spoken without middle initials: "Marjorie T V Griffiths" says "Marjorie Griffiths".
  const spokenName = rec.name || String(script.name || "").split(/\s+/).filter((word, i, all) => i === 0 || i === all.length - 1 || !/^[A-Z]\.?$/.test(word)).join(" ");
  // Where they are: "from Whitstable" if born there, "here in Chipman" if they lived there.
  const where = !town ? "" : rec.from ? `, from ${rec.from}, here in ${town}` : rec.here ? `, here in ${town}` : `, from ${town}`;
  // What they say: their name, their work where the record gives it, and their town;
  // or, with no work in the record, what work was usual there and then.
  const hello = greetingFor(year);
  let line = !named ? ""
    : work ? `${hello} I'm ${spokenName}, ${work.say}${town ? `, ${rec.from ? `from ${rec.from}, ` : ""}here in ${town}` : ""}.`
    : common ? `${hello} I'm ${spokenName}${where}, ${common.say}.`
    : `${hello} I'm ${spokenName}${where}.`;
  // A line written for this person from their record (data/clip-lines.json) is said instead.
  const told = CLIP_LINES[person.id.replace(/@/g, "")];
  if (named && told?.line) line = told.line;
  // A two-word greeting that makes the line too long to say is left off.
  if (line && words(line) > 20 && line.startsWith(hello)) line = line.slice(hello.length).trim();
  if (line && words(line) > 20) checks.push(`${person.id} ${spokenName}: the line is ${words(line)} words, too long to say in six seconds`);
  // Where the record names no place, no accent is guessed.
  const accent = rec.accent || accentFor(rec.from || "") || accentFor(birthPlace) || accentFor(place) || accentFor(settingBase) || "";
  const sounds = /shore|beach|harbour|sea\b|coast|bay|quays|seafront|mudflats|strait/i.test(settingBase) ? "gulls and small waves" : /street|market|town|square/i.test(settingBase) ? streetSounds(year) : "birdsong and a little wind";
  // "The 1700s" could be read as the whole century: the first decade is named in full.
  const tens = Math.floor(year / 10) * 10;
  const decade = tens % 100 === 0 ? `decade ${tens}-${tens + 9}` : `${tens}s`;
  lines.push({ id: person.id.replace(/@/g, ""), name: script.name, years: script.years, place: town, year, line, work: work ? { say: work.say, source: work.source, confidence: work.confidence } : null, common: common ? { id: common.id, say: common.say, basis: common.basis } : null, basis: rec.basis || "", told: told ? { source: told.source || "", basis: told.basis || "" } : null, young: Boolean(young), recent });
  const prompt = rec.prompt || [
    `An ordinary ${who} of the ${decade} waves and introduces ${sex === "F" ? "herself" : "himself"}${town ? ` in ${town}` : ""}, in about ${year}.`,
    "",
    `Subject: an ordinary ${who}, ${adult}, in ${dress}. ${detail} An anonymous face of the time, not a likeness of any real person.`.replace(/\s+/g, " "),
    "",
    `Setting: ${setting}.`,
    "",
    line
      ? `Action: ${he} turns to the camera, smiles a little and raises one hand in a friendly wave. ${accent ? `In ${accent}, ${he}` : He} says: "${line}" ${He} lowers ${his} hand and stands at ease.`
      : `Action: ${he} turns to the camera, smiles a little and raises one hand in a friendly wave, then lowers it and stands at ease. ${He} does not speak.`,
    "",
    `Camera: medium-wide shot at eye level, a slow steady push-in, with ${him} kept in the centre of the frame.`,
    "",
    `Style: ${look}. Clothes, buildings and objects true to the ${decade}.`,
    "",
    `Audio: ${line ? `${his} voice${accent ? `, with ${accent.split(",")[0]}` : ""}; ` : ""}${sounds}. No music.`,
    "",
    "No on-screen text, captions, subtitles or watermarks. Nothing modern.",
  ].join("\n").replace(/^Action: (\w)/m, (m, c) => `Action: ${c.toUpperCase()}`);
  if (!young && hold) held += 1;
  if (!young && !hold) flow.push({ id: person.id.replace(/@/g, ""), title: `${script.name} (${script.years})`, recent, prompt });
  out.push(`## ${script.name} (${script.years})

${script.kin ? `${script.kin}. ` : ""}Record id \`${person.id}\`.${young ? "\n\n**No prompt: died young. Left to the family.**" : ""}${!young && hold ? `\n\n**Not in the list to make: ${hold}**` : ""}${recent ? "\n\n> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share." : ""}

What the site's film says, from the record:
${[script.intro, ...script.shots.map((shot) => shot.line + (shot.note ? ` _(${shot.note.toLowerCase()})_` : "")).filter(Boolean), script.kinLine].filter(Boolean).map((line) => `- ${line}`).join("\n")}
${young || hold ? "" : `
${frame ? `Start frame (optional, for image-to-video): \`assets/images/${frame.file}\`: ${frame.caption}. ${frame.credit}${/BY-SA/i.test(frame.license) ? " Share-alike: a video made from it must carry the same licence and credit." : ""}` : "No credited picture of this place within twenty years of the clip's year is in the archive yet: make the clip from the prompt alone."}

**Prompt**

${prompt.split("\n").map((row) => `> ${row}`.trimEnd()).join("\n")}

Save as \`assets/films/${person.id.replace(/@/g, "")}.mp4\` (cropped square, under 1.5 MB, with its sound):

\`\`\`bash
ffmpeg -i ${person.id.replace(/@/g, "")}.mp4 -t 10 -vf "crop='min(iw,ih)':'min(iw,ih)',scale=720:720,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart assets/films/${person.id.replace(/@/g, "")}.mp4
\`\`\`

Then add to \`data/imagined.json\` under \`people\`:

\`\`\`json
"${person.id.replace(/@/g, "")}": { "video": "assets/films/${person.id.replace(/@/g, "")}.mp4", "note": "Imagined with Google Flow from the prompt in docs/video-prompts.md: an ordinary ${who} of the time and place, not a likeness.", "credit": "Generated with Google Flow, <month year>." }
\`\`\`
`}`);
}

// Living people with no family photo get an imagined clip too, at Mat's wish ("no photos of
// those people, make it up", 11 Dec 2026). Given name only, an age in decades, a setting
// no nearer than the country, and the accent of where their family is. They say only what
// the tree shows of them: whose brother, sister, husband or child they are. A family photo
// clip, once made, takes the place of this one.
const LIVING_SETTINGS = {
  england: "a quiet residential street in an English town today, brick houses and small front gardens",
  nz: "a quiet suburban street in a New Zealand city today, low houses, gardens and hills beyond",
  canada: "a quiet residential street in a Canadian town today, clapboard houses and maple trees",
};
const LIVING = {
  "@I11@": { age: "in her seventies", in: "england", accent: "an English accent", line: "Hello. I'm Liz, David and Rosemary's sister.", basis: "A daughter of Wallace and Florence Harvey, as are David and Rosemary (the tree)." },
  "@I12@": { age: "in his eighties", in: "nz", accent: "a New Zealand accent", line: "Hello. I'm Ted, Mary Regan's husband.", basis: "Mary Regan's husband (the tree); she lived at Christchurch. His accent is a guess from that." },
  "@I23@": { age: "in his sixties", in: "canada", accent: "a Canadian accent: the everyday North American English of Canada, not a British accent", line: "Hello. I'm Richard.", basis: "Alison's husband and Skye's birth father (the tree); Canadian, as Alison is. Only his name is said." },
  "@I34@": { age: "in his eighties", in: "england", accent: "a soft Devon accent, a gentle West Country burr", line: "Hello. I'm Peter, Mary's brother. We grew up in Devon.", basis: "A son of Ernest Holmes and Charlotte Nathan, Mary Regan's parents, who lived in south Devon (FreeBMD; the tree)." },
  "@I35@": { age: "in her eighties", in: "england", accent: "a soft Devon accent, a gentle West Country burr", line: "Hello. I'm Jean, Mary's sister. We grew up in Devon.", basis: "A daughter of Ernest Holmes and Charlotte Nathan, Mary Regan's parents, who lived in south Devon (FreeBMD; the tree)." },
  "@I36@": { age: "in his eighties", in: "england", accent: "an English accent", line: "Hello. I'm Anthony, Brian Bishop's brother.", basis: "A son of Brian Bishop's parents (the tree); Brian was born in Kent in 1936." },
  "@I87@": { age: "in her seventies", in: "canada", accent: "a Canadian accent: the everyday North American English of Canada, not a British accent", line: "Hello. I'm Cheryl, Glenn Stevens's sister.", basis: "A daughter of George Stevens and Ferne Glenn, Glenn's parents, and Whitney's mother (the tree)." },
  "@I117@": { age: "in his sixties", in: "nz", accent: "a New Zealand accent", line: "Hello. I'm Trevor, Jenny's husband.", basis: "Jenny's husband, father of Charlotte and Tori (the tree); New Zealand, as they are." },
  "@I134@": { age: "about sixty", in: "canada", accent: "a Canadian accent: the everyday North American English of Canada, not a British accent", line: "Hello. I'm Roy, Daphne Kingsbury's son.", basis: "Daphne Jean Kingsbury's son (the tree; her obituary); she lived and died in Ontario." },
  "@I135@": { age: "about sixty", in: "canada", accent: "a Canadian accent: the everyday North American English of Canada, not a British accent", line: "Hello. I'm Julie, Daphne Kingsbury's daughter.", basis: "Daphne Jean Kingsbury's daughter (the tree; her obituary); she lived and died in Ontario." },
};
let livingMade = 0;
for (const [id, rec] of Object.entries(LIVING)) {
  const person = archive.byId.get(id);
  if (!person) { checks.push(`${id}: in LIVING but not in the GEDCOM`); continue; }
  if (!person.living) { checks.push(`${id}: in LIVING but not living`); continue; }
  if (photoClips.has(id)) continue;
  const sex = person.sex === "F" ? "F" : "M";
  const he = sex === "F" ? "she" : "he";
  const He = he[0].toUpperCase() + he.slice(1);
  const his = sex === "F" ? "her" : "his";
  const him = sex === "F" ? "her" : "him";
  const who = sex === "F" ? "woman" : "man";
  const given = person.givn || person.displayName;
  if (!rec.line.includes(`I'm ${given}`)) checks.push(`${id}: the line does not say the given name ${given}`);
  if (words(rec.line) > 20) checks.push(`${id} ${given}: the line is ${words(rec.line)} words, too long to say in six seconds`);
  const prompt = [
    `An ordinary ${who} of today waves and introduces ${sex === "F" ? "herself" : "himself"}, in ${new Date().getFullYear()}.`,
    "",
    `Subject: an ordinary ${who}, ${rec.age}, in everyday clothes of today. An anonymous face, not a likeness of any real person.`,
    "",
    `Setting: ${LIVING_SETTINGS[rec.in]}.`,
    "",
    `Action: ${He} turns to the camera, smiles a little and raises one hand in a friendly wave. In ${rec.accent}, ${he} says: "${rec.line}" ${He} lowers ${his} hand and stands at ease.`,
    "",
    `Camera: medium-wide shot at eye level, a slow steady push-in, with ${him} kept in the centre of the frame.`,
    "",
    `Style: ${lookFor(9999)}.`,
    "",
    `Audio: ${his} voice, with ${rec.accent.split(/[:,]/)[0]}; the quiet sounds of a street. No music.`,
    "",
    "No on-screen text, captions, subtitles or watermarks.",
  ].join("\n");
  livingMade += 1;
  lines.push({ id: id.replace(/@/g, ""), name: given, years: "living", place: "", year: new Date().getFullYear(), line: rec.line, work: null, common: null, basis: rec.basis, told: null, young: false, recent: true });
  flow.push({ id: id.replace(/@/g, ""), title: `${given} (living)`, recent: true, prompt });
  out.push(`## ${given} (living)

Record id \`${id}\`. No family photo: an imagined clip, at the family's wish. ${rec.basis}

**Prompt**

${prompt.split("\n").map((row) => `> ${row}`.trimEnd()).join("\n")}
`);
}

const head = `# Ten-second video prompts

One prompt for each of the ${count} people in the file who have died and whom the record can date. Made by \`node scripts/video-prompts.mjs\` from the same facts as the site's own films; run it again after the GEDCOM changes. Living people get a clip from a family photo (\`scripts/make-photo-clips.mjs\`); the ${livingMade} with no photo get an imagined one, from the \`LIVING\` table, at the family's wish, and the other ${living - livingMade} none here. ${held} more are held back and left out of the list to make, each with its reason: a clip from a family photo already exists, or the record cannot carry a clip.

How to use them:

1. In Google Flow choose **Text to Video**, **Veo 3 (Quality)**, **landscape 16:9**, and paste a prompt. The person is kept in the centre because the site crops each clip to its circle. All the prompts, ready to paste one after another, are in \`docs/flow-prompts.txt\`.
2. Keep a clip only if it fits the record: the right century, place and kind of clothes, and the right name spoken. Nothing in a clip is evidence.
3. Download it and rename it to the record id shown with its prompt, such as \`I39.mp4\`.
4. Compress it with the \`ffmpeg\` line, save it under \`assets/films/\`, and add the \`data/imagined.json\` entry. Run \`node scripts/validate.mjs\`. Or send the renamed clips to Claude in zips of 30 MB or less (see the top of \`docs/flow-prompts.txt\`).
5. The site then plays the clip in place of the person's own film, labelled **Imagined · AI · not a likeness**, with a button back to the film. **Voice** turns its sound on.

A living person's imagined clip says only their given name and what the tree shows of them. For someone within living memory, ask the family first.

What each person says they did comes only from their own record (the \`RECORD\` table in \`scripts/video-prompts.mjs\`, which cites it). Where the record gives no work, they say instead what work was common in their place and time, from \`data/common-work.json\`, and that work is shown in the background, never on them. Run \`node scripts/video-prompts.mjs --lines\` to see every line with its source or basis; \`docs/clip-review.md\` is the review of the spoken jobs, and \`docs/history-review.md\` the review of dress, setting, look, sound and accent by date (December 2026).

`;
mkdirSync(new URL("docs/", root), { recursive: true });
writeFileSync(new URL("docs/video-prompts.md", root), `${head}${out.join("\n---\n\n")}\n`);
const block = (item, i) => `==== ${String(i + 1).padStart(3, "0")} · ${item.id} · ${item.title} · save as ${item.id}.mp4\n\n${item.prompt}\n`;
const now = flow.filter((item) => !item.recent);
const later = flow.filter((item) => item.recent);
const flowHead = `GOOGLE FLOW PROMPTS: one clip per person in the family file who has died, then the living with no photo (${flow.length}).
Made by node scripts/video-prompts.mjs from the same facts as the site's films. At the end, imagined clips for the living people with no family photo, at the family's wish.

Flow makes one clip per prompt; it cannot batch them or zip them. For each block below:
  1. Flow: Text to Video, Veo 3 (Quality), landscape 16:9. Paste everything under the ==== line.
  2. Keep the clip only if the name is spoken right and the time and place look right.
  3. Download it and rename it to the "save as" name, such as I39.mp4.

To send them back in zips of 30 MB or less (macOS or Linux), in the folder of renamed clips:

  n=1; size=0; for f in I*.mp4; do s=$(wc -c < "$f"); if [ $((size + s)) -gt 30000000 ] && [ $size -gt 0 ]; then n=$((n + 1)); size=0; fi; zip -q -0 "flow-clips-$n.zip" "$f"; size=$((size + s)); done; ls -lh flow-clips-*.zip

Each clip from Flow is about 6 MB, so each zip holds four or five.

The last ${later.length} people died within living memory: the family will have real photographs. Ask them first.

`;
writeFileSync(new URL("docs/flow-prompts.txt", root), `${flowHead}${now.map(block).join("\n")}\n==== WITHIN LIVING MEMORY: ASK THE FAMILY FIRST ====\n\n${later.map((item, i) => block(item, now.length + i)).join("\n")}`);
console.log(`Wrote docs/video-prompts.md: ${count} prompts for the dead; ${livingMade} of the ${living} living, those with no family photo, imagined.`);
writeFileSync(new URL("docs/flow-prompts.json", root), `${JSON.stringify({ about: "The prompts of docs/flow-prompts.txt, for scripts/make-clips.mjs. Made by node scripts/video-prompts.mjs.", prompts: flow }, null, 2)}\n`);
console.log(`Wrote docs/flow-prompts.txt: ${now.length} prompts, then ${later.length} within living memory.`);
for (const check of checks) console.warn(`Check: ${check}`);
// node scripts/video-prompts.mjs --lines prints every spoken line, with its record or its basis, for review.
if (process.argv.includes("--lines")) console.log(JSON.stringify(lines, null, 2));

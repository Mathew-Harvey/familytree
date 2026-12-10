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
import { cleanPlace, filmScript, placeKeys } from "../js/lifefilm.js";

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

const LOOK = {
  engraving: "the look of an eighteenth-century engraving gently brought to life: muted earth colours, fine line texture, soft daylight",
  sepia: "the look of a Victorian or Edwardian photograph brought to life: warm sepia tone, soft edges, faint grain and flicker",
  silver: "the look of black-and-white film of the 1910s to 1940s: silver grain, gentle flicker, slightly fast movement",
  kodachrome: "the look of a 1950s or 1960s colour home movie: warm, saturated colour, soft grain",
  colour: "the look of a modern colour home video: natural light, steady camera",
};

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

const DRESS = {
  M: {
    top: "a dark jacket, waistcoat, a neckerchief and a low-crowned felt hat",
    bowler: "a tweed jacket, waistcoat, collar and tie, and a bowler hat",
    cap: "a flat cap, jacket and waistcoat",
    seacap: "a seaman's cap, thick jersey and heavy jacket",
    tricorn: "a tricorn hat, a long-skirted coat, breeches, stockings and buckled shoes",
    brim: "a broad-brimmed felt hat, a long plain coat, breeches and stockings",
    trilby: "a trilby hat and a plain suit of the 1950s",
    "": "everyday clothes of the time",
  },
  F: {
    bonnet: "a bonnet, a shawl and a long full-skirted dress",
    mob: "a white linen cap, laced bodice, apron and long full skirt",
    coif: "a white linen coif and a plain full-skirted gown",
    wide: "a high-collared blouse, a long skirt and a wide-brimmed hat",
    cloche: "a cloche hat and a loose dress of the 1920s",
    "": "everyday clothes of the time",
  },
};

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
    place: "Christchurch, New Zealand", here: true, year: 1975,
    basis: "Cemetery record: 44 years in New Zealand at his death in 2010, so in New Zealand from about 1966. A chef lecturer in the 1970s and 1980s.",
  },
  "@I6@": { year: 1956, basis: "Married at Totnes in 1956, aged 18; born in the Totnes district in 1937. The clip is set before she left Devon." },
  "@I7@": {
    name: "Phil Harvey", place: "Whitstable, Kent, England", year: 1965, age: 30, recent: true,
    basis: "Philip E Harvey, born Dec quarter 1935, Blean district, mother's maiden name Child (FreeBMD, confirmed in data/people-public.md). Death not found, probably after 1999: within living memory.",
  },
  "@I14@": {
    work: { say: "a carpenter, builder and undertaker, and a local historian", dress: "shirt sleeves, a waistcoat and a tie", detail: "He wears a carpenter's apron.", source: "GEDCOM OCCU; Archaeologia Cantiana 122 obituary (apprenticed carpenter); CCA-U467 (joined his grandfather's building and undertaking firm, bought the undertaking business 1945); KAS obituary (Whitstable Historical Society 1947, books 1971-1993).", confidence: "confirmed" },
    year: 1950, basis: "By 1950 he held the firm and had founded the Historical Society, so all four words are true at the clip's date.",
  },
  "@I15@": { place: "Whitstable, Kent, England", here: true, basis: "Wife of Wallace Harvey of Whitstable from 1934 (FreeBMD, Blean). Her birth was at Epsom, Surrey (probable)." },
  "@I17@": { place: "Whitstable, Kent, England", here: true, basis: "1911 census, Whitstable (FamilySearch, S19). Born at Womenswold." },
  "@I32@": { place: "Newton Abbot, Devon, England", here: true, basis: "Married in the Newton Abbot district in 1924. Born at St Thomas, Exeter, in 1900." },
  "@I33@": { place: "Teignmouth, Devon, England", basis: "Born Teignmouth (1911 census, S27); 'Newton Abbot' is only the registration district." },
  "@I39@": {
    work: { say: "a carpenter, then a builder and undertaker", detail: "He wears a carpenter's apron, sawdust on his sleeves.", source: "1871 census (FreeCEN): carpenter, 18. CCA-U467: builder and undertaker.", confidence: "confirmed" },
  },
  "@I41@": {
    work: { say: "a mariner", detail: "He has the weathered look of a working sailor.", dress: "a seaman's cap, thick jersey and heavy jacket", source: "1871 census (FreeCEN): mariner, 63.", confidence: "confirmed" },
  },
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
    work: { say: "a bricklayer", detail: "A half-built brick wall behind him, a trowel in his other hand.", source: "Marriage, Sidmouth, 26 January 1891 (FreeREG): brick layer, 24; his father William Holmes, brick layer.", confidence: "confirmed" },
  },
  "@I59@": { year: 1891, age: 22, basis: "Only her baptism (1868) is dated, so the default set the clip in the year she was a baby. Set at her marriage at Sidmouth in 1891." },
  "@I60@": {
    work: { say: "a fisherman", detail: "Nets and a small boat beside him.", dress: "a knitted guernsey, canvas trousers and a cloth cap", source: "1891 census, Park Street, West Teignmouth (FreeCEN): fisherman, 26.", confidence: "confirmed" },
    place: "Teignmouth, Devon, England", basis: "Born East Teignmouth; at West Teignmouth in 1891. One town.",
  },
  "@I61@": { place: "Teignmouth, Devon, England", from: "Beaumaris", here: true, basis: "1891 census, West Teignmouth: wife of Charles, born Beaumaris. Married at Newton Abbot district in 1886." },
  "@I62@": {
    work: { say: "a hawker, then a fisherman", detail: "Nets and a small boat beside him.", dress: "a knitted guernsey, canvas trousers and a cloth cap", source: "Censuses (FreeCEN): hawker, 19, in 1851; fisherman, blind, in 1861 and 1871, East Teignmouth.", confidence: "confirmed" },
  },
  "@I63@": {
    work: { say: "a dealer in fish", detail: "A basket of fish on her arm.", source: "1871 census, Ivy Lane, East Teignmouth (FreeCEN): dealer in fish, 36, born Swanage, Dorset.", confidence: "confirmed" },
    place: "Teignmouth, Devon, England", here: true, year: 1871, age: 36,
    basis: "Swanage is only her birthplace; the record finds her dealing in fish at Teignmouth.",
  },
  "@I64@": {
    work: { say: "a tailoress", detail: "She holds a needle and a half-sewn jacket.", source: "1841 census, East Hayes, West Teignmouth (FreeCEN): tailoress, 35. In 1851 she is a 'hawker's wife', which is her husband's trade, not hers. The fish dealer in data/trades.json is her daughter-in-law Ellen.", confidence: "confirmed" },
    place: "Teignmouth, Devon, England", here: true, year: 1841, age: 35,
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
  "@I84@": { place: "Chipman, New Brunswick, Canada", here: true, basis: "Mother of Leslie Glenn, born Chipman 1883; the file gives her birthplace only as 'Canada', so the default setting was a street in Ontario." },
  "@I85@": { place: "Chipman, New Brunswick, Canada", from: "Ireland", here: true, year: 1850, basis: "His son Joseph was born at Chipman in November 1849; he is buried there." },
  "@I86@": { place: "Chipman, New Brunswick, Canada", from: "Nova Scotia", here: true, year: 1850, basis: "Her son Joseph was born at Chipman in 1849; she died there in 1903." },
  "@I90@": { place: "Chipman, New Brunswick, Canada", basis: "Born 'New Brunswick'; one of Leslie and Bella's ten children of Chipman; died at Chipman." },
  "@I91@": { place: "Chipman, New Brunswick, Canada", basis: "Born 'New Brunswick'; one of Leslie and Bella's ten children of Chipman." },
  "@I95@": { place: "Chipman, New Brunswick, Canada", basis: "Born Queens County, the county of Chipman; one of Leslie and Bella's ten children." },
  "@I96@": { place: "Chipman, New Brunswick, Canada", year: 1950, recent: true, basis: "No dates. A daughter of Leslie and Bella, whose children were born 1908-1929; living at Hampton NB in 2005, so within living memory." },
  "@I97@": { place: "Chipman, New Brunswick, Canada", year: 1950, recent: true, basis: "No dates. A son of Leslie and Bella, whose children were born 1908-1929; died before 2005. The default year, 1883, was before his parents were born." },
  "@I99@": { place: "Womenswold, Kent, England", basis: "In Isaac's household at Womenswold, 1841 census." },
  "@I100@": { place: "Womenswold, Kent, England", here: true, basis: "Father of Isaac, baptised at Womenswold in 1806." },
  "@I101@": { place: "Womenswold, Kent, England", here: true, basis: "Mother of Isaac, baptised at Womenswold in 1806; 'Sarah Beer of Womenswold' in the 1802 banns (guess)." },
  "@I102@": { place: "Womenswold, Kent, England", year: 1863, basis: "Only his baptism (1833) is dated, so the default set the clip in the year he was a baby. He may have died young (not in the 1841 list)." },
  "@I107@": {
    work: { say: "a gardener at Howletts", detail: "He holds a spade and wears a gardener's green baize apron.", dress: "shirt sleeves, a waistcoat, cord trousers and a low felt hat", source: "FreeREG, Bekesbourne baptisms 1847-1859: Samuel Jenner, gardener, of Howletts.", confidence: "probable" },
    place: "Bekesbourne, Kent, England", here: true, year: 1850,
    setting: "the walled kitchen garden of a country house at Bekesbourne, near Canterbury, Kent: fruit trees trained on old brick walls, rows of vegetables",
    basis: "The default setting (Hay, in Wales) and a Welsh accent came from an unrelated picture caption.",
  },
  "@I108@": { place: "Bekesbourne, Kent, England", here: true, basis: "Wife of Samuel Jenner of Howletts; buried at Bekesbourne 1854. Her birthplace is not known." },
  "@I109@": {
    work: { say: "a painter", detail: "He carries a paint pot and a brush, his apron spotted with paint.", source: "FreeREG: 'William Radford, painter' at his son's baptism (1828) and his son's marriage (1849).", confidence: "confirmed" },
  },
  "@I110@": { place: "Sidmouth, Devon, England", here: true, basis: "Mother at her son's baptism at Sidmouth, 1828; witness at his marriage, 1849." },
  "@I111@": {
    work: { say: "a labourer", source: "FreeREG, Salcombe Regis: 'William Denner, labourer' at his daughter's baptism (1828) and her marriage (1849).", confidence: "probable" },
    dress: "a smock frock, breeches and a round felt hat",
  },
  "@I115@": {
    work: { say: "a shoemaker", detail: "He wears a leather apron and holds a half-made boot.", dress: "shirt sleeves, a waistcoat and a cloth cap", source: "FreeREG, Beaumaris, baptism of Ann Jane Hope, 12 October 1865: father Robert Hope, shoemaker, of the Green.", confidence: "probable" },
  },
  "@I121@": { place: "Forden, Montgomeryshire, Wales", here: true, basis: "Raised at Llandyssil (Forden district); married there 1912; son John born Forden 1913. Shrewsbury is only where she died, in 1983." },
  "@I123@": { year: 1934, age: 19, basis: "Born Swindon 1915; married at Hay in 1935. The clip is set at Swindon before she married." },
  "@I124@": { recent: true, basis: "Presumed deceased (guess): mother of a woman born in the 1940s, so probably died within living memory. Place unknown." },
  "@I125@": { recent: true, basis: "Presumed deceased (guess): father of a woman born in the 1940s, so probably died within living memory. Place unknown." },
  "@I126@": { place: "Swindon, Wiltshire, England", from: "Wincanton", here: true, basis: "At Swindon in 1891 and 1901; married and died there." },
  "@I127@": { place: "Swindon, Wiltshire, England", here: true, accent: "a West Country accent", basis: "Born Waltham Cross 1886; at Swindon from 1891 (aged 4); married and died there." },
  "@I128@": {
    work: { say: "a shoemaker", detail: "He wears a leather apron and holds a half-made boot.", dress: "shirt sleeves, a waistcoat and a cloth cap", source: "1891 census, 21 Rushy Platt, Swindon (FreeCEN): shoemaker, 30, born Bristol.", confidence: "probable" },
    place: "Swindon, Wiltshire, England", from: "Bristol", here: true,
  },
  "@I129@": { name: "Alice Griffiths", place: "Swindon, Wiltshire, England", here: true, year: 1891, basis: "Wife of John Griffiths at Swindon in 1891 and 1901; her maiden name is unknown, so she speaks her married name." },
  "@I130@": { name: "Tomozine Kemp", place: "Swindon, Wiltshire, England", basis: "Born Swindon; Mrs Kemp until she married Charles White in 1889; maiden name unknown." },
  "@I133@": { place: "", setting: "a quiet residential street in a Canadian town", basis: "Her birthplace is not in the file. She moved to Kingston only at 82, so 'from Kingston' was wrong." },
};

const commonWork = json("data/common-work.json").entries.map((entry) => ({ ...entry, test: new RegExp(entry.place, "i") }));
const commonFor = (place, sex, year) => commonWork.find((entry) => entry.test.test(place || "") && (!entry.sex || entry.sex === sex) && year >= entry.from && year <= entry.to) || null;

// Settings named by a place the film's gazetteer does not know.
const LOCAL_SETTING = [
  [/birchington/i, "the square at Birchington, near Margate, on the north Kent coast: flint cottages and a coaching inn"],
  [/bekesbourne/i, "a lane at Bekesbourne, near Canterbury, Kent: hop gardens, a flint church and the park of a country house"],
  [/barham/i, "the village of Barham on the chalk downs of east Kent: flint cottages, cornfields and the downs behind"],
];

// The era's everyday clothes, for a clip whose year is moved off the film's own.
const ERA_HAT = {
  stuart: { M: "brim", F: "coif" }, "early-georgian": { M: "tricorn", F: "mob" }, georgian: { M: "tricorn", F: "bonnet" },
  victorian: { M: "top", F: "bonnet" }, edwardian: { M: "bowler", F: "wide" }, wars: { M: "cap", F: "cloche" },
  postwar: { M: "trilby", F: "" }, "late-century": { M: "", F: "" }, now: { M: "", F: "" },
};
const eraOf = (year) => eras.find((era) => year >= era.from && year <= era.to) || null;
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

const ACCENTS = [
  [/new zealand|christchurch|dunedin|lyttelton|auckland|taranaki/i, "a New Zealand accent"],
  [/new brunswick|nova scotia|chipman|saint john|fredericton|quispamsis/i, "a Maritime Canadian accent"],
  [/ontario|canada|vancouver|british columbia/i, "a Canadian accent"],
  [/wales|montgomery|brecknock|forden|llan|anglesey|beaumaris/i, "a Welsh accent"],
  [/shrewsbury|shropshire/i, "a Shropshire accent"],
  [/devon|sidmouth|teignmouth|totnes|newton abbot|torquay|exeter|salcombe/i, "a soft Devon accent"],
  [/kent|whitstable|canterbury|blean|seasalter|harbledown|dover|margate|faversham|womenswold|barham|sandwich/i, "a Kentish accent"],
  [/swindon|wiltshire|bristol|gloucester|cirencester|somerset|dorset|swanage/i, "a West Country accent"],
  [/london|middlesex|surrey|hertford|greenwich|epsom/i, "a London accent"],
  [/singapore/i, "an English accent"],
  [/edinburgh|scotland/i, "a Scottish accent"],
  [/ireland|cork|dublin/i, "an Irish accent"],
];
const accentFor = (place) => ACCENTS.find(([test]) => test.test(place || ""))?.[1] || "";

const flow = [];
const out = [];
const lines = [];
let count = 0;
let living = 0;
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
  const startFrame = script.shots.find((shot) => !shot.painted) || null;
  const birthPlace = (person.publicFacts.find((fact) => fact.tag === "BIRT" && fact.place) || person.publicFacts.find((fact) => fact.place))?.place || "";
  const place = rec.place ?? birthPlace;
  const sex = script.sex;
  const defaultYear = span?.from ? Math.min(span.from + 30, span.to ?? 2026) : first.year;
  const year = rec.year || defaultYear;
  const era = rec.year ? eraOf(year) : null;
  const hat = era ? ERA_HAT[era.id]?.[sex === "F" ? "F" : "M"] ?? "" : script.costume.hat;
  let dress = (DRESS[sex] || DRESS.M)[hat] || (DRESS[sex] || DRESS.M)[""];
  // A tricorn is out of date after the 1790s: give the round hat of the time instead.
  if (hat === "tricorn" && year >= 1795) dress = "a round felt hat, a plain cutaway coat, waistcoat, breeches and stockings";
  dress = work?.dress || rec.dress || dress;
  const detail = work?.detail || "";
  const age = rec.age ?? (rec.year && span?.from ? year - span.from : null);
  const adult = age !== null ? `about ${age} years old` : span?.from ? `about ${Math.min(45, Math.max(25, (span.to ?? span.from + 60) - span.from > 40 ? 35 : 28))} years old` : "an adult";
  const who = sex === "F" ? (age !== null && age < 18 ? "girl" : "woman") : (age !== null && age < 18 ? "boy" : "man");
  const recent = rec.recent || Boolean(span?.to && span.to >= 1990);
  const young = span?.from && span?.to && span.to - span.from < 18;
  count += 1;
  const look = LOOK[era?.palette || first.palette] || LOOK.sepia;
  const he = sex === "F" ? "she" : "he";
  const his = sex === "F" ? "her" : "his";
  const him = sex === "F" ? "her" : "him";
  const He = he[0].toUpperCase() + he.slice(1);
  // A registration district is no one's home town: say the county instead ("from Kent").
  const town = (cleanPlace(place || "").split(",").map((part) => part.trim()).find((part) => part && !/district|registration|cemetery|churchyard|crematorium|burial/i.test(part)) || "").replace(/^the /i, "");
  const common = work ? null : commonFor(place, sex, year);
  const settingBase = rec.setting || LOCAL_SETTING.find(([test]) => test.test(place))?.[1] || settingFor(place) || (rec.place === undefined ? settingFor(script.shots.map((shot) => shot.caption).join(" ")) : "") || "a street or field of the time and region";
  const setting = common ? `${settingBase}. In the background, not with ${him}: ${common.background}` : settingBase;
  const named = rec.name || (script.name && !/\[|unknown/i.test(script.name));
  // Spoken without middle initials: "Marjorie T V Griffiths" says "Marjorie Griffiths".
  const spokenName = rec.name || String(script.name || "").split(/\s+/).filter((word, i, all) => i === 0 || i === all.length - 1 || !/^[A-Z]\.?$/.test(word)).join(" ");
  // Where they are: "from Whitstable" if born there, "here in Chipman" if they lived there.
  const where = !town ? "" : rec.from ? `, from ${rec.from}, here in ${town}` : rec.here ? `, here in ${town}` : `, from ${town}`;
  // What they say: their name, their work where the record gives it, and their town;
  // or, with no work in the record, what work was usual there and then.
  const line = !named ? ""
    : work ? `Hello. I'm ${spokenName}, ${work.say}${town ? `, ${rec.from ? `from ${rec.from}, ` : ""}here in ${town}` : ""}.`
    : common ? `Hello. I'm ${spokenName}${where}, ${common.say}.`
    : `Hello. I'm ${spokenName}${where}.`;
  if (line && words(line) > 20) checks.push(`${person.id} ${spokenName}: the line is ${words(line)} words, too long to say in six seconds`);
  const accent = rec.accent || accentFor(rec.from || "") || accentFor(birthPlace) || accentFor(place) || accentFor(settingBase) || "an English accent of the time";
  const sounds = /shore|beach|harbour|sea\b|coast|bay|quays|seafront|mudflats/i.test(settingBase) ? "gulls and small waves" : /street|market|town|square/i.test(settingBase) ? "the quiet sounds of a street of the time" : "birdsong and a little wind";
  const decade = `${Math.floor(year / 10) * 10}s`;
  lines.push({ id: person.id.replace(/@/g, ""), name: script.name, years: script.years, place: town, year, line, work: work ? { say: work.say, source: work.source, confidence: work.confidence } : null, common: common ? { id: common.id, say: common.say, basis: common.basis } : null, basis: rec.basis || "", young: Boolean(young), recent });
  const prompt = [
    `An ordinary ${who} of the ${decade} waves and introduces ${sex === "F" ? "herself" : "himself"}${town ? ` in ${town}` : ""}, in about ${year}.`,
    "",
    `Subject: an ordinary ${who}, ${adult}, in ${dress}. ${detail} An anonymous face of the time, not a likeness of any real person.`.replace(/\s+/g, " "),
    "",
    `Setting: ${setting}.`,
    "",
    line
      ? `Action: ${he} turns to the camera, smiles a little and raises one hand in a friendly wave. In ${accent}, ${he} says: "${line}" ${He} lowers ${his} hand and stands at ease.`
      : `Action: ${he} turns to the camera, smiles a little and raises one hand in a friendly wave, then lowers it and stands at ease. ${He} does not speak.`,
    "",
    `Camera: medium-wide shot at eye level, a slow steady push-in, with ${him} kept in the centre of the frame.`,
    "",
    `Style: ${look}. Clothes, buildings and objects true to the ${decade}.`,
    "",
    `Audio: ${line ? `${his} voice, ` : ""}${sounds}. No music.`,
    "",
    "No on-screen text, captions, subtitles or watermarks. Nothing modern.",
  ].join("\n").replace(/^Action: (\w)/m, (m, c) => `Action: ${c.toUpperCase()}`);
  if (!young) flow.push({ id: person.id.replace(/@/g, ""), title: `${script.name} (${script.years})`, recent, prompt });
  out.push(`## ${script.name} (${script.years})

${script.kin ? `${script.kin}. ` : ""}Record id \`${person.id}\`.${young ? "\n\n**No prompt: died young. Left to the family.**" : ""}${recent ? "\n\n> Within living memory: the family will have real photographs. Ask them before adding an imagined clip, and prefer a real photograph they choose to share." : ""}

What the site's film says, from the record:
${[script.intro, ...script.shots.map((shot) => shot.line + (shot.note ? ` _(${shot.note.toLowerCase()})_` : "")).filter(Boolean), script.kinLine].filter(Boolean).map((line) => `- ${line}`).join("\n")}
${young ? "" : `
${startFrame ? `Start frame (optional, for image-to-video): \`assets/images/${startFrame.file}\`: ${startFrame.caption}. ${startFrame.credit}${/BY-SA/i.test(startFrame.license) ? " Share-alike: a video made from it must carry the same licence and credit." : ""}` : "No credited picture of this place and time is in the archive yet: make the clip from the prompt alone."}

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

const head = `# Ten-second video prompts

One prompt for each of the ${count} people in the file who have died and whom the record can date. Made by \`node scripts/video-prompts.mjs\` from the same facts as the site's own films; run it again after the GEDCOM changes. There are no prompts for the ${living} living people.

How to use them:

1. In Google Flow choose **Text to Video**, **Veo 3 (Quality)**, **landscape 16:9**, and paste a prompt. The person is kept in the centre because the site crops each clip to its circle. All the prompts, ready to paste one after another, are in \`docs/flow-prompts.txt\`.
2. Keep a clip only if it fits the record: the right century, place and kind of clothes, and the right name spoken. Nothing in a clip is evidence.
3. Download it and rename it to the record id shown with its prompt, such as \`I39.mp4\`.
4. Compress it with the \`ffmpeg\` line, save it under \`assets/films/\`, and add the \`data/imagined.json\` entry. Run \`node scripts/validate.mjs\`. Or send the renamed clips to Claude in zips of 30 MB or less (see the top of \`docs/flow-prompts.txt\`).
5. The site then plays the clip in place of the person's own film, labelled **Imagined · AI · not a likeness**, with a button back to the film. **Voice** turns its sound on.

No clip is ever made for a living person. For someone within living memory, ask the family first.

What each person says they did comes only from their own record (the \`RECORD\` table in \`scripts/video-prompts.mjs\`, which cites it). Where the record gives no work, they say instead what work was common in their place and time, from \`data/common-work.json\`, and that work is shown in the background, never on them. Run \`node scripts/video-prompts.mjs --lines\` to see every line with its source or basis; \`docs/clip-review.md\` is the review of December 2026.

`;
mkdirSync(new URL("docs/", root), { recursive: true });
writeFileSync(new URL("docs/video-prompts.md", root), `${head}${out.join("\n---\n\n")}\n`);
const block = (item, i) => `==== ${String(i + 1).padStart(3, "0")} · ${item.id} · ${item.title} · save as ${item.id}.mp4\n\n${item.prompt}\n`;
const now = flow.filter((item) => !item.recent);
const later = flow.filter((item) => item.recent);
const flowHead = `GOOGLE FLOW PROMPTS: one clip per person in the family file who has died (${flow.length}).
Made by node scripts/video-prompts.mjs from the same facts as the site's films. None for the living.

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
console.log(`Wrote docs/video-prompts.md: ${count} prompts; ${living} living people left out.`);
writeFileSync(new URL("docs/flow-prompts.json", root), `${JSON.stringify({ about: "The prompts of docs/flow-prompts.txt, for scripts/make-clips.mjs. Made by node scripts/video-prompts.mjs.", prompts: flow }, null, 2)}\n`);
console.log(`Wrote docs/flow-prompts.txt: ${now.length} prompts, then ${later.length} within living memory.`);
for (const check of checks) console.warn(`Check: ${check}`);
// node scripts/video-prompts.mjs --lines prints every spoken line, with its record or its basis, for review.
if (process.argv.includes("--lines")) console.log(JSON.stringify(lines, null, 2));

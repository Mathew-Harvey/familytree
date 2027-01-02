import { readFileSync } from "node:fs";
import { attachNarratives, buildArchive, geography } from "./gedcom.js";
import { layoutTree } from "./tree.js";
import { buildKinship } from "./kinship.js";
import { fanHasAdoption, fanLayout } from "./fan.js";
import { constellationData } from "./constellation.js";

const ged = readFileSync(new URL("../data/tree-public.ged", import.meta.url), "utf8");
const peopleMd = readFileSync(new URL("../data/people-public.md", import.meta.url), "utf8");
const archive = attachNarratives(buildArchive(ged), peopleMd);
let failed = 0;

function assert(condition, message) {
  if (!condition) {
    failed += 1;
    console.error("FAIL", message);
  }
}

assert(archive.people.length === 237, `people ${archive.people.length}`);
assert(archive.families.length === 100, `families ${archive.families.length}`);
assert(archive.sources.length === 92, `sources ${archive.sources.length}`);
assert(!archive.warnings.length, archive.warnings.join("; "));

const elodie = archive.byId.get(archive.rootId);
assert(elodie?.givn === "Elodie" && elodie.living && elodie.displayName === "Elodie", "elodie");

const brian = archive.people.find((person) => person.surn === "Bishop");
const brianNote = brian.notes.join(" ");
assert(brianNote.includes("when the children were young"), "CONC join when");
assert(brianNote.includes("is verified"), brianNote.slice(-40));
assert(brian.aka.includes("Brian Anthony Bishop"), brian.aka.join("|"));
assert(brian.publicFacts.find((fact) => fact.tag === "DEAT").confidence === "confirmed", "brian death");
assert(brian.publicFacts.find((fact) => fact.tag === "BURI").confidence === "confirmed", "brian burial");
assert(brian.publicFacts.find((fact) => fact.tag === "BIRT").confidence === "confirmed", "brian birth");
assert(brian.publicFacts.find((fact) => fact.tag === "OCCU").confidence === "guess", "brian occupation");

const skye = archive.people.find((person) => person.givn === "Skye");
const pedis = skye.parents.map((parent) => parent.pedi).sort();
assert(pedis.filter((pedi) => pedi === "adopted").length === 2, `adopted parents ${pedis}`);
assert(pedis.filter((pedi) => pedi === "birth").length === 2, `birth parents ${pedis}`);

for (const person of archive.people) {
  if (!person.living) continue;
  assert(person.displayName === person.givn, `${person.id} display ${person.displayName}`);
  assert(!person.surn, `${person.givn} kept a surname`);
  assert(person.publicFacts.length === 0, `${person.givn} has public facts`);
  assert(!/\d{4}/.test(person.years), `${person.givn} years ${person.years}`);
  if (person.sharedBirthplace) {
    assert(person.notes.some((note) => /birthplace shared by the family/i.test(note)), `${person.givn} birthplace without consent note`);
    assert(!/\d{4}/.test(person.sharedBirthplace), `${person.givn} birthplace holds a year`);
  }
}
for (const name of ["Mathew", "Skye", "Elodie", "Henry", "Charlie", "Jemima"]) {
  const person = archive.people.find((item) => item.givn === name && item.living);
  assert(person?.sharedBirthplace, `${name} shared birthplace`);
}
const carolSister = archive.people.find((person) => person.givn === "Daphne Jean");
assert(carolSister && !carolSister.living && carolSister.displayName === "Daphne Jean Kingsbury", "daphne");
assert(carolSister.parents.some((link) => archive.byId.get(link.id).children.some((child) => archive.byId.get(child.id).givn === "Carol")), "carol and daphne share a parent");

const presumedDead = archive.people.filter((person) => person.facts.some((fact) => fact.tag === "DEAT" && /^Y$/i.test(fact.value || "") && !fact.date));
assert(presumedDead.length > 0, "no DEAT Y");
for (const person of presumedDead) {
  assert(!person.living && person.publicFacts.some((fact) => fact.tag === "DEAT"), `${person.id} DEAT Y hidden`);
  assert(/deceased/i.test(person.years), `${person.id} years ${person.years}`);
}

const wallace = archive.people.find((person) => person.givn === "Wallace" && person.surn === "Harvey");
assert(wallace.displayName === "Wallace Harvey", wallace.displayName);
assert(!wallace.displayName.includes("Charles"), "no added middle name");
assert(wallace.publicFacts.find((fact) => fact.tag === "DEAT").confidence === "confirmed", "wallace death");
assert(wallace.publicFacts.find((fact) => fact.tag === "EVEN").confidence === "confirmed", "degree");
assert(wallace.narrative?.body.includes("Seasalter Company"), "books from people.md");

const mary = archive.people.find((person) => person.surn === "Regan");
const maryBirth = mary.publicFacts.find((fact) => fact.tag === "BIRT");
assert(maryBirth.confidence === "confirmed", `mary birth ${maryBirth.confidence}`);
assert(maryBirth.date.year === 1937, maryBirth.date.display);
assert(mary.publicFacts.find((fact) => fact.tag === "DEAT").date.display === "31 October 2026", mary.publicFacts.find((fact) => fact.tag === "DEAT").date.display);

const phil = archive.people.find((person) => person.givn === "Phil");
assert(!phil.living && phil.displayName === "Phil Harvey", phil.displayName);
const thomas = archive.people.find((person) => person.displayName === "Thomas Philip Harvey");
assert(thomas && !thomas.living, "thomas philip");
assert(thomas.publicFacts.find((fact) => fact.tag === "BIRT").confidence === "probable", "thomas birth");
assert(thomas.publicFacts.find((fact) => fact.tag === "DEAT").confidence === "confirmed", "thomas death");
assert(thomas.publicFacts.find((fact) => fact.tag === "MARR").confidence === "probable", "thomas marriage");
assert(thomas.narrative?.body.includes("Whitstable Cemetery"), "thomas narrative");

const julia = archive.people.find((person) => person.displayName === "Julia Camburn");
assert(julia && !julia.living && julia.publicFacts.find((fact) => fact.tag === "BIRT").confidence === "probable", "julia");

const camburn = archive.people.find((person) => person.displayName === "Wallace Camburn");
assert(camburn && !camburn.living, "wallace camburn");
assert(camburn.publicFacts.find((fact) => fact.tag === "BIRT").confidence === "confirmed", "camburn birth");

const olderJames = archive.people.find((person) => person.displayName === "James Camburn" && person.qualifier === "born 1778");
assert(olderJames && olderJames.publicFacts.find((fact) => fact.tag === "BIRT").confidence === "guess", "james wikitree guess");

const ernest = archive.people.find((person) => person.givn === "Ernest C" && person.surn === "Holmes");
assert(ernest && !ernest.living && ernest.displayName === "Ernest C Holmes", ernest?.displayName || "ernest");
const charlotte = archive.people.find((person) => person.surn === "Nathan" && person.givn.startsWith("Charlotte"));
assert(charlotte && !charlotte.living && /Nathan/.test(charlotte.displayName), charlotte?.displayName || "charlotte");
const ferne = archive.people.find((person) => person.givn === "Ferne Rita");
const ferneNote = ferne?.publicNotes.find((note) => /confidence:/i.test(note.text));
assert(ferneNote?.level === "confirmed", ferneNote?.level || "ferne confidence");

const mathew = archive.people.find((person) => person.givn === "Mathew");
const matthew = archive.people.find((person) => person.givn === "Matthew");
assert(mathew.displayName === "Mathew" && matthew.displayName === "Matthew", "spelling");

const full = layoutTree(archive, "full");
assert(full.nodes.length === 237, `nodes ${full.nodes.length}`);
const elodieNode = full.nodes.find((node) => node.id === elodie.id);
const mathewNode = full.nodes.find((node) => node.id === mathew.id);
assert(elodieNode.y > mathewNode.y, "Elodie is below her father");

for (let i = 0; i < full.nodes.length; i++) {
  for (let j = i + 1; j < full.nodes.length; j++) {
    const a = full.nodes[i];
    const b = full.nodes[j];
    const overlap = a.x < b.x + b.w - 1 && a.x + a.w - 1 > b.x && a.y < b.y + b.h - 1 && a.y + a.h - 1 > b.y;
    if (overlap) assert(false, `overlap ${a.id} ${b.id}`);
  }
}

const direct = layoutTree(archive, "direct");
assert(direct.nodes.some((node) => node.id === skye.id), "skye on direct tree");
for (const parent of skye.parents) {
  assert(direct.nodes.some((node) => node.id === parent.id), `direct parent ${parent.id}`);
}
assert(direct.links.some((link) => link.pedi === "birth"), "birth link");
assert(direct.links.some((link) => link.pedi === "adopted"), "adopted link");
assert(full.links.some((link) => link.kind === "step"), "step link");

const geo = geography(archive);
assert(geo.markers.some((marker) => marker.id === "whitstable"), "whitstable marker");
assert(geo.markers.some((marker) => marker.id === "blean"), "blean");
assert(geo.markers.some((marker) => marker.id === "seasalter"), "seasalter");
assert(geo.markers.some((marker) => marker.id === "harbledown"), "harbledown");
assert(geo.paths.some((path) => path.personId === thomas.id), "thomas path");
assert(geo.markers.some((marker) => marker.id === "totnes"), "totnes");
assert(geo.markers.some((marker) => marker.id === "teignmouth"), "teignmouth");
assert(geo.markers.some((marker) => marker.id === "newton-abbot"), "newton abbot");
assert(geo.markers.some((marker) => marker.id === "vancouver"), "vancouver");
assert(geo.paths.some((path) => path.personId === mary.id && path.points.some((point) => point.id === "totnes")), "mary totnes path");
assert(geo.markers.some((marker) => marker.id === "singapore" && marker.unverified), "singapore unverified");
assert(geo.paths.some((path) => path.personId === wallace.id), "wallace path");
assert(!geo.paths.some((path) => /dunedin|australia/i.test(JSON.stringify(path))), "no invented route");
// The living are on the map only at a birthplace the family chose to share: no date, no line.
for (const marker of geo.markers) {
  for (const hit of marker.hits) {
    const person = archive.byId.get(hit.personId);
    if (!person.living) continue;
    assert(hit.living && !hit.date && hit.place === person.sharedBirthplace, `living place ${hit.name}`);
  }
}
assert(!geo.paths.some((path) => archive.byId.get(path.personId).living), "a line for a living person");
for (const id of ["subiaco", "kitchener", "chipman", "forden", "swindon", "womenswold", "beaumaris"]) {
  assert(geo.markers.some((marker) => marker.id === id), `${id} marker`);
}

const placeholders = archive.people.filter((person) => person.givn === "[Unknown]");
assert(placeholders.length === 2 && placeholders.every((person) => !person.living && person.surn), placeholders.map((person) => `${person.displayName} living=${person.living}`).join("|") || "no placeholders");
assert(!archive.people.some((person) => person.givn === "Unknown" && person.living), "living Unknown");

// Kinship: the birth line through an adopted child says so; the family that raised her does not.
const kin = buildKinship(archive);
const byGiven = (given, surname) => archive.people.find((person) => person.givn === given && (!surname || person.surn === surname));
for (const [given, label] of [["Alison", "Birth grandmother"], ["Richard", "Birth grandfather"]]) {
  const person = byGiven(given);
  assert(person && kin.get(person.id) === label, `${given}: ${person && kin.get(person.id)}`);
}
const glenn = byGiven("Glenn Robert", "Stevens");
assert(glenn && kin.get(glenn.id) === "Grandfather", `Glenn: ${glenn && kin.get(glenn.id)}`);
assert(kin.relativeToRoot.has(glenn.id), "Glenn relative to root");

// Fan: both lines can be drawn where a child was adopted, and the root has one.
assert(fanHasAdoption(archive, archive.rootId, 4), "fan adoption toggle");
const raisedFan = fanLayout(archive, archive.rootId, 4, "raised").slots.map((s) => s.person?.id).filter(Boolean);
const birthFan = fanLayout(archive, archive.rootId, 4, "birth").slots.map((s) => s.person?.id).filter(Boolean);
assert(raisedFan.includes(glenn.id) && !birthFan.includes(glenn.id), "fan lines differ at Glenn");

// Deep time: living people carry no year, so nothing places them in time beyond "now".
const eras = JSON.parse(readFileSync(new URL("../data/eras.json", import.meta.url), "utf8"));
const sky = constellationData(archive, { eras: eras.eras || eras });
assert(sky.nodes.length === archive.people.length, "sky nodes");
assert(sky.nodes.every((node) => !node.person.living || (node.year === null && node.fz === 0)), "sky living year");

console.log(failed ? `${failed} failed` : "OK", {
  people: archive.people.length,
  fullLinks: full.links.length,
  directNodes: direct.nodes.length,
  steps: full.links.filter((link) => link.kind === "step").length,
  paths: geo.paths.map((path) => path.name),
});
process.exit(failed ? 1 : 0);

// The ancestor fan: a half-circle of rings, one ring a generation, built from the
// GEDCOM links alone. Colour is data: the era of a birth, the region of a birth,
// or how much the file records. Nothing here adds a person.
import { esc } from "./media.js";
import { monogram, shortPlace } from "./tree.js";
import { eraForYear } from "./content.js";

export const REGIONS = [
  { id: "kent", label: "Kent", test: /kent|whitstable|canterbury|blean|seasalter|harbledown|womenswold|barham|bridge registration|eastry|woodnesborough|lyminge|herne|faversham/i },
  { id: "devon", label: "Devon", test: /devon|teignmouth|sidmouth|newton abbot|totnes|salcombe|exeter/i },
  { id: "canada", label: "Canada", test: /new brunswick|nova scotia|ontario|british columbia|canada|chipman|fredericton|saint john|queens county|kings county|york county|kitchener|vancouver|kingston/i },
  { id: "nz", label: "New Zealand", test: /new zealand|christchurch|oeo|dunedin/i },
  { id: "australia", label: "Australia", test: /australia|perth|subiaco|brisbane|queensland|sydney|melbourne/i },
  { id: "ireland", label: "Ireland", test: /ireland/i },
  { id: "england", label: "Elsewhere in Britain", test: /england|wales|scotland|dorset|surrey|swanage|beaumaris|epsom|london|greenwich/i },
];

export function regionOf(place) {
  if (!place) return null;
  return REGIONS.find((region) => region.test.test(place)) || { id: "other", label: "Elsewhere" };
}

export function birthFact(person) {
  if (!person || person.living) return null;
  return person.publicFacts.find((fact) => fact.tag === "BIRT" && (fact.date?.year || fact.place))
    || person.publicFacts.find((fact) => (fact.tag === "BAPM" || fact.tag === "CHR") && (fact.date?.year || fact.place))
    || null;
}

export function birthPlaceOf(person) {
  if (!person) return "";
  if (person.living) return person.sharedBirthplace || "";
  const birth = birthFact(person);
  if (birth?.place) return birth.place;
  const other = person.publicFacts.find((fact) => fact.place);
  return other?.place || "";
}

export function depthOf(person) {
  if (!person || person.living) return null;
  const facts = person.publicFacts.length;
  if (facts === 0) return 0;
  if (facts <= 2) return 1;
  if (facts <= 5) return 2;
  return 3;
}

export const DEPTH_LABELS = ["Nothing dated or placed", "One or two facts", "Three to five facts", "Six facts or more"];

/**
 * The family a slot follows upward. Where the file records both adoptive and birth
 * parents, `line` chooses: "raised" follows the adoptive family, "birth" the birth family.
 */
function parentFamily(archive, person, line) {
  const links = person.parents.filter((parent) => archive.byId.has(parent.id));
  if (!links.length) return { links: [], via: "" };
  const families = new Map();
  for (const link of links) {
    const key = link.familyId || "";
    if (!families.has(key)) families.set(key, []);
    families.get(key).push(link);
  }
  if (families.size === 1) return { links, via: "" };
  const groups = [...families.values()];
  const adopted = groups.find((group) => group.some((link) => link.pedi === "adopted"));
  const birth = groups.find((group) => group !== adopted && group.every((link) => link.pedi !== "adopted"));
  if (line === "birth" && birth) return { links: birth, via: adopted ? "birth" : "" };
  if (adopted) return { links: adopted, via: "adopted" };
  return { links: groups[0], via: "" };
}

/** Does anyone in this fan have both adoptive and birth parents in the file? */
export function fanHasAdoption(archive, focusId, generations) {
  const { slots } = fanLayout(archive, focusId, generations, "raised");
  return slots.some((slot) => slot.person && parentFamily(archive, slot.person, "raised").via === "adopted");
}

/** Slots of the fan: ring 0 is the focus person, ring g holds 2^g ancestor slots. */
export function fanLayout(archive, focusId, generations, line = "raised") {
  const slots = [];
  let deepest = 0;
  const place = (id, ring, index, via = "") => {
    const person = id ? archive.byId.get(id) : null;
    slots.push({ id, ring, index, person, via });
    if (!person) return;
    if (ring > deepest) deepest = ring;
    if (ring >= generations) return;
    const { links, via: how } = parentFamily(archive, person, line);
    const father = links.find((parent) => archive.byId.get(parent.id).sex === "M") || null;
    const mother = links.find((parent) => parent !== father && archive.byId.get(parent.id).sex !== "M") || links.find((parent) => parent !== father) || null;
    // A mother recorded alone keeps the mother's (right-hand) slot.
    place(father?.id || null, ring + 1, index * 2, how);
    place(mother?.id || null, ring + 1, index * 2 + 1, how);
  };
  place(focusId, 0, 0);
  return { slots, deepest };
}

/** How many generations of ancestors the file holds above a person. */
export function ancestorDepth(archive, id) {
  let depth = 0;
  const seen = new Map([[id, 0]]);
  const queue = [id];
  while (queue.length) {
    const current = queue.shift();
    const d = seen.get(current);
    for (const parent of archive.byId.get(current)?.parents || []) {
      if (seen.has(parent.id) || !archive.byId.has(parent.id)) continue;
      seen.set(parent.id, d + 1);
      depth = Math.max(depth, d + 1);
      queue.push(parent.id);
    }
  }
  return depth;
}

const FONT = { 1: 15, 2: 13, 3: 12, 4: 11, 5: 10, 6: 9.5, 7: 8.5, 8: 7.5, 9: 7, 10: 6.5 };

function polar(cx, cy, r, theta) {
  return [cx + r * Math.cos(theta), cy - r * Math.sin(theta)];
}

export function sectorPath(cx, cy, r1, r2, a, b) {
  const [x1, y1] = polar(cx, cy, r1, a);
  const [x2, y2] = polar(cx, cy, r2, a);
  const [x3, y3] = polar(cx, cy, r2, b);
  const [x4, y4] = polar(cx, cy, r1, b);
  const large = a - b > Math.PI ? 1 : 0;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} A${r2},${r2} 0 ${large} 1 ${x3.toFixed(1)},${y3.toFixed(1)} L${x4.toFixed(1)},${y4.toFixed(1)} A${r1},${r1} 0 ${large} 0 ${x1.toFixed(1)},${y1.toFixed(1)} Z`;
}

function fitName(name, maxChars) {
  // A bracketed placeholder such as "[Unknown] Stevenson" reads as "? Stevenson", as on the tree.
  if (/^\[[^\]]+\]/.test(name)) name = name.replace(/^\[[^\]]+\]\s*/, "? ");
  if (name.length <= maxChars) return name;
  if (name.startsWith("? ")) return maxChars > 4 ? `${name.slice(0, maxChars - 1)}…` : "?";
  const parts = name.split(" ");
  if (parts.length > 2) {
    const short = `${parts[0]} ${parts.slice(1, -1).map((part) => `${part[0]}.`).join(" ")} ${parts[parts.length - 1]}`;
    if (short.length <= maxChars) return short;
  }
  if (parts.length > 1) {
    const initials = `${parts[0][0]}. ${parts[parts.length - 1]}`;
    if (initials.length <= maxChars) return initials;
  }
  return maxChars > 3 ? `${name.slice(0, maxChars - 1)}…` : name.slice(0, maxChars);
}

function sectorData(person, content) {
  if (!person) return "";
  if (person.living) {
    const shared = regionOf(person.sharedBirthplace);
    return ` data-palette="living" data-era="living" data-region="${shared ? esc(shared.id) : "living"}" data-depth="living"`;
  }
  const birth = birthFact(person);
  const era = birth?.date?.year ? eraForYear(content, birth.date.year) : null;
  const region = regionOf(birthPlaceOf(person));
  const depth = depthOf(person);
  return ` data-palette="${era ? esc(era.palette) : "none"}" data-era="${era ? esc(era.id) : "none"}" data-region="${region ? esc(region.id) : "none"}" data-depth="${depth}"`;
}

/**
 * Draw the fan into a container. Returns its pixel size and the deepest ring drawn.
 */
export function mountFan(container, archive, content, focusId, generations, { selectedId = null, kinship = null, line = "raised", growFrom = null } = {}) {
  const { slots, deepest } = fanLayout(archive, focusId, generations, line);
  const rings = Math.max(1, Math.min(generations, deepest + (deepest < generations ? 1 : 0)));
  const r0 = 84;
  const ringW = rings <= 4 ? 118 : rings <= 6 ? 96 : rings <= 7 ? 82 : 70;
  const R = r0 + rings * ringW;
  const pad = 24;
  const width = 2 * R + 2 * pad;
  const height = R + pad + 70;
  const cx = R + pad;
  const cy = R + pad;
  const focus = archive.byId.get(focusId);

  const out = [];
  out.push(`<svg class="fan-svg" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="Ancestor fan centred on ${esc(focus?.displayName || "")}, ${rings} generations." data-cx="${cx}" data-cy="${cy}" style="--cx:${cx}px;--cy:${cy}px">`);
  // Ring guides.
  for (let g = 1; g <= rings; g += 1) {
    const r = r0 + g * ringW;
    const [lx, ly] = polar(cx, cy, r, Math.PI);
    const [rx, ry] = polar(cx, cy, r, 0);
    out.push(`<path class="fan-ring" d="M${lx.toFixed(1)},${ly.toFixed(1)} A${r},${r} 0 0 1 ${rx.toFixed(1)},${ry.toFixed(1)}"/>`);
  }
  for (const slot of slots) {
    if (slot.ring === 0 || slot.ring > rings) continue;
    const n = 2 ** slot.ring;
    const span = Math.PI / n;
    const a = Math.PI - slot.index * span;
    const b = a - span;
    const gap = 1.2;
    const r1 = r0 + (slot.ring - 1) * ringW + gap;
    const r2 = r0 + slot.ring * ringW - gap;
    const d = sectorPath(cx, cy, r1, r2, a, b);
    if (!slot.person) {
      out.push(`<path class="fan-empty" d="${d}"><title>Not in the file</title></path>`);
      continue;
    }
    const person = slot.person;
    const mid = (a + b) / 2;
    const fs = FONT[slot.ring] || 6;
    const arcAtInner = r1 * span;
    const radial = r2 - r1 - 14;
    const classes = ["fan-sector"];
    if (person.living) classes.push("is-living");
    if (person.id === selectedId) classes.push("is-selected");
    if (slot.via) classes.push(slot.via === "adopted" ? "is-adoptive" : "is-birth");
    if (growFrom !== null && slot.ring > growFrom) classes.push("is-growing");
    const kin = kinship?.get(person.id) || "";
    const born = shortPlace(birthPlaceOf(person));
    const how = slot.via === "adopted" ? "adoptive parent" : slot.via === "birth" ? "birth parent" : "";
    const title = [`${person.displayName}${person.living ? "" : `, ${person.years}`}`, kin, born ? `born in ${born}` : "", how].filter(Boolean).join(" · ");
    out.push(`<a class="${classes.join(" ")}" href="#/fan/${encodeURIComponent(focusId)}/${encodeURIComponent(person.id)}" aria-label="${esc(title)}" data-id="${esc(person.id)}" data-ring="${slot.ring}" style="--ring:${slot.ring - (growFrom || 0)}"${sectorData(person, content)}>`);
    out.push(`<path class="fan-slice" d="${d}" data-a="${a.toFixed(5)}" data-b="${b.toFixed(5)}" data-r1="${r1.toFixed(1)}" data-r2="${r2.toFixed(1)}"><title>${esc(title)}</title></path>`);
    // The fan has no room for "Deceased · date not recorded": a dagger says the same.
    const years = person.living ? "" : /\d{3,4}/.test(person.years) ? person.years : "†";
    if (slot.ring <= 2) {
      const [tx, ty] = polar(cx, cy, (r1 + r2) / 2, mid);
      const maxChars = Math.floor((slot.ring === 1 ? 150 : 110) / (fs * 0.52));
      const name = fitName(person.displayName, maxChars);
      // Three short lines at most: name; years (or kinship for the living); the town of birth.
      const town = (birthPlaceOf(person) || "").split(",")[0].trim();
      const second = person.living ? kin : years;
      const third = town || (person.living ? "" : kin);
      const lineChars = Math.floor((slot.ring === 1 ? 150 : 110) / (fs * 0.8 * 0.52));
      const lines = [second, third].filter(Boolean).map((line) => fitName(line, lineChars));
      out.push(`<text class="fan-label fan-label-flat" aria-hidden="true" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${fs}" text-anchor="middle">`);
      out.push(`<tspan x="${tx.toFixed(1)}" dy="${-fs * 0.45 * lines.length}">${esc(name)}</tspan>`);
      lines.forEach((line, i) => out.push(`<tspan class="${i === 0 && !person.living ? "fan-years" : "fan-detail"}" x="${tx.toFixed(1)}" dy="${fs * 1.2}" font-size="${(fs * 0.8).toFixed(1)}">${esc(line)}</tspan>`));
      out.push(`</text>`);
    } else if (arcAtInner >= 1.6) {
      // Deep rings get smaller type, sized to the slice (less its outline), so a name reads once zoomed in.
      const fs = Math.min(FONT[slot.ring] || 6, (arcAtInner - 1) / 1.2);
      const maxChars = Math.floor(radial / (fs * 0.52));
      const name = fitName(person.displayName, maxChars);
      const left = mid > Math.PI / 2;
      const [tx, ty] = polar(cx, cy, r1 + 7, mid);
      const rotate = left ? 180 - (mid * 180) / Math.PI : -(mid * 180) / Math.PI;
      const twoLines = years && arcAtInner >= fs * 2.6;
      out.push(`<text class="fan-label fan-label-radial" aria-hidden="true" font-size="${fs}" text-anchor="${left ? "end" : "start"}" transform="translate(${tx.toFixed(1)},${ty.toFixed(1)}) rotate(${rotate.toFixed(2)})">`);
      out.push(`<tspan x="0" dy="${twoLines ? -fs * 0.25 : fs * 0.35}">${esc(name)}</tspan>`);
      if (twoLines) out.push(`<tspan class="fan-years" x="0" dy="${fs * 1.15}" font-size="${(fs * 0.85).toFixed(1)}">${esc(fitName(years, Math.floor(radial / (fs * 0.85 * 0.52))))}</tspan>`);
      out.push(`</text>`);
    }
    out.push(`</a>`);
  }
  // Centre.
  if (focus) {
    const kin = focus.id === archive.rootId ? "" : kinship?.get(focus.id) || "";
    out.push(`<a class="fan-centre${focus.living ? " is-living" : ""}${focus.id === selectedId ? " is-selected" : ""}" href="#/fan/${encodeURIComponent(focusId)}/${encodeURIComponent(focusId)}" aria-label="${esc(focus.displayName)}${focus.living ? "" : `, ${esc(focus.years)}`}" data-id="${esc(focus.id)}"${sectorData(focus, content)}>`);
    out.push(`<circle class="fan-slice" cx="${cx}" cy="${cy}" r="${r0 - 2}"><title>${esc(focus.displayName)}</title></circle>`);
    out.push(`<text class="fan-centre-mono" x="${cx}" y="${cy - 26}" text-anchor="middle" font-size="22">${esc(monogram(focus))}</text>`);
    out.push(`<text class="fan-centre-name" x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="13">${esc(fitName(focus.displayName, 20))}</text>`);
    out.push(`<text class="fan-centre-meta" x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="10.5">${esc(focus.living ? kin || "Living" : focus.years)}</text>`);
    const second = focus.living ? (focus.sharedBirthplace || "").split(",").slice(0, 2).join(",").trim() : kin;
    if (second) out.push(`<text class="fan-centre-meta" x="${cx}" y="${cy + 34}" text-anchor="middle" font-size="9.5">${esc(second)}</text>`);
    out.push(`</a>`);
  }
  // Generation labels under the left edge, one per ring, short enough not to collide.
  for (let g = 1; g <= rings; g += 1) {
    const r = r0 + (g - 0.5) * ringW;
    const [tx, ty] = polar(cx, cy, r, Math.PI);
    const label = g === 1 ? "Parents" : g === 2 ? "Grand" : g === 3 ? "Great" : `${g - 2}× great`;
    out.push(`<text class="fan-gen" x="${tx.toFixed(1)}" y="${(ty + 14).toFixed(1)}" text-anchor="middle" font-size="${ringW < 80 ? 7.5 : 9}">${label}</text>`);
  }
  out.push(`</svg>`);
  container.innerHTML = out.join("");
  return { width, height, rings, deepest, cx, cy };
}

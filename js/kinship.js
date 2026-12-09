// Kinship labels from the GEDCOM links alone: how each person stands to the root.
// Nothing here adds a person or a link; it only names what the file already joins.

/** The children whose file records adoptive parents as well as birth parents. */
function adoptedChildren(archive) {
  const set = new Set();
  for (const person of archive.people) if (person.parents.some((link) => link.pedi === "adopted")) set.add(person.id);
  return set;
}

/**
 * Ancestors with their distance. `birth` marks a path that leaves an adopted child by
 * their birth parents, so the label can say "birth grandfather". Where two paths are
 * the same length, the one through the family that raised the child wins.
 */
function ancestorsWithDistance(archive, startId, adopted) {
  const seen = new Map([[startId, { d: 0, birth: false }]]);
  const queue = [startId];
  while (queue.length) {
    const id = queue.shift();
    const { d, birth } = seen.get(id);
    for (const parent of archive.byId.get(id)?.parents || []) {
      const viaBirth = birth || (parent.pedi === "birth" && adopted.has(id));
      const known = seen.get(parent.id);
      if (!known) {
        seen.set(parent.id, { d: d + 1, birth: viaBirth });
        queue.push(parent.id);
      } else if (known.d === d + 1 && known.birth && !viaBirth) {
        known.birth = false;
      }
    }
  }
  return seen;
}

const ORDINAL = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];

function greats(n) {
  if (n <= 0) return "";
  if (n === 1) return "great-";
  if (n === 2) return "great-great-";
  return `${n}× great-`;
}

function parentWord(sex) {
  return sex === "M" ? "father" : sex === "F" ? "mother" : "parent";
}

function siblingWord(sex) {
  return sex === "M" ? "brother" : sex === "F" ? "sister" : "sibling";
}

function auntWord(sex) {
  return sex === "M" ? "uncle" : sex === "F" ? "aunt" : "aunt or uncle";
}

function spouseWord(sex) {
  return sex === "M" ? "husband" : sex === "F" ? "wife" : "spouse";
}

function capitalise(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/**
 * Build a map of person id → short kinship label relative to the root
 * ("Grandmother", "First cousin once removed", "Emma's husband").
 * People the links do not join to the root get no entry.
 */
export function buildKinship(archive) {
  const labels = new Map();
  // Ids whose label is relative to the root ("Grandmother"), as opposed to one
  // named through someone else ("Mary Regan’s husband").
  labels.relativeToRoot = new Set();
  const rootId = archive.rootId;
  if (!rootId) return labels;
  const adopted = adoptedChildren(archive);
  const rootAnc = ancestorsWithDistance(archive, rootId, adopted);
  const rootPerson = archive.byId.get(rootId);
  labels.set(rootId, rootPerson?.givn || "Root");

  const blood = new Map(); // id → { up: distance root→common ancestor, down: distance person→common ancestor, birth }
  for (const person of archive.people) {
    if (person.id === rootId) continue;
    const mine = ancestorsWithDistance(archive, person.id, adopted);
    let best = null;
    for (const [anc, here] of mine) {
      if (!rootAnc.has(anc)) continue;
      const there = rootAnc.get(anc);
      const candidate = { up: there.d, down: here.d, birth: there.birth || here.birth };
      const total = candidate.up + candidate.down;
      if (!best || total < best.up + best.down || (total === best.up + best.down && best.birth && !candidate.birth)) best = candidate;
    }
    if (best) blood.set(person.id, best);
  }

  const describe = (person, rel) => {
    const { up, down } = rel;
    if (down === 0) return capitalise(`${greats(up - 2)}${up === 1 ? parentWord(person.sex) : `grand${parentWord(person.sex)}`}`);
    if (up === 0) return capitalise(`${greats(down - 2)}${down === 1 ? (person.sex === "M" ? "son" : person.sex === "F" ? "daughter" : "child") : `grand${person.sex === "M" ? "son" : person.sex === "F" ? "daughter" : "child"}`}`);
    if (up === 1 && down === 1) return capitalise(siblingWord(person.sex));
    if (down === 1) return capitalise(`${greats(up - 2)}${auntWord(person.sex)}`);
    if (up === 1) {
      const word = person.sex === "M" ? "nephew" : person.sex === "F" ? "niece" : "nibling";
      return capitalise(`${greats(down - 2)}${word}`);
    }
    const degree = Math.min(up, down) - 1;
    const removed = Math.abs(up - down);
    const base = `${ORDINAL[degree] || `${degree}th`} cousin`;
    if (!removed) return capitalise(base);
    return capitalise(`${base} ${removed === 1 ? "once" : removed === 2 ? "twice" : `${removed} times`} removed`);
  };

  for (const [id, rel] of blood) {
    const label = describe(archive.byId.get(id), rel);
    labels.set(id, rel.birth ? `Birth ${label[0].toLowerCase()}${label.slice(1)}` : label);
    labels.relativeToRoot.add(id);
  }

  // Spouses of blood relatives, and step-parents the file marks, get a label through the person they married.
  for (const person of archive.people) {
    if (labels.has(person.id)) continue;
    const partner = person.spouses.find((spouse) => blood.has(spouse.id) || spouse.id === rootId);
    if (partner) {
      const other = archive.byId.get(partner.id);
      const rel = blood.get(partner.id);
      if (rel && rel.down === 0 && rel.up === 1) labels.set(person.id, capitalise(`step${parentWord(person.sex)}`));
      else if (rel && rel.down === 0 && rel.up >= 2) labels.set(person.id, capitalise(`step-${greats(rel.up - 2)}grand${parentWord(person.sex)}`));
      else {
        labels.set(person.id, `${other.displayName}’s ${spouseWord(person.sex)}`);
        continue;
      }
      labels.relativeToRoot.add(person.id);
    }
  }
  // Everyone else reached through a labelled person: a step-parent's child, that child's
  // spouse, and so on. Named through the person the file joins them to, until nothing changes.
  const childWord = (sex) => (sex === "M" ? "son" : sex === "F" ? "daughter" : "child");
  let changed = true;
  while (changed) {
    changed = false;
    for (const person of archive.people) {
      if (labels.has(person.id)) continue;
      const parent = person.parents.find((link) => labels.has(link.id));
      const spouse = parent ? null : person.spouses.find((link) => labels.has(link.id));
      const child = parent || spouse ? null : person.children.find((link) => labels.has(link.id));
      const via = parent || spouse || child;
      if (!via) continue;
      const other = archive.byId.get(via.id);
      const name = other.displayName;
      labels.set(person.id, parent ? `${name}’s ${childWord(person.sex)}` : spouse ? `${name}’s ${spouseWord(person.sex)}` : `${name}’s ${parentWord(person.sex)}`);
      changed = true;
    }
  }
  return labels;
}

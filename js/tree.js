/**
 * Ancestor layout for the public archive.
 * Every node is a person already in the GEDCOM. Links follow FAM / PEDI only.
 */

import { generationLabel } from "./gedcom.js";

export const NODE_W = 212;
export const NODE_H = 100;
const INNER = 18;
const BLOCK_GAP = 72;
const ROW_GAP = 128;
const MARGIN_X = 120;
const MARGIN_Y = 60;

function person(archive, id) {
  return archive.byId.get(id);
}

export function visibleIds(archive, mode) {
  if (mode !== "direct") return new Set(archive.people.map((item) => item.id));
  const show = new Set([archive.rootId]);
  const upward = [archive.rootId];
  while (upward.length) {
    const id = upward.pop();
    for (const parent of person(archive, id).parents) {
      if (!show.has(parent.id)) {
        show.add(parent.id);
        upward.push(parent.id);
      }
    }
  }
  for (const id of [...show]) {
    for (const spouse of person(archive, id).spouses) show.add(spouse.id);
  }
  for (const id of [...show]) {
    for (const step of person(archive, id).steps) show.add(step.id);
  }
  // Close family: the children of Elodie's parents, grandparents and great-grandparents
  // (siblings, aunts and uncles, great-aunts and great-uncles), the people they married,
  // and the children of aunts and uncles (cousins).
  for (const id of [...show]) {
    const item = person(archive, id);
    if (item.gen === null || item.gen === undefined || item.gen < 0 || item.gen > 3) continue;
    for (const child of item.children) {
      show.add(child.id);
      for (const spouse of person(archive, child.id).spouses) show.add(spouse.id);
      if (item.gen <= 2) for (const grandchild of person(archive, child.id).children) show.add(grandchild.id);
    }
  }
  return show;
}

function blockWidth(count) {
  return count * NODE_W + Math.max(0, count - 1) * INNER;
}

function orderMembers(archive, ids) {
  let best = null;
  for (const family of archive.families) {
    const husb = ids.includes(family.husb) ? family.husb : null;
    const wife = ids.includes(family.wife) ? family.wife : null;
    if (!husb && !wife) continue;
    const childGens = family.children
      .map((child) => person(archive, child.id))
      .filter(Boolean)
      .map((child) => child.gen);
    const score = childGens.length ? Math.min(...childGens) : 50;
    const present = [husb, wife].filter(Boolean).length;
    if (!best || score < best.score || (score === best.score && present > best.present)) {
      best = { family, score, present };
    }
  }
  if (!best) {
    return ids.slice().sort((a, b) => person(archive, a).path.localeCompare(person(archive, b).path));
  }
  const husb = ids.includes(best.family.husb) ? best.family.husb : null;
  const wife = ids.includes(best.family.wife) ? best.family.wife : null;
  const used = new Set([husb, wife].filter(Boolean));
  const extrasH = [];
  const extrasW = [];
  for (const id of ids) {
    if (used.has(id)) continue;
    const spouses = person(archive, id).spouses.map((item) => item.id);
    if (husb && spouses.includes(husb)) extrasH.push(id);
    else extrasW.push(id);
  }
  return [...extrasH, husb, wife, ...extrasW].filter(Boolean);
}

export function layoutTree(archive, mode = "full") {
  const ids = visibleIds(archive, mode);
  const parent = new Map([...ids].map((id) => [id, id]));
  const find = (id) => {
    if (parent.get(id) !== id) parent.set(id, find(parent.get(id)));
    return parent.get(id);
  };
  const unite = (a, b) => {
    const left = find(a);
    const right = find(b);
    if (left !== right) parent.set(right, left);
  };
  for (const id of ids) {
    for (const spouse of person(archive, id).spouses) {
      if (ids.has(spouse.id)) unite(id, spouse.id);
    }
  }
  const groups = new Map();
  for (const id of ids) {
    const root = find(id);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(id);
  }

  const blocks = [];
  for (const group of groups.values()) {
    const byGen = new Map();
    for (const id of group) {
      const gen = person(archive, id).gen;
      if (!byGen.has(gen)) byGen.set(gen, []);
      byGen.get(gen).push(id);
    }
    for (const [gen, members] of byGen) {
      const ordered = orderMembers(archive, members);
      blocks.push({
        gen,
        members: ordered,
        key: ordered.map((id) => person(archive, id).path).sort()[0] || "z",
        x: 0,
      });
    }
  }

  const rows = new Map();
  for (const block of blocks) {
    if (!rows.has(block.gen)) rows.set(block.gen, []);
    rows.get(block.gen).push(block);
  }
  for (const row of rows.values()) {
    row.sort((a, b) => a.key.localeCompare(b.key));
    let cursor = 0;
    for (const block of row) {
      block.x = cursor;
      cursor += blockWidth(block.members.length) + BLOCK_GAP;
    }
  }

  const blockOf = new Map();
  for (const block of blocks) {
    for (const id of block.members) blockOf.set(id, block);
  }
  const center = (block) => block.x + blockWidth(block.members.length) / 2;

  function nudge(toward) {
    for (const block of blocks) {
      const samples = [];
      for (const id of block.members) {
        const item = person(archive, id);
        const relatives = toward === "children" ? item.children : item.parents;
        for (const relative of relatives) {
          const other = blockOf.get(relative.id);
          if (other && other !== block) samples.push(center(other));
        }
      }
      if (!samples.length) continue;
      const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
      const target = average - blockWidth(block.members.length) / 2;
      block.x = block.x * 0.35 + target * 0.65;
    }
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x || a.key.localeCompare(b.key));
      let cursor = 0;
      for (const block of row) {
        if (block.x < cursor) block.x = cursor;
        cursor = block.x + blockWidth(block.members.length) + BLOCK_GAP;
      }
    }
  }
  for (let pass = 0; pass < 8; pass++) nudge(pass % 2 ? "parents" : "children");

  // Once the rows have settled, sit each generation under its parents.
  // A couple is centred between the two partners' parent-families, so neither side is dropped.
  const gensHighToLow = [...rows.keys()].sort((a, b) => b - a);
  for (const gen of gensHighToLow) {
    for (const block of rows.get(gen)) {
      const centers = [];
      for (const id of block.members) {
        const parentBlocks = [];
        const seen = new Set();
        for (const parent of person(archive, id).parents) {
          const other = blockOf.get(parent.id);
          if (!other || other === block || seen.has(other)) continue;
          seen.add(other);
          parentBlocks.push(other);
        }
        if (!parentBlocks.length) continue;
        centers.push(parentBlocks.reduce((sum, other) => sum + center(other), 0) / parentBlocks.length);
      }
      if (!centers.length) continue;
      const average = centers.reduce((sum, value) => sum + value, 0) / centers.length;
      block.x = average - blockWidth(block.members.length) / 2;
    }
    const row = rows.get(gen).slice().sort((a, b) => a.x - b.x || a.key.localeCompare(b.key));
    let cursor = 0;
    for (const block of row) {
      if (block.x < cursor) block.x = cursor;
      cursor = block.x + blockWidth(block.members.length) + BLOCK_GAP;
    }
  }

  // Children get pushed aside by their own generation. Follow them back up the chain
  // so a long ancestor line stays above the people who descend from it.
  for (const gen of [...rows.keys()].sort((a, b) => a - b)) {
    for (const block of rows.get(gen)) {
      const childCenters = [];
      for (const id of block.members) {
        for (const child of person(archive, id).children) {
          const other = blockOf.get(child.id);
          if (!other || other === block || other.gen >= block.gen) continue;
          childCenters.push(center(other));
        }
      }
      if (!childCenters.length) continue;
      const average = childCenters.reduce((sum, value) => sum + value, 0) / childCenters.length;
      block.x = average - blockWidth(block.members.length) / 2;
    }
    const row = rows.get(gen).slice().sort((a, b) => a.x - b.x || a.key.localeCompare(b.key));
    let cursor = 0;
    for (const block of row) {
      if (block.x < cursor) block.x = cursor;
      cursor = block.x + blockWidth(block.members.length) + BLOCK_GAP;
    }
  }

  const gens = [...rows.keys()];
  const maxGen = Math.max(...gens);
  const minGen = Math.min(...gens);
  const nodes = [];
  for (const block of blocks) {
    block.members.forEach((id, index) => {
      nodes.push({
        id,
        x: MARGIN_X + block.x + index * (NODE_W + INNER),
        y: MARGIN_Y + (maxGen - block.gen) * (NODE_H + ROW_GAP),
        w: NODE_W,
        h: NODE_H,
      });
    });
  }
  const nodeOf = new Map(nodes.map((node) => [node.id, node]));
  const bottom = (node) => ({ x: node.x + node.w / 2, y: node.y + node.h });
  const top = (node) => ({ x: node.x + node.w / 2, y: node.y });

  const links = [];
  for (const block of blocks) {
    for (let index = 0; index < block.members.length - 1; index++) {
      const left = block.members[index];
      const right = block.members[index + 1];
      const pair = person(archive, left).spouses.some((spouse) => spouse.id === right);
      if (!pair) continue;
      const a = nodeOf.get(left);
      const b = nodeOf.get(right);
      links.push({
        kind: "couple",
        fromId: left,
        toId: right,
        x1: a.x + a.w,
        y1: a.y + a.h / 2,
        x2: b.x,
        y2: b.y + b.h / 2,
      });
    }
  }

  for (const id of ids) {
    const child = person(archive, id);
    const groupsByFamily = new Map();
    for (const parent of child.parents) {
      if (!ids.has(parent.id)) continue;
      if (!groupsByFamily.has(parent.familyId)) groupsByFamily.set(parent.familyId, []);
      groupsByFamily.get(parent.familyId).push(parent);
    }
    for (const [familyId, parents] of groupsByFamily) {
      const childNode = nodeOf.get(id);
      const parentNodes = parents.map((parent) => nodeOf.get(parent.id)).filter(Boolean);
      if (!childNode || !parentNodes.length) continue;
      const pedi = parents[0].pedi || "";
      const x1 = parentNodes.reduce((sum, node) => sum + node.x + node.w / 2, 0) / parentNodes.length;
      const y1 = Math.max(...parentNodes.map((node) => node.y + node.h));
      links.push({
        kind: "parent",
        pedi,
        familyId,
        fromId: parents.map((parent) => parent.id).join("+"),
        toId: id,
        x1,
        y1,
        x2: top(childNode).x,
        y2: top(childNode).y,
      });
    }
    for (const step of child.steps) {
      if (!ids.has(step.id)) continue;
      const childIsParent = person(archive, step.id).parents.some((parent) => parent.id === id);
      if (childIsParent) continue;
      const from = nodeOf.get(id);
      const to = nodeOf.get(step.id);
      if (!from || !to) continue;
      links.push({
        kind: "step",
        fromId: id,
        toId: step.id,
        x1: bottom(from).x,
        y1: bottom(from).y,
        x2: top(to).x,
        y2: top(to).y,
      });
    }
  }

  const maxX = nodes.reduce((max, node) => Math.max(max, node.x + node.w), 0);
  const maxY = nodes.reduce((max, node) => Math.max(max, node.y + node.h), 0);
  const labels = [];
  for (let gen = minGen; gen <= maxGen; gen++) {
    labels.push({
      gen,
      text: generationLabel(gen),
      y: MARGIN_Y + (maxGen - gen) * (NODE_H + ROW_GAP) + NODE_H / 2,
    });
  }

  return {
    nodes,
    links,
    labels,
    width: maxX + 36,
    height: maxY + 36,
  };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

export function monogram(item) {
  const parts = String(item.displayName || "").split(/\s+/).filter(Boolean);
  if (!parts.length) return "·";
  if (/^\[?unknown\]?$/i.test(parts[0]) || /^\[?unknown\]?$/i.test(item.givn || "")) return "?";
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export function shortPlace(place) {
  if (!place) return "";
  const parts = String(place).split(",").map((part) => part.trim()).filter(Boolean);
  const drop = /^(england|united kingdom|uk|canada|new zealand|wales|scotland|ireland)$/i;
  const kept = parts.filter((part) => !drop.test(part));
  return kept.slice(0, 2).join(", ") || parts[0] || "";
}

export function nodeDetail(item) {
  const occupation = item.facts.find((fact) => fact.tag === "OCCU" && fact.value);
  if (occupation) return occupation.value.split(/[;(]/)[0].trim();
  const birth = item.facts.find((fact) => fact.tag === "BIRT" && fact.place) || item.facts.find((fact) => (fact.tag === "BAPM" || fact.tag === "CHR") && fact.place);
  if (birth) return `b. ${shortPlace(birth.place)}`;
  const death = item.facts.find((fact) => fact.tag === "DEAT" && fact.place);
  if (death) return `d. ${shortPlace(death.place)}`;
  const marriage = item.facts.find((fact) => fact.tag === "MARR" && fact.place);
  if (marriage) return `m. ${shortPlace(marriage.place)}`;
  return "";
}

function curve(link) {
  if (link.kind === "couple") {
    return `M ${link.x1} ${link.y1} L ${link.x2} ${link.y2}`;
  }
  const mid = (link.y1 + link.y2) / 2;
  return `M ${link.x1} ${link.y1} C ${link.x1} ${mid}, ${link.x2} ${mid}, ${link.x2} ${link.y2}`;
}

export function mountTree(container, archive, mode, onSelect, options = {}) {
  const layout = layoutTree(archive, mode);
  const root = person(archive, archive.rootId);
  container.innerHTML = "";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "tree-svg");
  // A group, not an image: its cards are links a screen reader must be able to reach.
  svg.setAttribute("role", "group");
  svg.setAttribute("aria-label", `Family tree rooted at ${root?.displayName || "Elodie"}. ${layout.nodes.length} people.`);
  svg.setAttribute("width", String(layout.width));
  svg.setAttribute("height", String(layout.height));
  svg.setAttribute("viewBox", `0 0 ${layout.width} ${layout.height}`);

  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  svg.appendChild(defs);

  for (const link of layout.links) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", curve(link));
    path.setAttribute("class", `link link-${link.kind}${link.pedi ? ` link-${link.pedi}` : ""}`);
    path.setAttribute("data-from", link.fromId || "");
    path.setAttribute("data-to", link.toId || "");
    svg.appendChild(path);
    if (link.pedi === "adopted") {
      const core = document.createElementNS("http://www.w3.org/2000/svg", "path");
      core.setAttribute("d", path.getAttribute("d"));
      core.setAttribute("class", "link link-adopted-core");
      svg.appendChild(core);
    }
    if (link.pedi === "adopted" || link.pedi === "birth" || link.kind === "step") {
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", String((link.x1 + link.x2) / 2));
      text.setAttribute("y", String((link.y1 + link.y2) / 2));
      text.setAttribute("class", "link-label");
      text.textContent = link.kind === "step" ? "step" : link.pedi;
      svg.appendChild(text);
    }
  }

  for (const node of layout.nodes) {
    const item = person(archive, node.id);
    const foreign = document.createElementNS("http://www.w3.org/2000/svg", "foreignObject");
    foreign.setAttribute("x", String(node.x));
    foreign.setAttribute("y", String(node.y));
    foreign.setAttribute("width", String(node.w));
    foreign.setAttribute("height", String(node.h));
    const classes = ["tree-node"];
    if (item.living) classes.push("is-living");
    else classes.push("is-deceased");
    if (item.id === archive.rootId) classes.push("is-root");
    // A parent the file knows only by surname reads as a gap, not as a person.
    const unnamed = /^\[?unknown\]?$/i.test(item.givn || "");
    if (unnamed) classes.push("is-unnamed");
    const qualifier = item.qualifier ? `<span class="tree-node-sub">${escapeHtml(item.qualifier)}</span>` : "";
    const birth = item.living ? null : item.publicFacts.find((fact) => fact.tag === "BIRT" && fact.date?.year);
    const born = birth ? ` data-born="${birth.date.year}"` : "";
    const mono = monogram(item);
    const kin = item.id === archive.rootId ? "" : options.kinship?.get(item.id) || "";
    const detail = unnamed ? "Given name not recorded" : item.living ? [kin, item.sharedBirthplace ? `b. ${shortPlace(item.sharedBirthplace)}` : ""].filter(Boolean).join(" · ") : nodeDetail(item);
    const shownName = unnamed ? item.surn || "Name not recorded" : item.displayName;
    foreign.innerHTML = `<a xmlns="http://www.w3.org/1999/xhtml" class="${classes.join(" ")}" href="#/person/${encodeURIComponent(item.id)}" data-id="${escapeHtml(item.id)}" data-gen="${item.gen}"${born} title="${escapeHtml(item.displayName)}, ${escapeHtml(item.years)}">
      <span class="tree-node-mono" aria-hidden="true">${escapeHtml(mono)}</span>
      <span class="tree-node-text">
        <span class="tree-node-name">${escapeHtml(shownName)}</span>
        <span class="tree-node-meta">${escapeHtml(item.years)}</span>
        ${detail ? `<span class="tree-node-detail">${escapeHtml(detail)}</span>` : ""}
        ${qualifier}
      </span>
    </a>`;
    svg.appendChild(foreign);
  }

  container.appendChild(svg);
  container.querySelectorAll(".tree-node").forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onSelect(anchor.getAttribute("data-id"));
    });
  });
  return layout;
}

export function fitTree(viewport, layout, rootId, { all = false, inset = 0 } = {}) {
  const root = layout.nodes.find((node) => node.id === rootId) || layout.nodes[0];
  const width = Math.max(320, viewport.clientWidth - inset);
  const height = viewport.clientHeight || 640;
  if (!root || !viewport.clientWidth) return { x: 0, y: 0, k: 1 };
  const pad = 40;
  const fitK = Math.min((height - pad) / layout.height, (width - pad) / layout.width);
  if (all) {
    const k = Math.max(0.12, Math.min(1, fitK));
    return { k, x: (width - layout.width * k) / 2, y: (height - layout.height * k) / 2 };
  }
  // Readable by default: Elodie near the foot, her parents and grandparents in view.
  const k = Math.max(0.5, Math.min(1, fitK));
  return {
    k,
    x: width / 2 - (root.x + root.w / 2) * k,
    y: height - pad - (root.y + root.h) * k,
  };
}

// Deep time: everyone in the archive in three dimensions, with depth as the year of birth.
// The living share one plane, "now", and keep their given names only: no year, no depth.
// The dead recede by the year the file gives. Links are the file's FAM/PEDI links and
// nothing else. The library is vendored and loaded on this route only.
import { eraForYear } from "./content.js";
import { birthFact, birthPlaceOf, regionOf } from "./fan.js";
import { esc } from "./media.js";
import { prefersReducedMotion } from "./panzoom.js";

const LIB = "assets/vendor/3d-force-graph-1.80.3/3d-force-graph.min.js";
const NOW = 2026;
const Z_PER_YEAR = 2.4;
const INK = { colour: "#5cc6e6", kodachrome: "#f08a62", silver: "#cfd8e0", sepia: "#eab06a", engraving: "#e2c89c" };
const SKY = { colour: [9, 20, 28], kodachrome: [28, 15, 11], silver: [19, 20, 23], sepia: [27, 19, 11], engraving: [23, 17, 11] };
const REGION_ANGLE = { kent: 0, devon: 1, england: 2, canada: 3, nz: 4, australia: 5, ireland: 6, other: 7, none: 7 };
const CENTURIES = [1700, 1800, 1900, 2000];

let lib = null;
function loadLib() {
  lib ||= new Promise((resolve, reject) => {
    if (window.ForceGraph3D) return resolve(window.ForceGraph3D);
    const script = Object.assign(document.createElement("script"), { src: LIB, async: true });
    script.onload = () => resolve(window.ForceGraph3D);
    script.onerror = () => {
      lib = null;
      reject(new Error("The 3D library did not load."));
    };
    document.head.append(script);
  });
  return lib;
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

const zOf = (year) => -(NOW - year) * Z_PER_YEAR;

/** Nodes and links straight from the archive. Living: given name, no year, z = 0. */
export function constellationData(archive, content) {
  const nodes = archive.people.map((person, i) => {
    const year = person.living ? null : birthFact(person)?.date?.year ?? null;
    const era = year ? eraForYear(content, year) : null;
    const region = person.living ? null : regionOf(birthPlaceOf(person));
    const angle = ((REGION_ANGLE[region?.id || "none"] + (i % 5) * 0.12) / 8) * Math.PI * 2;
    const spread = 90 + (i % 7) * 9;
    return {
      id: person.id,
      person,
      year,
      palette: era?.palette || null,
      // No year: keep the generation's rough depth, drawn faint and called an estimate.
      fz: person.living ? 0 : year ? zOf(year) : zOf(NOW - 30 * Math.max(1, person.gen ?? 1)),
      estimated: !person.living && !year,
      // Birthplace seeds the position; the links and a light charge settle the rest.
      x: Math.cos(angle) * spread,
      y: Math.sin(angle) * spread,
    };
  });
  const links = [];
  for (const child of archive.people) {
    for (const parent of child.parents) {
      if (archive.byId.has(parent.id)) links.push({ source: parent.id, target: child.id, pedi: parent.pedi || "" });
    }
  }
  return { nodes, links };
}

export function renderConstellation(selectedId, { familySwitch, hudHelp } = {}) {
  return `<div class="tree-app sky-app" id="sky-app" data-drawer="closed">
    <div class="sky-stage" id="sky-stage" aria-hidden="true"></div>
    <div class="sky-marks" id="sky-marks" aria-hidden="true"></div>
    <div class="tree-hud tree-hud-top">
      <div class="hud-card hud-title">
        <h1>Deep time</h1>
        <p class="hud-count" id="sky-era">Every generation at once</p>
        ${hudHelp ? hudHelp("Depth is time: each person sits at the year of their birth, so ten generations recede into the dark. The living share the near plane and keep their given names only. Drag to turn, scroll or pinch to move through the years, choose anyone to light their line to Elodie.") : ""}
      </div>
      ${familySwitch ? familySwitch(selectedId) : ""}
      <div class="hud-card segmented hud-modes" role="group" aria-label="Move through time">
        <button type="button" class="mode-btn" id="sky-now">Now</button>
        <button type="button" class="mode-btn" id="sky-walk">Walk back</button>
        <button type="button" class="mode-btn" id="sky-all">All</button>
      </div>
    </div>
    <div class="tree-hud sky-card" id="sky-card" hidden></div>
    <p class="sky-status" id="sky-status" role="status">Opening deep time…</p>
    <details class="sky-list">
      <summary>Everyone, oldest first</summary>
      <ol id="sky-people"></ol>
    </details>
  </div>`;
}

/**
 * Mount the view. Returns { show(id), resize(), destroy() } for the router.
 * `cardHtml(person)` draws the small card for the chosen person.
 */
export function wireConstellation(selectedId, { archive, content, kinship, cardHtml, onLeave, setView }) {
  const app = document.querySelector("#sky-app");
  const stage = document.querySelector("#sky-stage");
  const marks = document.querySelector("#sky-marks");
  const status = document.querySelector("#sky-status");
  const card = document.querySelector("#sky-card");
  const eraLine = document.querySelector("#sky-era");
  const list = document.querySelector("#sky-people");
  const header = document.querySelector(".site-header");
  app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
  const data = constellationData(archive, content);
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  let graph = null;
  let frame = 0;
  let alive = true;
  let current = "";

  // A plain list as well, for keyboards and screen readers, oldest first.
  const ordered = [...data.nodes].sort((a, b) => (a.person.living ? 1 : 0) - (b.person.living ? 1 : 0) || (a.year ?? 9999) - (b.year ?? 9999));
  list.innerHTML = ordered.map((node) => `<li><a href="#/constellation/${encodeURIComponent(node.id)}">${esc(node.person.displayName)}</a> <span class="fine">${node.person.living ? "living" : esc(node.person.years)}</span></li>`).join("");

  const rootLine = new Set([archive.rootId]);
  for (let grew = true; grew;) {
    grew = false;
    for (const person of archive.people) {
      if (!rootLine.has(person.id)) continue;
      for (const parent of person.parents) {
        if (!rootLine.has(parent.id)) {
          rootLine.add(parent.id);
          grew = true;
        }
      }
    }
  }
  const isAncestorOrSelf = (fromId, ancestorId) => {
    const stack = [fromId];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (id === ancestorId) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const parent of archive.byId.get(id)?.parents || []) stack.push(parent.id);
    }
    return false;
  };
  const lit = new Set();
  const litNodes = new Set();

  const showCard = (id) => {
    const person = archive.byId.get(id);
    if (!person) {
      card.hidden = true;
      app.dataset.drawer = "closed";
      return;
    }
    card.innerHTML = cardHtml(person);
    card.hidden = false;
    app.dataset.drawer = "open";
  };

  const focus = (id, { fly = true } = {}) => {
    const node = byId.get(id);
    current = node ? id : "";
    lit.clear();
    litNodes.clear();
    if (node) {
      litNodes.add(id);
      for (const link of data.links) {
        const source = link.source.id ?? link.source;
        const target = link.target.id ?? link.target;
        // The line from the chosen person down to Elodie, through her ancestors.
        if (rootLine.has(source) && rootLine.has(target) && isAncestorOrSelf(source, id)) {
          lit.add(link);
          litNodes.add(source);
          litNodes.add(target);
        }
        // And, for someone off the root line, the link to their own parents and children.
        if (!rootLine.has(id) && (source === id || target === id)) {
          lit.add(link);
          litNodes.add(source);
          litNodes.add(target);
        }
      }
    }
    showCard(current);
    if (!graph) return;
    graph.linkColor(graph.linkColor()).linkWidth(graph.linkWidth()).linkDirectionalParticles(graph.linkDirectionalParticles()).nodeColor(graph.nodeColor());
    if (node && fly) graph.cameraPosition({ x: node.x + 70, y: node.y + 30, z: node.fz + 150 }, node, prefersReducedMotion() ? 0 : 1600);
  };

  const view = {
    accepts: (next) => next.name === "constellation",
    show: (next) => focus(next.arg || ""),
    resize: () => {
      app.style.setProperty("--header-h", `${header ? header.offsetHeight : 64}px`);
      if (graph) graph.width(stage.clientWidth).height(stage.clientHeight);
    },
  };
  setView(view);

  const stop = () => {
    alive = false;
    cancelAnimationFrame(frame);
    if (graph) {
      graph.pauseAnimation();
      graph._destructor?.();
    }
    stage.innerHTML = "";
    document.removeEventListener("visibilitychange", onVisibility);
  };
  const onVisibility = () => {
    if (!graph) return;
    if (document.hidden) graph.pauseAnimation();
    else graph.resumeAnimation();
  };
  onLeave(stop);

  if (!webglAvailable()) {
    status.innerHTML = `This browser cannot draw 3D here. The same people are in <a href="#/fan">the fan</a> and <a href="#/lifelines">the lifelines</a>, and in the list below.`;
    return;
  }

  // Century markers and the era readout follow the camera.
  marks.innerHTML = CENTURIES.map((year) => `<span class="sky-mark" data-year="${year}">${year}</span>`).join("") + `<span class="sky-mark sky-mark-now" data-year="${NOW}">Now</span>`;
  const markEls = [...marks.querySelectorAll(".sky-mark")];
  // Names float beside the people on the lit line, and beside Elodie.
  const names = document.createElement("div");
  names.className = "sky-names";
  marks.after(names);
  let namedFor = null;
  const nameEls = new Map();
  const syncNames = () => {
    const wanted = new Set([archive.rootId, ...litNodes]);
    const key = [...wanted].join("|");
    if (key === namedFor) return;
    namedFor = key;
    names.innerHTML = "";
    nameEls.clear();
    for (const id of wanted) {
      const node = byId.get(id);
      if (!node) continue;
      const el = document.createElement("span");
      el.className = `sky-name${id === current ? " is-current" : ""}`;
      el.textContent = node.person.living ? node.person.displayName : `${node.person.displayName} ${node.year || ""}`.trim();
      names.append(el);
      nameEls.set(id, el);
    }
  };
  let lastEra = "";
  const tick = () => {
    if (!alive || !graph) return;
    const camera = graph.camera();
    // Nearest first; a farther century that would land on a nearer one is hidden.
    const placed = [];
    let crowded = false;
    for (let i = markEls.length - 1; i >= 0; i -= 1) {
      const mark = markEls[i];
      const z = zOf(Number(mark.dataset.year));
      const behind = camera.position.z < z + 5;
      const point = graph.graph2ScreenCoords(-150, -120, z);
      // Once one century crowds a nearer one, the farther ones only crowd closer still.
      crowded ||= placed.some((other) => Math.abs(other.x - point.x) < 64 && Math.abs(other.y - point.y) < 26);
      mark.hidden = behind || !Number.isFinite(point.x) || crowded;
      if (!mark.hidden) {
        placed.push(point);
        mark.style.transform = `translate(${point.x.toFixed(0)}px, ${point.y.toFixed(0)}px)`;
      }
    }
    syncNames();
    for (const [id, el] of nameEls) {
      const node = byId.get(id);
      const point = graph.graph2ScreenCoords(node.x ?? 0, node.y ?? 0, node.z ?? node.fz);
      const behind = camera.position.z < (node.z ?? node.fz);
      el.hidden = behind || !Number.isFinite(point.x);
      if (!el.hidden) el.style.transform = `translate(${(point.x + 10).toFixed(0)}px, ${(point.y - 8).toFixed(0)}px)`;
    }
    const year = Math.round(Math.min(NOW, NOW + camera.position.z / Z_PER_YEAR - 60));
    const era = eraForYear(content, Math.max(1673, year));
    if (era && era.id !== lastEra) {
      lastEra = era.id;
      eraLine.textContent = `${era.years} · ${era.title}`;
      graph.backgroundColor(`rgb(${(SKY[era.palette] || SKY.engraving).join(",")})`);
      app.dataset.palette = era.palette;
    }
    frame = requestAnimationFrame(tick);
  };

  loadLib().then((ForceGraph3D) => {
    if (!alive) return;
    const reduce = prefersReducedMotion();
    graph = new ForceGraph3D(stage, { controlType: "orbit", rendererConfig: { antialias: false, alpha: false, powerPreference: "low-power" } })
      .width(stage.clientWidth)
      .height(stage.clientHeight)
      .backgroundColor(`rgb(${SKY.colour.join(",")})`)
      .showNavInfo(false)
      .graphData(data)
      .nodeRelSize(3)
      .nodeOpacity(0.95)
      .linkOpacity(0.5)
      .nodeResolution(12)
      .nodeVal((node) => (node.id === archive.rootId ? 7 : node.id === current ? 5 : 2))
      .nodeColor((node) => {
        const dim = current && !litNodes.has(node.id);
        if (node.person.living) return dim ? "rgba(240,232,220,0.35)" : "rgba(248,242,232,0.96)";
        const ink = INK[node.palette] || "#9a8f84";
        return `${ink}${node.estimated ? "70" : dim ? "66" : ""}`;
      })
      .nodeLabel((node) => {
        const kin = kinship.get(node.id) || "";
        const kinText = kin && kinship.relativeToRoot?.has(node.id) ? `${kin} of Elodie` : kin;
        return `<div class="sky-tip"><b>${esc(node.person.displayName)}</b>${node.person.living ? "<br>Living" : `<br>${esc(node.person.years)}`}${kinText ? `<br>${esc(kinText)}` : ""}${node.estimated ? "<br><i>Depth estimated from the generation: no year in the file</i>" : ""}</div>`;
      })
      .linkColor((link) => (link.pedi === "adopted" ? (lit.has(link) ? "#a6f0cf" : "rgba(88,179,140,0.55)") : lit.has(link) ? "#ffe0a3" : "rgba(224,190,140,0.28)"))
      .linkLabel((link) => (link.pedi ? `${link.pedi} parent` : ""))
      .linkWidth((link) => (lit.has(link) ? 1.6 : 0))
      .linkDirectionalParticles((link) => (lit.has(link) && !reduce ? 3 : 0))
      .linkDirectionalParticleSpeed(0.006)
      .linkDirectionalParticleWidth(2.4)
      .linkDirectionalParticleColor((link) => (link.pedi === "adopted" ? "#dcfff0" : "#fff2cc"))
      .d3VelocityDecay(0.35)
      .warmupTicks(140)
      .cooldownTicks(0)
      .onNodeClick((node) => {
        history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(node.id)}`);
        focus(node.id);
      })
      .onBackgroundClick(() => {
        if (!current) return;
        history.replaceState(history.state, "", "#/constellation");
        focus("", { fly: false });
      });
    graph.d3Force("charge").strength(-36);
    graph.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    graph.cameraPosition({ x: 0, y: -60, z: 300 }, { x: 0, y: 0, z: -320 }, 0);
    status.hidden = true;
    document.addEventListener("visibilitychange", onVisibility);
    frame = requestAnimationFrame(tick);
    if (selectedId && byId.has(selectedId)) focus(selectedId);
  }).catch((error) => {
    status.textContent = `${error.message} The fan and the lifelines show the same people.`;
  });

  // Fly from now down Elodie's line to the oldest name in the file.
  const walkBack = async () => {
    if (!graph) return;
    const line = data.nodes.filter((node) => rootLine.has(node.id) && !node.person.living && node.year).sort((a, b) => b.year - a.year);
    if (prefersReducedMotion()) {
      const oldest = line[line.length - 1];
      if (oldest) focus(oldest.id);
      return;
    }
    const steps = [];
    for (const era of content.eras) {
      const inEra = line.find((node) => node.year >= era.from && node.year <= era.to);
      if (inEra) steps.push(inEra);
    }
    for (const node of steps) {
      if (!alive) return;
      graph.cameraPosition({ x: node.x + 90, y: node.y + 40, z: node.fz + 190 }, node, 1500);
      await new Promise((resolve) => setTimeout(resolve, 1700));
    }
    const last = steps[steps.length - 1];
    if (last && alive) {
      history.replaceState(history.state, "", `#/constellation/${encodeURIComponent(last.id)}`);
      focus(last.id, { fly: false });
    }
  };
  document.querySelector("#sky-now").addEventListener("click", () => graph?.cameraPosition({ x: 0, y: -60, z: 300 }, { x: 0, y: 0, z: -320 }, prefersReducedMotion() ? 0 : 1400));
  document.querySelector("#sky-all").addEventListener("click", () => graph?.zoomToFit(prefersReducedMotion() ? 0 : 1200, 40));
  document.querySelector("#sky-walk").addEventListener("click", walkBack);
}

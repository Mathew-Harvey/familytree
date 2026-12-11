/**
 * Leaflet map. Tiles are OpenStreetMap. Leaflet itself is stored with the site (assets/vendor/leaflet-1.9.4).
 * Paths join places recorded for one deceased person. They are not journeys.
 */

import { geography } from "./gedcom.js";

export const ATLAS = [
  { id: "exeter", label: "Exeter, Devon", lat: 50.7236, lng: -3.5275, chapter: "exeter" },
  { id: "torbay", label: "Torbay (Torquay)", lat: 50.4619, lng: -3.5253, chapter: "torbay" },
  { id: "epsom", label: "Epsom, Surrey", lat: 51.336, lng: -0.267, chapter: "epsom" },
  { id: "dunedin", label: "Dunedin, New Zealand", lat: -45.8742, lng: 170.5036, chapter: "dunedin" },
];

const LEAFLET = "assets/vendor/leaflet-1.9.4/";

/** Broad areas the map can jump to. A marker outside all of them gets an area of its own. */
const AREAS = [
  // Welsh places carry area "wales" in the gazetteer; a box cannot part Hay from Shrewsbury.
  { id: "wales", label: "Wales", test: () => false },
  { id: "england", label: "England", test: (lat, lng) => lat > 49 && lat < 56 && lng > -6.5 && lng < 2 },
  { id: "ireland", label: "Ireland", test: (lat, lng) => lat > 51 && lat < 55.5 && lng > -10.8 && lng < -6 },
  { id: "australia", label: "Australia", test: (lat, lng) => lat < -10 && lat > -45 && lng > 110 && lng < 155 },
  { id: "nz", label: "New Zealand", test: (lat, lng) => lat < -33 && lng > 165 },
  { id: "canada", label: "Canada", test: (lat, lng) => lat > 41 && lat < 70 && lng < -52 },
  { id: "singapore", label: "Singapore", test: (lat, lng) => Math.abs(lat - 1.3) < 1 && Math.abs(lng - 103.8) < 1 },
];

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!loadLeaflet.promise) {
    loadLeaflet.promise = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = `${LEAFLET}leaflet.css`;
      document.head.appendChild(css);
      const script = document.createElement("script");
      script.src = `${LEAFLET}leaflet.js`;
      script.onload = () => resolve(window.L);
      script.onerror = () => {
        loadLeaflet.promise = null;
        reject(new Error("The map library did not load."));
      };
      document.head.appendChild(script);
    });
  }
  return loadLeaflet.promise;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
}

/** The people on a marker, once each, with their facts there. */
export function peopleAt(marker) {
  const people = new Map();
  for (const hit of marker.hits) {
    if (!people.has(hit.personId)) people.set(hit.personId, { personId: hit.personId, name: hit.name, facts: [] });
    people.get(hit.personId).facts.push(hit);
  }
  return [...people.values()];
}

function areaOf(marker) {
  return AREAS.find((area) => area.id === marker.area) || AREAS.find((area) => area.test(marker.lat, marker.lng)) || { id: marker.id, label: marker.label.split(",")[0] };
}

/** The areas that hold markers, largest first, with how many places and people each has. */
export function mapAreas(markers) {
  const areas = new Map();
  for (const marker of markers) {
    const area = areaOf(marker);
    if (!areas.has(area.id)) areas.set(area.id, { id: area.id, label: area.label, markers: [], people: new Set(), unverified: true });
    const entry = areas.get(area.id);
    entry.markers.push(marker);
    marker.hits.forEach((hit) => entry.people.add(hit.personId));
    if (!marker.unverified) entry.unverified = false;
  }
  return [...areas.values()].sort((a, b) => b.people.size - a.people.size);
}

function shortLabel(label) {
  return String(label).split(",")[0];
}

function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** A handful of places to name on the map itself: towns before districts, kept apart so labels do not collide. */
function labelled(markers) {
  const ranked = [...markers].sort((a, b) => {
    const minor = (marker) => (/district|cemetery|park|street|st cosmus/i.test(marker.label) ? 1 : 0);
    return minor(a) - minor(b) || peopleAt(b).length - peopleAt(a).length;
  });
  const chosen = [];
  for (const marker of ranked) {
    if (chosen.length >= 6) break;
    if (chosen.some((other) => distanceKm(other, marker) < 60)) continue;
    chosen.push(marker);
  }
  return new Set(chosen.map((marker) => marker.id));
}

let active = null;

/** Removes the map left over from the last visit, so each visit has one Leaflet instance. */
export function unmountMap() {
  if (active) active.remove();
  active = null;
}

export async function mountMap(canvas, archive) {
  const L = await loadLeaflet();
  unmountMap();
  const { markers, paths } = geography(archive);
  const map = L.map(canvas, { scrollWheelZoom: false, minZoom: 2 });
  active = map;
  // Scroll the page with the wheel; zoom with the wheel only once the map has been clicked.
  map.on("click", () => map.scrollWheelZoom.enable());
  map.on("mouseout", () => map.scrollWheelZoom.disable());
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  const named = labelled(markers);
  for (const marker of markers) {
    const unverified = Boolean(marker.unverified);
    const country = Boolean(marker.countryOnly);
    const people = peopleAt(marker);
    const pin = L.circleMarker([marker.lat, marker.lng], {
      radius: Math.min(16, 5 + 2 * Math.sqrt(people.length)),
      color: unverified ? "#7c2f2a" : "#4a2f17",
      weight: 2,
      fillColor: unverified ? "#f3e6dc" : country ? "#e7d7b8" : "#8a6232",
      fillOpacity: 0.95,
      dashArray: unverified || country ? "3 4" : null,
    }).addTo(map);
    const rows = people.map((person) => {
      const facts = person.facts.map((hit) => `${escapeHtml(hit.fact.toLowerCase())}${hit.date ? ` ${escapeHtml(hit.date)}` : ""} <span class="badge badge-${escapeHtml(hit.confidence)}">${escapeHtml(hit.confidence)}</span>`).join("; ");
      return `<li><a href="#/person/${encodeURIComponent(person.personId)}">${escapeHtml(person.name)}</a>: ${facts}</li>`;
    }).join("");
    const caveat = unverified
      ? "<p>Named only in an unverified family story. No line is drawn here.</p>"
      : country
        ? "<p>The file names the country and no town. The dot is only so the word can sit on a map.</p>"
        : "";
    pin.bindPopup(`<strong>${escapeHtml(marker.label)}</strong>${caveat}<ul class="map-popup-list">${rows}</ul>`, { maxWidth: 320 });
    if (named.has(marker.id)) {
      pin.bindTooltip(escapeHtml(`${shortLabel(marker.label)}${unverified ? " (story)" : ""}`), { permanent: true, direction: "right", offset: [8, 0], className: "map-label" });
    }
  }

  for (const path of paths) {
    const latlngs = path.points.map((point) => [point.lat, point.lng]);
    const country = path.points.some((point) => point.countryOnly);
    const line = L.polyline(latlngs, {
      color: "#6b4423",
      weight: 3,
      opacity: 0.85,
      dashArray: country ? "2 10" : "8 8",
    }).addTo(map);
    const via = path.points.map((point) => point.label).join(" → ");
    line.bindPopup(`<strong>${escapeHtml(path.name)}</strong><p>${escapeHtml(via)}</p><p>Places recorded for this person, in the order of the facts. Not a route.</p>`);
  }

  const atlasLayer = L.layerGroup();
  for (const place of ATLAS) {
    const pin = L.circleMarker([place.lat, place.lng], {
      radius: 7,
      color: "#3d5c57",
      weight: 1.5,
      fillColor: "#f6f1e6",
      fillOpacity: 1,
      dashArray: "2 3",
    });
    pin.bindPopup(
      `<strong>${escapeHtml(place.label)}</strong><p>General history only. Nobody in this archive is recorded here.</p><p><a href="#/world/${place.chapter}">Read the chapter</a></p>`,
    );
    pin.addTo(atlasLayer);
  }

  const areas = mapAreas(markers);
  const fitTo = (points, padding = 40) => {
    const bounds = L.latLngBounds(points.map((point) => [point.lat, point.lng]));
    if (!bounds.isValid()) return map.setView([20, 10], 2);
    if (points.length === 1) return map.setView(bounds.getCenter(), 9);
    return map.fitBounds(bounds, { padding: [padding, padding], maxZoom: 10 });
  };
  let atlasOn = false;
  let area = areas[0]?.id || "all";
  const show = (id = area) => {
    area = id;
    map.invalidateSize();
    if (id === "all") return fitTo(atlasOn ? [...markers, ...ATLAS] : markers, 30);
    const chosen = areas.find((item) => item.id === id);
    const extra = atlasOn ? ATLAS.filter((place) => areaOf(place).id === id) : [];
    return fitTo([...(chosen?.markers || markers), ...extra]);
  };
  show();

  return {
    map,
    areas,
    show,
    setAtlas(on) {
      atlasOn = on;
      if (on) atlasLayer.addTo(map);
      else map.removeLayer(atlasLayer);
      show();
    },
  };
}

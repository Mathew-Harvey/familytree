/**
 * Leaflet map. Tiles are OpenStreetMap.
 * Paths join places recorded for one deceased person. They are not journeys.
 */

import { geography } from "./gedcom.js";

export const ATLAS = [
  { id: "totnes", label: "Totnes, Devon", lat: 50.4312, lng: -3.6847, chapter: "totnes" },
  { id: "newton-abbot", label: "Newton Abbot, Devon", lat: 50.529, lng: -3.612, chapter: "newton-abbot" },
  { id: "exeter", label: "Exeter, Devon", lat: 50.7236, lng: -3.5275, chapter: "exeter" },
  { id: "torbay", label: "Torbay (Torquay)", lat: 50.4619, lng: -3.5253, chapter: "torbay" },
  { id: "teignmouth", label: "Teignmouth, Devon", lat: 50.5465, lng: -3.495, chapter: "teignmouth" },
  { id: "epsom", label: "Epsom, Surrey", lat: 51.336, lng: -0.267, chapter: "epsom" },
  { id: "dunedin", label: "Dunedin, New Zealand", lat: -45.8742, lng: 170.5036, chapter: "dunedin" },
  { id: "vancouver", label: "Vancouver, Canada", lat: 49.2827, lng: -123.1207, chapter: "vancouver" },
];

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!loadLeaflet.promise) {
    loadLeaflet.promise = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      css.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
      css.crossOrigin = "";
      document.head.appendChild(css);
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
      script.crossOrigin = "";
      script.onload = () => resolve(window.L);
      script.onerror = () => reject(new Error("The map library did not load."));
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

export async function mountMap(canvas, archive) {
  const L = await loadLeaflet();
  const { markers, paths } = geography(archive);
  const map = L.map(canvas, { scrollWheelZoom: true, minZoom: 2 });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  const recorded = [];
  for (const marker of markers) {
    const unverified = Boolean(marker.unverified);
    const country = Boolean(marker.countryOnly);
    const pin = L.circleMarker([marker.lat, marker.lng], {
      radius: country ? 8 : 9,
      color: unverified ? "#7c2f2a" : "#6b4423",
      weight: 2,
      fillColor: unverified ? "#f3e6dc" : country ? "#e7d7b8" : "#8a6232",
      fillOpacity: 0.95,
      dashArray: unverified || country ? "3 4" : null,
    }).addTo(map);
    const rows = marker.hits.map((hit) => {
      const when = hit.date ? `, ${escapeHtml(hit.date)}` : "";
      return `<li><a href="#/person/${encodeURIComponent(hit.personId)}">${escapeHtml(hit.name)}</a> — ${escapeHtml(hit.fact)}${when} <span class="badge ${escapeHtml(hit.confidence)}">${escapeHtml(hit.confidence)}</span></li>`;
    }).join("");
    const caveat = unverified
      ? "<p>Named only in an unverified family story. No line is drawn here.</p>"
      : country
        ? "<p>The file names the country and no town. The dot is only so the word can sit on a map.</p>"
        : "";
    pin.bindPopup(`<strong>${escapeHtml(marker.label)}</strong>${caveat}<ul>${rows}</ul>`);
    recorded.push(pin);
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
    line.bindPopup(
      `<strong>${escapeHtml(path.name)}</strong><p>${escapeHtml(via)}</p><p>These are places recorded for this person, in the order of the facts. The line is not a route, and it is not a claim about the road, the ship, or the year of a move.</p>`,
    );
  }

  const atlasLayer = L.layerGroup();
  for (const place of ATLAS) {
    const pin = L.circleMarker([place.lat, place.lng], {
      radius: 7,
      color: "#3d5c57",
      weight: 1,
      fillColor: "#f6f1e6",
      fillOpacity: 1,
      dashArray: "2 3",
    });
    pin.bindPopup(
      `<strong>${escapeHtml(place.label)}</strong><p>General history only. Nobody in this archive is recorded here.</p><p><a href="#/world/${place.chapter}">Read the chapter</a></p>`,
    );
    pin.addTo(atlasLayer);
  }

  const bounds = L.latLngBounds(markers.map((marker) => [marker.lat, marker.lng]));
  if (bounds.isValid()) map.fitBounds(bounds.pad(0.35));
  else map.setView([20, 10], 2);

  return {
    map,
    setAtlas(on) {
      if (on) atlasLayer.addTo(map);
      else map.removeLayer(atlasLayer);
      const all = on ? [...markers, ...ATLAS] : markers;
      const next = L.latLngBounds(all.map((marker) => [marker.lat, marker.lng]));
      if (next.isValid()) map.fitBounds(next.pad(0.3));
    },
  };
}

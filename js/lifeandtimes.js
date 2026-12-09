/**
 * "Life and times" for a person page: what the record says, what we can reasonably assume,
 * a scene imagined from those, and the world around them. Content from data/lives/<id>.json.
 */

import { esc, filmGrid, gallery } from "./media.js";
import { lifespan, tradesFor } from "./content.js";

const INFERENCE_LABEL = { likely: "likely", possible: "possible", "family story": "family story" };

export function lifeHtml(person, content, { badge }) {
  const life = content.lives.get(person.id);
  const trades = tradesFor(content, person.id);
  const span = lifespan(person);
  if (!life && !trades.recorded.length && !trades.inferred.length) return "";
  const eras = (life?.eras || []).map((id) => content.erasById.get(id)).filter(Boolean);
  const tradeChips = [
    ...trades.recorded.map((trade) => `<a class="chip" href="#/trade/${esc(trade.id)}">${esc(trade.title)}</a>`),
    ...trades.inferred.map((trade) => `<a class="chip chip-inferred" href="#/trade/${esc(trade.id)}">${esc(trade.title)} <span class="fine">inferred</span></a>`),
  ].join("");
  const eraChips = eras.map((era) => `<a class="chip chip-era chip-${esc(era.palette)}" href="#/journey/${esc(era.id)}">${esc(era.years)} · ${esc(era.title)}</a>`).join("");
  const known = (life?.known || []).map((item) => `<li>${badge(item.confidence)} ${esc(item.text)} <span class="fine">${esc(item.source || "")}</span></li>`).join("");
  const inferred = (life?.inferred || []).map((item) => `<li>
      <span class="badge badge-inference badge-${esc((item.confidence || "possible").replace(/\s+/g, "-"))}">${esc(INFERENCE_LABEL[item.confidence] || item.confidence || "possible")}</span>
      <strong>${esc(item.claim)}</strong>
      <p class="because">Because: ${esc(item.basis)}</p>
    </li>`).join("");
  const vignette = life?.vignette ? `<section class="vignette">
      <p class="kicker">Imagined from the record</p>
      <h3>${esc(life.vignette.title)}</h3>
      ${(life.vignette.text || []).map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}
      <p class="fine">${esc(life.vignette.note || "A scene, not a record.")}</p>
    </section>` : "";
  const world = (life?.world || []).map((item) => {
    // An age only inside the recorded life: never past a death, or past the last dated fact when no death is recorded.
    const lastYear = span ? (span.to ?? span.buried ?? span.recordedEnd) : null;
    const age = span && span.from !== null && item.year >= span.from && item.year <= lastYear ? ` <span class="fine">aged ${item.year - span.from}</span>` : "";
    return `<li><span class="event-year">${esc(item.year)}</span><span>${esc(item.text)}${age}</span></li>`;
  }).join("");
  const quotes = (life?.quotes || []).map((quote) => {
    // Some sources already carry their year ("Collard, 1902"); do not print it twice.
    const year = quote.year && !String(quote.source || "").includes(String(quote.year)) ? `, ${esc(quote.year)}` : "";
    return `<blockquote class="period-quote">${esc(quote.text)}<footer>${esc(quote.source)}${year}</footer></blockquote>`;
  }).join("");
  return `<section class="life-and-times">
    <p class="kicker">Life and times</p>
    <h2>${esc(life?.headline || `${person.displayName} in their time`)}</h2>
    ${tradeChips || eraChips ? `<div class="chip-row">${tradeChips}${eraChips}</div>` : ""}
    ${known ? `<section><h3>What the record says</h3><ul class="known-list">${known}</ul></section>` : ""}
    ${inferred ? `<section class="inferences"><h3>What we can reasonably assume</h3><p class="fine">Inferences from the time, the place and the trade. Each one says why. None is a fact until a record is found, and Grok or anyone else can move a line up into the record only with a source.</p><ul class="inference-list">${inferred}</ul></section>` : ""}
    ${vignette}
    ${world ? `<section><h3>The world around them</h3><ul class="world-list">${world}</ul></section>` : ""}
    ${quotes ? `<section><h3>Voices of the time</h3>${quotes}</section>` : ""}
    ${gallery(life?.images)}
    ${filmGrid(life?.films, { heading: "Film of their time" })}
  </section>`;
}

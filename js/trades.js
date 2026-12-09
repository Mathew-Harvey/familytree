/**
 * The jobs people did. Content from data/trades.json.
 */

import { creditFor, esc, filmGrid, gallery, imageAttrs, reel, thumbFor } from "./media.js";

function peopleChips(ids, archive, personLink, label, badge) {
  const present = (ids || []).filter((id) => archive.byId.has(id));
  if (!present.length) return "";
  return `<p class="trade-people"><span class="rel-label">${esc(label)}</span> ${present.map((id) => `${personLink(id)}${badge ? ` ${badge}` : ""}`).join(" · ")}</p>`;
}

export function renderTrades(archive, content, personLink) {
  if (!content.trades.length) {
    return `<section class="page-head"><h1>Trades</h1><p>The trades file did not load. This page needs <code>data/trades.json</code>.</p></section>`;
  }
  const cards = content.trades.map((trade) => {
    const image = thumbFor(trade.images);
    const nameOf = (id) => archive.byId.get(id).displayName;
    const recorded = (trade.recordedFor || []).filter((id) => archive.byId.has(id)).map(nameOf);
    const inferred = (trade.inferredFor || []).filter((id) => archive.byId.has(id) && !(trade.recordedFor || []).includes(id)).map(nameOf);
    return `<a class="card trade-card" href="#/trade/${esc(trade.id)}">
      ${image ? `<img src="assets/images/${esc(image)}" alt="" ${imageAttrs(creditFor(image))} loading="lazy" decoding="async">` : ""}
      <div>
        <p class="kicker">${esc(trade.era)}</p>
        <h2>${esc(trade.title)}</h2>
        <p>${recorded.length ? `<span class="trade-who">In the record:</span> ${esc(recorded.join(", "))}` : "Nobody in the record"}</p>
        ${inferred.length ? `<p class="trade-inferred"><span class="trade-who">Inferred, not recorded:</span> ${esc(inferred.join(", "))}</p>` : ""}
      </div>
    </a>`;
  }).join("");
  return `<section class="page-head">
    <p class="kicker">What they did all day</p>
    <h1>The trades</h1>
    <p>Every occupation the archive records, and the ones it lets us reasonably assume. For each: what a working day was like, what it paid, what it risked, and film of people doing it. A trade page is general history. The people named on it are named because their record, or a labelled inference, puts them in it.</p>
  </section>
  <div class="card-grid trade-grid">${cards}</div>`;
}

export function renderTrade(id, archive, content, personLink, badge) {
  const trade = content.tradesById.get(id);
  if (!trade) return null;
  const day = (trade.day || []).map((line) => `<li>${esc(line)}</li>`).join("");
  const sources = (trade.sources || []).map((line) => `<li>${esc(line)}</li>`).join("");
  return `<article class="trade">
    <header class="trade-hero">
      ${reel(trade.images)}
      <div class="trade-hero-copy">
        <p class="kicker">A trade · ${esc(trade.era)}</p>
        <h1>${esc(trade.title)}</h1>
        <p class="lede">${esc(trade.summary)}</p>
        ${peopleChips(trade.recordedFor, archive, personLink, "In the record for", "")}
        ${peopleChips(trade.inferredFor, archive, personLink, "Inferred for", badge("inference"))}
      </div>
    </header>
    <section class="trade-columns">
      <div>
        <h2>A working day</h2>
        <ol class="day-list">${day}</ol>
      </div>
      <aside class="trade-side">
        <h3>What it paid</h3><p>${esc(trade.pay)}</p>
        <h3>What it risked</h3><p>${esc(trade.risks)}</p>
        <h3>Where this comes from</h3><ul class="fine-list">${sources}</ul>
      </aside>
    </section>
    ${filmGrid(trade.films, { heading: "Film of the trade" })}
    ${gallery(trade.images)}
    <p class="back-line"><a href="#/trades">All trades</a> · <a href="#/journey">The walk back through time</a></p>
  </article>`;
}

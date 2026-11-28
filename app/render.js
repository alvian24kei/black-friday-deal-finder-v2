// Rendering — turns deals into HTML. Nothing here fetches or stores;
// it only reads the deal list, the filter state and the saved set.

import { deals, COMPARE_GROUPS, CHECKED_LABEL } from "./data.js";
import { discountPct, savedAmount, money } from "./filters.js";
import { isSaved } from "./saved.js";

const VERDICT_LABEL = {
  best: "Best ever",
  hot: "50%+ off",
  strong: "Strong deal",
  good: "Good deal",
  routine: "Routine cut",
  modest: "Modest cut",
};

function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function dealById(id) {
  return deals.find((d) => d.id === id);
}

export function totals() {
  const saved = deals.reduce((sum, d) => sum + savedAmount(d), 0);
  const avg = Math.round(deals.reduce((sum, d) => sum + discountPct(d), 0) / deals.length);
  const bestCount = deals.filter((d) => d.verdict === "best").length;
  return { count: deals.length, saved, avg, bestCount };
}

export function statsHtml() {
  const t = totals();
  return (
    `<span class="stat"><b>${t.count}</b> deals</span>` +
    `<span class="stat"><b>${money(Math.round(t.saved))}</b> total saving</span>` +
    `<span class="stat"><b>${t.avg}%</b> average discount</span>` +
    `<span class="stat"><b>${t.bestCount}</b> best-ever prices</span>` +
    `<span class="stat">${esc(CHECKED_LABEL)}</span>`
  );
}

export function compareHtml() {
  const groups = Object.values(COMPARE_GROUPS);
  const cards = groups
    .map((g) => {
      const rows = g.dealIds
        .map(dealById)
        .filter(Boolean)
        .map((d) => {
          const cheapest = g.dealIds
            .map(dealById)
            .filter(Boolean)
            .reduce((min, x) => (x.price < min.price ? x : min), d);
          const tied = g.dealIds
            .map(dealById)
            .filter(Boolean)
            .filter((x) => x.price === cheapest.price).length > 1;
          const win = d.price === cheapest.price;
          const tag = win ? (tied ? " · same price" : " · cheapest") : "";
          return (
            `<div class="compare-line"><span>${esc(d.store)}</span>` +
            `<span class="${win ? "winner" : ""}">${money(d.price)}${tag}</span></div>`
          );
        })
        .join("");
      return `<div class="compare-card"><h3>${esc(g.label)}</h3>${rows}</div>`;
    })
    .join("");
  return (
    `<section class="compare"><h2>Same product, two stores — who is actually cheaper?</h2>` +
    `<div class="compare-row">${cards}</div></section>`
  );
}

function cardHtml(d, saved) {
  const pct = discountPct(d);
  const pressed = isSaved(saved, d.id);
  return (
    `<article class="card ${d.verdict === "best" ? "best" : d.verdict === "hot" ? "hot" : ""}">` +
    `<div class="card-eyebrow"><span>${esc(d.store)}</span><span>${esc(d.category)}</span></div>` +
    `<h3><a href="#/deal/${d.id}">${esc(d.title)}</a></h3>` +
    `<div class="price-row"><span class="price">${money(d.price)}</span>` +
    `<span class="was">${money(d.was)}</span>` +
    `<span class="off">−${pct}%</span></div>` +
    `<span class="verdict verdict-${d.verdict}">${VERDICT_LABEL[d.verdict]}</span>` +
    `<p class="note">${esc(d.note)}</p>` +
    `<div class="save-row">` +
    `<button class="btn btn-save" data-save="${d.id}" aria-pressed="${pressed}">${pressed ? "♥ Saved" : "♡ Save"}</button>` +
    `<a class="btn btn-go" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} ↗</a>` +
    `</div>` +
    `<div class="meta">Checked 28 Nov 2026 · ${esc(d.source)}</div>` +
    `</article>`
  );
}

export function listHtml(list, saved) {
  if (list.length === 0) {
    return `<div class="grid-wrap"><p class="empty">No deals match those filters. Loosen the discount or clear the search.</p></div>`;
  }
  return (
    `<div class="grid-wrap"><div class="grid">` +
    list.map((d) => cardHtml(d, saved)).join("") +
    `</div></div>`
  );
}

export function detailHtml(d, saved) {
  if (!d) {
    return `<div class="detail"><p class="empty">That deal is not on the list. <a href="#/">Back to all deals</a></p></div>`;
  }
  const pct = discountPct(d);
  const pressed = isSaved(saved, d.id);
  const group = d.compare ? COMPARE_GROUPS[d.compare] : null;
  let compare = "";
  if (group) {
    const rows = group.dealIds
      .map(dealById)
      .filter(Boolean)
      .map(
        (x) =>
          `<tr><td>${esc(x.store)}</td><td>${money(x.price)}</td><td>${money(x.was)}</td>` +
          `<td>−${discountPct(x)}%</td><td>${x.id === d.id ? "This deal" : `<a href="#/deal/${x.id}">View</a>`}</td></tr>`,
      )
      .join("");
    compare =
      `<h3>Same product at another store</h3>` +
      `<table class="compare-table"><tr><th>Store</th><th>Sale</th><th>Usual</th><th>Off</th><th></th></tr>${rows}</table>`;
  }
  const related = deals
    .filter((x) => x.category === d.category && x.id !== d.id)
    .slice(0, 3)
    .map((x) => `<li><a href="#/deal/${x.id}">${esc(x.title)}</a> — ${esc(x.store)} ${money(x.price)} (−${discountPct(x)}%)</li>`)
    .join("");
  return (
    `<div class="detail"><a class="back" href="#/">← All deals</a>` +
    `<div class="detail-card">` +
    `<div class="card-eyebrow"><span>${esc(d.store)}</span><span>${esc(d.category)}</span></div>` +
    `<h2>${esc(d.title)}</h2>` +
    `<div class="detail-price"><span class="price">${money(d.price)}</span>` +
    `<span class="was">${money(d.was)}</span><span class="off">−${pct}%</span>` +
    `<span class="verdict verdict-${d.verdict}">${VERDICT_LABEL[d.verdict]}</span></div>` +
    `<p>${esc(d.note)}</p>` +
    `<div class="save-row">` +
    `<button class="btn btn-save" data-save="${d.id}" aria-pressed="${pressed}">${pressed ? "♥ Saved" : "♡ Save this deal"}</button>` +
    `<a class="btn btn-go" href="${esc(d.url)}" target="_blank" rel="noopener">Buy at ${esc(d.store)} ↗</a>` +
    `</div>` +
    `<table class="facts">` +
    `<tr><th>Store</th><td>${esc(d.store)}</td></tr>` +
    `<tr><th>Sale price</th><td>${money(d.price)}</td></tr>` +
    `<tr><th>Usual price</th><td>${money(d.was)}</td></tr>` +
    `<tr><th>You save</th><td>${money(savedAmount(d))} (${pct}% off)</td></tr>` +
    `<tr><th>Checked</th><td>28 Nov 2026</td></tr>` +
    `<tr><th>Source</th><td>${esc(d.source)}</td></tr>` +
    `</table>` +
    compare +
    `<h3>More in ${esc(d.category)}</h3><ul>${related}</ul>` +
    `</div></div>`
  );
}

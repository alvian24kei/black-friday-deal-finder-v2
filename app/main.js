// Boot and routing — wires the toolbar to the list and the hash to the
// view. Routes: #/ (all deals), #/deal/<id> (one deal),
// #/category/<name> (one category), #/sort/<key> (a sort order),
// #/saved (saved deals only). Loading with a route shows that view at
// once, which is how the screenshots are taken.

import { deals, CATEGORIES, STORES } from "./data.js";
import { defaultState, applyFilters } from "./filters.js";
import { statsHtml, compareHtml, listHtml, detailHtml, dealById } from "./render.js";
import { loadSaved, toggleSaved } from "./saved.js";

const state = defaultState();
const saved = loadSaved();

const view = document.getElementById("view");
const statsEl = document.getElementById("stats");
const countEl = document.getElementById("count");
const qEl = document.getElementById("q");
const storeEl = document.getElementById("store");
const minoffEl = document.getElementById("minoff");
const sortEl = document.getElementById("sort");
const savedOnlyEl = document.getElementById("savedOnly");
const catsEl = document.getElementById("cats");

STORES.forEach((s) => {
  const opt = document.createElement("option");
  opt.value = s;
  opt.textContent = s;
  storeEl.appendChild(opt);
});

CATEGORIES.forEach((c) => {
  const btn = document.createElement("button");
  btn.className = "chip";
  btn.type = "button";
  btn.textContent = c;
  btn.setAttribute("aria-pressed", "false");
  btn.addEventListener("click", () => {
    state.category = state.category === c ? "" : c;
    syncToolbar();
    render();
  });
  catsEl.appendChild(btn);
});

function syncToolbar() {
  qEl.value = state.q;
  storeEl.value = state.store;
  minoffEl.value = String(state.minoff);
  sortEl.value = state.sort;
  savedOnlyEl.setAttribute("aria-pressed", String(state.savedOnly));
  [...catsEl.children].forEach((b) =>
    b.setAttribute("aria-pressed", String(b.textContent === state.category)),
  );
}

function render() {
  statsEl.innerHTML = statsHtml();
  const hash = location.hash || "#/";
  if (hash.startsWith("#/deal/")) {
    const d = dealById(decodeURIComponent(hash.slice(7)));
    view.innerHTML = detailHtml(d, saved);
    countEl.textContent = d ? "1 deal" : "";
    return;
  }
  const list = applyFilters(deals, state, saved);
  countEl.textContent = `${list.length} of ${deals.length} deals`;
  view.innerHTML = compareHtml() + listHtml(list, saved);
}

function routeFromHash() {
  const hash = location.hash || "#/";
  if (hash.startsWith("#/category/")) {
    const name = decodeURIComponent(hash.slice(11));
    if (CATEGORIES.includes(name)) state.category = name;
  } else if (hash.startsWith("#/sort/")) {
    const key = decodeURIComponent(hash.slice(6));
    if (["best", "discount", "savings", "price-asc", "price-desc"].includes(key)) {
      state.sort = key;
    }
  } else if (hash === "#/saved") {
    state.savedOnly = true;
  } else if (hash.startsWith("#/deal/")) {
    // Detail route: keep the list state as it is.
  } else {
    Object.assign(state, defaultState());
  }
  syncToolbar();
  render();
}

qEl.addEventListener("input", () => {
  state.q = qEl.value;
  render();
});
storeEl.addEventListener("change", () => {
  state.store = storeEl.value;
  render();
});
minoffEl.addEventListener("change", () => {
  state.minoff = Number(minoffEl.value);
  render();
});
sortEl.addEventListener("change", () => {
  state.sort = sortEl.value;
  render();
});
savedOnlyEl.addEventListener("click", () => {
  state.savedOnly = !state.savedOnly;
  syncToolbar();
  render();
});

view.addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-save]");
  if (!btn) return;
  toggleSaved(saved, btn.getAttribute("data-save"));
  render();
});

window.addEventListener("hashchange", routeFromHash);

routeFromHash();

// Filtering and sorting — the only place that decides which deals show
// and in what order. Everything here is a pure function of the deal list
// and the toolbar state, so the same state always gives the same page.

// Money and discount helpers live here too: the discount is always
// computed from price and was, never typed in, so it can never disagree
// with the two prices on the card.
export function discountPct(deal) {
  if (!deal.was || deal.was <= deal.price) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function savedAmount(deal) {
  return Math.max(0, deal.was - deal.price);
}

export function money(n) {
  return "$" + n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

const VERDICT_RANK = { best: 0, hot: 1, strong: 2, good: 3, routine: 4, modest: 5 };

export const SORTS = {
  // Best deals first: verdict rank, then biggest percentage off, then
  // biggest dollar saving. This is the default view.
  best: (a, b) =>
    VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] ||
    discountPct(b) - discountPct(a) ||
    savedAmount(b) - savedAmount(a),
  discount: (a, b) => discountPct(b) - discountPct(a) || savedAmount(b) - savedAmount(a),
  savings: (a, b) => savedAmount(b) - savedAmount(a) || discountPct(b) - discountPct(a),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
};

export function defaultState() {
  return { q: "", category: "", store: "", minoff: 0, sort: "best", savedOnly: false };
}

export function applyFilters(allDeals, state, saved) {
  const q = state.q.trim().toLowerCase();
  let list = allDeals.filter((d) => {
    if (state.category && d.category !== state.category) return false;
    if (state.store && d.store !== state.store) return false;
    if (discountPct(d) < state.minoff) return false;
    if (state.savedOnly && !saved.has(d.id)) return false;
    if (q) {
      const hay = (d.title + " " + d.store + " " + d.category + " " + d.note).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sort = SORTS[state.sort] || SORTS.best;
  return [...list].sort(sort);
}

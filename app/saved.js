// Saved deals — kept in the browser's own storage, never sent anywhere.
// The key is namespaced so v1's saved list does not leak into v2.

const KEY = "deal-beacon-v2:saved";

export function loadSaved() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

export function storeSaved(saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...saved]));
  } catch {
    // Private mode or storage full: saving just does not stick.
  }
}

export function isSaved(saved, id) {
  return saved.has(id);
}

export function toggleSaved(saved, id) {
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  storeSaved(saved);
  return saved;
}

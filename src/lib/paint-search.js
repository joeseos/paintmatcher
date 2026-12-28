/** Finding paints by name, for the search page and the recipe editor. */

/** @typedef {import('./paint-data.js').Paint} Paint */

/** Former range names that people still search for. @type {Record<string, string>} */
const RANGE_ALIASES = { 'Warhammer Colour': 'New Citadel' };

/** Lowercase, and treat "colour" and "color" as the same word. @param {string} text */
const normalizeSearch = (text) => text.toLowerCase().trim().replaceAll('colour', 'color');

/**
 * The first paints whose range and name contain the search.
 * @param {Paint[]} paints
 * @param {string} query
 * @param {number} [limit]
 */
export function searchPaints(paints, query, limit = 8) {
  if (query.trim().length < 2) return [];
  const norm = normalizeSearch(query);
  const results = [];
  for (const paint of paints) {
    const labels = [paint.range, RANGE_ALIASES[paint.range]].filter(Boolean);
    if (labels.some((label) => normalizeSearch(`${label} ${paint.name}`).includes(norm))) {
      results.push(paint);
      if (results.length >= limit) break;
    }
  }
  return results;
}

/** @type {Promise<Paint[]> | null} */
let catalog = null;

/** Every paint the site knows. Fetched once, and again only if that failed. */
export function loadPaints() {
  catalog ??= fetch('/api/paints').then((response) => {
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);
    return response.json();
  }).catch((e) => {
    catalog = null;
    throw e;
  });
  return catalog;
}

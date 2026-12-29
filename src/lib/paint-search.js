/** Finding paints by name, for the search page and the recipe editor. */
import { kindLabel } from './color-utils.js';

/** @typedef {import('./paint-data.js').Paint} Paint */

/** Other range names that people search for. @type {Record<string, string>} */
const RANGE_ALIASES = {
  'AK 3rd Gen': 'AK Third Gen',
  'Pro Acryl': 'Monument Pro Acryl',
  'Warhammer Colour': 'New Citadel',
  'Warhammer Colour Spray': 'Citadel Spray',
};

/** Lowercase, and treat "colour" and "color" as the same word. @param {string} text */
const normalizeSearch = (text) => text.toLowerCase().trim().replaceAll('colour', 'color');

/** What a search looks through, such as "warhammer color spray chaos black primer". @param {Paint} paint */
const searchText = (paint) =>
  normalizeSearch(`${paint.range} ${paint.name} ${kindLabel(paint)} ${RANGE_ALIASES[paint.range] ?? ''} ${paint.name}`);

/**
 * The first paints whose range, name, type and finish contain every word of the search. Those
 * that contain the words together, as they were typed, come first.
 * @param {Paint[]} paints
 * @param {string} query
 * @param {number} [limit]
 */
export function searchPaints(paints, query, limit = 8) {
  const phrase = normalizeSearch(query);
  if (phrase.length < 2) return [];
  const words = phrase.split(/\s+/);
  const together = [];
  const apart = [];
  for (const paint of paints) {
    const text = searchText(paint);
    if (text.includes(phrase)) together.push(paint);
    else if (words.every((word) => text.includes(word))) apart.push(paint);
  }
  return [...together, ...apart].slice(0, limit);
}

/** @type {Promise<Paint[]> | null} */
let catalog = null;

/**
 * Every paint the site knows. Fetched once for each visit, and again only if that failed.
 * The browser checks its cached copy first, so that an update of the list shows at once.
 */
export function loadPaints() {
  catalog ??= fetch('/paints.json', { cache: 'no-cache' }).then((response) => {
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);
    return response.json();
  }).catch((e) => {
    catalog = null;
    throw e;
  });
  return catalog;
}

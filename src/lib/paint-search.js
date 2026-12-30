/** Finding paints by name, for the search page and the recipe editor. */
import { kindLabel } from './color-utils.js';

/** @typedef {import('./paint-data.js').Paint} Paint */

/** Other range names that people search for. @type {Record<string, string>} */
const RANGE_ALIASES = {
  'AK 3rd Gen': 'AK Third Gen',
  'AK Liquid Pigment': 'AK Enamel',
  'AK Wargame Liquid Pigment': 'AK Enamel',
  'AK Weathering': 'AK Enamel',
  'AK Xtreme Metal': 'AK Enamel',
  'AMMO Panel Line Wash': 'AMMO Enamel',
  'Pro Acryl': 'Monument Pro Acryl',
  'Revell Email Color': 'Revell Enamel',
  'Vallejo True Metallic Metal': 'Vallejo TMM',
  'Vallejo Wash FX': 'Vallejo Model Wash',
  'Warhammer Colour': 'New Citadel',
  'Warhammer Colour Spray': 'Citadel Spray',
  'Warhammer Contrast': 'New Citadel Colour',
};

/** Lowercase, and treat "colour" and "color" as the same word. @param {string} text */
const normalizeSearch = (text) => text.toLowerCase().trim().replaceAll('colour', 'color');

/** What a search looks through, such as "warhammer color spray chaos black primer". @param {Paint} paint */
const searchText = (paint) =>
  normalizeSearch(`${paint.range} ${paint.name} ${kindLabel(paint)} ${RANGE_ALIASES[paint.range] ?? ''} ${paint.name}`);

/**
 * The first paints whose range, name, type and finish contain every word of the search. Those
 * with one of the words as their product code come first, so that "Humbrol 60" finds number 60
 * before 160. Next are those that contain the words together, as they were typed.
 * @param {Paint[]} paints
 * @param {string} query
 * @param {number} [limit]
 */
export function searchPaints(paints, query, limit = 8) {
  const phrase = normalizeSearch(query);
  if (phrase.length < 2) return [];
  const words = phrase.split(/\s+/);
  const byCode = [];
  const together = [];
  const apart = [];
  for (const paint of paints) {
    const text = searchText(paint);
    if (!words.every((word) => text.includes(word))) continue;
    if (words.some((word) => text.includes(`(${word})`))) byCode.push(paint);
    else if (text.includes(phrase)) together.push(paint);
    else apart.push(paint);
  }
  return [...byCode, ...together, ...apart].slice(0, limit);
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

/** The paints the visitor owns or wants. */
import {
  countOf, mergeCollections, paintsOn, parseCollection, serializeCollection, withPaint
} from './collection-data.js';
import { paintKey } from './paint.js';
import { savedDocument } from './saved-document.svelte.js';

/**
 * @typedef {import('./collection-data.js').ListName} ListName
 * @typedef {import('./paint-data.js').Paint} Paint
 */

export const collectionDocument = savedDocument({
  storageKey: 'paint-matcher-collection',
  fileName: 'paint-matcher-collection.json',
  parse: parseCollection,
  serialize: serializeCollection,
  merge: mergeCollections
});

export const collection = {
  get owned() {
    return paintsOn(collectionDocument.entries, 'owned');
  },
  get wishlist() {
    return paintsOn(collectionDocument.entries, 'wishlist');
  },
  get entries() {
    return collectionDocument.entries;
  },

  /** @param {{ range: string, name: string }} paint */
  listOf(paint) {
    return collectionDocument.entries[paintKey(paint)]?.list ?? null;
  },

  /** How many bottles of a paint the visitor has. @param {{ range: string, name: string }} paint */
  countOf(paint) {
    return countOf(collectionDocument.entries[paintKey(paint)]);
  },

  /**
   * @param {Paint} paint
   * @param {ListName | null} list
   * @param {number} [count] How many bottles, on the list of owned paints.
   */
  set(paint, list, count) {
    collectionDocument.change(withPaint(collectionDocument.entries, paint, list, Date.now(), count));
  }
};

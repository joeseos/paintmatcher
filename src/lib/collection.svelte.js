/** The paints the visitor owns or wants. */
import {
  mergeCollections, paintsOn, parseCollection, serializeCollection, withPaint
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

  /**
   * @param {Paint} paint
   * @param {ListName | null} list
   */
  set(paint, list) {
    collectionDocument.change(withPaint(collectionDocument.entries, paint, list, Date.now()));
  }
};

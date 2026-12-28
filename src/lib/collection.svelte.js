/**
 * The visitor's collection. It lives in this browser, and is copied to their own
 * Google Drive or Dropbox when they connect one (see sync.svelte.js).
 */
import {
  mergeCollections, paintKey, paintsOn, parseCollection, serializeCollection, withPaint
} from './collection-data.js';

/**
 * @typedef {import('./collection-data.js').Entries} Entries
 * @typedef {import('./collection-data.js').ListName} ListName
 * @typedef {import('./paint-data.js').Paint} Paint
 */

const STORAGE_KEY = 'paint-matcher-collection';

/** @type {{ entries: Entries, storageFailed: boolean }} */
const state = $state({ entries: {}, storageFailed: false });

/** @type {Set<() => void>} */
const changeListeners = new Set();

/** @returns {Entries} */
function readStorage() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text ? parseCollection(text) : {};
  } catch {
    return {};
  }
}

/** @param {Entries} entries */
function store(entries) {
  // Another tab may have saved something since this one last looked.
  state.entries = mergeCollections(readStorage(), entries);
  try {
    localStorage.setItem(STORAGE_KEY, serializeCollection(state.entries));
    state.storageFailed = false;
  } catch {
    state.storageFailed = true;
  }
}

export const collection = {
  get owned() {
    return paintsOn(state.entries, 'owned');
  },
  get wishlist() {
    return paintsOn(state.entries, 'wishlist');
  },
  /** True when the browser refused to save, for example in some private windows. */
  get storageFailed() {
    return state.storageFailed;
  },
  /** Everything, including markers for removed paints. */
  get entries() {
    return state.entries;
  },

  /** @param {{ range: string, name: string }} paint */
  listOf(paint) {
    return state.entries[paintKey(paint)]?.list ?? null;
  },

  /**
   * @param {Paint} paint
   * @param {ListName | null} list
   */
  set(paint, list) {
    store(withPaint(state.entries, paint, list, Date.now()));
    for (const listener of changeListeners) listener();
  },

  /** Take in a copy from the cloud. @param {Entries} entries */
  merge(entries) {
    store(mergeCollections(state.entries, entries));
  },

  /** Called after each change the visitor makes. @param {() => void} listener */
  onChange(listener) {
    changeListeners.add(listener);
    return () => changeListeners.delete(listener);
  },

  /** Load the saved copy and follow changes from other tabs. Returns a cleanup function. */
  start() {
    state.entries = mergeCollections(state.entries, readStorage());
    /** @param {StorageEvent} event */
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) state.entries = mergeCollections(state.entries, readStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }
};

/**
 * Something the visitor saves, such as their collection or their recipes. It lives in this
 * browser, is shared between tabs, and is copied to their own Google Drive or Dropbox when
 * they connect one (see sync.svelte.js).
 */

/**
 * @template T
 * @param {{
 *   storageKey: string,
 *   fileName: string,
 *   parse: (text: string) => Record<string, T>,
 *   serialize: (entries: Record<string, T>) => string,
 *   merge: (a: Record<string, T>, b: Record<string, T>) => Record<string, T>
 * }} format `fileName` is the name of the copy in cloud storage.
 */
export function savedDocument({ storageKey, fileName, parse, serialize, merge }) {
  let entries = $state.raw(/** @type {Record<string, T>} */ ({}));
  let loaded = $state(false);
  /** @type {'blocked' | 'unreadable' | null} */
  let problem = $state(null);

  /** @type {Set<() => void>} */
  const changeListeners = new Set();

  /**
   * Add what is saved in this browser, where another tab may have changed it.
   * Returns false when it could not be read.
   */
  function load() {
    let text;
    try {
      text = localStorage.getItem(storageKey);
    } catch {
      problem = 'blocked';
      return false;
    }
    try {
      if (text) entries = merge(entries, parse(text));
      problem = null;
      return true;
    } catch (e) {
      console.error(`Could not read ${storageKey}:`, e);
      problem = 'unreadable';
      return false;
    }
  }

  /** @param {Record<string, T>} changed */
  function store(changed) {
    entries = changed;
    // What cannot be read must not be overwritten: a newer version may have written it.
    if (!load()) return;
    try {
      localStorage.setItem(storageKey, serialize(entries));
    } catch {
      problem = 'blocked';
    }
  }

  return {
    fileName,
    parse,
    serialize,
    merge,

    /** Everything, including markers for removed things. */
    get entries() {
      return entries;
    },
    /** False until the saved copy has been read, which only happens in the browser. */
    get loaded() {
      return loaded;
    },
    /**
     * Why changes are not being saved: the browser refuses, for example in some private
     * windows, or what was saved before cannot be read.
     */
    get problem() {
      return problem;
    },

    /** Save a change the visitor made. @param {Record<string, T>} changed */
    change(changed) {
      store(changed);
      for (const listener of changeListeners) listener();
    },

    /** Take in a copy from the cloud. @param {Record<string, T>} remote */
    mergeIn(remote) {
      store(merge(entries, remote));
    },

    /** Called after each change the visitor makes. @param {() => void} listener */
    onChange(listener) {
      changeListeners.add(listener);
      return () => changeListeners.delete(listener);
    },

    /** Load the saved copy and follow changes from other tabs. Returns a cleanup function. */
    start() {
      load();
      loaded = true;
      /** @param {StorageEvent} event */
      const onStorage = (event) => {
        if (event.key === storageKey) load();
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }
  };
}

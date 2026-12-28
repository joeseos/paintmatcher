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
  let storageFailed = $state(false);

  /** @type {Set<() => void>} */
  const changeListeners = new Set();

  /** @returns {Record<string, T>} */
  function readStorage() {
    try {
      const text = localStorage.getItem(storageKey);
      return text ? parse(text) : {};
    } catch {
      return {};
    }
  }

  /** @param {Record<string, T>} changed */
  function store(changed) {
    // Another tab may have saved something since this one last looked.
    entries = merge(readStorage(), changed);
    try {
      localStorage.setItem(storageKey, serialize(entries));
      storageFailed = false;
    } catch {
      storageFailed = true;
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
    /** True when the browser refused to save, for example in some private windows. */
    get storageFailed() {
      return storageFailed;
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
      entries = merge(entries, readStorage());
      loaded = true;
      /** @param {StorageEvent} event */
      const onStorage = (event) => {
        if (event.key === storageKey) entries = merge(entries, readStorage());
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }
  };
}

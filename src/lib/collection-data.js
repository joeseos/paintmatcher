/**
 * The saved collection as plain data: reading, changing and merging it.
 * Nothing here touches the browser or the network, so it can be tested on its own.
 *
 * Every entry keeps its own copy of the paint's range, name and hex. A saved paint
 * therefore still shows up, and can still be matched, after the catalog renames or
 * removes it.
 *
 * Removing a paint keeps the entry with `list: null`. Without that marker, a second
 * device that still has the paint would bring it back on the next sync.
 *
 * @typedef {import('./paint-data.js').Paint} Paint
 * @typedef {'owned' | 'wishlist'} ListName
 * @typedef {Paint & { list: ListName | null, updatedAt: number }} Entry
 * @typedef {Record<string, Entry>} Entries
 */

export const FILE_VERSION = 1;

/** @param {{ range: string, name: string }} paint */
export function paintKey(paint) {
  return `${paint.range}|${paint.name}`;
}

/**
 * @param {unknown} value
 * @returns {value is Entry}
 */
function isEntry(value) {
  if (!value || typeof value !== 'object') return false;
  const e = /** @type {Record<string, unknown>} */ (value);
  return (
    typeof e.range === 'string' && e.range !== '' &&
    typeof e.name === 'string' && e.name !== '' &&
    typeof e.hex === 'string' && /^[0-9a-f]{6}$/i.test(e.hex) &&
    (e.list === 'owned' || e.list === 'wishlist' || e.list === null) &&
    typeof e.updatedAt === 'number' && Number.isFinite(e.updatedAt)
  );
}

/**
 * Read a saved collection. Entries that make no sense are skipped, but a file that is
 * not a collection at all throws, so that the caller never overwrites it by mistake.
 * @param {string} text
 * @returns {Entries}
 */
export function parseCollection(text) {
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.paints)) throw new Error('Not a Paint Matcher collection');
  if (data.version > FILE_VERSION) throw new Error('Collection was saved by a newer version');

  /** @type {Entries} */
  const entries = {};
  for (const item of data.paints) {
    if (!isEntry(item)) continue;
    const { range, name, hex, list, updatedAt } = item;
    entries[paintKey(item)] = { range, name, hex, list, updatedAt };
  }
  return entries;
}

/**
 * Sorted, so that the same collection always gives the same text.
 * @param {Entries} entries
 */
export function serializeCollection(entries) {
  const paints = Object.keys(entries).sort().map((key) => entries[key]);
  return JSON.stringify({ app: 'Paint Matcher', version: FILE_VERSION, paints }, null, 2);
}

/**
 * Merge two copies of a collection. For each paint, the latest change wins.
 * @param {Entries} a
 * @param {Entries} b
 * @returns {Entries}
 */
export function mergeCollections(a, b) {
  const merged = { ...a };
  for (const [key, entry] of Object.entries(b)) {
    const current = merged[key];
    // On a tie, compare the lists, so that every device picks the same winner.
    if (
      !current ||
      entry.updatedAt > current.updatedAt ||
      (entry.updatedAt === current.updatedAt && String(entry.list) > String(current.list))
    ) {
      merged[key] = entry;
    }
  }
  return merged;
}

/**
 * Put a paint on a list, or take it off with `null`.
 * @param {Entries} entries
 * @param {Paint} paint
 * @param {ListName | null} list
 * @param {number} now
 * @returns {Entries}
 */
export function withPaint(entries, paint, list, now) {
  const key = paintKey(paint);
  // A change must be newer than the one it replaces, even if another device's clock is ahead.
  const updatedAt = Math.max(now, (entries[key]?.updatedAt ?? 0) + 1);
  const { range, name, hex } = paint;
  return { ...entries, [key]: { range, name, hex, list, updatedAt } };
}

/**
 * The paints on one list, sorted by range and then name.
 * @param {Entries} entries
 * @param {ListName} list
 */
export function paintsOn(entries, list) {
  return Object.values(entries)
    .filter((entry) => entry.list === list)
    .sort((a, b) => a.range.localeCompare(b.range) || a.name.localeCompare(b.name));
}

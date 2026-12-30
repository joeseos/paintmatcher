/**
 * The saved collection as plain data: reading, changing and merging it.
 * Nothing here touches the browser or the network.
 *
 * Every entry keeps its own copy of the paint. A saved paint
 * therefore still shows up, and can still be matched, after the catalog renames or
 * removes it.
 *
 * Removing a paint keeps the entry with `list: null`. Without that marker, a second
 * device that still has the paint would bring it back on the next sync.
 *
 * An owned paint can have a `count`, for someone with several bottles of it. It is only there
 * when it is more than 1.
 *
 * @typedef {import('./paint-data.js').Paint} Paint
 * @typedef {'owned' | 'wishlist'} ListName
 * @typedef {Paint & { list: ListName | null, updatedAt: number, count?: number }} Entry
 * @typedef {Record<string, Entry>} Entries
 */
import { changeTime, mergeLatest } from './merge.js';
import { cleanAmount, copyPaint, isHex, paintKey } from './paint.js';

const FILE_VERSION = 1;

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
    isHex(e.hex) &&
    (e.list === 'owned' || e.list === 'wishlist' || e.list === null) &&
    typeof e.updatedAt === 'number' && Number.isFinite(e.updatedAt)
  );
}

/**
 * @param {Paint} paint
 * @param {ListName | null} list
 * @param {number} updatedAt
 * @param {unknown} count
 * @returns {Entry}
 */
function createEntry(paint, list, updatedAt, count) {
  const amount = list === 'owned' ? cleanAmount(count) : 1;
  return { ...copyPaint(paint), list, updatedAt, ...(amount > 1 && { count: amount }) };
}

/** How many bottles the visitor has. @param {Entry | undefined} entry */
export function countOf(entry) {
  return entry?.list === 'owned' ? (entry.count ?? 1) : 0;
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
    const entry = createEntry(item, item.list, item.updatedAt, item.count);
    const key = paintKey(entry);
    // A paint can be there twice, from before and after its range was renamed.
    if (!entries[key] || entry.updatedAt > entries[key].updatedAt) entries[key] = entry;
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
 *
 * Versions of the apps from before the count drop it, but keep the time of the change. The
 * higher count therefore wins when the times are the same.
 * @param {Entries} a
 * @param {Entries} b
 * @returns {Entries}
 */
export function mergeCollections(a, b) {
  return mergeLatest(a, b, (entry) => `${entry.list} ${String(countOf(entry)).padStart(2, '0')}`);
}

/**
 * Put a paint on a list, or take it off with `null`.
 * @param {Entries} entries
 * @param {Paint} paint
 * @param {ListName | null} list
 * @param {number} now
 * @param {number} [count] How many bottles, on the list of owned paints.
 * @returns {Entries}
 */
export function withPaint(entries, paint, list, now, count) {
  const key = paintKey(paint);
  const updatedAt = changeTime(entries[key], now);
  return { ...entries, [key]: createEntry(paint, list, updatedAt, count) };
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

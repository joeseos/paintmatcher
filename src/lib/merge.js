/**
 * Merge two copies of the same saved things, by key. For each one, the latest change wins.
 * @template {{ updatedAt: number }} T
 * @param {Record<string, T>} a
 * @param {Record<string, T>} b
 * @param {(entry: T) => string} tieBreaker Compared when two changes were made at the same
 *   moment, so that every device picks the same winner.
 * @returns {Record<string, T>}
 */
export function mergeLatest(a, b, tieBreaker) {
  const merged = { ...a };
  for (const [key, entry] of Object.entries(b)) {
    const current = merged[key];
    if (
      !current ||
      entry.updatedAt > current.updatedAt ||
      (entry.updatedAt === current.updatedAt && tieBreaker(entry) > tieBreaker(current))
    ) {
      merged[key] = entry;
    }
  }
  return merged;
}

/**
 * The time to put on a change. It must be newer than the change it replaces, even if that
 * one came from a device whose clock is ahead.
 * @param {{ updatedAt: number } | undefined} previous
 * @param {number} now
 */
export function changeTime(previous, now) {
  return Math.max(now, (previous?.updatedAt ?? 0) + 1);
}

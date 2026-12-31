/** What the visitor tells about themselves. For now that is a name, for the recipes they share. */
import { changeTime, mergeLatest } from './merge.js';
import { savedDocument } from './saved-document.svelte.js';

/** @typedef {Record<string, { value: string, updatedAt: number }>} Profile Only holds `name`, once it is filled in. */

const FILE_VERSION = 1;

/**
 * A file that is not a profile throws, so that it is never overwritten by mistake.
 * @param {string} text
 * @returns {Profile}
 */
function parse(text) {
  const data = JSON.parse(text);
  if (!data?.profile || typeof data.profile !== 'object') throw new Error('Not a Paint Matcher profile');
  if (data.version > FILE_VERSION) throw new Error('Profile was saved by a newer version');
  const { value, updatedAt } = data.profile.name ?? {};
  return typeof value === 'string' && Number.isFinite(updatedAt) ? { name: { value, updatedAt } } : {};
}

export const profileDocument = savedDocument({
  storageKey: 'paint-matcher-profile',
  fileName: 'paint-matcher-profile.json',
  parse,
  serialize: (/** @type {Profile} */ profile) =>
    JSON.stringify({ app: 'Paint Matcher', version: FILE_VERSION, profile }, null, 2),
  merge: (a, b) => mergeLatest(a, b, ({ value }) => value)
});

export const profile = {
  /** Empty when the visitor does not want one. */
  get name() {
    return profileDocument.entries.name?.value ?? '';
  },
  set name(value) {
    const updatedAt = changeTime(profileDocument.entries.name, Date.now());
    profileDocument.change({ name: { value, updatedAt } });
  }
};

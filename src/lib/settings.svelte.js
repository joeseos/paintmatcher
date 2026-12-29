/** What the visitor chose on the settings page. Kept on this device only, not synced. */
import { BRANDS } from './brands.js';

const STORAGE_KEY = 'paint-matcher-settings';

/** Brands are saved when they are off, so that a brand added later is on. @type {string[]} */
let hiddenBrands = $state.raw([]);
let sameBrand = $state(true);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    hiddenBrands = BRANDS.filter((brand) => saved.hiddenBrands?.includes(brand));
    sameBrand = saved.sameBrand !== false;
  } catch (e) {
    console.error('Could not read the settings:', e);
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ hiddenBrands, sameBrand }));
  } catch (e) {
    // They still apply until the visitor leaves.
    console.error('Could not save the settings:', e);
  }
}

export const settings = {
  /** The brands that matches may not come from. */
  get hiddenBrands() {
    return hiddenBrands;
  },
  set hiddenBrands(brands) {
    hiddenBrands = brands;
    save();
  },

  /** Whether the matches for a paint may be of its own brand. */
  get sameBrand() {
    return sameBrand;
  },
  set sameBrand(on) {
    sameBrand = on;
    save();
  },

  /** Load what is saved and follow changes from other tabs. Returns a cleanup function. */
  start() {
    load();
    /** @param {StorageEvent} event */
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) load();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }
};

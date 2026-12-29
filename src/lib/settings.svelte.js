/** What the visitor chose on the settings page. Kept on this device only, not synced. */
import { isApp } from './app.js';
import { BRANDS } from './brands.js';

/** @typedef {'system' | 'light' | 'dark'} Theme */

/** app.html reads the theme from here too. */
const STORAGE_KEY = 'paint-matcher-settings';

/** Brands are saved when they are off, so that a brand added later is on. @type {string[]} */
let hiddenBrands = $state.raw([]);
let sameBrand = $state(true);
/** @type {Theme} */
let theme = $state('system');

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    hiddenBrands = BRANDS.filter((brand) => saved.hiddenBrands?.includes(brand));
    sameBrand = saved.sameBrand !== false;
    theme = saved.theme ?? 'system';
  } catch (e) {
    console.error('Could not read the settings:', e);
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ hiddenBrands, sameBrand, theme }));
  } catch (e) {
    // They still apply until the visitor leaves.
    console.error('Could not save the settings:', e);
  }
}

function applyTheme() {
  // From app.html.
  window.showTheme(theme);
  if (isApp) import('./native.js').then(({ setTheme }) => setTheme(theme));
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

  /** With "system", the page follows the phone or computer. */
  get theme() {
    return theme;
  },
  set theme(chosen) {
    theme = chosen;
    applyTheme();
    save();
  },

  /** Load what is saved and follow changes from other tabs and the system. Returns a cleanup function. */
  start() {
    load();
    applyTheme();
    /** @param {StorageEvent} event */
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;
      load();
      applyTheme();
    };
    const systemTheme = matchMedia('(prefers-color-scheme: light)');
    const onSystemTheme = () => window.showTheme(theme);
    window.addEventListener('storage', onStorage);
    systemTheme.addEventListener('change', onSystemTheme);
    return () => {
      window.removeEventListener('storage', onStorage);
      systemTheme.removeEventListener('change', onSystemTheme);
    };
  }
};

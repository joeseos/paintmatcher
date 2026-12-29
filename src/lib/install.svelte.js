/**
 * Chrome's offer to install the site. It comes once, soon after the site opens, and only where
 * installing is possible. So listen from the start, whichever page is open.
 */

/** @type {any} */
let offer = $state.raw(null);

export const install = {
  get offered() {
    return offer !== null;
  },

  /** Ask the visitor. Call this from a click. */
  ask() {
    offer.prompt();
    // It can be used only once. Chrome makes a new one if the visitor says no.
    offer = null;
  },

  /** Returns a cleanup function. */
  start() {
    /** @param {Event} event */
    const keepOffer = (event) => {
      event.preventDefault();
      offer = event;
    };
    const dropOffer = () => (offer = null);
    window.addEventListener('beforeinstallprompt', keepOffer);
    window.addEventListener('appinstalled', dropOffer);
    return () => {
      window.removeEventListener('beforeinstallprompt', keepOffer);
      window.removeEventListener('appinstalled', dropOffer);
    };
  }
};

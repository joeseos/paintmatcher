/** True in the Android and iOS apps, which are built from the same code as the site (see `build:app` in package.json). */
export const isApp = import.meta.env.VITE_APP === 'true';

/** Where things are saved, in the visitor's words. */
export const HERE = isApp ? 'on this device' : 'in this browser';

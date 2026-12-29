export const SITE_URL = 'https://paintmatcher.app';
export const COFFEE_URL = 'https://buymeacoffee.com/joesoes';

/** True in the Android and iOS apps, which are built from the same code as the site (see `build:app` in package.json). */
export const isApp = import.meta.env.VITE_APP === 'true';

/** True when the site was installed on the home screen, and opens without the browser around it. */
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches;

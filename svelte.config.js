import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// Set by `npm run build:app`, for the Android and iOS apps.
const isApp = process.env.VITE_APP === 'true';

// The script in app.html that sets the theme. SvelteKit only allows the scripts it adds itself.
const themeScript = readFileSync('src/app.html', 'utf8').match(/<script>(.*?)<\/script>/s)[1];
const themeScriptHash = createHash('sha256').update(themeScript).digest('base64');

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // Only for visitors who installed the site (see +layout.svelte). It stores the whole site.
    serviceWorker: { register: false },
    // The page for every address without a file of its own: a recipe, or one that does not exist.
    // In the apps, index.html is the page for every address.
    adapter: isApp ? adapter({ pages: 'build-app', fallback: 'index.html' }) : adapter({ fallback: '404.html' }),
    // Access to the visitor's Google Drive or Dropbox is kept in their browser, where any script on
    // the page could read it. So only allow the site's own scripts and Google's sign-in, and only
    // connections that sync needs. SvelteKit adds the hashes of its own inline scripts.
    csp: {
      directives: {
        'script-src': ['self', 'wasm-unsafe-eval', 'https://accounts.google.com/gsi/client', `sha256-${themeScriptHash}`],
        'connect-src': [
          'self',
          'https://accounts.google.com/gsi/',
          'https://www.googleapis.com',
          'https://api.dropboxapi.com',
          'https://content.dropboxapi.com'
        ],
        'object-src': ['none'],
        'base-uri': ['none']
      }
    }
  }
};

export default config;

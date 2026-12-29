/**
 * Stores the whole site on the phone of a visitor who installed it, so that it works without
 * internet. A new version is stored next to the old one, and takes over the next time the
 * visitor opens the site. Until then every file comes from one and the same version.
 */
import { build, files, prerendered, version } from '$service-worker';

const CACHE = `site-${version}`;
/** Every recipe gets the same page (see static/_redirects), so storing it once is enough. */
const RECIPE_PAGE = '/recipes/offline';
const stored = new Set([...build, ...files.filter((file) => !file.startsWith('/_')), ...prerendered, RECIPE_PAGE]);

self.addEventListener('install', (event) => {
  // If one file is missing, nothing is kept, and the browser tries again later. Just after a
  // release a file can be missing for a moment, so do not trust the browser's own copies.
  const requests = [...stored].map((path) => new Request(path, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
  );
});

self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request;
  const { origin, pathname } = new URL(url);
  if (method !== 'GET' || origin !== location.origin) return;

  let path = pathname;
  if (mode === 'navigate' && !stored.has(path) && path.startsWith('/recipes/')) path = RECIPE_PAGE;
  if (!stored.has(path)) return;
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(path)).then((response) => response ?? fetch(event.request))
  );
});

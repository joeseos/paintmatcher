/** The main pages, in the order of the tabs. */
export const navLinks = /** @type {const} */ ([
  { href: '/', label: 'Search', icon: 'search' },
  { href: '/collection', label: 'My paints', icon: 'paint' },
  { href: '/recipes', label: 'Recipes', icon: 'book' }
]);

/** @param {string} href @param {string} pathname */
export const isCurrent = (href, pathname) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

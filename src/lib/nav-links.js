/** The main pages, in the order of the tabs. */
export const navLinks = [
  { href: '/', label: 'Search' },
  { href: '/collection', label: 'My paints' },
  { href: '/recipes', label: 'Recipes' }
];

/** @param {string} href @param {string} pathname */
export const isCurrent = (href, pathname) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

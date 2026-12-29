import { isApp } from '$lib/app.js';

/**
 * Every page is built ahead of time, so that the site is only files. The apps open every address
 * with the same file, so there the pages are drawn on the phone.
 */
export const prerender = !isApp;
export const ssr = !isApp;

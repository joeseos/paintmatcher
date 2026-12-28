/**
 * Two cookies describe a connection: one that page scripts cannot read, with the refresh
 * token, and one with just the provider's name, so that the page knows it is connected.
 */
import { getProvider } from './providers.js';

/** @typedef {import('@sveltejs/kit').Cookies} Cookies */

const REFRESH_COOKIE = 'pm_refresh';
const PROVIDER_COOKIE = 'pm_provider';
const REFRESH_PATH = '/auth';

// Browsers cap a cookie's life at 400 days. Each token request starts it again.
const MAX_AGE = 60 * 60 * 24 * 400;

/**
 * @param {Cookies} cookies
 * @param {string} provider
 * @param {string} refreshToken
 */
export function saveSession(cookies, provider, refreshToken) {
  cookies.set(REFRESH_COOKIE, refreshToken, { path: REFRESH_PATH, maxAge: MAX_AGE, sameSite: 'lax' });
  cookies.set(PROVIDER_COOKIE, provider, { path: '/', maxAge: MAX_AGE, sameSite: 'lax', httpOnly: false });
}

/** @param {Cookies} cookies */
export function readSession(cookies) {
  const refreshToken = cookies.get(REFRESH_COOKIE);
  const name = cookies.get(PROVIDER_COOKIE);
  const provider = name ? getProvider(name) : null;
  return refreshToken && name && provider ? { name, provider, refreshToken } : null;
}

/** @param {Cookies} cookies */
export function clearSession(cookies) {
  cookies.delete(REFRESH_COOKIE, { path: REFRESH_PATH });
  cookies.delete(PROVIDER_COOKIE, { path: '/', httpOnly: false });
}

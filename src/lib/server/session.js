/**
 * The cookies used for signing in and staying connected.
 *
 * Two of them describe a connection: one that page scripts cannot read, with the refresh
 * token, and one with just the provider's name, so that the page knows it is connected.
 */
import { getProvider } from './providers.js';

/** @typedef {import('@sveltejs/kit').Cookies} Cookies */

const REFRESH_COOKIE = 'pm_refresh';
const PROVIDER_COOKIE = 'pm_provider';
const STATE_COOKIE = 'pm_state';
const AUTH_PATH = '/auth';

// Browsers cap a cookie's life at 400 days. Each token request starts it again.
const MAX_AGE = 60 * 60 * 24 * 400;

/**
 * Remember that this browser started signing in, for ten minutes.
 * @param {Cookies} cookies
 */
export function startSignIn(cookies) {
  const state = crypto.randomUUID();
  cookies.set(STATE_COOKIE, state, { path: AUTH_PATH, maxAge: 600, sameSite: 'lax' });
  return state;
}

/**
 * Whether an answer belongs to a sign-in that started in this browser. Works once.
 * @param {Cookies} cookies
 * @param {string | null} state
 */
export function finishSignIn(cookies, state) {
  const expected = cookies.get(STATE_COOKIE);
  cookies.delete(STATE_COOKIE, { path: AUTH_PATH });
  return Boolean(expected) && state === expected;
}

/**
 * @param {Cookies} cookies
 * @param {string} provider
 * @param {string} refreshToken
 */
export function saveSession(cookies, provider, refreshToken) {
  cookies.set(REFRESH_COOKIE, refreshToken, { path: AUTH_PATH, maxAge: MAX_AGE, sameSite: 'lax' });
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
  cookies.delete(REFRESH_COOKIE, { path: AUTH_PATH });
  cookies.delete(PROVIDER_COOKIE, { path: '/', httpOnly: false });
}

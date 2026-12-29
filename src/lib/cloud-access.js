/**
 * Signing in to the visitor's own Google Drive or Dropbox, from the browser alone.
 *
 * The site has no server that could keep a client secret, and the two providers differ in
 * what they offer without one:
 *
 * - Dropbox (authorization code flow with PKCE) gives a refresh token, so a visitor stays
 *   connected until they disconnect.
 * - Google (the token model of Google Identity Services) only gives access for about an
 *   hour, and only after a click. The visitor has to press a button again after that.
 *
 * The connection is kept in localStorage. It reaches only the files that this app made.
 */
import { isApp } from './app.js';
import { AuthError } from './cloud-files.js';

/**
 * How this site is registered with each provider (see "Turning on sync" in README.md).
 * These are public, not secrets. A provider without one is not offered.
 */
const CLIENT_IDS = {
  google: '',
  dropbox: 'zl1ub3cztf3ebl8'
};

/** @typedef {keyof typeof CLIENT_IDS} Provider */

/**
 * `id` is new for each sign-in, so that work for an earlier one can tell that it has ended.
 *
 * @typedef {{ provider: 'google', accessToken: string, expiresAt: number }
 *   | { provider: 'dropbox', refreshToken: string }} Access
 * @typedef {Access & { id: string }} Connection
 */

/** The providers that visitors can connect. Google does not allow this way of signing in inside an app. */
export const providers = /** @type {Provider[]} */ (Object.keys(CLIENT_IDS)).filter(
  (name) => CLIENT_IDS[name] && !(isApp && name === 'google')
);

/** The visitor closed the sign-in or said no. */
export class CancelledError extends Error {}

/** The visitor has disconnected or signed in again, here or in another tab. */
export class DisconnectedError extends Error {}

const CONNECTION_KEY = 'paint-matcher-cloud';

/**
 * Read each time, because another tab may have changed it.
 * @returns {Connection | null}
 */
export function readConnection() {
  try {
    const connection = JSON.parse(localStorage.getItem(CONNECTION_KEY) ?? 'null');
    return providers.includes(connection?.provider) ? connection : null;
  } catch {
    return null;
  }
}

/** @param {Connection} connection */
const saveConnection = (connection) => localStorage.setItem(CONNECTION_KEY, JSON.stringify(connection));

/** @param {Access} access */
const startConnection = (access) => saveConnection({ ...access, id: crypto.randomUUID() });

/** @param {string} id */
export function checkConnected(id) {
  const connection = readConnection();
  if (connection?.id !== id) throw new DisconnectedError();
  return connection;
}

/** @param {number} seconds How long access lasts. Stop a minute early, so that it does not end halfway. */
const expiry = (seconds) => Date.now() + (seconds - 60) * 1000;

/**
 * A visitor can finish signing in without ticking the box that gives access to files.
 * @param {string | undefined} granted
 * @param {string} needed
 */
function checkScope(granted = '', needed) {
  const scopes = granted.split(' ');
  if (!needed.split(' ').every((scope) => scopes.includes(scope))) throw new Error('Access to files was not given');
}

/**
 * A token for reading and writing the visitor's files. Throws an AuthError when they must sign in again.
 * @param {string} id The connection to use.
 */
export async function accessToken(id) {
  const connection = checkConnected(id);
  if (connection.provider === 'dropbox') return dropboxToken(connection.refreshToken);
  if (connection.expiresAt < Date.now()) throw new AuthError('Access has ended');
  return connection.accessToken;
}

/** Stop using a token that the provider refused. @param {string} token */
export function rejectToken(token) {
  dropboxAccess = null;
  const connection = readConnection();
  if (connection?.provider === 'google' && connection.accessToken === token) {
    saveConnection({ ...connection, expiresAt: 0 });
  }
}

/** Forget this browser's access. The visitor's files and their other devices are left alone. */
export async function disconnect() {
  const connection = readConnection();
  localStorage.removeItem(CONNECTION_KEY);
  // At Google, revoking would end the access of all the visitor's devices.
  if (connection?.provider !== 'dropbox') return;
  try {
    await fetch('https://api.dropboxapi.com/2/auth/token/revoke', {
      method: 'POST',
      headers: { Authorization: `Bearer ${await dropboxToken(connection.refreshToken)}` }
    });
  } catch (e) {
    console.error('Could not revoke access:', e);
  }
}

// --- Google ---

// Only files that this app created. It cannot see anything else in the Drive.
const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

/** @type {Promise<any> | null} */
let googleLibrary = null;

/**
 * Load Google's sign-in script. Do this before the visitor clicks: browsers block the
 * sign-in window when it opens too long after the click.
 */
export function loadGoogle() {
  googleLibrary ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => resolve(/** @type {any} */ (window).google.accounts.oauth2);
    script.onerror = () => {
      googleLibrary = null;
      script.remove();
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.append(script);
  });
  return googleLibrary;
}

/** Ask for access in a window of Google's. It closes by itself if the visitor has agreed before. */
export async function connectGoogle() {
  const google = await loadGoogle();
  const response = await new Promise((resolve, reject) => {
    google.initTokenClient({
      client_id: CLIENT_IDS.google,
      scope: GOOGLE_SCOPE,
      prompt: '',
      callback: resolve,
      error_callback: (/** @type {{ type: string }} */ { type }) =>
        reject(type === 'popup_closed' ? new CancelledError() : new Error(`Google sign-in failed: ${type}`))
    }).requestAccessToken();
  });
  if (response.error === 'access_denied') throw new CancelledError();
  if (response.error) throw new Error(`Google sign-in failed: ${response.error}`);
  checkScope(response.scope, GOOGLE_SCOPE);
  startConnection({
    provider: 'google',
    accessToken: response.access_token,
    expiresAt: expiry(Number(response.expires_in))
  });
}

// --- Dropbox ---

// The app is registered with "App folder" access, so this covers its own folder only.
const DROPBOX_SCOPE = 'files.metadata.read files.content.read files.content.write';
const SIGN_IN_KEY = 'paint-matcher-sign-in';

/** @type {{ refreshToken: string, token: string, expiresAt: number } | null} */
let dropboxAccess = null;

/**
 * Where Dropbox sends the visitor back to. The second address opens the app, and works for every
 * Dropbox app without being registered. AndroidManifest.xml and Info.plist claim it.
 */
const dropboxCallback = () =>
  isApp ? `db-${CLIENT_IDS.dropbox}://2/token` : `${location.origin}/auth/dropbox/callback`;

/** The phone can close the app during the sign-in, and only localStorage outlives that. */
const signInStorage = () => (isApp ? localStorage : sessionStorage);

/** @param {Uint8Array} bytes */
const base64url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/**
 * Send the visitor to Dropbox to give access. They return to the callback page.
 * @returns {Promise<never>}
 */
export async function connectDropbox() {
  const state = crypto.randomUUID();
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  signInStorage().setItem(SIGN_IN_KEY, JSON.stringify({ state, verifier }));
  const url = `https://www.dropbox.com/oauth2/authorize?${new URLSearchParams({
    client_id: CLIENT_IDS.dropbox,
    redirect_uri: dropboxCallback(),
    response_type: 'code',
    token_access_type: 'offline',
    scope: DROPBOX_SCOPE,
    code_challenge: base64url(new Uint8Array(challenge)),
    code_challenge_method: 'S256',
    state
  })}`;
  if (isApp) await (await import('./native.js')).openBrowser(url);
  else location.assign(url);
  // The callback page takes over from here.
  return new Promise(() => {});
}

/**
 * Trade the code that Dropbox sent the visitor back with for access.
 * @param {URLSearchParams} answer
 */
export async function finishDropbox(answer) {
  const signIn = JSON.parse(signInStorage().getItem(SIGN_IN_KEY) ?? 'null');
  signInStorage().removeItem(SIGN_IN_KEY);
  // Only accept an answer to a sign-in that started in this browser.
  if (!signIn || answer.get('state') !== signIn.state) throw new Error('This sign-in did not start here');
  if (answer.get('error') === 'access_denied') throw new CancelledError();

  const response = await requestDropboxToken({
    grant_type: 'authorization_code',
    code: answer.get('code') ?? '',
    code_verifier: signIn.verifier,
    redirect_uri: dropboxCallback()
  });
  checkScope(response.scope, DROPBOX_SCOPE);
  startConnection({ provider: 'dropbox', refreshToken: response.refresh_token });
}

/** @param {string} refreshToken */
async function dropboxToken(refreshToken) {
  // Another tab may have signed in to another account since.
  if (dropboxAccess?.refreshToken !== refreshToken || dropboxAccess.expiresAt < Date.now()) {
    const response = await requestDropboxToken({ grant_type: 'refresh_token', refresh_token: refreshToken });
    dropboxAccess = { refreshToken, token: response.access_token, expiresAt: expiry(response.expires_in) };
  }
  return dropboxAccess.token;
}

/** @param {Record<string, string>} params */
async function requestDropboxToken(params) {
  const response = await fetch('https://api.dropboxapi.com/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: CLIENT_IDS.dropbox, ...params })
  });
  const data = await response.json().catch(() => ({}));
  if (data.error === 'invalid_grant') throw new AuthError('Access has ended');
  if (!response.ok) throw new Error(`Token request failed: ${response.status} ${data.error ?? ''}`);
  return data;
}

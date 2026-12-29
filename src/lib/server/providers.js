/**
 * Signing in to the visitor's cloud storage (OAuth 2.0 authorization code flow).
 *
 * The long-lived refresh token is kept in an HttpOnly cookie in the visitor's browser, so
 * the site needs no database and page scripts cannot read it. It is of no use without the
 * client secret, which stays on the server.
 */
import { env } from '$env/dynamic/private';

/**
 * `revoke` ends the access of this browser only. A provider that cannot do that has none.
 *
 * @typedef {{
 *   authorizeUrl: string,
 *   tokenUrl: string,
 *   scope: string,
 *   authorizeParams: Record<string, string>,
 *   clientId: string | undefined,
 *   clientSecret: string | undefined,
 *   revoke?: (accessToken: string) => Promise<unknown>
 * }} Provider
 */

/** @type {Record<string, Provider>} */
const providers = {
  google: {
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    // Only files that this app created. It cannot see anything else in the Drive.
    scope: 'https://www.googleapis.com/auth/drive.file',
    // Google only returns a refresh token when it asks for consent.
    authorizeParams: { access_type: 'offline', prompt: 'consent' },
    get clientId() { return env.GOOGLE_CLIENT_ID; },
    get clientSecret() { return env.GOOGLE_CLIENT_SECRET; }
    // No `revoke`: at Google it ends the app's access on all of the visitor's devices.
  },
  dropbox: {
    authorizeUrl: 'https://www.dropbox.com/oauth2/authorize',
    tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
    // The app is registered with "App folder" access, so this covers its own folder only.
    scope: 'files.metadata.read files.content.read files.content.write',
    authorizeParams: { token_access_type: 'offline' },
    get clientId() { return env.DROPBOX_APP_KEY; },
    get clientSecret() { return env.DROPBOX_APP_SECRET; },
    revoke: (accessToken) =>
      fetch('https://api.dropboxapi.com/2/auth/token/revoke', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` }
      })
  }
};

/** The visitor's access has ended, for example because they removed the app. */
export class AccessEndedError extends Error {}

/** @param {Provider} provider */
const isConfigured = (provider) => Boolean(provider.clientId && provider.clientSecret);

/** Providers that this deployment has credentials for. */
export function configuredProviders() {
  return Object.keys(providers).filter((name) => isConfigured(providers[name]));
}

/** @param {string} name */
export function getProvider(name) {
  const provider = Object.hasOwn(providers, name) ? providers[name] : null;
  return provider && isConfigured(provider) ? provider : null;
}

/**
 * Where the provider sends the visitor back to. It must be the same when asking for access
 * and when trading the code for a token.
 * @param {URL} url
 * @param {string} name
 */
export const callbackUrl = (url, name) => `${url.origin}/auth/${name}/callback`;

/**
 * @param {Provider} provider
 * @param {Record<string, string>} params
 */
export async function requestToken(provider, params) {
  const response = await fetch(provider.tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: provider.clientId ?? '',
      client_secret: provider.clientSecret ?? '',
      ...params
    })
  });
  const data = await response.json().catch(() => ({}));
  if (data.error === 'invalid_grant') throw new AccessEndedError('Access has ended');
  if (!response.ok) throw new Error(`Token request failed: ${response.status} ${data.error ?? ''}`);
  return data;
}

/**
 * @param {Provider} provider
 * @param {string} refreshToken
 */
export function refreshAccess(provider, refreshToken) {
  return requestToken(provider, { grant_type: 'refresh_token', refresh_token: refreshToken });
}

import { error, json } from '@sveltejs/kit';
import { AccessEndedError, refreshAccess } from '$lib/server/providers.js';
import { readSession, saveSession } from '$lib/server/session.js';

/** Give the page a short-lived token, so that it can read and write the visitor's own file. */
export async function POST({ cookies, setHeaders }) {
  setHeaders({ 'cache-control': 'no-store' });
  const session = readSession(cookies);
  if (!session) error(401, 'Not connected');

  let token;
  try {
    token = await refreshAccess(session.provider, session.refreshToken);
  } catch (e) {
    if (e instanceof AccessEndedError) error(401, 'Access has ended');
    console.error('Could not refresh access:', e);
    error(502, 'Could not reach the storage provider');
  }

  saveSession(cookies, session.name, token.refresh_token ?? session.refreshToken);
  return json({ accessToken: token.access_token, expiresIn: token.expires_in });
}

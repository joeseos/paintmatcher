import { refreshAccess } from '$lib/server/providers.js';
import { clearSession, readSession } from '$lib/server/session.js';

/** Give up our access and forget it. The visitor's file stays where it is. */
export async function POST({ cookies }) {
  const session = readSession(cookies);
  if (session) {
    const { provider, refreshToken } = session;
    try {
      await provider.revoke(refreshToken, async () => (await refreshAccess(provider, refreshToken)).access_token);
    } catch (e) {
      // The cookie is removed either way, and that alone ends the site's access.
      console.error('Could not revoke access:', e);
    }
  }
  clearSession(cookies);
  return new Response(null, { status: 204 });
}

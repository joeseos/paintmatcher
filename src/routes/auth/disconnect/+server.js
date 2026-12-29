import { refreshAccess } from '$lib/server/providers.js';
import { clearSession, readSession } from '$lib/server/session.js';

/** Forget this browser's access. The visitor's file and their other devices are left alone. */
export async function POST({ cookies }) {
  const session = readSession(cookies);
  if (session?.provider.revoke) {
    const { provider, refreshToken } = session;
    try {
      const { access_token: accessToken } = await refreshAccess(provider, refreshToken);
      await provider.revoke(accessToken);
    } catch (e) {
      // The cookie is removed either way, and that alone ends the site's access.
      console.error('Could not revoke access:', e);
    }
  }
  clearSession(cookies);
  return new Response(null, { status: 204 });
}

import { error, redirect } from '@sveltejs/kit';
import { getProvider } from '$lib/server/providers.js';

/** Send the visitor to Google or Dropbox to give access. */
export function GET({ params, url, cookies }) {
  const provider = getProvider(params.provider);
  if (!provider) error(404, 'Not available');

  const state = crypto.randomUUID();
  // The callback only accepts an answer to a request that started in this browser.
  cookies.set('pm_state', state, { path: '/auth', maxAge: 600, sameSite: 'lax' });

  const authorize = new URL(provider.authorizeUrl);
  authorize.search = new URLSearchParams({
    ...provider.authorizeParams,
    client_id: provider.clientId ?? '',
    redirect_uri: `${url.origin}/auth/${params.provider}/callback`,
    response_type: 'code',
    scope: provider.scope,
    state
  }).toString();
  redirect(302, authorize.toString());
}

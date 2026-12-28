import { error, redirect } from '@sveltejs/kit';
import { callbackUrl, getProvider } from '$lib/server/providers.js';
import { startSignIn } from '$lib/server/session.js';

/** Send the visitor to Google or Dropbox to give access. */
export function GET({ params, url, cookies }) {
  const provider = getProvider(params.provider);
  if (!provider) error(404, 'Not available');

  const authorize = new URL(provider.authorizeUrl);
  authorize.search = new URLSearchParams({
    ...provider.authorizeParams,
    client_id: provider.clientId ?? '',
    redirect_uri: callbackUrl(url, params.provider),
    response_type: 'code',
    scope: provider.scope,
    state: startSignIn(cookies)
  }).toString();
  redirect(302, authorize.toString());
}

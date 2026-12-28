import { error, redirect } from '@sveltejs/kit';
import { getProvider, requestToken } from '$lib/server/providers.js';
import { saveSession } from '$lib/server/session.js';

/** Google or Dropbox sends the visitor back here with a one-time code. */
export async function GET({ params, url, cookies }) {
  const provider = getProvider(params.provider);
  if (!provider) error(404, 'Not available');

  const expected = cookies.get('pm_state');
  cookies.delete('pm_state', { path: '/auth' });
  const code = url.searchParams.get('code');
  if (!expected || url.searchParams.get('state') !== expected) redirect(303, '/collection?connect=failed');
  if (!code) redirect(303, '/collection?connect=cancelled');

  let token;
  try {
    token = await requestToken(provider, {
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${url.origin}/auth/${params.provider}/callback`
    });
  } catch (e) {
    console.error(`Could not connect ${params.provider}:`, e);
  }
  // A visitor can finish signing in without ticking the box that gives access to files.
  const granted = String(token?.scope ?? '').split(' ');
  if (!token?.refresh_token || !provider.scope.split(' ').every((scope) => granted.includes(scope))) {
    redirect(303, '/collection?connect=failed');
  }

  saveSession(cookies, params.provider, token.refresh_token);
  redirect(303, '/collection');
}

import { error, redirect } from '@sveltejs/kit';
import { callbackUrl, getProvider, requestToken } from '$lib/server/providers.js';
import { finishSignIn, saveSession } from '$lib/server/session.js';

/** Google or Dropbox sends the visitor back here with a one-time code. */
export async function GET({ params, url, cookies }) {
  const provider = getProvider(params.provider);
  if (!provider) error(404, 'Not available');

  if (!finishSignIn(cookies, url.searchParams.get('state'))) redirect(303, '/collection?connect=failed');
  const code = url.searchParams.get('code');
  if (!code) redirect(303, '/collection?connect=cancelled');

  let token;
  try {
    token = await requestToken(provider, {
      grant_type: 'authorization_code',
      code,
      redirect_uri: callbackUrl(url, params.provider)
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

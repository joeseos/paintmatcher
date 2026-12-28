import { createHash } from 'node:crypto';
import { paintData } from '$lib/paint-data.js';

const body = JSON.stringify(paintData);
const etag = `"${createHash('sha256').update(body).digest('base64url')}"`;

/** Browsers keep the list, but ask each time if it changed, so that it always fits the page's code. */
export const GET = () =>
  new Response(body, {
    headers: { 'content-type': 'application/json', 'cache-control': 'public, no-cache', etag }
  });

/**
 * Reads and writes the collection file in the visitor's own cloud storage.
 * The browser talks to Google and Dropbox directly, so the collection itself never
 * passes through this site's server.
 *
 * `version` identifies the copy that was read. Dropbox refuses a write when the file has
 * changed since then. Google Drive has no such check, but every device keeps its own copy
 * and merges on each sync, so a change that gets overwritten comes back on the next one.
 *
 * @typedef {{ text: string, id: string, version: string }} CloudFile
 * @typedef {{
 *   read: (token: string) => Promise<CloudFile | null>,
 *   write: (token: string, text: string, previous: CloudFile | null) => Promise<void>
 * }} CloudStore
 */

export const FILE_NAME = 'paint-matcher-collection.json';

/** The file changed while we were writing it. Read it again and retry. */
export class ConflictError extends Error {}

/** The access token was refused. */
export class AuthError extends Error {}

/**
 * @param {string} url
 * @param {string} token
 * @param {RequestInit} [init]
 */
async function request(url, token, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}` }
  });
  if (response.status === 401) throw new AuthError('Access was refused');
  return response;
}

/** @param {Response} response */
function check(response) {
  if (!response.ok) throw new Error(`Cloud storage responded with ${response.status}`);
  return response;
}

const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

/** @type {CloudStore} */
const google = {
  async read(token) {
    // Two devices can each create the file at the same moment. Always using the oldest
    // brings them back to one.
    const params = new URLSearchParams({
      q: `name = '${FILE_NAME}' and trashed = false`,
      orderBy: 'createdTime',
      pageSize: '1',
      fields: 'files(id)'
    });
    const { files } = await check(await request(`${DRIVE}?${params}`, token)).json();
    if (!files.length) return null;

    const { id } = files[0];
    const response = check(await request(`${DRIVE}/${id}?alt=media`, token));
    return { id, version: '', text: await response.text() };
  },

  async write(token, text, previous) {
    let id = previous?.id;
    if (!id) {
      const created = check(await request(`${DRIVE}?fields=id`, token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: FILE_NAME, mimeType: 'application/json' })
      }));
      id = (await created.json()).id;
    }
    check(await request(`${DRIVE_UPLOAD}/${id}?uploadType=media`, token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: text
    }));
  }
};

const DROPBOX = 'https://content.dropboxapi.com/2/files';

/** @type {CloudStore} */
const dropbox = {
  async read(token) {
    const response = await request(`${DROPBOX}/download`, token, {
      method: 'POST',
      headers: { 'Dropbox-API-Arg': JSON.stringify({ path: `/${FILE_NAME}` }) }
    });
    if (response.status === 409) {
      const { error_summary: summary = '' } = await response.json();
      if (summary.startsWith('path/not_found')) return null;
    }
    check(response);
    const { id, rev } = JSON.parse(response.headers.get('dropbox-api-result') ?? '{}');
    return { id, version: rev, text: await response.text() };
  },

  async write(token, text, previous) {
    const mode = previous ? { '.tag': 'update', update: previous.version } : 'add';
    const response = await request(`${DROPBOX}/upload`, token, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({ path: `/${FILE_NAME}`, mode, mute: true })
      },
      body: text
    });
    if (response.status === 409) {
      const { error_summary: summary = '' } = await response.json();
      if (summary.startsWith('path/conflict')) throw new ConflictError(summary);
    }
    check(response);
  }
};

/** @type {Record<string, CloudStore>} */
export const cloudStores = { google, dropbox };

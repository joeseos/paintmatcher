/**
 * Reads and writes the visitor's files in their own cloud storage.
 * The browser talks to Google and Dropbox directly, so what they save never passes through
 * this site's server.
 *
 * `version` identifies the copy that was read. Dropbox refuses a write when the file has
 * changed since then. Google Drive has no such check, but every device keeps its own copy
 * and merges on each sync, so a change that gets overwritten comes back on the next one.
 *
 * Photos are separate files that never change. `listPhotos` gives each one's id together
 * with a reference that the other photo functions take.
 *
 * @typedef {{ text: string, id: string, version: string }} CloudFile
 * @typedef {{
 *   read: (token: string, name: string) => Promise<CloudFile | null>,
 *   write: (token: string, name: string, text: string, previous: CloudFile | null) => Promise<void>,
 *   listPhotos: (token: string) => Promise<Map<string, string>>,
 *   readPhoto: (token: string, ref: string) => Promise<Blob>,
 *   writePhoto: (token: string, photoId: string, photo: Blob) => Promise<void>,
 *   removePhoto: (token: string, ref: string) => Promise<void>
 * }} CloudStore
 */

/** @param {string} photoId */
const photoName = (photoId) => `photo-${photoId}.jpg`;
/** @param {string} name */
const photoIdFrom = (name) => name.match(/^photo-([0-9a-z-]+)\.jpg$/i)?.[1];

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
const DRIVE_FOLDER = 'Paint Matcher';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';

/**
 * Find a file that this site made. Two devices can each create the same one at the same
 * moment. Always using the oldest brings them back to one.
 * @param {string} token
 * @param {string} condition
 * @returns {Promise<string | undefined>} its id
 */
async function findInDrive(token, condition) {
  const params = new URLSearchParams({
    q: `${condition} and trashed = false`,
    orderBy: 'createdTime',
    pageSize: '1',
    fields: 'files(id)'
  });
  const { files } = await check(await request(`${DRIVE}?${params}`, token)).json();
  return files[0]?.id;
}

/**
 * @param {string} token
 * @param {{ name: string, mimeType: string, parents?: string[] }} metadata
 * @returns {Promise<string>} its id
 */
async function createInDrive(token, metadata) {
  const created = check(await request(`${DRIVE}?fields=id`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata)
  }));
  return (await created.json()).id;
}

/**
 * Files are found by name wherever they are, so the visitor can move them. The folder only
 * keeps new ones from cluttering their Drive.
 * @param {string} token
 * @param {string} name
 * @param {string} mimeType
 * @param {string | Blob} body
 * @param {string} [knownId]
 */
async function writeToDrive(token, name, mimeType, body, knownId) {
  let id = knownId ?? (await findInDrive(token, `name = '${name}'`));
  if (!id) {
    const folder =
      (await findInDrive(token, `name = '${DRIVE_FOLDER}' and mimeType = '${FOLDER_TYPE}'`)) ??
      (await createInDrive(token, { name: DRIVE_FOLDER, mimeType: FOLDER_TYPE }));
    id = await createInDrive(token, { name, mimeType, parents: [folder] });
  }
  check(await request(`${DRIVE_UPLOAD}/${id}?uploadType=media`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': mimeType },
    body
  }));
}

/** @type {CloudStore} */
const google = {
  async read(token, name) {
    const id = await findInDrive(token, `name = '${name}'`);
    if (!id) return null;
    const response = check(await request(`${DRIVE}/${id}?alt=media`, token));
    return { id, version: '', text: await response.text() };
  },

  write: (token, name, text, previous) =>
    writeToDrive(token, name, 'application/json', text, previous?.id),

  async listPhotos(token) {
    const photos = new Map();
    let pageToken = '';
    do {
      const params = new URLSearchParams({
        q: "mimeType = 'image/jpeg' and trashed = false",
        pageSize: '1000',
        fields: 'nextPageToken,files(id,name,size)',
        ...(pageToken && { pageToken })
      });
      const page = await check(await request(`${DRIVE}?${params}`, token)).json();
      for (const { id, name, size } of page.files) {
        const photoId = photoIdFrom(name);
        // An empty file is what remains if an upload was cut off. Leaving it out of the
        // list makes the device that has the photo upload it again, into the same file.
        if (photoId && Number(size) > 0) photos.set(photoId, id);
      }
      pageToken = page.nextPageToken ?? '';
    } while (pageToken);
    return photos;
  },

  readPhoto: async (token, id) =>
    check(await request(`${DRIVE}/${id}?alt=media`, token)).blob(),

  writePhoto: (token, photoId, photo) =>
    writeToDrive(token, photoName(photoId), 'image/jpeg', photo),

  /** To the trash, where the visitor can still find it for 30 days. */
  async removePhoto(token, id) {
    check(await request(`${DRIVE}/${id}`, token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true })
    }));
  }
};

const DROPBOX = 'https://api.dropboxapi.com/2/files';
const DROPBOX_CONTENT = 'https://content.dropboxapi.com/2/files';

/** Dropbox explains a refusal in its answer. @param {Response} response */
async function dropboxProblem(response) {
  if (response.status !== 409) return '';
  const { error_summary: summary = '' } = await response.json();
  return String(summary);
}

/**
 * @param {string} token
 * @param {string} action
 * @param {unknown} body
 */
function askDropbox(token, action, body) {
  return request(`${DROPBOX}/${action}`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

/**
 * @param {string} token
 * @param {string} name
 * @param {string | Blob} body
 * @param {unknown} mode
 */
async function uploadToDropbox(token, name, body, mode) {
  const response = await request(`${DROPBOX_CONTENT}/upload`, token, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      'Dropbox-API-Arg': JSON.stringify({ path: `/${name}`, mode, mute: true })
    },
    body
  });
  const problem = await dropboxProblem(response);
  if (problem.startsWith('path/conflict')) throw new ConflictError(problem);
  check(response);
}

/** @param {string} token @param {string} path */
const downloadFromDropbox = (token, path) =>
  request(`${DROPBOX_CONTENT}/download`, token, {
    method: 'POST',
    headers: { 'Dropbox-API-Arg': JSON.stringify({ path }) }
  });

/** @type {CloudStore} */
const dropbox = {
  async read(token, name) {
    const response = await downloadFromDropbox(token, `/${name}`);
    if ((await dropboxProblem(response)).startsWith('path/not_found')) return null;
    check(response);
    const { id, rev } = JSON.parse(response.headers.get('dropbox-api-result') ?? '{}');
    return { id, version: rev, text: await response.text() };
  },

  write: (token, name, text, previous) =>
    uploadToDropbox(token, name, text, previous ? { '.tag': 'update', update: previous.version } : 'add'),

  async listPhotos(token) {
    const photos = new Map();
    let page = await check(await askDropbox(token, 'list_folder', { path: '', limit: 2000 })).json();
    for (;;) {
      for (const entry of page.entries) {
        const photoId = entry['.tag'] === 'file' && photoIdFrom(entry.name);
        if (photoId) photos.set(photoId, entry.path_lower);
      }
      if (!page.has_more) return photos;
      page = await check(await askDropbox(token, 'list_folder/continue', { cursor: page.cursor })).json();
    }
  },

  readPhoto: async (token, path) => check(await downloadFromDropbox(token, path)).blob(),

  // A photo with this id is always the same picture, so overwriting loses nothing.
  writePhoto: (token, photoId, photo) => uploadToDropbox(token, photoName(photoId), photo, 'overwrite'),

  async removePhoto(token, path) {
    const response = await askDropbox(token, 'delete_v2', { path });
    // Another device may have removed it first.
    if ((await dropboxProblem(response)).startsWith('path_lookup/not_found')) return;
    check(response);
  }
};

/** @type {Record<string, CloudStore>} */
export const cloudStores = { google, dropbox };

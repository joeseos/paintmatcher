/**
 * Keeps what is saved in this browser and the copy in the visitor's cloud storage the same.
 */
import { AuthError, ConflictError, cloudStores } from './cloud-files.js';
import { collectionDocument } from './collection.svelte.js';
import { photos } from './photos.svelte.js';
import { usedPhotos } from './recipe-data.js';
import { recipesDocument } from './recipes.svelte.js';

/**
 * - idle: not connected, or connected and not synced yet
 * - signed-out: the provider no longer accepts our access, so the visitor must reconnect
 * @typedef {'idle' | 'syncing' | 'synced' | 'error' | 'signed-out'} SyncStatus
 */

/** @type {Record<string, string>} */
export const PROVIDER_NAMES = { google: 'Google Drive', dropbox: 'Dropbox' };

const documents = [collectionDocument, recipesDocument];

const CHANGE_DELAY = 1500;
const REFOCUS_DELAY = 60_000;

/** @type {{ provider: string | null, status: SyncStatus }} */
const state = $state({ provider: null, status: 'idle' });

/** @type {{ value: string, expiresAt: number } | null} */
let token = null;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;
let lastSync = 0;
let running = false;
let runAgain = false;

/** The server sets this cookie beside the private one that holds the access itself. */
function connectedProvider() {
  const value = document.cookie.match(/(?:^|; )pm_provider=([^;]*)/)?.[1];
  return value && value in cloudStores ? value : null;
}

async function accessToken() {
  if (token && token.expiresAt > Date.now() + 60_000) return token.value;
  const response = await fetch('/auth/token', { method: 'POST' });
  if (response.status === 401) throw new AuthError('Not connected');
  if (!response.ok) throw new Error(`Server responded with ${response.status}`);
  const { accessToken: value, expiresIn } = await response.json();
  token = { value, expiresAt: Date.now() + expiresIn * 1000 };
  return value;
}

/** The visitor disconnected while we were waiting for an answer. */
class DisconnectedError extends Error {}

/** @param {string} provider */
async function syncOnce(provider) {
  const cloud = cloudStores[provider];
  const value = await accessToken();

  const checkConnected = () => {
    if (state.provider !== provider) throw new DisconnectedError();
  };

  // Listing the photos before reading the recipes matters. A device saves a recipe before
  // it uploads the photos, so any photo in this list has its recipe in what we read next.
  // The other way around, a photo that just arrived could look unused and be removed.
  const cloudPhotos = await cloud.listPhotos(value);

  for (const document of documents) {
    const file = await cloud.read(value, document.fileName);
    // An empty file is what remains if a first upload to Drive was cut off.
    const remote = file?.text.trim() ? document.parse(file.text) : {};
    checkConnected();
    document.mergeIn(remote);

    const text = document.serialize(document.merge(remote, document.entries));
    if (file && text === document.serialize(remote)) continue;
    await cloud.write(value, document.fileName, text, file);
  }

  const used = usedPhotos(recipesDocument.entries);
  const local = await photos.ids();
  for (const id of used) {
    const ref = cloudPhotos.get(id);
    checkConnected();
    if (ref && !local.has(id)) {
      await photos.store(id, await cloud.readPhoto(value, ref));
    } else if (!ref && local.has(id)) {
      const photo = await photos.get(id);
      if (photo) await cloud.writePhoto(value, id, photo);
    }
  }
  for (const [id, ref] of cloudPhotos) {
    checkConnected();
    if (!used.has(id)) await cloud.removePhoto(value, ref);
  }
}

async function sync() {
  const provider = state.provider;
  if (!provider || state.status === 'signed-out') return;
  if (running) {
    runAgain = true;
    return;
  }

  clearTimeout(timer);
  running = true;
  state.status = 'syncing';
  /** @type {SyncStatus} */
  let result = 'error';
  try {
    for (let attempt = 1; ; attempt++) {
      try {
        await syncOnce(provider);
        break;
      } catch (e) {
        const canRetry = e instanceof ConflictError || (e instanceof AuthError && token);
        if (e instanceof AuthError) token = null;
        if (!canRetry || attempt >= 3) throw e;
      }
    }
    lastSync = Date.now();
    result = 'synced';
  } catch (e) {
    if (!(e instanceof DisconnectedError)) console.error('Could not sync:', e);
    if (e instanceof AuthError) result = 'signed-out';
  } finally {
    running = false;
  }

  if (state.provider !== provider) result = 'idle';
  state.status = result;

  const again = runAgain;
  runAgain = false;
  if (again) sync();
}

export const cloud = {
  get provider() {
    return state.provider;
  },
  get status() {
    return state.status;
  },
  sync,

  async disconnect() {
    clearTimeout(timer);
    const response = await fetch('/auth/disconnect', { method: 'POST' });
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);
    token = null;
    state.provider = null;
    state.status = 'idle';
  },

  /** Sync now, after each change, and when the visitor returns. Returns a cleanup function. */
  start() {
    state.provider = connectedProvider();
    sync();

    const stopListening = documents.map((document) => document.onChange(() => {
      if (!state.provider) return;
      clearTimeout(timer);
      timer = setTimeout(sync, CHANGE_DELAY);
    }));
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSync > REFOCUS_DELAY) sync();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', sync);

    return () => {
      clearTimeout(timer);
      for (const stop of stopListening) stop();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', sync);
    };
  }
};

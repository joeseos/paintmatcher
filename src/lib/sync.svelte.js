/**
 * Keeps what is saved in this browser and the copy in the visitor's cloud storage the same.
 */
import { AuthError, ConflictError, cloudStores } from './cloud-files.js';
import { collectionDocument } from './collection.svelte.js';
import { photos } from './photos.svelte.js';
import { discardedPhotos, usedPhotos } from './recipe-data.js';
import { recipesDocument } from './recipes.svelte.js';

/**
 * - idle: not connected, or connected and not synced yet
 * - signed-out: the provider no longer accepts our access, so the visitor must reconnect
 * @typedef {'idle' | 'syncing' | 'synced' | 'error' | 'signed-out'} SyncStatus
 */

/** @type {Record<string, string>} */
export const PROVIDER_NAMES = { google: 'Google Drive', dropbox: 'Dropbox' };

const CHANGE_DELAY = 1500;
const REFOCUS_DELAY = 60_000;

/** @type {{ provider: string | null, status: SyncStatus }} */
const state = $state({ provider: null, status: 'idle' });

/** @type {{ value: string, expiresAt: number } | null} */
let token = null;
/** @type {Promise<string> | null} */
let tokenRequest = null;
let disconnecting = false;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;
/** There is a change that no sync has picked up yet. */
let waiting = false;
let lastSync = 0;
let running = false;
let runAgain = false;

/** The server sets this cookie beside the private one that holds the access itself. */
function connectedProvider() {
  const value = document.cookie.match(/(?:^|; )pm_provider=([^;]*)/)?.[1];
  return value && value in cloudStores ? value : null;
}

function accessToken() {
  if (token && token.expiresAt > Date.now() + 60_000) return token.value;
  tokenRequest = requestToken();
  return tokenRequest;
}

async function requestToken() {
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

  /**
   * @template T
   * @param {ReturnType<typeof import('./saved-document.svelte.js').savedDocument<T>>} document
   * @returns the entries that are now both here and in the cloud
   */
  async function syncDocument(document) {
    const file = await cloud.read(value, document.fileName);
    // An empty file is what remains if a first upload to Drive was cut off.
    const remote = file?.text.trim() ? document.parse(file.text) : {};
    checkConnected();
    document.mergeIn(remote);

    const entries = document.merge(remote, document.entries);
    const text = document.serialize(entries);
    if (!file || text !== document.serialize(remote)) {
      await cloud.write(value, document.fileName, text, file);
    }
    return entries;
  }

  await syncDocument(collectionDocument);
  const recipes = await syncDocument(recipesDocument);
  await syncPhotos(cloud, value, recipes, checkConnected);
}

/**
 * One photo that fails does not hold up the others.
 * @param {import('./cloud-files.js').CloudStore} cloud
 * @param {string} accessToken
 * @param {import('./recipe-data.js').Recipes} recipes As they are in the cloud. Anything
 *   changed here since then waits for the next sync.
 * @param {() => void} checkConnected
 */
async function syncPhotos(cloud, accessToken, recipes, checkConnected) {
  const inCloud = await cloud.listPhotos(accessToken);
  const inBrowser = await photos.ids();
  /** @type {unknown} */
  let failure = null;

  /** @param {string} id @param {boolean} discarded */
  async function syncPhoto(id, discarded) {
    const ref = inCloud.get(id);
    if (discarded) {
      if (ref) await cloud.removePhoto(accessToken, ref);
    } else if (ref && !inBrowser.has(id)) {
      await photos.store(id, await cloud.readPhoto(accessToken, ref));
    } else if (!ref && inBrowser.has(id)) {
      const photo = await photos.get(id);
      if (photo) await cloud.writePhoto(accessToken, id, photo);
    }
  }

  const jobs = [
    ...[...usedPhotos(recipes)].map((id) => ({ id, discarded: false })),
    ...discardedPhotos(recipes).map((id) => ({ id, discarded: true }))
  ];
  for (const { id, discarded } of jobs) {
    checkConnected();
    try {
      await syncPhoto(id, discarded);
    } catch (e) {
      if (e instanceof AuthError) throw e;
      failure ??= e;
    }
  }
  if (failure) throw failure;
}

async function sync() {
  if (disconnecting) return;
  // The visitor may have disconnected or switched to another provider in another tab.
  const provider = connectedProvider();
  if (provider !== state.provider) {
    token = null;
    state.provider = provider;
    state.status = 'idle';
  }
  if (!provider || state.status === 'signed-out') return;
  if (running) {
    runAgain = true;
    return;
  }

  clearTimeout(timer);
  waiting = false;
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
    disconnecting = true;
    try {
      // Its answer would set the cookies again that disconnecting clears.
      await tokenRequest?.catch(() => {});
      const response = await fetch('/auth/disconnect', { method: 'POST' });
      if (!response.ok) throw new Error(`Server responded with ${response.status}`);
      token = null;
      state.provider = null;
      state.status = 'idle';
    } finally {
      disconnecting = false;
    }
  },

  /** Sync now, after each change, and when the visitor returns. Returns a cleanup function. */
  start() {
    state.provider = connectedProvider();
    sync();

    const stopListening = [collectionDocument, recipesDocument].map((document) => document.onChange(() => {
      if (!state.provider) return;
      // Not "synced" any more, and it will be syncing in a moment.
      if (state.status === 'synced') state.status = 'syncing';
      waiting = true;
      clearTimeout(timer);
      timer = setTimeout(sync, CHANGE_DELAY);
    }));
    // Leaving the page may close it, so do not wait any longer to send a change.
    const onVisibility = () => {
      const returned = document.visibilityState === 'visible' && Date.now() - lastSync > REFOCUS_DELAY;
      if (waiting || returned) sync();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', sync);

    return () => {
      clearTimeout(timer);
      for (const stop of stopListening) stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', sync);
    };
  }
};

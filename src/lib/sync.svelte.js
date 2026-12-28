/**
 * Keeps the collection in this browser and the copy in the visitor's cloud storage the same.
 */
import { collection } from './collection.svelte.js';
import { mergeCollections, parseCollection, serializeCollection } from './collection-data.js';
import { AuthError, ConflictError, cloudStores } from './cloud-files.js';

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

/** @param {string} provider */
async function syncOnce(provider) {
  const cloud = cloudStores[provider];
  const value = await accessToken();

  const file = await cloud.read(value);
  // An empty file is what remains if a first upload to Drive was cut off.
  const remote = file?.text.trim() ? parseCollection(file.text) : {};
  // The visitor may have disconnected while we were waiting.
  if (state.provider !== provider) return;
  collection.merge(remote);

  const text = serializeCollection(mergeCollections(remote, collection.entries));
  if (file && text === serializeCollection(remote)) return;
  await cloud.write(value, text, file);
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
    console.error('Could not sync the collection:', e);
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

    const stopListening = collection.onChange(() => {
      if (!state.provider) return;
      clearTimeout(timer);
      timer = setTimeout(sync, CHANGE_DELAY);
    });
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSync > REFOCUS_DELAY) sync();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', sync);

    return () => {
      clearTimeout(timer);
      stopListening();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', sync);
    };
  }
};

/**
 * Keeps what is saved in this browser and the copy in the visitor's cloud storage the same.
 */
import {
  CancelledError, DisconnectedError, accessToken, checkConnected, connectDropbox, connectGoogle, disconnect,
  finishDropbox, readConnection, rejectToken
} from './cloud-access.js';
import { AuthError, ConflictError, cloudStores } from './cloud-files.js';
import { collectionDocument } from './collection.svelte.js';
import { photos } from './photos.svelte.js';
import { profileDocument } from './profile.svelte.js';
import { discardedPhotos, usedPhotos } from './recipe-data.js';
import { recipesDocument } from './recipes.svelte.js';

/**
 * - idle: not connected, or connected and not synced yet
 * - signed-out: our access has ended, so the visitor must sign in again
 * @typedef {'idle' | 'syncing' | 'synced' | 'error' | 'signed-out'} SyncStatus
 */

/** @type {Record<string, string>} */
export const PROVIDER_NAMES = { google: 'Google Drive', dropbox: 'Dropbox' };

const CHANGE_DELAY = 1500;
const REFOCUS_DELAY = 60_000;

/** @type {{ provider: string | null, status: SyncStatus, connectProblem: 'cancelled' | 'failed' | null }} */
const state = $state({ provider: null, status: 'idle', connectProblem: null });

/** The connection that the state above is about. @type {string | null} */
let connectionId = null;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;
/** There is a change that no sync has picked up yet. */
let waiting = false;
let lastSync = 0;
let running = false;
let runAgain = false;

/** @param {import('./cloud-access.js').Connection} connection @param {string} token */
async function syncOnce({ id, provider }, token) {
  const cloud = cloudStores[provider];

  /**
   * @template T
   * @param {ReturnType<typeof import('./saved-document.svelte.js').savedDocument<T>>} document
   * @returns the entries that are now both here and in the cloud
   */
  async function syncDocument(document) {
    const file = await cloud.read(token, document.fileName);
    // An empty file is what remains if a first upload to Drive was cut off.
    const remote = file?.text.trim() ? document.parse(file.text) : {};
    checkConnected(id);
    document.mergeIn(remote);

    const entries = document.merge(remote, document.entries);
    const text = document.serialize(entries);
    if (!file || text !== document.serialize(remote)) {
      await cloud.write(token, document.fileName, text, file);
    }
    return entries;
  }

  await syncDocument(profileDocument);
  await syncDocument(collectionDocument);
  const recipes = await syncDocument(recipesDocument);
  await syncPhotos(cloud, token, recipes, () => checkConnected(id));
}

/**
 * One photo that fails does not hold up the others.
 * @param {import('./cloud-files.js').CloudStore} cloud
 * @param {string} token
 * @param {import('./recipe-data.js').Recipes} recipes As they are in the cloud. Anything
 *   changed here since then waits for the next sync.
 * @param {() => void} beforeEach Throws when the visitor has disconnected.
 */
async function syncPhotos(cloud, token, recipes, beforeEach) {
  const inCloud = await cloud.listPhotos(token);
  const inBrowser = await photos.ids();
  /** @type {unknown} */
  let failure = null;

  /** @param {string} id @param {boolean} discarded */
  async function syncPhoto(id, discarded) {
    const ref = inCloud.get(id);
    if (discarded) {
      if (ref) await cloud.removePhoto(token, ref);
    } else if (ref && !inBrowser.has(id)) {
      await photos.store(id, await cloud.readPhoto(token, ref));
    } else if (!ref && inBrowser.has(id)) {
      const photo = await photos.get(id);
      if (photo) await cloud.writePhoto(token, id, photo);
    }
  }

  const jobs = [
    ...[...usedPhotos(recipes)].map((id) => ({ id, discarded: false })),
    ...discardedPhotos(recipes).map((id) => ({ id, discarded: true }))
  ];
  for (const { id, discarded } of jobs) {
    beforeEach();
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
  const connection = readConnection();
  if ((connection?.id ?? null) !== connectionId) {
    connectionId = connection?.id ?? null;
    state.provider = connection?.provider ?? null;
    state.status = 'idle';
  }
  if (!connection || state.status === 'signed-out') return;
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
      const token = await accessToken(connection.id);
      try {
        await syncOnce(connection, token);
        break;
      } catch (e) {
        if (e instanceof AuthError) rejectToken(token);
        else if (!(e instanceof ConflictError)) throw e;
        if (attempt >= 3) throw e;
      }
    }
    lastSync = Date.now();
    result = 'synced';
  } catch (e) {
    if (e instanceof AuthError) result = 'signed-out';
    else if (!(e instanceof DisconnectedError)) console.error('Could not sync:', e);
  } finally {
    running = false;
  }

  // The result of a connection that has ended says nothing about the current one.
  const ended = readConnection()?.id !== connection.id;
  if (!ended) state.status = result;

  const again = runAgain || ended;
  runAgain = false;
  if (again) sync();
}

/** @param {() => Promise<void>} connect */
async function signIn(connect) {
  state.connectProblem = null;
  try {
    await connect();
    sync();
  } catch (e) {
    state.connectProblem = e instanceof CancelledError ? 'cancelled' : 'failed';
    if (state.connectProblem === 'failed') console.error('Could not connect:', e);
  }
}

export const cloud = {
  get provider() {
    return state.provider;
  },
  /** What the provider is called, or empty when none is connected. */
  get providerName() {
    return state.provider ? PROVIDER_NAMES[state.provider] : '';
  },
  get status() {
    return state.status;
  },
  /** Why the last attempt to connect did not work. */
  get connectProblem() {
    return state.connectProblem;
  },
  sync,

  /** Connect, or sign in again. Call this from a click. @param {string} provider */
  connect: (provider) => signIn(provider === 'google' ? connectGoogle : connectDropbox),
  /** @param {URLSearchParams} answer What Dropbox sent the visitor back with. */
  finishDropbox: (answer) => signIn(() => finishDropbox(answer)),

  disconnect() {
    disconnect();
    sync();
  },

  /** Sync now, after each change, and when the visitor returns. Returns a cleanup function. */
  start() {
    sync();

    const stopListening = [profileDocument, collectionDocument, recipesDocument].map((document) => document.onChange(() => {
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

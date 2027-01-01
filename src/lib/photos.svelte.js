/**
 * Photos in recipes. They are too large for the storage that holds the recipes themselves,
 * so they are kept in this browser's IndexedDB. A photo never changes once it is saved: a
 * new picture gets a new id.
 */

/** @typedef {{ id: string, blob: Blob, savedAt: number }} StoredPhoto */

/** Plenty for a screen, and about 300 KB instead of the several MB a phone camera gives. */
const MAX_SIZE = 1600;
const QUALITY = 0.85;
const KEEP_UNUSED = 24 * 60 * 60 * 1000;

/** Goes up when photos are added, so that the page can show one that has just arrived. */
let version = $state(0);

/** @type {Promise<IDBDatabase> | null} */
let database = null;

function open() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('paint-matcher', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' });
    request.onsuccess = () => {
      // The browser can close the database, for example when its data is cleared.
      request.result.onclose = () => (database = null);
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
  database.catch(() => (database = null));
  return database;
}

/**
 * @template T
 * @param {IDBTransactionMode} mode
 * @param {(store: IDBObjectStore) => IDBRequest<T>} action
 * @returns {Promise<T>}
 */
async function run(mode, action) {
  const transaction = (await open()).transaction('photos', mode);
  const request = action(transaction.objectStore('photos'));
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

/** The file is not a picture that this browser can open. */
export class UnreadablePhotoError extends Error {}

/** @param {HTMLCanvasElement} canvas @param {number} quality From 0 to 1. @returns {Promise<Blob>} */
export function toJpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not save the picture'))),
      'image/jpeg',
      quality
    );
  });
}

/**
 * Scale a picture down. Drawing it again also leaves out what the camera hid in the file,
 * such as where the picture was taken.
 * @param {Blob} file
 * @returns {Promise<Blob>}
 */
async function shrink(file) {
  let image;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new UnreadablePhotoError('Could not open the picture');
  }
  const scale = Math.min(1, MAX_SIZE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not draw the picture');
  // JPEG has no transparency, and would show it as black.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return toJpeg(canvas, QUALITY);
}

export const photos = {
  get version() {
    return version;
  },

  /** Save a picture that the visitor picked. @param {Blob} file @returns {Promise<string>} its id */
  async add(file) {
    const id = crypto.randomUUID();
    await photos.store(id, await shrink(file));
    // Ask the browser not to clear the photos when it runs low on space. It may say no.
    navigator.storage?.persist?.().catch(() => {});
    return id;
  },

  /** @param {string} id @param {Blob} blob */
  async store(id, blob) {
    await run('readwrite', (store) => store.put({ id, blob, savedAt: Date.now() }));
    version++;
  },

  /** @param {string} id @returns {Promise<Blob | null>} */
  async get(id) {
    /** @type {StoredPhoto | undefined} */
    const photo = await run('readonly', (store) => store.get(id));
    return photo?.blob ?? null;
  },

  /** The ids of every photo in this browser. */
  async ids() {
    return new Set((await run('readonly', (store) => store.getAllKeys())).map(String));
  },

  /**
   * Remove photos that no recipe uses. Recent ones stay for a day, because another tab may
   * be about to put them in a recipe.
   * @param {Set<string>} used
   */
  async cleanUp(used) {
    /** @type {StoredPhoto[]} */
    const all = await run('readonly', (store) => store.getAll());
    for (const { id, savedAt } of all) {
      if (!used.has(id) && Date.now() - savedAt > KEEP_UNUSED) {
        await run('readwrite', (store) => store.delete(id));
      }
    }
  }
};

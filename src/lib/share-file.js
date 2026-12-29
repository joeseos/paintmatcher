/** Hands a file to the visitor: through the Share menu on phones, and as a download on computers. */
import { isApp } from './app.js';

/** Computers have a Share menu too, but there people expect a file they can find again. */
export const hasShareMenu = () => isApp || (matchMedia('(pointer: coarse)').matches && 'canShare' in navigator);

/**
 * Returns false when the browser wants a new tap first. It only opens the Share menu shortly
 * after one, and making the file can take longer than that.
 * @param {File} file
 */
export async function shareFile(file) {
  if (isApp) {
    await (await import('./native.js')).shareFile(file);
    return true;
  }
  if (!hasShareMenu() || !navigator.canShare({ files: [file] })) {
    download(file);
    return true;
  }
  try {
    await navigator.share({ files: [file] });
  } catch (e) {
    const { name } = /** @type {Error} */ (e);
    if (name === 'NotAllowedError') return false;
    // The visitor closed the menu.
    if (name !== 'AbortError') throw e;
  }
  return true;
}

/** @param {File} file */
function download(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // Some browsers only start reading the file a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

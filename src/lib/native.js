/**
 * What the Android and iOS apps need beyond the site. Only load this in the apps: the site has
 * no use for the code.
 */
import { goto } from '$app/navigation';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/** Our own, in ThemePlugin.java and ThemePlugin.swift. @type {any} */
const ThemePlugin = registerPlugin('Theme');

/**
 * Give what the phone draws itself the same theme: the status bar, the keyboard, its menus, and
<<<<<<< HEAD
 * the screen shown while the app opens. The phone remembers it.
=======
 * the screen shown while the app opens. The phone remembers it, except on Android 11 and older.
>>>>>>> fix/theme-review
 * @param {import('./settings.svelte.js').Theme} theme
 */
export const setTheme = (theme) => ThemePlugin.set({ theme });

/** Connect the app to the phone. Returns a cleanup function. */
export function startApp() {
  const listeners = [
    App.addListener('appUrlOpen', ({ url }) => {
      // Dropbox is the only one that opens the app by an address (see cloud-access.js).
      closeBrowser();
      goto(`/auth/dropbox/callback${new URL(url).search}`);
    }),
    // Android's back button.
    App.addListener('backButton', ({ canGoBack }) => {
      const dialog = document.querySelector('dialog[open]');
      if (dialog instanceof HTMLDialogElement) dialog.close();
      else if (canGoBack) history.back();
      else App.minimizeApp();
    })
  ];
  return () => {
    for (const listener of listeners) listener.then(({ remove }) => remove());
  };
}

/** Open a page in a browser on top of the app. @param {string} url */
export const openBrowser = (url) => Browser.open({ url });

/** Android closes it by itself when the app opens again, and has no way to ask for it. */
const closeBrowser = () => Browser.close().catch(() => {});

/**
 * Open the phone's Share menu. It only takes files that are on the phone, so this first saves
 * the file where the phone clears it by itself.
 * @param {File} file
 */
export async function shareFile(file) {
  /** @type {string} */
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    // Only the data itself, without "data:application/pdf;base64," before it.
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const { uri } = await Filesystem.writeFile({ path: file.name, data, directory: Directory.Cache });
  await Share.share({ files: [uri] }).catch((e) => {
    // The visitor closed the menu.
    if (e.message !== 'Share canceled') throw e;
  });
}

/**
 * What the Android and iOS apps need beyond the site. Only load this in the apps: the site has
 * no use for the code.
 */
import { goto } from '$app/navigation';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';

/** Connect the app to the phone. Returns a cleanup function. */
export function startApp() {
  // Ask the phone not to clear what is saved when it runs low on space. It may say no.
  navigator.storage?.persist?.().catch(() => {});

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

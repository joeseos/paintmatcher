# Paint Matcher

Find equivalent paints across miniature paint ranges. Matches are computed using Delta E 2000 (CIEDE2000) perceptual color distance,
between paints of the same type (opaque, wash, contrast, ink...) and finish (metallic, fluorescent).
A switch in the app shows matches across all types.

## Tech

Built with SvelteKit as a fully static site, and served by Cloudflare. No code runs on a server: `npm run build` writes plain files to `build`, and `wrangler.jsonc` tells Cloudflare to serve them.

Recipes exist only in the visitor's browser, so their addresses have no file. `static/_redirects` points them to the fallback page, `404.html`, which shows them.

## Development

```bash
npm install
npm run dev
```

To check the built site the way Cloudflare serves it, run `npm run build` and then `npx wrangler dev`.

## Deployment

Each push to `main` goes live: `.github/workflows/deploy.yml` builds the site and uploads it to the Cloudflare Worker `paintmatcher`. It needs two repository secrets: `CLOUDFLARE_API_TOKEN`, a Cloudflare API token with the Workers "Admin" permission (removing previews takes more than "Editor"), and `CLOUDFLARE_ACCOUNT_ID`. Each pull request that is ready for review, so not a draft, gets its own preview from `.github/workflows/preview.yml`, which comments the address and removes the preview when the pull request is closed. With the label `preview`, it also goes to `test.paintmatcher.app` (the Worker `paintmatcher-test`), which shows whichever labelled pull request was built last. Dropbox and Google sign-in only work at addresses registered with them, so not on the previews.

## Collections, recipes and sync

Visitors can mark paints as owned or put them on a wish list. They can also write painting recipes: the steps for a miniature, with the paints and mixes used in each one, notes and photos.

All of it is saved in their browser, and they can connect Google Drive or Dropbox to have it on all their devices. It is then kept in their own storage, in a folder for Paint Matcher, and the site keeps no copy:

- `paint-matcher-collection.json` holds the paints
- `paint-matcher-recipes.json` holds the recipes
- `photo-<id>.jpg` is a photo in a recipe, scaled down to at most 1600 pixels

A saved paint is identified by its range and name, and carries its own copy of the hex value. If the catalog later renames or removes a paint, the saved one still shows and can still be matched, but it is not linked to the renamed paint. Paints in recipes work the same way.

A recipe is synced as a whole. If it is edited on two devices before they sync, the latest edit replaces the other.

The color shown for a mix is an estimate from the hex values (see `mixHex` in `src/lib/color-utils.js`).

### Scanning barcodes

On the collection page, visitors can scan the barcodes on their paints with the camera to mark them as owned. The barcodes are in `src/lib/barcodes.js`, which lists its source and the ranges that have none. The camera picture is read in the browser by [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) and never leaves the device.

When a paint is renamed in `paint-data.js`, rename it in `barcodes.js` too. Otherwise its barcodes are no longer recognised.

Browsers only allow the camera on `https://` addresses and on `localhost`.

### Turning on sync

Visitors sign in from the browser, straight with Google or Dropbox. A static site cannot keep a secret, so only public client IDs are used. A provider is offered once its ID is filled in under `CLIENT_IDS` in `src/lib/cloud-access.js`.

Google gives a site without a server access for about an hour at a time. After that, the collection page shows a "Sync now" button. Dropbox stays connected until the visitor disconnects.

**Google Drive**, in the [Google Cloud console](https://console.cloud.google.com/):

1. Create a project and enable the Google Drive API.
2. Set up the OAuth consent screen for external users, and add the scope `https://www.googleapis.com/auth/drive.file`.
3. Create an OAuth client of type "Web application". Under "Authorized JavaScript origins", add `https://<your site>`. For development, also add `http://localhost` and `http://localhost:5173`. It needs no redirect URI.
4. Fill in the client ID as `google`. The client secret is not used.
5. Change the publishing status from "Testing" to "In production". While it is in testing, only listed test users can connect.

**Dropbox**, in the [Dropbox App Console](https://www.dropbox.com/developers/apps):

1. Create an app with scoped access and the access type "App folder".
2. On the Permissions tab, turn on `files.metadata.read`, `files.content.read` and `files.content.write`.
3. On the Settings tab, set "Allow public clients" to "Allow".
4. Add the redirect URI `https://<your site>/auth/dropbox/callback`. For development, also add `http://localhost:5173/auth/dropbox/callback`.
5. Fill in the app key as `dropbox`. The app secret is not used.
6. Allow more users on the Settings tab. Once 50 people have connected, apply for production within two weeks, or no one new can connect.

Previews have their own address, so connecting works there only if that address is registered too.

Access is kept in the visitor's browser, so `svelte.config.js` has a content security policy that limits which scripts can run and where the site can connect. A new outside script or service has to be added there, or browsers block it.

## Paint data

All paints live in `src/lib/paint-data.js`, with sources and known exceptions listed at the top of the file.
Most values come from [miniature-paints](https://github.com/Arcturus5404/miniature-paints) (MIT, see
`THIRD_PARTY_NOTICES.md`), and the newer brands from the [WarHub catalog](https://github.com/WarHub/warhub-catalog) (MIT).

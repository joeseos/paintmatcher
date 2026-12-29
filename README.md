# Paint Matcher

Find equivalent paints across miniature paint ranges. Matches are computed using Delta E 2000 (CIEDE2000) perceptual color distance,
between paints of the same type (opaque, wash, contrast, ink...) and finish (metallic, fluorescent).
A switch in the app shows matches across all types.

## Tech

Built with SvelteKit, deployed on Netlify.

## Development

```bash
npm install
npm run dev
```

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

Each provider is offered only when both of its environment variables are set (see `.env.example`). Set them in Netlify, and in a local `.env` for development.

**Google Drive**, in the [Google Cloud console](https://console.cloud.google.com/):

1. Create a project and enable the Google Drive API.
2. Set up the OAuth consent screen for external users, and add the scope `https://www.googleapis.com/auth/drive.file`.
3. Create an OAuth client of type "Web application" with the redirect URI `https://<your site>/auth/google/callback`. For development, also add `http://localhost:5173/auth/google/callback`.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
5. Change the publishing status from "Testing" to "In production". While it is in testing, only listed test users can connect, and they are signed out after 7 days.

**Dropbox**, in the [Dropbox App Console](https://www.dropbox.com/developers/apps):

1. Create an app with scoped access and the access type "App folder".
2. On the Permissions tab, turn on `files.metadata.read`, `files.content.read` and `files.content.write`.
3. Add the redirect URI `https://<your site>/auth/dropbox/callback`. For development, also add `http://localhost:5173/auth/dropbox/callback`.
4. Set `DROPBOX_APP_KEY` and `DROPBOX_APP_SECRET`.
5. Allow more users on the Settings tab. Once 50 people have connected, apply for production within two weeks, or no one new can connect.

Deploy previews have their own address, so connecting works there only if that address is registered too.

## Paint data

All paints live in `src/lib/paint-data.js`, with sources and known exceptions listed at the top of the file.
Most values come from [miniature-paints](https://github.com/Arcturus5404/miniature-paints) (MIT, see
`THIRD_PARTY_NOTICES.md`), and the newer brands from the [WarHub catalog](https://github.com/WarHub/warhub-catalog) (MIT).

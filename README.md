# Paint Matcher

Find equivalent paints across miniature paint ranges. Matches are computed using Delta E 2000 (CIEDE2000) perceptual color distance.

## Tech

Built with SvelteKit, deployed on Netlify.

## Development

```bash
npm install
npm run dev
```

## Paint data

All paints live in `src/lib/paint-data.js`, with sources and known exceptions listed at the top of the file.
Most values come from [miniature-paints](https://github.com/Arcturus5404/miniature-paints) (MIT, see
`THIRD_PARTY_NOTICES.md`).

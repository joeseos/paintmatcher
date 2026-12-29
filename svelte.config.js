import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // The page for every address without a file of its own: a recipe, or one that does not exist.
    adapter: adapter({ fallback: '404.html' })
  }
};

export default config;

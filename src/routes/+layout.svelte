<script>
  import '../app.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import SiteFooter from '$lib/components/SiteFooter.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import { collectionDocument } from '$lib/collection.svelte.js';
  import { photos } from '$lib/photos.svelte.js';
  import { usedPhotos } from '$lib/recipe-data.js';
  import { recipesDocument } from '$lib/recipes.svelte.js';
  import { cloud } from '$lib/sync.svelte.js';

  let { children } = $props();

  onMount(() => {
    const stops = [collectionDocument.start(), recipesDocument.start(), cloud.start()];
    // With nothing saved at all, not even markers for deleted recipes, reading them may have
    // failed. Leave the photos alone then.
    if (Object.keys(recipesDocument.entries).length > 0) {
      photos.cleanUp(usedPhotos(recipesDocument.entries)).catch((e) => {
        console.error('Could not clean up photos:', e);
      });
    }
    return () => {
      for (const stop of stops.reverse()) stop();
    };
  });
</script>

<svelte:head>
  <title>Paint Matcher</title>
  <!-- The site also answers on its netlify.app address. This tells search engines which one to list. -->
  <link rel="canonical" href="https://paintmatcher.app{page.url.pathname}" />
</svelte:head>

<SiteHeader />

<div class="page">
  <div class="content">
    {@render children()}
  </div>
  <SiteFooter />
</div>

<style>
  /* Keeps the footer at the bottom of the window when a page is short. */
  .page {
    min-height: calc(100vh - var(--header-height));
    display: flex;
    flex-direction: column;
  }
  .content {
    flex: 1;
  }
</style>

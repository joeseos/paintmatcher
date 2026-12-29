<script>
  import '../app.css';
  import { onMount } from 'svelte';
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
</svelte:head>

<SiteHeader />

{@render children()}

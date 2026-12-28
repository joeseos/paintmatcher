<script>
  import '../app.css';
  import { onMount } from 'svelte';
  import { collectionDocument } from '$lib/collection.svelte.js';
  import { photos } from '$lib/photos.svelte.js';
  import { usedPhotos } from '$lib/recipe-data.js';
  import { recipes, recipesDocument } from '$lib/recipes.svelte.js';
  import { cloud } from '$lib/sync.svelte.js';

  let { children } = $props();

  onMount(() => {
    const stops = [collectionDocument.start(), recipesDocument.start(), cloud.start()];
    // With no recipes at all, reading them may have failed, so leave the photos alone.
    if (recipes.list.length > 0) {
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

{@render children()}

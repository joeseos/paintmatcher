<script>
  import { onMount } from 'svelte';
  import { isInstalled } from '$lib/app.js';
  import { collectionDocument } from '$lib/collection.svelte.js';
  import { install } from '$lib/install.svelte.js';
  import { recipesDocument } from '$lib/recipes.svelte.js';

  let onIphone = $state(false);

  // On an iPhone or iPad the installed site has a storage of its own, so this does not come along.
  const hasSaved = $derived(
    Object.keys(collectionDocument.entries).length > 0 || Object.keys(recipesDocument.entries).length > 0
  );

  onMount(() => {
    // Safari has no offer. Only Apple's browsers have `standalone`, and Macs have no touch screen.
    onIphone = 'standalone' in navigator && navigator.maxTouchPoints > 0 && !isInstalled();
  });
</script>

{#if install.offered}
  <div>
    <button class="button" onclick={install.ask}>Install Paint Matcher as an app</button>
  </div>
{:else if onIphone}
  <p>
    To install Paint Matcher as an app, open the Share menu and choose <strong>Add to Home Screen</strong>.
    {#if hasSaved}
      The app starts empty. To bring your paints and recipes along, connect cloud storage on this page, both here and in the app.
    {/if}
  </p>
{/if}

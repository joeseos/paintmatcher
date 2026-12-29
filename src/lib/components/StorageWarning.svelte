<script>
  import { HERE, isApp } from '$lib/app.js';
  import { collectionDocument } from '$lib/collection.svelte.js';
  import { recipesDocument } from '$lib/recipes.svelte.js';

  const problem = $derived(collectionDocument.problem ?? recipesDocument.problem);
</script>

{#if problem}
  <p role="alert">
    {#if problem === 'blocked'}
      {isApp ? 'This device is not letting the app save' : 'This browser is not letting the site save'}, so changes will be lost when you close {isApp ? 'it' : 'the page'}. It may be out of space.
    {:else}
      What was saved {HERE} could not be read, so changes are not being saved. Try {isApp ? 'closing and reopening the app' : 'reloading the page'}.
    {/if}
  </p>
{/if}

<style>
  p {
    font-size: 13px;
    color: #facc15;
  }
</style>

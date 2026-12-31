<script>
  import { collectionDocument } from '$lib/collection.svelte.js';
  import { profileDocument } from '$lib/profile.svelte.js';
  import { recipesDocument } from '$lib/recipes.svelte.js';

  const problem = $derived(collectionDocument.problem ?? recipesDocument.problem ?? profileDocument.problem);
</script>

{#if problem}
  <p role="alert">
    {#if problem === 'blocked'}
      This device is not letting Paint Matcher save, so changes will be lost when you close it. It may be out of space.
    {:else}
      What was saved on this device could not be read, so changes are not being saved. Try closing Paint Matcher and opening it again.
    {/if}
  </p>
{/if}

<style>
  p {
    font-size: 13px;
    color: var(--warning);
  }
</style>

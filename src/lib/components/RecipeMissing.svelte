<script>
  import { cloud } from '$lib/sync.svelte.js';
</script>

<div class="empty">
  {#if cloud.status === 'syncing'}
    <p>Looking for this recipe…</p>
  {:else}
    <p>This recipe is not on this device. It may have been deleted, or saved in another browser.</p>
    <p><a href="/recipes">See your recipes</a></p>
  {/if}
</div>

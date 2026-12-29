<script>
  import { cloud } from '$lib/sync.svelte.js';
</script>

<div class="missing">
  {#if cloud.status === 'syncing'}
    <p>Looking for this recipe…</p>
  {:else}
    <p>This recipe is not on this device. It may have been deleted, or saved in another browser.</p>
    <p><a href="/recipes">See your recipes</a></p>
  {/if}
</div>

<style>
  .missing {
    padding: 40px 16px;
    text-align: center;
    font-size: 14px;
    color: var(--fg-muted);
  }
  p + p {
    margin-top: 6px;
  }
  a {
    color: var(--fg);
  }
</style>

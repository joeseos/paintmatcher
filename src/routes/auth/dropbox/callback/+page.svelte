<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { cloud } from '$lib/sync.svelte.js';

  // Dropbox sends the visitor back here with a one-time code.
  onMount(async () => {
    await cloud.finishDropbox(page.url.searchParams);
    goto('/settings#sync', { replaceState: true });
  });
</script>

<svelte:head>
  <title>Connecting Dropbox | Paint Matcher</title>
</svelte:head>

<main>
  <p role="status">Connecting Dropbox…</p>
</main>

<style>
  main {
    padding: 40px 16px;
    text-align: center;
    font-size: 13px;
    color: var(--fg-muted);
  }
</style>

<script>
  import { providers } from '$lib/cloud-access.js';
  import { cloud } from '$lib/sync.svelte.js';

  /** `what` is saved, such as "recipes". @type {{ what: string }} */
  let { what } = $props();
</script>

<p>
  {#if cloud.provider && cloud.status === 'signed-out'}
    Your latest {what} are saved only on this device, until you <a href="/settings#sync">sync with {cloud.providerName} again</a>.
  {:else if cloud.provider && cloud.status === 'error'}
    Your latest {what} are saved only on this device, because syncing with {cloud.providerName} failed. <a href="/settings#sync">Try again</a>
  {:else if cloud.provider}
    Your {what} sync with your {cloud.providerName}. <a href="/settings#sync">See sync status</a>
  {:else if providers.length > 0}
    Your {what} are saved only on this device. <a href="/settings#sync">Connect cloud storage</a> to have them on all your devices.
  {:else}
    Your {what} are saved only on this device.
  {/if}
</p>

<style>
  p {
    font-size: 12px;
    color: var(--fg-muted);
  }
  a {
    color: var(--fg);
  }
</style>

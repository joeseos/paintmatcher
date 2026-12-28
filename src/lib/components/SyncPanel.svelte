<script>
  import { cloud, PROVIDER_NAMES } from '$lib/sync.svelte.js';
  import { collectionDocument } from '$lib/collection.svelte.js';
  import { recipesDocument } from '$lib/recipes.svelte.js';

  /** @type {{ providers: string[], connectResult: string | null }} */
  let { providers, connectResult } = $props();

  let disconnectFailed = $state(false);

  const name = $derived(cloud.provider ? PROVIDER_NAMES[cloud.provider] : '');

  async function disconnect() {
    disconnectFailed = false;
    try {
      await cloud.disconnect();
    } catch (e) {
      console.error('Could not disconnect:', e);
      disconnectFailed = true;
    }
  }
</script>

<section class="sync" aria-label="Where your collection is saved">
  {#if collectionDocument.storageFailed || recipesDocument.storageFailed}
    <p class="problem" role="alert">This browser is not letting the site save anything, so changes will be lost when you close the page.</p>
  {/if}

  {#if cloud.provider}
    <div class="row">
      <p role="status">
        {#if cloud.status === 'syncing'}
          Syncing with {name}…
        {:else if cloud.status === 'signed-out'}
          {name} needs you to sign in again. Everything is still saved in this browser.
        {:else if cloud.status === 'error'}
          Could not sync with {name}. Everything is still saved in this browser.
        {:else if cloud.status === 'synced'}
          Saved to your {name}.
        {:else}
          Connected to {name}.
        {/if}
      </p>
      <div class="actions">
        {#if cloud.status === 'signed-out'}
          <a class="button" href="/auth/{cloud.provider}/connect" data-sveltekit-reload>Sign in again</a>
        {:else if cloud.status === 'error'}
          <button class="button" onclick={cloud.sync}>Try again</button>
        {/if}
        <button class="button quiet" onclick={disconnect}>Disconnect</button>
      </div>
    </div>
    {#if disconnectFailed}
      <p class="problem" role="alert">Could not disconnect. Try again in a moment.</p>
    {/if}
  {:else if providers.length > 0}
    <p>
      Your paints and recipes are saved in this browser. Connect your own cloud storage to have them on all your devices.
    </p>
    <div class="actions">
      {#each providers as provider (provider)}
        <a class="button" href="/auth/{provider}/connect" data-sveltekit-reload>Connect {PROVIDER_NAMES[provider]}</a>
      {/each}
    </div>
    <p class="fine-print">
      They are kept as files in your storage. Paint Matcher cannot see your other files.
    </p>
    {#if connectResult === 'cancelled'}
      <p class="problem" role="alert">Connecting was cancelled. Nothing has changed.</p>
    {:else if connectResult === 'failed'}
      <p class="problem" role="alert">Could not connect. Try again, and allow access to files when asked.</p>
    {/if}
  {:else}
    <p>Your paints and recipes are saved in this browser.</p>
  {/if}
</section>

<style>
  .sync {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-size: 13px;
    color: var(--fg-muted);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .button {
    padding: 8px 14px;
    border: 1px solid var(--ring);
    border-radius: var(--radius-sm);
    background: var(--bg-hover);
    color: var(--fg);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
  }
  .button:hover {
    border-color: var(--fg-muted);
  }
  .button.quiet {
    background: none;
    border-color: var(--border);
    color: var(--fg-muted);
  }

  .fine-print {
    font-size: 12px;
  }

  .problem {
    color: #facc15;
  }
</style>

<script>
  import { onMount } from 'svelte';
  import StorageWarning from '$lib/components/StorageWarning.svelte';
  import { loadGoogle, providers } from '$lib/cloud-access.js';
  import { cloud, PROVIDER_NAMES } from '$lib/sync.svelte.js';

  const name = $derived(cloud.provider ? PROVIDER_NAMES[cloud.provider] : '');

  onMount(() => {
    // Connecting tries again if this fails.
    if (providers.includes('google') && cloud.provider !== 'dropbox') loadGoogle().catch(() => {});
  });
</script>

<section class="sync" aria-label="Where your collection is saved">
  <StorageWarning />

  {#if cloud.provider}
    <div class="row">
      <p role="status">
        {#if cloud.status === 'syncing'}
          Syncing with {name}…
        {:else if cloud.status === 'signed-out' && cloud.provider === 'google'}
          Google Drive gives access for an hour at a time. Everything is saved in this browser until you sync again.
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
          <button class="button" onclick={() => cloud.connect(cloud.provider)}>
            {cloud.provider === 'google' ? 'Sync now' : 'Sign in again'}
          </button>
        {:else if cloud.status === 'error'}
          <button class="button" onclick={cloud.sync}>Try again</button>
        {/if}
        <button class="button quiet" onclick={cloud.disconnect}>Disconnect</button>
      </div>
    </div>
  {:else if providers.length > 0}
    <p>
      Your paints and recipes are saved in this browser. Connect your own cloud storage to have them on all your devices.
    </p>
    <div class="actions">
      {#each providers as provider (provider)}
        <button class="button" onclick={() => cloud.connect(provider)}>Connect {PROVIDER_NAMES[provider]}</button>
      {/each}
    </div>
    <p class="fine-print">
      They are kept as files in your storage. Paint Matcher cannot see your other files.
    </p>
  {:else}
    <p>Your paints and recipes are saved in this browser.</p>
  {/if}
  {#if cloud.connectProblem === 'cancelled'}
    <p class="problem" role="alert">Connecting was cancelled. Nothing has changed.</p>
  {:else if cloud.connectProblem === 'failed'}
    <p class="problem" role="alert">Could not connect. Try again, and allow access to files when asked.</p>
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

<script>
  import { onMount } from 'svelte';
  import StorageWarning from '$lib/components/StorageWarning.svelte';
  import { loadGoogle, providers } from '$lib/cloud-access.js';
  import { cloud, PROVIDER_NAMES } from '$lib/sync.svelte.js';

  onMount(() => {
    // Connecting tries again if this fails.
    if (providers.includes('google')) loadGoogle().catch(() => {});
  });
</script>

<StorageWarning />

{#if cloud.provider}
  <div class="flex flex-wrap items-center justify-between gap-3">
    <p role="status">
      {#if cloud.status === 'syncing'}
        Syncing with {cloud.providerName}…
      {:else if cloud.status === 'signed-out' && cloud.provider === 'google'}
        Google Drive gives access for an hour at a time. Everything is saved on this device until you sync again.
      {:else if cloud.status === 'signed-out'}
        {cloud.providerName} needs you to sign in again. Everything is still saved on this device.
      {:else if cloud.status === 'error'}
        Could not sync with {cloud.providerName}. Everything is still saved on this device.
      {:else if cloud.status === 'synced'}
        Saved to your {cloud.providerName}.
      {:else}
        Connected to {cloud.providerName}.
      {/if}
    </p>
    <div class="flex flex-wrap gap-2">
      {#if cloud.status === 'signed-out'}
        <button class="btn btn-sm" onclick={() => cloud.connect(cloud.provider)}>
          {cloud.provider === 'google' ? 'Sync now' : 'Sign in again'}
        </button>
      {:else if cloud.status === 'error'}
        <button class="btn btn-sm" onclick={cloud.sync}>Try again</button>
      {/if}
      <button class="btn btn-ghost btn-sm" onclick={cloud.disconnect}>Disconnect</button>
    </div>
  </div>
{:else if providers.length > 0}
  <p>
    Your paints and recipes are saved on this device. Connect your own cloud storage to have them on all your devices.
  </p>
  <div class="flex flex-wrap gap-2">
    {#each providers as provider (provider)}
      <button class="btn btn-sm" onclick={() => cloud.connect(provider)}>Connect {PROVIDER_NAMES[provider]}</button>
    {/each}
  </div>
  <p class="text-xs">
    They are kept as files in your storage. Paint Matcher cannot see your other files.
  </p>
{:else}
  <p>Your paints and recipes are saved on this device.</p>
{/if}
{#if cloud.connectProblem === 'cancelled'}
  <p class="text-warning" role="alert">Connecting was cancelled. Nothing has changed.</p>
{:else if cloud.connectProblem === 'failed'}
  <p class="text-warning" role="alert">Could not connect. Try again, and allow access to files when asked.</p>
{/if}

<script>
  import { photos } from '$lib/photos.svelte.js';

  /** @type {{ id: string, alt: string }} */
  let { id, alt } = $props();

  let url = $state('');
  let missing = $state(false);

  // Runs again when photos arrive from the cloud, because this can be one of them.
  $effect(() => {
    photos.version;
    let current = true;
    let created = '';
    photos.get(id).catch((e) => {
      console.error('Could not read a photo:', e);
      return null;
    }).then((blob) => {
      if (!current) return;
      missing = !blob;
      if (blob) url = created = URL.createObjectURL(blob);
    });
    return () => {
      current = false;
      if (created) URL.revokeObjectURL(created);
    };
  });
</script>

{#if missing}
  <span class="missing">This photo is not on this device yet</span>
{:else if url}
  <img src={url} {alt} />
{:else}
  <span class="missing"></span>
{/if}

<style>
  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .missing {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    min-height: 80px;
    padding: 8px;
    background: var(--color-base-200);
    color: var(--color-muted);
    font-size: 11px;
    text-align: center;
  }
</style>

<script>
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import PaintCount from '$lib/components/PaintCount.svelte';
  import SaveButtons from '$lib/components/SaveButtons.svelte';
  import StorageWarning from '$lib/components/StorageWarning.svelte';
  import SyncNote from '$lib/components/SyncNote.svelte';
  import { COLOR_FAMILIES, colorFamily } from '$lib/color-families.js';
  import { collection } from '$lib/collection.svelte.js';
  import { matchLink } from '$lib/paint.js';

  /** @type {'owned' | 'wishlist'} */
  let tab = $state('owned');
  let scanning = $state(false);
  /** @type {import('$lib/color-families.js').ColorFamily | null} */
  let chosenFamily = $state(null);

  onMount(() => {
    // From the shortcut on the icon of the installed site (see manifest.webmanifest).
    if (page.url.searchParams.has('scan')) scanning = true;
  });

  const tabs = $derived([
    { id: /** @type {const} */ ('owned'), label: 'My paints', count: collection.owned.length },
    { id: /** @type {const} */ ('wishlist'), label: 'Wish list', count: collection.wishlist.length }
  ]);

  const listed = $derived(collection[tab]);

  /** The colors on this list, with their paints. Colors without any paint are not offered. */
  const families = $derived(
    COLOR_FAMILIES.map((family) => ({
      ...family,
      paints: listed.filter((paint) => colorFamily(paint) === family.id)
    })).filter(({ paints }) => paints.length > 0)
  );

  /** Nothing is filtered when the other list, or this one after a removal, lacks the color. */
  const family = $derived(families.find(({ id }) => id === chosenFamily));

  const groups = $derived.by(() => {
    /** @type {Map<string, import('$lib/paint-data.js').Paint[]>} */
    const byRange = new Map();
    for (const paint of family?.paints ?? listed) {
      byRange.set(paint.range, [...(byRange.get(paint.range) ?? []), paint]);
    }
    return [...byRange];
  });
</script>

<svelte:head>
  <title>My paints | Paint Matcher</title>
</svelte:head>

<main class="column">
  <div class="title">
    <h1>My collection</h1>
    <button class="button primary scan" onclick={() => (scanning = true)}>
      <Icon name="barcode" />
      Scan barcodes
    </button>
  </div>

  <StorageWarning />
  <SyncNote what="paints" />

  <div class="tabs">
    {#each tabs as { id, label, count } (id)}
      <button class="tab" aria-pressed={tab === id} onclick={() => (tab = id)}>
        {label} <span class="count">{count}</span>
      </button>
    {/each}
  </div>

  {#if families.length > 0}
    <div class="filters" role="group" aria-label="Filter by color">
      <button class="filter" aria-pressed={!family} onclick={() => (chosenFamily = null)}>All</button>
      {#each families as { id, label, hex, paints } (id)}
        <button
          class="filter"
          aria-pressed={family?.id === id}
          onclick={() => (chosenFamily = family?.id === id ? null : id)}
        >
          <span class="dot" style="background-color: #{hex};" aria-hidden="true"></span>
          {label} <span class="count">{paints.length}</span>
        </button>
      {/each}
    </div>
  {/if}

  {#each groups as [range, paints] (range)}
    <section class="group">
      <h2>{range}</h2>
      {#each paints as paint (paint.name)}
        <div class="row">
          <a class="paint" href={matchLink(paint)} title="Find matches for {paint.name}">
            <ColorSwatch hex={paint.hex} />
            <span class="name">{paint.name}</span>
          </a>
          <PaintCount {paint} />
          <SaveButtons {paint} removable />
        </div>
      {/each}
    </section>
  {:else}
    <div class="empty">
      <p>{tab === 'owned' ? 'You have not added any paints yet.' : 'Your wish list is empty.'}</p>
      <p>
        <a href="/">Search for a paint</a> and press
        {tab === 'owned'
          ? 'the plus to add it here, or scan the barcodes on your paints.'
          : 'the heart to add it here.'}
      </p>
    </div>
  {/each}
</main>

{#if scanning}
  <!-- The barcode reader is large, so it is loaded only when someone scans. -->
  {#await import('$lib/components/BarcodeScanner.svelte') then { default: BarcodeScanner }}
    <BarcodeScanner onclose={() => (scanning = false)} />
  {/await}
{/if}

<style>
  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .scan {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .tabs {
    display: flex;
    gap: 4px;
    border-bottom: 1px solid var(--border);
  }

  .tab {
    padding: 10px 14px;
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--fg-muted);
    border-bottom: 3px solid transparent;
    margin-bottom: -1px;
  }
  .tab[aria-pressed='true'] {
    color: var(--fg);
    border-bottom-color: var(--accent);
  }

  .count {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--fg-muted);
  }

  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .filter {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-shrink: 0;
    padding: 6px 12px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
  }
  /* Phones keep the last thing touched in :hover, and it would then look selected too. */
  @media (hover: hover) {
    .filter:hover {
      border-color: var(--ring);
    }
  }
  .filter[aria-pressed='true'] {
    border-color: var(--accent);
    box-shadow: inset 0 0 0 1px var(--accent);
  }

  .dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1px solid var(--ring);
  }

  /* One row that scrolls sideways, up to the edges of the screen. */
  @media (max-width: 640px) {
    .filters {
      flex-wrap: nowrap;
      overflow-x: auto;
      margin: 0 -16px;
      padding: 0 16px;
      scrollbar-width: none;
    }
    .filter {
      padding: 9px 14px;
    }
  }

  .group {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding-bottom: 6px;
    overflow: hidden;
  }

  h2 {
    margin-bottom: 6px;
    padding: 6px 20px 7px;
    background: var(--wood);
    border-bottom: 3px solid var(--wood-edge);
    color: var(--on-wood);
    font-size: 19px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 20px;
  }
  .row:hover {
    background: var(--bg-hover);
  }

  .paint {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--fg);
    text-decoration: none;
  }
  .paint:hover .name {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .name {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  @media (max-width: 640px) {
    h2,
    .row {
      padding-inline: 14px;
    }
    .row {
      gap: 8px;
    }
  }
</style>

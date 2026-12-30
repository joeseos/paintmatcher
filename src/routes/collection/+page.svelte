<script>
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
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

<main>
  <div class="title">
    <h1>My collection</h1>
    <button class="scan" onclick={() => (scanning = true)}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 5v14M7 5v14M11 5v14M14 5v14M18 5v14M21 5v14"></path></svg>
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
  main {
    max-width: 680px;
    margin: 0 auto;
    padding: 24px 16px 40px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  h1 {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .scan {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 14px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 500;
  }
  .scan:hover {
    background: var(--bg-hover);
  }

  .tabs {
    display: flex;
    gap: 4px;
    border-bottom: 1px solid var(--border);
  }

  .tab {
    padding: 10px 14px;
    font-size: 14px;
    font-weight: 500;
    color: var(--fg-muted);
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
  }
  .tab[aria-pressed='true'] {
    color: var(--fg);
    border-bottom-color: var(--fg);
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
    border: 1px solid var(--border);
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
  }
  /* Phones keep the last thing touched in :hover, and it would then look selected too. */
  @media (hover: hover) {
    .filter:hover {
      background: var(--bg-hover);
    }
  }
  .filter[aria-pressed='true'] {
    background: var(--bg-hover);
    border-color: var(--fg);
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
    padding: 12px 0 8px;
  }

  h2 {
    padding: 0 20px 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--fg-muted);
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

  .empty {
    padding: 40px 16px;
    text-align: center;
    font-size: 14px;
    color: var(--fg-muted);
  }
  .empty p + p {
    margin-top: 6px;
  }
  .empty a {
    color: var(--fg);
  }
</style>

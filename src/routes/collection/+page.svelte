<script>
  import { page } from '$app/state';
  import SaveButtons from '$lib/components/SaveButtons.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import SyncPanel from '$lib/components/SyncPanel.svelte';
  import { collection } from '$lib/collection.svelte.js';

  let { data } = $props();

  /** @type {'owned' | 'wishlist'} */
  let tab = $state('owned');
  let scanning = $state(false);

  const tabs = $derived([
    { id: /** @type {const} */ ('owned'), label: 'My paints', count: collection.owned.length },
    { id: /** @type {const} */ ('wishlist'), label: 'Wish list', count: collection.wishlist.length }
  ]);

  const groups = $derived.by(() => {
    /** @type {Map<string, import('$lib/paint-data.js').Paint[]>} */
    const byRange = new Map();
    for (const paint of collection[tab]) {
      byRange.set(paint.range, [...(byRange.get(paint.range) ?? []), paint]);
    }
    return [...byRange];
  });

  /** @param {import('$lib/paint-data.js').Paint} paint */
  const matchLink = (paint) => `/?${new URLSearchParams({ range: paint.range, name: paint.name })}`;
</script>

<svelte:head>
  <title>My paints | Paint Matcher</title>
</svelte:head>

<SiteHeader />

<main>
  <div class="title">
    <h1>My collection</h1>
    <button class="scan" onclick={() => (scanning = true)}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 5v14M7 5v14M11 5v14M14 5v14M18 5v14M21 5v14"></path></svg>
      Scan barcodes
    </button>
  </div>

  <SyncPanel providers={data.providers} connectResult={page.url.searchParams.get('connect')} />

  <div class="tabs">
    {#each tabs as { id, label, count } (id)}
      <button class="tab" aria-pressed={tab === id} onclick={() => (tab = id)}>
        {label} <span class="count">{count}</span>
      </button>
    {/each}
  </div>

  {#each groups as [range, paints] (range)}
    <section class="group">
      <h2>{range}</h2>
      {#each paints as paint (paint.name)}
        <div class="row">
          <a class="paint" href={matchLink(paint)} title="Find matches for {paint.name}">
            <span class="swatch" style="background-color: #{paint.hex};" aria-hidden="true"></span>
            <span class="name">{paint.name}</span>
          </a>
          <SaveButtons {paint} />
        </div>
      {/each}
    </section>
  {:else}
    <div class="empty">
      <p>{tab === 'owned' ? 'You have not added any paints yet.' : 'Your wish list is empty.'}</p>
      <p>
        <a href="/">Search for a paint</a> and press
        {tab === 'owned'
          ? 'the check mark to add it here, or scan the barcodes on your paints.'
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

  .swatch {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    flex-shrink: 0;
    border: 1px solid var(--border);
  }

  .name {
    font-size: 14px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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

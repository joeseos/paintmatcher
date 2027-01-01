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
  <div class="flex items-center justify-between">
    <h1>My collection</h1>
    <button class="btn btn-primary btn-sm" onclick={() => (scanning = true)}>
      <Icon name="barcode" />
      Scan barcodes
    </button>
  </div>

  <StorageWarning />
  <SyncNote what="paints" />

  <div class="tabs tabs-box border border-base-300 bg-base-100">
    {#each tabs as { id, label, count } (id)}
      <button class="tab flex-1 text-[13px] font-medium text-muted aria-pressed:bg-primary aria-pressed:text-primary-content" aria-pressed={tab === id} onclick={() => (tab = id)}>
        {label} <span class="ml-1.5 text-xs tabular-nums opacity-80">{count}</span>
      </button>
    {/each}
  </div>

  {#if families.length > 0}
    <!-- On phones, one row that scrolls sideways, up to the edges of the screen. -->
    <div class="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by color">
      <button class="filter-button" aria-pressed={!family} onclick={() => (chosenFamily = null)}>All</button>
      {#each families as { id, label, hex, paints } (id)}
        <button
          class="filter-button"
          aria-pressed={family?.id === id}
          onclick={() => (chosenFamily = family?.id === id ? null : id)}
        >
          <ColorSwatch {hex} size={12} />
          {label} <span class="text-xs tabular-nums text-muted">{paints.length}</span>
        </button>
      {/each}
    </div>
  {/if}

  {#each groups as [range, paints] (range)}
    <section>
      <h2 class="mb-1.5">{range}</h2>
      <div class="panel overflow-hidden">
        {#each paints as paint (paint.name)}
          <div class="flex items-center gap-1 border-base-300 pr-3 not-last:border-b sm:gap-3">
            <a class="flex min-w-0 flex-1 items-center gap-3 self-stretch hover:underline" href={matchLink(paint)} title="Find matches for {paint.name}">
              <span class="min-h-11 w-11 shrink-0 self-stretch" style="background-color: #{paint.hex};" aria-hidden="true"></span>
              <span class="py-2 text-[13px] leading-tight font-medium wrap-anywhere">{paint.name}</span>
            </a>
            <PaintCount {paint} />
            <SaveButtons {paint} removable />
          </div>
        {/each}
      </div>
    </section>
  {:else}
    <div class="empty">
      <p>{tab === 'owned' ? 'You have not added any paints yet.' : 'Your wish list is empty.'}</p>
      <p>
        <a class="link text-base-content" href="/">Search for a paint</a> and press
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
  @reference '../../app.css';

  .filter-button {
    @apply btn btn-sm shrink-0 border-base-300 bg-base-100 font-medium;
  }
  .filter-button[aria-pressed='true'] {
    @apply border-primary text-primary;
  }
</style>

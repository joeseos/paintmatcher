<script module>
  /** The paint opened last, to return to from another page. @type {import('$lib/paint-data.js').Paint | null} */
  let lastPaint = null;
</script>

<script>
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { BRANDS, brandOf } from '$lib/brands.js';
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Miniature from '$lib/components/Miniature.svelte';
  import PaintResult from '$lib/components/PaintResult.svelte';
  import Switch from '$lib/components/Switch.svelte';
  import { collection } from '$lib/collection.svelte.js';
  import { paintKey } from '$lib/paint.js';
  import { buildLabCache, findMatches } from '$lib/paint-matching.js';
  import { loadPaints, searchPaints } from '$lib/paint-search.js';
  import { recipes } from '$lib/recipes.svelte.js';
  import { settings } from '$lib/settings.svelte.js';

  /** Well-known paints to start with, on the rack that shows before a search. */
  const RACK = [
    { range: 'Warhammer Colour', name: 'Mephiston Red' },
    { range: 'Pro Acryl', name: 'Orange' },
    { range: 'Warhammer Colour', name: 'Averland Sunset' },
    { range: 'Army Painter Fanatic', name: 'Greenskin' },
    { range: 'Warhammer Colour', name: 'Macragge Blue' },
    { range: 'Army Painter Fanatic', name: 'Alien Purple' },
    { range: 'Warhammer Colour', name: 'Cadian Fleshtone' },
    { range: 'Warhammer Colour', name: 'Retributor Armour' }
  ];

  /** @type {import('$lib/paint-data.js').Paint[]} */
  let allPaints = $state.raw([]);
  /** @type {'loading' | 'ready' | 'failed'} */
  let status = $state('loading');
  let query = $state('');
  let isFocused = $state(false);
  /** @type {HTMLInputElement | undefined} */
  let inputRef = $state();

  /** @type {import('$lib/paint-data.js').Paint | null} */
  let selectedPaint = $state.raw(null);

  /** Only match paints of the same type and finish. */
  let sameGroup = $state(true);

  const labCache = $derived(buildLabCache(allPaints));

  /** The brands to look for matches in, which can be fewer than the visitor chose. */
  const skippedBrands = $derived(
    selectedPaint && !settings.sameBrand
      ? [...settings.hiddenBrands, brandOf(selectedPaint.range)]
      : settings.hiddenBrands
  );
  const brandCount = $derived(BRANDS.filter((brand) => !skippedBrands.includes(brand)).length);
  const candidates = $derived(allPaints.filter((paint) => !skippedBrands.includes(brandOf(paint.range))));

  const matches = $derived(selectedPaint ? findMatches(selectedPaint, candidates, labCache, { sameGroup }) : []);
  const equivalentCount = $derived(matches.filter((m) => m.quality !== 'poor').length);

  onMount(load);

  async function load() {
    status = 'loading';
    try {
      allPaints = await loadPaints();
      status = 'ready';
      openLinkedPaint();
    } catch (e) {
      console.error('Failed to load paint data:', e);
      status = 'failed';
    }
  }

  /** Open the paint that a link from the collection or a recipe points to, or else the last one. */
  function openLinkedPaint() {
    const range = page.url.searchParams.get('range');
    const name = page.url.searchParams.get('name');
    if (!range || !name) {
      if (lastPaint) selectPaint(lastPaint);
      return;
    }
    const key = paintKey({ range, name });
    // A saved paint that has left the catalog can still be matched by its saved color.
    const paint =
      allPaints.find((p) => paintKey(p) === key) ?? collection.entries[key] ?? recipes.findPaint(key);
    if (paint) selectPaint(paint);
  }

  /** The bottles are empty until the paints are loaded. */
  const rack = $derived(RACK.map((paint) => ({
    ...paint,
    found: allPaints.find((other) => paintKey(other) === paintKey(paint))
  })));

  const suggestions = $derived(selectedPaint ? [] : searchPaints(allPaints, query));
  const showSuggestions = $derived(isFocused && suggestions.length > 0);

  /** @param {import('$lib/paint-data.js').Paint} paint */
  function selectPaint(paint) {
    query = paint.name;
    selectedPaint = paint;
    lastPaint = paint;
    isFocused = false;
    inputRef?.blur();
  }

  function clearQuery() {
    query = '';
    selectedPaint = null;
    lastPaint = null;
    inputRef?.focus();
  }

  function handleInput() {
    if (query !== selectedPaint?.name) selectedPaint = null;
  }

  /** Moving on to a suggestion with the keyboard keeps the list open. @param {FocusEvent & { currentTarget: HTMLElement }} event */
  function handleFocusOut({ currentTarget, relatedTarget }) {
    if (!(relatedTarget instanceof Node && currentTarget.contains(relatedTarget))) isFocused = false;
  }
</script>

<svelte:head>
  <title>Paint Matcher | Find equivalent miniature paints</title>
</svelte:head>

<main>
  <h1 class="visually-hidden">Paint Matcher</h1>
  <div class="sticky-wrapper">
    <section class="search-section">
      <div class="search-wrapper" onfocusout={handleFocusOut}>
        <div class="search-input-container">
          <Icon name="search" size={20} />
          <input
            bind:this={inputRef}
            bind:value={query}
            onfocus={() => isFocused = true}
            oninput={handleInput}
            type="text"
            placeholder="Search for a paint name..."
            aria-label="Search paint name"
            autocomplete="off"
            spellcheck="false"
          />
          {#if query}
            <button class="clear-btn" onclick={clearQuery} aria-label="Clear search">
              <Icon name="x" size={18} />
            </button>
          {/if}
        </div>

        {#if showSuggestions}
          <div class="suggestions-dropdown">
            {#each suggestions as paint (paintKey(paint))}
              <!-- Without preventDefault, pressing down takes focus from the field and closes the list before the click. -->
              <button class="suggestion-item" onmousedown={(event) => event.preventDefault()} onclick={() => selectPaint(paint)}>
                <ColorSwatch hex={paint.hex} size={20} />
                <span class="suggestion-name">{paint.name}</span>
                <span class="suggestion-range">{paint.range}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    </section>
  </div>

  <section class="results-section">
    {#if selectedPaint}
      <p class="result-count">
        {equivalentCount} equivalent{equivalentCount !== 1 ? 's' : ''} found for <strong>{selectedPaint.name}</strong>
      </p>
      <div class="filters">
        <Switch bind:checked={sameGroup}>Only show paints of the same type and finish</Switch>
        {#if brandCount < BRANDS.length}
          <p>Showing matches from {brandCount} of {BRANDS.length} brands. <a href="/settings">Change</a></p>
        {/if}
      </div>
      <PaintResult paint={selectedPaint} {matches} />
    {:else if status === 'failed'}
      <div class="empty-state" role="alert">
        <p class="empty-primary">The paint list could not be loaded. Check your connection.</p>
        <button class="button" onclick={load}>Try again</button>
      </div>
    {:else if query.trim().length >= 2 && !isFocused && suggestions.length === 0 && status === 'ready'}
      <div class="empty-state">
        <p class="empty-primary">No matching paints found for <strong>"{query}"</strong></p>
        <p class="empty-secondary">Try searching for a paint name like "Blood Red" or "Mephiston"</p>
      </div>
    {:else}
      <div class="intro">
        <div>
          <h2>Find your paint in another brand</h2>
          <p>Search by name, or pick one from the rack.</p>
        </div>
        <Miniature />
      </div>
      <div class="rack">
        {#each rack as { name, range, found } (name)}
          <button onclick={() => selectPaint(found)} disabled={!found} title={range}>
            <ColorSwatch hex={found?.hex ?? null} size={46} />
            <span>{name}</span>
          </button>
        {/each}
      </div>
    {/if}
  </section>
</main>

<style>
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .sticky-wrapper {
    position: sticky;
    top: var(--header-height);
    z-index: 100;
    background: var(--bg);
    border-bottom: 1px solid var(--border);
  }

  .search-section {
    max-width: 680px;
    margin: 0 auto;
    padding: 12px 16px 16px;
    width: 100%;
  }

  .search-wrapper {
    position: relative;
  }

  .search-input-container {
    position: relative;
    display: flex;
    align-items: center;
  }

  .search-input-container > :global(svg) {
    position: absolute;
    left: 16px;
    color: var(--fg-muted);
    pointer-events: none;
  }

  .search-input-container input {
    width: 100%;
    height: 48px;
    padding: 0 48px 0 48px;
    background: var(--bg-card);
    color: var(--fg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-size: 16px;
    font-family: var(--font-sans);
    transition: border-color 0.15s, box-shadow 0.15s;
    outline: none;
    -webkit-appearance: none;
  }

  .search-input-container input:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
  }

  .clear-btn {
    position: absolute;
    right: 14px;
    color: var(--fg-muted);
    padding: 4px;
    border-radius: 6px;
    display: flex;
  }

  .suggestions-dropdown {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    right: 0;
    z-index: 50;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
    overflow: hidden;
  }

  .suggestion-item {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    text-align: left;
    border-bottom: 1px solid var(--border);
  }
  .suggestion-item:last-child { border-bottom: none; }
  .suggestion-item:hover { background-color: var(--bg-hover); }

  .suggestion-name { font-size: 13px; font-weight: 500; }
  .suggestion-range { font-size: 11px; color: var(--fg-muted); margin-left: auto; }

  .results-section {
    max-width: 680px;
    margin: 0 auto;
    padding: 24px 16px 40px;
    width: 100%;
  }

  .result-count {
    font-size: 13px;
    color: var(--fg-muted);
    margin-bottom: 16px;
    padding-left: 4px;
  }

  .filters {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 16px;
    padding-left: 4px;
    font-size: 13px;
    color: var(--fg-muted);
  }
  .filters a {
    color: var(--fg);
  }

  .empty-state { text-align: center; padding: 56px 16px; }
  .empty-state .button { margin-top: 12px; }
  .empty-primary { font-size: 14px; color: var(--fg-muted); }
  .empty-secondary { font-size: 12px; color: var(--fg-muted); margin-top: 6px; }

  /* The miniature stands on top of the rack. */
  .intro {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    padding-right: 16px;
  }
  .intro > div {
    align-self: center;
  }
  .intro h2 {
    max-width: 9em;
    font-size: clamp(34px, 9vw, 52px);
    line-height: 1;
  }
  .intro p {
    margin-top: 10px;
    font-size: 15px;
    color: var(--fg-muted);
  }

  .rack {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    background: color-mix(in srgb, var(--bg) 78%, #000);
    border: solid var(--wood);
    border-width: 8px 8px 0;
    border-radius: 6px 6px 4px 4px;
    overflow: hidden;
  }
  .rack button {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 14px;
  }
  .rack button:disabled {
    cursor: default;
  }
  /* Next to each other, the labels make up the shelf that the bottles stand on. */
  .rack span {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 42px;
    padding: 4px;
    background: var(--wood);
    border-bottom: 4px solid var(--wood-edge);
    color: var(--on-wood);
    font-family: var(--font-display);
    font-size: 16px;
    font-weight: 600;
    line-height: 1.05;
  }
  @media (hover: hover) {
    .rack button:hover:enabled :global(svg) {
      transform: translateY(-4px);
    }
  }
  .rack button :global(svg) {
    transition: transform 0.15s;
  }
  @media (prefers-reduced-motion: reduce) {
    .rack button :global(svg) {
      transition: none;
    }
  }
</style>

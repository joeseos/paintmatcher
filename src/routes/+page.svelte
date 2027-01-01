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
  import PaintResult from '$lib/components/PaintResult.svelte';
  import Switch from '$lib/components/Switch.svelte';
  import { collection } from '$lib/collection.svelte.js';
  import { paintKey } from '$lib/paint.js';
  import { buildLabCache, findMatches } from '$lib/paint-matching.js';
  import { loadPaints, searchPaints } from '$lib/paint-search.js';
  import { recipes } from '$lib/recipes.svelte.js';
  import { settings } from '$lib/settings.svelte.js';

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
  <h1 class="sr-only">Paint Matcher</h1>
  <div class="sticky top-(--header-height) z-50 border-b border-base-300 bg-base-200">
    <div class="relative mx-auto max-w-2xl px-4 py-3" onfocusout={handleFocusOut}>
      <label class="input h-11 w-full gap-3 rounded-xl px-4 not-focus-within:border-base-300 [&>svg]:shrink-0 [&>svg]:text-muted">
        <Icon name="search" size={18} />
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
          <button class="btn btn-ghost btn-circle btn-sm -mr-2 text-muted" onclick={clearQuery} aria-label="Clear search">
            <Icon name="x" size={16} />
          </button>
        {/if}
      </label>

      {#if showSuggestions}
        <div class="panel absolute inset-x-4 top-full -mt-1.5 overflow-hidden rounded-xl shadow-xl">
          {#each suggestions as paint (paintKey(paint))}
            <!-- Without preventDefault, pressing down takes focus from the field and closes the list before the click. -->
            <button
              class="flex cursor-pointer items-center gap-3 border-base-300 px-4 text-left not-last:border-b hover:bg-base-200 focus-visible:bg-base-200"
              onmousedown={(event) => event.preventDefault()}
              onclick={() => selectPaint(paint)}
            >
              <ColorSwatch hex={paint.hex} size={24} />
              <span class="py-2.5 text-[13px] font-medium">{paint.name}</span>
              <span class="ml-auto text-right text-xs text-muted">{paint.range}</span>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <div class="column">
    {#if selectedPaint}
      <div class="flex flex-col gap-2 text-[13px]">
        <p class="text-muted">
          {equivalentCount} equivalent{equivalentCount !== 1 ? 's' : ''} found for <strong class="text-base-content">{selectedPaint.name}</strong>
        </p>
        <Switch bind:checked={sameGroup}>Only show paints of the same type and finish</Switch>
        {#if brandCount < BRANDS.length}
          <p class="text-muted">Showing matches from {brandCount} of {BRANDS.length} brands. <a class="link text-base-content" href="/settings">Change</a></p>
        {/if}
      </div>
      <PaintResult paint={selectedPaint} {matches} />
    {:else if status === 'failed'}
      <div class="empty items-center" role="alert">
        <p>The paint list could not be loaded. Check your connection.</p>
        <button class="btn" onclick={load}>Try again</button>
      </div>
    {:else if query.trim().length >= 2 && !isFocused && suggestions.length === 0 && status === 'ready'}
      <div class="empty">
        <p>No matching paints found for <strong>"{query}"</strong></p>
        <p>Try searching for a paint name like "Blood Red" or "Mephiston"</p>
      </div>
    {:else}
      <p class="empty">Search by paint name to find equivalents across brands</p>
    {/if}
  </div>
</main>

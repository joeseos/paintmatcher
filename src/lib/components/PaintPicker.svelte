<script>
  import { onMount } from 'svelte';
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import { collection } from '$lib/collection.svelte.js';
  import { copyPaint, paintKey } from '$lib/paint.js';
  import { loadPaints, searchPaints } from '$lib/paint-search.js';

  /**
   * @type {{
   *   onpick: (paint: import('$lib/recipe-data.js').Ingredient) => void,
   *   onclose: () => void
   * }}
   */
  let { onpick, onclose } = $props();

  const MAX_RESULTS = 30;

  /** @type {import('$lib/paint-data.js').Paint[]} */
  let allPaints = $state.raw([]);
  /** @type {'loading' | 'ready' | 'failed'} */
  let status = $state('loading');
  let query = $state('');
  /** @type {HTMLInputElement | undefined} */
  let input = $state();

  onMount(async () => {
    input?.focus();
    try {
      allPaints = await loadPaints();
      status = 'ready';
    } catch (e) {
      console.error('Failed to load paint data:', e);
      status = 'failed';
    }
  });

  const typed = $derived(query.trim());

  /** What the visitor owns comes first, and is offered before they type anything. */
  const results = $derived.by(() => {
    if (!typed) return collection.owned;
    const owned = searchPaints(collection.owned, typed, MAX_RESULTS);
    const others = searchPaints(
      allPaints.filter((paint) => collection.listOf(paint) !== 'owned'),
      typed,
      MAX_RESULTS - owned.length
    );
    return [...owned, ...others];
  });

  /** @param {KeyboardEvent} event */
  function onkeydown(event) {
    if (event.key === 'Escape') onclose();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="picker" {onkeydown}>
  <div class="search">
    <input
      bind:this={input}
      bind:value={query}
      type="text"
      placeholder="Search for a paint name..."
      aria-label="Search for a paint to add"
      autocomplete="off"
      spellcheck="false"
    />
    <button class="cancel" onclick={onclose}>Cancel</button>
  </div>

  <div class="results">
    {#if !typed && results.length > 0}
      <p class="hint">My paints</p>
    {/if}
    {#each results as paint (paintKey(paint))}
      <button class="result" onclick={() => onpick({ ...copyPaint(paint), parts: 1 })}>
        <ColorSwatch hex={paint.hex} size={18} />
        <span class="name">{paint.name}</span>
        <span class="range-name">
          {paint.range}{#if typed && collection.listOf(paint) === 'owned'}, owned{/if}
        </span>
      </button>
    {/each}
    {#if typed && status === 'loading'}
      <p class="hint" role="status">Loading the paint list…</p>
    {:else if typed}
      <button class="result" onclick={() => onpick({ range: '', name: typed, hex: null, parts: 1 })}>
        <ColorSwatch hex={null} size={18} />
        <span class="name">Add “{typed}” as written</span>
        <span class="range-name">Primer, medium, other</span>
      </button>
    {/if}
    {#if status === 'failed'}
      <p class="hint" role="alert">The paint list could not be loaded. You can still add a paint as written.</p>
    {/if}
  </div>
</div>

<style>
  .picker {
    border: 1px solid var(--color-base-300);
    border-radius: var(--radius-field);
    background: var(--color-base-100);
    overflow: hidden;
  }

  .search {
    display: flex;
    align-items: center;
  }

  input {
    flex: 1;
    min-width: 0;
    height: 44px;
    padding: 0 14px;
    background: none;
    border: none;
    color: var(--color-base-content);
    font: inherit;
    font-size: 16px;
    outline: none;
  }

  .cancel {
    padding: 12px 14px;
    color: var(--color-muted);
    font-size: 13px;
  }
  .cancel:hover {
    color: var(--color-base-content);
  }

  .results {
    max-height: 264px;
    overflow-y: auto;
  }

  .result {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 14px;
    border-top: 1px solid var(--color-base-300);
    text-align: left;
    font-size: 13px;
  }
  .result:hover,
  .result:focus-visible {
    background: var(--color-base-200);
  }

  .name {
    font-weight: 500;
    overflow-wrap: anywhere;
  }

  .range-name {
    margin-left: auto;
    color: var(--color-muted);
    font-size: 11px;
    text-align: right;
  }

  .hint {
    padding: 8px 14px;
    border-top: 1px solid var(--color-base-300);
    color: var(--color-muted);
    font-size: 12px;
  }
</style>

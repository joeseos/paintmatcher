<script>
  import { collection } from '$lib/collection.svelte.js';
  import { MAX_AMOUNT } from '$lib/paint.js';

  /**
   * How many bottles of an owned paint the visitor has. A single one only shows the plus.
   * @type {{ paint: import('$lib/paint-data.js').Paint }}
   */
  let { paint } = $props();

  /** @type {HTMLButtonElement | undefined} */
  let plus = $state();

  const count = $derived(collection.countOf(paint));

  function removeOne() {
    // The minus is about to go away, and the keyboard focus with it.
    if (count === 2) plus?.focus();
    collection.set(paint, 'owned', count - 1);
  }
</script>

{#if count > 0}
  <div class="paint-count" role="group" aria-label="Bottles of {paint.name}">
    {#if count > 1}
      <button onclick={removeOne} aria-label="One less {paint.name}" title="One less">−</button>
      <span aria-live="polite">× {count}</span>
    {/if}
    <button
      bind:this={plus}
      onclick={() => collection.set(paint, 'owned', count + 1)}
      disabled={count >= MAX_AMOUNT}
      aria-label="One more {paint.name}"
      title="One more"
    >+</button>
  </div>
{/if}

<style>
  .paint-count {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
  }

  span {
    min-width: 26px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  button {
    width: 34px;
    height: 34px;
    border-radius: var(--radius-sm);
    font-size: 18px;
    line-height: 1;
    color: var(--fg-muted);
  }
  @media (hover: hover) {
    button:hover:enabled {
      background: var(--bg-hover);
      color: var(--fg);
    }
  }
  button:disabled {
    opacity: 0.35;
    cursor: default;
  }
</style>

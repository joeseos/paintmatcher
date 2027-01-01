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
  <div class="flex shrink-0 items-center text-sm font-medium whitespace-nowrap" role="group" aria-label="Bottles of {paint.name}">
    {#if count > 1}
      <button class="btn btn-ghost btn-square btn-sm text-lg" onclick={removeOne} aria-label="One less {paint.name}" title="One less">−</button>
      <span class="min-w-6 text-center tabular-nums" aria-live="polite">× {count}</span>
    {/if}
    <button
      class="btn btn-ghost btn-square btn-sm text-lg"
      bind:this={plus}
      onclick={() => collection.set(paint, 'owned', count + 1)}
      disabled={count >= MAX_AMOUNT}
      aria-label="One more {paint.name}"
      title="One more"
    >+</button>
  </div>
{/if}

<script>
  import { collection } from '$lib/collection.svelte.js';

  /**
   * With `removable`, for a page that shows the list itself, the button of the list that
   * the paint is on becomes an X.
   * @type {{ paint: import('$lib/paint-data.js').Paint, removable?: boolean }}
   */
  let { paint, removable = false } = $props();

  const list = $derived(collection.listOf(paint));
</script>

{#snippet plusOrCheck()}
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={list === 'owned' ? 'M20 6 9 17l-5-5' : 'M12 5v14M5 12h14'}></path></svg>
{/snippet}

{#snippet heart()}
  <svg width="16" height="16" viewBox="0 0 24 24" fill={list === 'wishlist' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
{/snippet}

{#snippet saveButton(/** @type {'owned' | 'wishlist'} */ name, /** @type {string} */ listLabel, /** @type {string} */ stateLabel, /** @type {import('svelte').Snippet} */ icon)}
  {#if removable && list === name}
    <button
      aria-label="Remove {paint.name} from {listLabel}"
      title="Remove from {listLabel}"
      onclick={() => collection.set(paint, null)}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
    </button>
  {:else}
    <!-- Pressing the list a paint is already on takes it off. -->
    <button
      class:active={list === name}
      aria-pressed={list === name}
      aria-label="{paint.name}: {stateLabel}"
      title="{list === name ? 'Remove from' : 'Add to'} {listLabel}"
      onclick={() => collection.set(paint, list === name ? null : name)}
    >
      {@render icon()}
    </button>
  {/if}
{/snippet}

<div class="save-buttons">
  {@render saveButton('owned', 'my paints', 'in my paints', plusOrCheck)}
  {@render saveButton('wishlist', 'wish list', 'on my wish list', heart)}
</div>

<style>
  .save-buttons {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
  }

  button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: var(--radius-sm);
    border: 1px solid currentColor;
    border-color: color-mix(in srgb, currentColor 25%, transparent);
    opacity: 0.65;
    transition: opacity 0.15s, background-color 0.15s;
  }
  button:hover,
  button:focus-visible {
    opacity: 1;
  }
  button.active {
    opacity: 1;
    background: color-mix(in srgb, currentColor 18%, transparent);
    border-color: currentColor;
  }
</style>

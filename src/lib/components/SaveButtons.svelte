<script>
  import { collection } from '$lib/collection.svelte.js';

  /** @type {{ paint: import('$lib/paint-data.js').Paint }} */
  let { paint } = $props();

  const list = $derived(collection.listOf(paint));

  /** Pressing the list a paint is already on takes it off. @param {'owned' | 'wishlist'} name */
  function toggle(name) {
    const { range, name: paintName, hex } = paint;
    collection.set({ range, name: paintName, hex }, list === name ? null : name);
  }
</script>

<div class="save-buttons">
  <button
    class:active={list === 'owned'}
    aria-pressed={list === 'owned'}
    aria-label="{paint.name}: in my paints"
    title={list === 'owned' ? 'Remove from my paints' : 'Add to my paints'}
    onclick={() => toggle('owned')}
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
  </button>
  <button
    class:active={list === 'wishlist'}
    aria-pressed={list === 'wishlist'}
    aria-label="{paint.name}: on my wish list"
    title={list === 'wishlist' ? 'Remove from wish list' : 'Add to wish list'}
    onclick={() => toggle('wishlist')}
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill={list === 'wishlist' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
  </button>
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

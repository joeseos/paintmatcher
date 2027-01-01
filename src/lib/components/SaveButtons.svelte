<script>
  import { collection } from '$lib/collection.svelte.js';
  import Icon from '$lib/components/Icon.svelte';

  /**
   * With `removable`, for a page that shows the list itself, the button of the list that
   * the paint is on becomes an X.
   * @type {{ paint: import('$lib/paint-data.js').Paint, removable?: boolean }}
   */
  let { paint, removable = false } = $props();

  const list = $derived(collection.listOf(paint));
</script>

{#snippet plusOrCheck()}
  <Icon name={list === 'owned' ? 'check' : 'plus'} strokeWidth={2.5} />
{/snippet}

{#snippet heart()}
  <Icon name="heart" filled={list === 'wishlist'} />
{/snippet}

{#snippet saveButton(/** @type {'owned' | 'wishlist'} */ name, /** @type {string} */ listLabel, /** @type {string} */ stateLabel, /** @type {import('svelte').Snippet} */ icon)}
  {#if removable && list === name}
    <button
      aria-label="Remove {paint.name} from {listLabel}"
      title="Remove from {listLabel}"
      onclick={() => collection.set(paint, null)}
    >
      <Icon name="x" />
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

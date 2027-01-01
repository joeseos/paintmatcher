<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import MoveButtons from '$lib/components/MoveButtons.svelte';
  import PaintPicker from '$lib/components/PaintPicker.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import { MAX_AMOUNT } from '$lib/paint.js';
  import { colorHex } from '$lib/recipe-data.js';

  /**
   * `index` is the place of this color among the `count` colors of its step.
   * @type {{
   *   color: import('$lib/recipe-data.js').Color,
   *   index: number,
   *   count: number,
   *   onmove: (change: number) => void,
   *   onremove: () => void
   * }}
   */
  let { color = $bindable(), index, count, onmove, onremove } = $props();

  let mixing = $state(false);

  const isMix = $derived(color.paints.length > 1);

  /** @param {import('$lib/recipe-data.js').Ingredient} paint */
  function addToMix(paint) {
    color.paints.push(paint);
    mixing = false;
  }

  /** @param {number} paintIndex */
  function removePaint(paintIndex) {
    if (color.paints.length === 1) onremove();
    else color.paints.splice(paintIndex, 1);
  }
</script>

<div class="color">
  <label class="title">
    {#if count > 1}<span class="number">{index + 1}</span>{/if}
    <input class="input" type="text" bind:value={color.title} placeholder="Base coat, layer, glaze…" aria-label="What you did with this paint or mix" maxlength="200" />
  </label>

  {#if isMix}
    <div class="mix-header">
      <ColorSwatch hex={colorHex(color)} />
      <span>Mix <span class="muted">(estimated color)</span></span>
    </div>
  {/if}

  {#each color.paints as paint, paintIndex}
    <div class="paint" class:in-mix={isMix}>
      <ColorSwatch hex={paint.hex} size={isMix ? 20 : 28} />
      <span class="info">
        <span class="name">{paint.name}</span>
        {#if paint.range}<span class="muted range-name">{paint.range}</span>{/if}
      </span>
      {#if isMix}
        <span class="parts" role="group" aria-label="Parts of {paint.name}">
          <button onclick={() => paint.parts--} disabled={paint.parts <= 1} aria-label="Fewer parts">−</button>
          <span aria-live="polite">{paint.parts} <span class="muted">{paint.parts === 1 ? 'part' : 'parts'}</span></span>
          <button onclick={() => paint.parts++} disabled={paint.parts >= MAX_AMOUNT} aria-label="More parts">+</button>
        </span>
      {/if}
      <button class="btn btn-ghost btn-square btn-sm" onclick={() => removePaint(paintIndex)} aria-label="Remove {paint.name}" title="Remove">
        <Icon name="x" size={14} />
      </button>
    </div>
  {/each}

  {#if mixing}
    <PaintPicker onpick={addToMix} onclose={() => (mixing = false)} />
  {:else}
    <div class="actions">
      <button class="mix" onclick={() => (mixing = true)}>
        {isMix ? '+ Add to the mix' : '+ Mix with another paint'}
      </button>
      {#if count > 1}<MoveButtons {index} {count} label="paint {index + 1}" {onmove} />{/if}
    </div>
  {/if}
</div>

<style>
  .color {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid var(--color-base-300);
    border-radius: var(--radius-field);
    font-size: 14px;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .number {
    color: var(--color-muted);
    font-family: var(--font-mono);
    font-weight: 500;
  }
  input {
    flex: 1;
    min-width: 0;
    padding: 6px 10px;
    border-radius: 6px;
  }

  .mix-header,
  .paint {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 500;
  }

  .in-mix {
    padding-left: 4px;
  }

  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    line-height: 1.35;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .muted {
    color: var(--color-muted);
    font-weight: 400;
  }
  .range-name {
    font-size: 12px;
  }

  .parts {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    white-space: nowrap;
  }
  .parts button {
    width: 32px;
    height: 32px;
    border: 1px solid var(--color-base-300);
    border-radius: 6px;
    font-size: 16px;
  }
  .parts button:hover:enabled {
    background: var(--color-base-200);
  }
  .parts button:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .actions {
    display: flex;
    align-items: center;
  }
  .mix {
    margin-right: auto;
    padding: 4px 0;
    color: var(--color-muted);
    font-size: 13px;
  }
  .mix:hover {
    color: var(--color-base-content);
  }
</style>

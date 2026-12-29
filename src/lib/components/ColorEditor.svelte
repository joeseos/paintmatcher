<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import MoveButtons from '$lib/components/MoveButtons.svelte';
  import PaintPicker from '$lib/components/PaintPicker.svelte';
  import XIcon from '$lib/components/XIcon.svelte';
  import { colorHex, MAX_PARTS } from '$lib/recipe-data.js';

  /**
   * `index` is the place of this color among the `count` colors of its step.
   * @type {{
   *   color: import('$lib/recipe-data.js').Color,
   *   stepNumber: number,
   *   index: number,
   *   count: number,
   *   onmove: (change: number) => void,
   *   onremove: () => void
   * }}
   */
  let { color = $bindable(), stepNumber, index, count, onmove, onremove } = $props();

  let mixing = $state(false);

  const isMix = $derived(color.paints.length > 1);
  const number = $derived(`${stepNumber}.${index + 1}`);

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

  /** @param {number} paintIndex @param {number} change */
  function changeParts(paintIndex, change) {
    const paint = color.paints[paintIndex];
    paint.parts = Math.min(MAX_PARTS, Math.max(1, paint.parts + change));
  }
</script>

<div class="color">
  <label class="title">
    {#if count > 1}<span class="number">{number}</span>{/if}
    <input type="text" bind:value={color.title} placeholder="Base coat, layer, glaze…" aria-label="What you did with this paint or mix" maxlength="200" />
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
        {#if paint.range}<span class="muted range">{paint.range}</span>{/if}
      </span>
      {#if isMix}
        <span class="parts" role="group" aria-label="Parts of {paint.name}">
          <button onclick={() => changeParts(paintIndex, -1)} disabled={paint.parts <= 1} aria-label="Fewer parts">−</button>
          <span aria-live="polite">{paint.parts} <span class="muted">{paint.parts === 1 ? 'part' : 'parts'}</span></span>
          <button onclick={() => changeParts(paintIndex, 1)} disabled={paint.parts >= MAX_PARTS} aria-label="More parts">+</button>
        </span>
      {/if}
      <button class="remove" onclick={() => removePaint(paintIndex)} aria-label="Remove {paint.name}" title="Remove">
        <XIcon size={14} />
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
      {#if count > 1}<MoveButtons {index} {count} label={number} {onmove} />{/if}
    </div>
  {/if}
</div>

<style>
  .color {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    font-size: 14px;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .number {
    color: var(--fg-muted);
    font-family: var(--font-mono);
    font-weight: 500;
  }
  input {
    flex: 1;
    min-width: 0;
    padding: 6px 10px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 6px;
    color: var(--fg);
    font: inherit;
    /* Phones zoom in on a smaller field. */
    font-size: 16px;
  }
  input:focus {
    outline: none;
    border-color: var(--fg-muted);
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
    color: var(--fg-muted);
    font-weight: 400;
  }
  .range {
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
    border: 1px solid var(--border);
    border-radius: 6px;
    font-size: 16px;
  }
  .parts button:hover:enabled {
    background: var(--bg-hover);
  }
  .parts button:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .remove {
    display: flex;
    padding: 9px;
    border-radius: 6px;
    color: var(--fg-muted);
  }
  .remove:hover {
    background: var(--bg-hover);
    color: var(--fg);
  }

  .actions {
    display: flex;
    align-items: center;
  }
  .mix {
    margin-right: auto;
    padding: 4px 0;
    color: var(--fg-muted);
    font-size: 13px;
  }
  .mix:hover {
    color: var(--fg);
  }
</style>

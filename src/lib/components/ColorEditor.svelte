<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import PaintPicker from '$lib/components/PaintPicker.svelte';
  import { colorHex, MAX_PARTS } from '$lib/recipe-data.js';

  /** @type {{ color: import('$lib/recipe-data.js').Color, onremove: () => void }} */
  let { color = $bindable(), onremove } = $props();

  let mixing = $state(false);

  const isMix = $derived(color.paints.length > 1);

  /** @param {{ range: string, name: string, hex: string | null }} paint */
  function addToMix({ range, name, hex }) {
    color.paints.push({ range, name, hex, parts: 1 });
    mixing = false;
  }

  /** @param {number} index */
  function removePaint(index) {
    if (color.paints.length === 1) onremove();
    else color.paints.splice(index, 1);
  }

  /** @param {number} index @param {number} change */
  function changeParts(index, change) {
    const paint = color.paints[index];
    paint.parts = Math.min(MAX_PARTS, Math.max(1, paint.parts + change));
  }
</script>

<div class="color">
  {#if isMix}
    <div class="mix-header">
      <ColorSwatch hex={colorHex(color)} />
      <span>Mix <span class="muted">(estimated color)</span></span>
    </div>
  {/if}

  {#each color.paints as paint, index}
    <div class="paint" class:in-mix={isMix}>
      <ColorSwatch hex={paint.hex} size={isMix ? 20 : 28} />
      <span class="info">
        <span class="name">{paint.name}</span>
        {#if paint.range}<span class="muted range">{paint.range}</span>{/if}
      </span>
      {#if isMix}
        <span class="parts" role="group" aria-label="Parts of {paint.name}">
          <button onclick={() => changeParts(index, -1)} disabled={paint.parts <= 1} aria-label="Fewer parts">−</button>
          <span aria-live="polite">{paint.parts} <span class="muted">{paint.parts === 1 ? 'part' : 'parts'}</span></span>
          <button onclick={() => changeParts(index, 1)} disabled={paint.parts >= MAX_PARTS} aria-label="More parts">+</button>
        </span>
      {/if}
      <button class="remove" onclick={() => removePaint(index)} aria-label="Remove {paint.name}" title="Remove">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
      </button>
    </div>
  {/each}

  {#if mixing}
    <PaintPicker onpick={addToMix} onclose={() => (mixing = false)} />
  {:else}
    <button class="mix" onclick={() => (mixing = true)}>
      {isMix ? '+ Add to the mix' : '+ Mix with another paint'}
    </button>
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

  .mix {
    align-self: flex-start;
    padding: 4px 0;
    color: var(--fg-muted);
    font-size: 13px;
  }
  .mix:hover {
    color: var(--fg);
  }
</style>

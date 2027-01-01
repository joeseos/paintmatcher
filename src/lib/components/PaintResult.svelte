<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import SaveButtons from '$lib/components/SaveButtons.svelte';
  import { MAX_MATCH_DELTA_E, getContrastColor, kindLabel } from '$lib/color-utils.js';
  import { paintKey } from '$lib/paint.js';

  /**
   * @type {{
   *   paint: import('$lib/paint-data.js').Paint,
   *   matches: import('$lib/color-utils.js').PaintMatch[]
   * }}
   */
  let { paint, matches } = $props();

  let copiedHex = $state(false);

  async function copyHex() {
    try {
      await navigator.clipboard.writeText(`#${paint.hex}`);
      copiedHex = true;
      setTimeout(() => copiedHex = false, 2000);
    } catch {
      // The browser refused. The button still shows the hex.
    }
  }

  const textColor = $derived(getContrastColor(paint.hex));
</script>

<div class="result-card">
  <div
    class="color-header"
    style="background-color: #{paint.hex}; color: {textColor};"
  >
    <div class="header-info">
      <span class="header-name"><mark>{paint.name}</mark></span>
      <span class="header-range">{paint.range} · {kindLabel(paint)}</span>
    </div>
    <div class="header-actions">
      <button class="copy-btn" onclick={copyHex} style="color: {textColor};" aria-label="Copy hex code #{paint.hex}">
        {#if copiedHex}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
          <span>Copied</span>
        {:else}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path></svg>
          <span>#{paint.hex}</span>
        {/if}
      </button>
      <SaveButtons {paint} />
    </div>
  </div>

  {#snippet section(/** @type {import('$lib/color-utils.js').MatchQuality} */ quality, /** @type {string} */ label)}
    {@const items = matches.filter((match) => match.quality === quality)}
    {#if items.length > 0}
      <div class="match-section">
        <div class="section-header">
          <span class="section-label {quality}-label">{label}</span>
          <span class="section-count">{items.length}</span>
        </div>
        {#each items as m (paintKey(m.paint))}
          <div class="equiv-row">
            <ColorSwatch hex={m.paint.hex} />
            <div class="equiv-info">
              <span class="equiv-name">{m.paint.name}</span>
              <span class="equiv-range">{m.paint.range} · {kindLabel(m.paint)}</span>
            </div>
            <div class="equiv-meta">
              <span class="equiv-hex">#{m.paint.hex}</span>
              <span class="delta-badge {quality}-badge" title="ΔE {m.deltaE.toFixed(1)}">
                {#if quality === 'poor'}
                  ΔE {Math.round(m.deltaE)}
                {:else}
                  {Math.round(100 - (m.deltaE / MAX_MATCH_DELTA_E) * 100)}%
                {/if}
              </span>
            </div>
            <SaveButtons paint={m.paint} />
          </div>
        {/each}
      </div>
    {/if}
  {/snippet}

  {@render section('match', 'Match')}
  {@render section('near', 'Near match')}
  {@render section('poor', 'Closest available, visibly different')}

  {#if matches.length === 0}
    <p class="no-matches">No similar paints found</p>
  {/if}
</div>

<style>
  .result-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
  }

  .color-header {
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .header-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .header-name {
    font-size: 16px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .header-name mark {
    background: rgba(255, 255, 255, 0.2);
    color: inherit;
    font-weight: 700;
    border-radius: 3px;
    padding: 0 2px;
  }

  .header-range {
    font-size: 12px;
    opacity: 0.75;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .copy-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 500;
    font-family: var(--font-mono);
    opacity: 0.7;
    transition: opacity 0.15s;
    padding: 4px 8px;
    border-radius: 6px;
    flex-shrink: 0;
  }
  .copy-btn:hover {
    opacity: 1;
  }

  .match-section {
    border-top: 1px solid var(--border);
  }

  .section-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px 6px;
  }

  .section-label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .match-label {
    color: var(--good);
  }

  .near-label {
    color: var(--warning);
  }

  .poor-label {
    color: var(--fg-muted);
  }

  .section-count {
    font-size: 11px;
    color: var(--fg-subtle);
  }

  .equiv-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 20px;
    transition: background-color 0.12s;
  }
  .equiv-row:hover {
    background-color: var(--bg-hover);
  }

  .equiv-info {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1;
  }

  .equiv-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--fg);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .equiv-range {
    font-size: 12px;
    color: var(--fg-muted);
  }

  .equiv-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    flex-shrink: 0;
  }

  .equiv-hex {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--fg-subtle);
  }

  .delta-badge {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 500;
    padding: 1px 6px;
    border-radius: 4px;
  }

  .match-badge {
    color: var(--good);
    background: color-mix(in srgb, var(--good) 10%, transparent);
  }

  .near-badge {
    color: var(--warning);
    background: color-mix(in srgb, var(--warning) 10%, transparent);
  }

  .poor-badge {
    color: var(--fg-muted);
    background: var(--bg-hover);
  }

  .no-matches {
    padding: 24px 20px;
    text-align: center;
    color: var(--fg-muted);
    font-size: 13px;
  }
</style>

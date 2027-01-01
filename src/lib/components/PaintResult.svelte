<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import SaveButtons from '$lib/components/SaveButtons.svelte';
  import { getContrastColor } from '$lib/color-utils.js';
  import { kindLabel, paintKey } from '$lib/paint.js';
  import { MAX_MATCH_DELTA_E } from '$lib/paint-matching.js';

  /**
   * @type {{
   *   paint: import('$lib/paint-data.js').Paint,
   *   matches: import('$lib/paint-matching.js').PaintMatch[]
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
      <span class="header-name">{paint.name}</span>
      <span class="header-range">{paint.range} · {kindLabel(paint)}</span>
    </div>
    <div class="header-actions">
      <button class="copy-btn" onclick={copyHex} style="color: {textColor};" aria-label="Copy hex code #{paint.hex}">
        {#if copiedHex}
          <Icon name="check" size={14} strokeWidth={2.5} />
          <span>Copied</span>
        {:else}
          <Icon name="copy" size={14} />
          <span>#{paint.hex}</span>
        {/if}
      </button>
      <SaveButtons {paint} />
    </div>
  </div>
  <svg class="brush-edge" viewBox="0 0 400 20" preserveAspectRatio="none" fill="#{paint.hex}" aria-hidden="true">
    <path d="M0 0h400v7c-22 3-40 1-62 3s-34 6-58 5-30-5-54-4-38 7-66 7-36-6-60-6-32 4-52 3S16 9 0 11ZM24 15c30 3 62 1 92 3-32 2-66 1-92-3ZM268 18c36 0 70-4 104-5-30 5-68 8-104 5Z" />
  </svg>

  {#snippet section(/** @type {import('$lib/paint-matching.js').MatchQuality} */ quality, /** @type {string} */ label)}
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
    padding: 20px 20px 12px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }

  .header-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .header-name {
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 600;
    line-height: 1.05;
    overflow-wrap: anywhere;
  }

  .header-range {
    font-size: 13px;
    opacity: 0.85;
  }

  .header-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .brush-edge {
    display: block;
    width: 100%;
    height: 18px;
  }

  .copy-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
    font-family: var(--font-mono);
    opacity: 0.85;
    transition: opacity 0.15s;
    padding: 6px 8px;
    margin-left: -8px;
    border-radius: 6px;
    flex-shrink: 0;
  }
  .copy-btn:hover {
    opacity: 1;
  }

  .match-section + .match-section {
    border-top: 1px solid var(--border);
  }

  .section-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 20px 4px;
  }

  .section-label {
    font-family: var(--font-display);
    font-size: 19px;
    font-weight: 600;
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
    font-size: 13px;
    color: var(--fg-muted);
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
    color: var(--fg-muted);
  }

  .delta-badge {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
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

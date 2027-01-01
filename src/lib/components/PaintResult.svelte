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

  const BADGES = { match: 'badge-success', near: 'badge-warning', poor: 'badge-ghost' };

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

<div class="panel overflow-hidden">
  <div class="px-4 py-3" style="background-color: #{paint.hex}; color: {textColor}; --active: currentColor;">
    <h2 class="text-lg leading-tight font-bold tracking-tight wrap-anywhere">{paint.name}</h2>
    <p class="text-xs">{paint.range} · {kindLabel(paint)}</p>
    <div class="mt-3 flex items-center justify-between">
      <button class="flex cursor-pointer items-center gap-2 py-2 font-mono text-xs" onclick={copyHex} aria-label="Copy hex code #{paint.hex}">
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

  {#snippet section(/** @type {import('$lib/paint-matching.js').MatchQuality} */ quality, /** @type {string} */ label)}
    {@const items = matches.filter((match) => match.quality === quality)}
    {#if items.length > 0}
      <h3 class="flex items-baseline gap-2 border-y border-base-300 bg-base-200 px-4 py-1.5 text-xs font-semibold">
        {label} <span class="font-normal text-muted">{items.length}</span>
      </h3>
      <ul>
        {#each items as m (paintKey(m.paint))}
          <!-- The colors touch each other, so that they are easy to compare. -->
          <li class="flex items-center gap-3 pr-3 not-last:[&>div]:border-b">
            <span class="w-11 shrink-0 self-stretch" style="background-color: #{m.paint.hex};" aria-hidden="true"></span>
            <div class="flex min-w-0 flex-1 items-center gap-3 border-base-300 py-2">
              <div class="min-w-0 flex-1">
                <p class="line-clamp-2 text-[13px] leading-snug font-medium">{m.paint.name}</p>
                <p class="text-[11px] text-muted">{m.paint.range} · {kindLabel(m.paint)}</p>
              </div>
              <div class="flex flex-col items-end gap-0.5">
                <span class="badge badge-soft badge-sm font-semibold tabular-nums {BADGES[quality]}" title="ΔE {m.deltaE.toFixed(1)}">
                  {#if quality === 'poor'}
                    ΔE {Math.round(m.deltaE)}
                  {:else}
                    {Math.round(100 - (m.deltaE / MAX_MATCH_DELTA_E) * 100)}%
                  {/if}
                </span>
                <span class="font-mono text-[10px] text-muted">#{m.paint.hex}</span>
              </div>
              <SaveButtons paint={m.paint} />
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  {/snippet}

  {@render section('match', 'Match')}
  {@render section('near', 'Near match')}
  {@render section('poor', 'Closest available, visibly different')}

  {#if matches.length === 0}
    <p class="px-5 py-6 text-center text-sm text-muted">No similar paints found</p>
  {/if}
</div>

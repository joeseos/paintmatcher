<script>
  /**
   * A paint as a bottle of it, or a mix of paints as a puddle on the palette. A null hex is a
   * color we do not know, and gives an empty bottle.
   * @type {{ hex: string | null, size?: number, mix?: boolean }}
   */
  let { hex, size = 28, mix = false } = $props();

  const fill = $derived(hex === null ? 'none' : `#${hex}`);
</script>

{#if mix}
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <path class="outline" {fill} d="M14 2c5 0 6 3 9 5s4.5 5 3.5 9-5 4-7 7-5 4.5-9 3-3-5-6-7.5S.5 12 3 8s6-6 11-6Z" />
  </svg>
{:else}
  <!-- The paint is one flat color, without shading, so that it can be compared. -->
  <svg width={size} height={size * 1.4} viewBox="0 0 30 42" aria-hidden="true">
    <path class="cap" d="M13 1h4l1.5 7H22v6H8V8h3.5Z" />
    <path class="ridges" d="M11.5 9.5v3M15 9.5v3M18.5 9.5v3" />
    <path class="outline" {fill} d="M8 14h14c.5 2 7 2 7 6v17a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V20c0-4 6.5-4 7-6Z" />
  </svg>
{/if}

<style>
  svg {
    display: block;
    flex-shrink: 0;
  }
  path {
    stroke-width: 1;
    stroke-linejoin: round;
  }
  .outline {
    stroke: var(--ring);
  }
  .cap {
    fill: #eef2f0;
    stroke: var(--ring);
  }
  .ridges {
    stroke: #9aaaa2;
    stroke-width: 1.2;
  }
</style>

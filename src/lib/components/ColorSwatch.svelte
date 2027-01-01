<script>
  /** @type {{ hex: string | null, size?: number }} A null hex is a color we do not know. */
  let { hex, size = 28 } = $props();
</script>

<span
  class="swatch"
  class:unknown={hex === null}
  style:background-color={hex === null ? null : `#${hex}`}
  style:width="{size}px"
  style:height="{size}px"
  aria-hidden="true"
></span>

<style>
  .swatch {
    display: block;
    border-radius: 6px;
    flex-shrink: 0;
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--color-base-content) 15%, transparent);
  }

  .unknown {
    background: repeating-linear-gradient(45deg, var(--color-base-200) 0 4px, var(--color-muted) 4px 5px);
  }
</style>

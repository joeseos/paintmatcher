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
    border: 1px solid var(--border);
  }

  .unknown {
    background: repeating-linear-gradient(45deg, var(--bg-hover) 0 4px, var(--ring) 4px 5px);
  }
</style>

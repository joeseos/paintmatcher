<script>
  /** @type {{ size?: number, strokeWidth?: number }} */
  let { size = 16, strokeWidth = 2 } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={strokeWidth} stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>

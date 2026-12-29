<script>
  /** @type {{ index: number, count: number, label: string, onmove: (change: number) => void }} */
  let { index, count, label, onmove } = $props();
</script>

<button onclick={() => onmove(-1)} disabled={index === 0} aria-label="Move {label} up" title="Move up">
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"></path></svg>
</button>
<button onclick={() => onmove(1)} disabled={index === count - 1} aria-label="Move {label} down" title="Move down">
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>
</button>

<style>
  button {
    display: flex;
    padding: 9px;
    border-radius: 6px;
    color: var(--fg-muted);
  }
  button:hover:enabled {
    background: var(--bg-hover);
    color: var(--fg);
  }
  button:disabled {
    opacity: 0.35;
    cursor: default;
  }
</style>

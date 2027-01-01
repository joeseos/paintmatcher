<script>
  import Icon from '$lib/components/Icon.svelte';

  /** @type {{ index: number, count: number, label: string, onmove: (change: number) => void }} */
  let { index, count, label, onmove } = $props();
</script>

<button onclick={() => onmove(-1)} disabled={index === 0} aria-label="Move {label} up" title="Move up">
  <Icon name="up" />
</button>
<button onclick={() => onmove(1)} disabled={index === count - 1} aria-label="Move {label} down" title="Move down">
  <Icon name="down" />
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

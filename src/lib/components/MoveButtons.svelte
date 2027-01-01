<script>
  import Icon from '$lib/components/Icon.svelte';

  /** @type {{ index: number, count: number, label: string, onmove: (change: number) => void }} */
  let { index, count, label, onmove } = $props();
</script>

<button class="btn btn-ghost btn-square btn-sm" onclick={() => onmove(-1)} disabled={index === 0} aria-label="Move {label} up" title="Move up">
  <Icon name="up" />
</button>
<button class="btn btn-ghost btn-square btn-sm" onclick={() => onmove(1)} disabled={index === count - 1} aria-label="Move {label} down" title="Move down">
  <Icon name="down" />
</button>

<script>
  /** @type {{ checked: boolean, children: import('svelte').Snippet }} */
  let { checked = $bindable(), children } = $props();
</script>

<label class="flex cursor-pointer items-center gap-3 text-sm">
  <input class="toggle checked:border-primary checked:bg-primary checked:text-primary-content" type="checkbox" role="switch" bind:checked />
  {@render children()}
</label>

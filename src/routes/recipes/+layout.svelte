<script>
  let { children } = $props();
</script>

<div class="recipes">
  {@render children()}
</div>

<style>
  /* Shared by every page about recipes. */
  .recipes :global {
    .heading {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    h1 {
      flex: 1;
    }

    .hint {
      font-size: 12px;
      color: var(--fg-muted);
    }
  }
</style>

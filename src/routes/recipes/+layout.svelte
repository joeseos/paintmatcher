<script>
  let { children } = $props();
</script>

<div class="recipes">
  {@render children()}
</div>

<style>
  /* Shared by every page about recipes. */
  .recipes :global {
    main {
      max-width: 680px;
      margin: 0 auto;
      padding: 24px 16px 40px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .heading {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    h1 {
      flex: 1;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }

    .hint {
      font-size: 12px;
      color: var(--fg-muted);
    }
  }
</style>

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

    .heading .button {
      padding: 8px 14px;
      border: 1px solid var(--ring);
      border-radius: var(--radius-sm);
      background: var(--bg-hover);
      color: var(--fg);
      font-size: 13px;
      font-weight: 500;
      text-decoration: none;
      white-space: nowrap;
    }
    .heading .button:hover {
      border-color: var(--fg-muted);
    }
    .heading .button.quiet {
      background: none;
      border-color: var(--border);
      color: var(--fg-muted);
    }
  }
</style>

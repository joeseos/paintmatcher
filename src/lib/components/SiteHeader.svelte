<script>
  import { page } from '$app/state';
  import { collection } from '$lib/collection.svelte.js';

  const saved = $derived(collection.owned.length + collection.wishlist.length);
</script>

<header>
  <div class="header-inner">
    <a class="brand" href="/">
      <span class="logo-icon" aria-hidden="true">
        <img src="/web-app-manifest-192x192.png" alt="" width="38" height="38" />
      </span>
      <span>
        <span class="title">Paint Matcher</span>
        <span class="subtitle">Find matching paints across miniature paint ranges</span>
      </span>
    </a>
    <nav>
      {#if page.url.pathname === '/collection'}
        <a class="nav-link" href="/">Search</a>
      {:else}
        <a class="nav-link" href="/collection">
          My paints{#if saved > 0}<span class="nav-count">{saved}</span>{/if}
        </a>
      {/if}
    </nav>
  </div>
</header>

<style>
  header {
    background: var(--bg-card);
  }

  .header-inner {
    max-width: 680px;
    margin: 0 auto;
    padding: 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
    color: inherit;
    text-decoration: none;
  }

  .logo-icon {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    overflow: hidden;
  }

  .logo-icon img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .title {
    display: block;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.2;
  }

  .subtitle {
    display: block;
    font-size: 11px;
    color: var(--fg-muted);
  }

  .nav-link {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    color: var(--fg);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
  }
  .nav-link:hover {
    background: var(--bg-hover);
  }

  .nav-count {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--fg-muted);
  }
</style>

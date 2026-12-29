<script>
  import { page } from '$app/state';
  import { collection } from '$lib/collection.svelte.js';
  import { recipes } from '$lib/recipes.svelte.js';

  const links = $derived([
    { href: '/', label: 'Search', count: 0 },
    { href: '/collection', label: 'My paints', count: collection.owned.length + collection.wishlist.length },
    { href: '/recipes', label: 'Recipes', count: recipes.list.length }
  ]);

  /** @param {string} href */
  const isCurrent = (href) =>
    href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
</script>

<!-- The search page keeps its search field in view, and the header with it. -->
<header class:sticky={isCurrent('/')}>
  <div class="header-inner">
    <a class="brand" href="/">
      <span class="logo-icon" aria-hidden="true">
        <img src="/web-app-manifest-192x192.png" alt="" width="38" height="38" />
      </span>
      <span class="brand-text">
        <span class="title">Paint Matcher</span>
        <span class="subtitle">Find matching paints across miniature paint ranges</span>
      </span>
    </a>
    <!-- Load the code of these pages ahead, so that switching does not wait for it. -->
    <nav data-sveltekit-preload-code="eager">
      {#each links as { href, label, count } (href)}
        <a class="nav-link" {href} aria-current={isCurrent(href) ? 'page' : undefined}>
          {label}{#if count > 0}<span class="nav-count">{count}</span>{/if}
        </a>
      {/each}
    </nav>
  </div>
</header>

<style>
  header {
    height: var(--header-height);
    background: var(--bg-card);
  }
  header.sticky {
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .header-inner {
    max-width: 680px;
    height: 100%;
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

  .brand-text {
    min-width: 0;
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
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  nav {
    display: flex;
    gap: 2px;
  }

  .nav-link {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    color: var(--fg-muted);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
  }
  .nav-link:hover {
    background: var(--bg-hover);
  }
  .nav-link[aria-current] {
    background: var(--bg-hover);
    color: var(--fg);
  }

  .nav-count {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--fg-muted);
  }

  @media (max-width: 640px) {
    .header-inner {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
      padding: 12px 16px 8px;
    }
    .nav-link {
      flex: 1;
    }
  }
</style>

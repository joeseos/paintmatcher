<script>
  import { page } from '$app/state';
  import { isApp } from '$lib/app.js';
  import { collection } from '$lib/collection.svelte.js';
  import { isCurrent, navLinks } from '$lib/nav-links.js';
  import { recipes } from '$lib/recipes.svelte.js';

  /** @type {Record<string, number>} */
  const counts = $derived({
    '/collection': collection.owned.length + collection.wishlist.length,
    '/recipes': recipes.list.length
  });
</script>

<header>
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
    <!-- The apps have the tabs at the bottom instead, and so does the installed site on phones (see app.css). -->
    {#if !isApp}
      <!-- Load the code of these pages ahead, so that switching does not wait for it. -->
      <nav data-sveltekit-preload-code="eager">
        {#each navLinks as { href, label } (href)}
          <a class="nav-link" {href} aria-current={isCurrent(href, page.url.pathname) ? 'page' : undefined}>
            {label}{#if counts[href] > 0}<span class="nav-count">{counts[href]}</span>{/if}
          </a>
        {/each}
      </nav>
    {/if}
  </div>
</header>

<style>
  header {
    height: var(--header-height);
    padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left);
    background: var(--bg-card);
    /*
     * Not sticky: on an iPhone, a sticky header moves along when the page is pulled past its top.
     * Once installed there, the status bar takes this background. With the meta tag
     * apple-mobile-web-app-status-bar-style set to black-translucent, iOS blurs the header instead.
     */
    position: fixed;
    inset: 0 0 auto;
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
  /* Phones keep the last thing touched in :hover, and it would then look selected too. */
  @media (hover: hover) {
    .nav-link:hover {
      background: var(--bg-hover);
    }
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

  @media (display-mode: standalone) and (max-width: 640px) {
    nav {
      display: none;
    }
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

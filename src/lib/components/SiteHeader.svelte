<script>
  import { page } from '$app/state';
  import { isApp } from '$lib/app.js';
  import { collection } from '$lib/collection.svelte.js';
  import Icon from '$lib/components/Icon.svelte';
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
      <img src="/web-app-manifest-192x192.png" alt="" width="38" height="38" />
      <span class="brand-text">
        <span class="title">Paint Matcher</span>
        <span class="subtitle">Find matching paints across miniature paint ranges</span>
      </span>
    </a>
    <!-- The apps have the tabs at the bottom instead, and so does the installed site on phones (see app.css). -->
    {#if !isApp}
      <!-- Load the code of these pages ahead, so that switching does not wait for it. -->
      <nav class="tabs tabs-border" data-sveltekit-preload-code="eager">
        {#each navLinks as { href, label } (href)}
          <a class="tab" {href} aria-current={isCurrent(href, page.url.pathname) ? 'page' : undefined}>
            {label}{#if counts[href] > 0}<span class="badge badge-sm badge-ghost ml-1 px-1.5 tabular-nums">{counts[href]}</span>{/if}
          </a>
        {/each}
      </nav>
    {/if}
    <a class="settings btn btn-ghost btn-square" href="/settings" aria-label="Settings" title="Settings" aria-current={page.url.pathname === '/settings' ? 'page' : undefined}>
      <Icon name="settings" size={20} strokeWidth={1.75} />
    </a>
  </div>
</header>

<style>
  header {
    height: var(--header-height);
    padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left);
    background: var(--color-base-100);
    border-bottom: 1px solid var(--color-base-300);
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
    max-width: 42rem;
    height: 100%;
    margin: 0 auto;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
  }

  img {
    flex-shrink: 0;
    border-radius: 9px;
  }

  .brand-text {
    min-width: 0;
  }

  .title {
    display: block;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
  }

  .subtitle {
    display: block;
    font-size: 11px;
    line-height: 1.4;
    color: var(--color-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The line below the current tab lies on the edge of the header. */
  nav {
    height: 100%;
  }
  .tab {
    --tab-p: 0.375rem;
    flex-wrap: nowrap;
    height: 100%;
    font-weight: 500;
    white-space: nowrap;
    color: var(--color-muted);
  }
  .tab[aria-current],
  .settings[aria-current] {
    color: var(--color-primary);
  }

  @media (display-mode: standalone) and (max-width: 640px) {
    nav {
      display: none;
    }
  }

  @media (max-width: 640px) {
    .header-inner {
      flex-wrap: wrap;
      gap: 0 12px;
    }
    .brand,
    .settings {
      margin-top: 4px;
    }
    /* The tabs get a row of their own, below the name and the settings. */
    nav {
      order: 1;
      width: 100%;
      height: 40px;
      align-self: flex-end;
    }
    .tab {
      flex: 1;
    }
  }
</style>

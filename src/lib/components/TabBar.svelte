<script>
  import { page } from '$app/state';
  import { isApp } from '$lib/app.js';
  import Icon from '$lib/components/Icon.svelte';
  import { isCurrent, navLinks } from '$lib/nav-links.js';
</script>

<!-- app.css decides when this bar shows, and makes room for it on every page. -->
<nav class="tab-bar" class:always={isApp} data-sveltekit-preload-code="eager">
  <div class="tabs">
    {#each navLinks as { href, label, icon } (href)}
      <a {href} aria-current={isCurrent(href, page.url.pathname) ? 'page' : undefined}>
        <Icon name={icon} size={22} strokeWidth={1.75} />
        {label}
      </a>
    {/each}
  </div>
</nav>

<style>
  .tab-bar {
    position: fixed;
    inset: auto 0 0;
    z-index: 100;
    height: var(--bottom-height);
    padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    background: var(--bg-card);
    border-top: 1px solid var(--border);
  }

  .tabs {
    display: flex;
    height: 100%;
    max-width: 680px;
    margin: 0 auto;
  }

  a {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    color: var(--fg-muted);
    font-size: 11px;
    font-weight: 500;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
  }
  a[aria-current] {
    color: var(--fg);
  }
</style>

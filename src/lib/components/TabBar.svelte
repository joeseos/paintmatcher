<script>
  import { page } from '$app/state';
  import { isApp } from '$lib/app.js';
  import { isCurrent, navLinks } from '$lib/nav-links.js';
</script>

{#snippet icon(/** @type {string} */ href)}
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {#if href === '/'}
      <circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>
    {:else if href === '/collection'}
      <path d="M12 2.7 6.3 8.4a8 8 0 1 0 11.4 0Z"></path>
    {:else}
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"></path>
    {/if}
  </svg>
{/snippet}

<!-- app.css decides when this bar shows, and makes room for it on every page. -->
<nav class="tab-bar" class:always={isApp} data-sveltekit-preload-code="eager">
  <div class="tabs">
    {#each navLinks as { href, label } (href)}
      <a {href} aria-current={isCurrent(href, page.url.pathname) ? 'page' : undefined}>
        {@render icon(href)}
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

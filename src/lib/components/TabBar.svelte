<script>
  import { page } from '$app/state';
  import { isApp } from '$lib/app.js';
  import Icon from '$lib/components/Icon.svelte';
  import { isCurrent, navLinks } from '$lib/nav-links.js';
</script>

<!-- app.css decides when this bar shows, and makes room for it on every page. -->
<nav class="tab-bar dock dock-sm z-100 border-base-300" class:always={isApp} data-sveltekit-preload-code="eager">
  {#each navLinks as { href, label, icon } (href)}
    <a class="text-muted aria-[current]:text-base-content aria-[current]:after:text-primary" {href} aria-current={isCurrent(href, page.url.pathname) ? 'page' : undefined}>
      <Icon name={icon} size={20} />
      <span class="dock-label font-medium">{label}</span>
    </a>
  {/each}
</nav>

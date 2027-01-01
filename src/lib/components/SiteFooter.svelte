<script>
  import { COFFEE_URL, isApp } from '$lib/app.js';
  import { COFFEE_ICON } from '$lib/coffee-icon.js';
</script>

<footer>
  <p>
    <a href="/settings#about">About</a> · <a href="/privacy">Privacy</a>
    <!-- In the apps, Apple and Google want payments to go through their own systems. -->
    {#if !isApp}
      · <a class="coffee" href={COFFEE_URL} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={COFFEE_ICON} /></svg>Buy me a coffee</a>
    {/if}
  </p>
</footer>

<style>
  footer {
    padding: 16px;
    border-top: 1px solid var(--color-base-300);
    font-size: 12px;
    color: var(--color-muted);
    text-align: center;
  }
  a {
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .coffee {
    white-space: nowrap;
  }
  .coffee svg {
    display: inline;
    width: 14px;
    height: 14px;
    margin-right: 3px;
    vertical-align: -2px;
    fill: currentColor;
  }
</style>

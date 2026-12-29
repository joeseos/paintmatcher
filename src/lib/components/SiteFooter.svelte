<script>
  import { isApp } from '$lib/app.js';
  import InstallHint from './InstallHint.svelte';
</script>

<footer>
  <div class="footer-inner">
    <p class="footer-note">
      Equivalents computed using Delta E 2000 (CIEDE2000) perceptual color distance.
      Between metallics, lightness counts half, since it changes with the angle of the light.
      Hex data from several different sources. Always test before committing to a project.
    </p>
    <p class="footer-note"><a href="/privacy">Privacy</a></p>
    <!-- In the apps, Apple and Google want such payments to go through their own systems. -->
    {#if !isApp}
      <InstallHint />
      <div class="coffee">
        <p class="coffee-text">Enjoying this tool? Consider supporting its development:</p>
        <a href="https://buymeacoffee.com/joesoes" target="_blank" rel="noopener noreferrer" class="coffee-link">
          <img src="https://cdn.buymeacoffee.com/buttons/v2/default-orange.png" alt="Buy Me A Coffee" class="coffee-img" />
        </a>
      </div>
    {/if}
  </div>
</footer>

<style>
  footer { border-top: 1px solid var(--border); }
  .footer-inner { max-width: 680px; margin: 0 auto; padding: 20px 16px 28px; text-align: center; }
  .footer-note { font-size: 12px; color: var(--fg-subtle); line-height: 1.6; }
  .footer-note a { color: inherit; }
  .footer-note + .footer-note { margin-top: 8px; }
  .coffee { margin-top: 16px; }
  .coffee-text { font-size: 11px; color: var(--fg-muted); margin-bottom: 10px; }
  .coffee-link { display: inline-block; transition: opacity 0.15s ease; }
  .coffee-img { height: 32px; width: auto; max-width: 140px; }
</style>

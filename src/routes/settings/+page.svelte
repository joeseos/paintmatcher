<script>
  import { COFFEE_URL, isApp } from '$lib/app.js';
  import { BRANDS } from '$lib/brands.js';
  import InstallHint from '$lib/components/InstallHint.svelte';
  import Switch from '$lib/components/Switch.svelte';
  import SyncPanel from '$lib/components/SyncPanel.svelte';
  import { profile } from '$lib/profile.svelte.js';
  import { settings } from '$lib/settings.svelte.js';

  /** @type {{ id: import('$lib/settings.svelte.js').Theme, label: string }[]} */
  const themes = [
    { id: 'system', label: 'System' },
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' }
  ];

  /** @param {string} brand */
  function toggle(brand) {
    const hidden = settings.hiddenBrands;
    settings.hiddenBrands = hidden.includes(brand) ? hidden.filter((other) => other !== brand) : [...hidden, brand];
  }
</script>

<svelte:head>
  <title>Settings | Paint Matcher</title>
</svelte:head>

<main>
  <h1>Settings</h1>

  <section>
    <h2>Matches</h2>
    <div class="card">
      <p id="brands-label">Show matches from these brands. You can still search for paints from all of them.</p>
      <div class="brands" role="group" aria-labelledby="brands-label">
        {#each BRANDS as brand (brand)}
          {@const shown = !settings.hiddenBrands.includes(brand)}
          <button class="brand" aria-pressed={shown} onclick={() => toggle(brand)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={shown ? 'M20 6 9 17l-5-5' : 'M12 5v14M5 12h14'}></path></svg>
            {brand}
          </button>
        {/each}
      </div>
      <div class="all">
        <button class="button" onclick={() => (settings.hiddenBrands = [])} disabled={settings.hiddenBrands.length === 0}>
          Turn all on
        </button>
        <button class="button" onclick={() => (settings.hiddenBrands = BRANDS)} disabled={settings.hiddenBrands.length === BRANDS.length}>
          Turn all off
        </button>
      </div>
      <hr />
      <Switch bind:checked={settings.sameBrand}>Show matches from the same brand as the paint</Switch>
    </div>
  </section>

  <section>
    <h2 id="theme-label">Theme</h2>
    <div class="themes" role="group" aria-labelledby="theme-label">
      {#each themes as { id, label } (id)}
        <button aria-pressed={settings.theme === id} onclick={() => (settings.theme = id)}>{label}</button>
      {/each}
    </div>
  </section>

  <section>
    <h2><label for="name">Your name</label></h2>
    <div class="card">
      <input id="name" type="text" bind:value={profile.name} autocomplete="nickname" maxlength="60" aria-describedby="name-hint" />
      <p id="name-hint">Shown on the recipe PDFs you share. Leave it empty to share them without a name.</p>
    </div>
  </section>

  <section id="sync">
    <h2>Sync</h2>
    <div class="card">
      <SyncPanel />
    </div>
  </section>

  <section id="about">
    <h2>About</h2>
    <div class="card">
      <h3>How matching works</h3>
      <p>
        Paint Matcher compares colors with Delta E 2000 (CIEDE2000), which measures how different two colors look
        to the eye. 100% is the same color, above 70% is a match, and less is a near match. Between metallics,
        lightness counts half, since it changes with the angle of the light.
      </p>
      <p>
        The color values come from several different sources, so always test a paint before committing to a project.
      </p>
      <!-- In the apps, Apple and Google want payments to go through their own systems. -->
      {#if !isApp}
        <InstallHint />
        <hr />
        <p>Enjoying this tool? Consider supporting its development:</p>
        <a class="coffee" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">
          <img src="https://cdn.buymeacoffee.com/buttons/v2/default-orange.png" alt="Buy Me A Coffee" />
        </a>
      {/if}
      <hr />
      <p><a href="/privacy">Privacy</a></p>
    </div>
  </section>
</main>

<style>
  main {
    max-width: 680px;
    margin: 0 auto;
    padding: 24px 16px 40px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  section {
    scroll-margin-top: 16px;
  }

  h1 {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  h2 {
    margin-bottom: 8px;
    font-size: 15px;
    font-weight: 600;
  }

  h3 {
    font-size: 13px;
    font-weight: 600;
    color: var(--fg);
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-size: 13px;
    color: var(--fg-muted);
  }
  .card p a {
    color: var(--fg);
  }

  hr {
    border: none;
    border-top: 1px solid var(--border);
  }

  .brands,
  .all {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 14px 8px 11px;
    border: 1px solid var(--border);
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
  }
  .brand[aria-pressed='true'] {
    background: var(--bg-hover);
    border-color: var(--fg-muted);
    color: var(--fg);
  }
  .brand[aria-pressed='true'] svg {
    color: var(--good);
  }

  .themes {
    display: flex;
    gap: 4px;
    padding: 4px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }
  .themes button {
    flex: 1;
    padding: 9px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 500;
    color: var(--fg-muted);
  }
  .themes button[aria-pressed='true'] {
    background: var(--bg-hover);
    color: var(--fg);
  }

  input {
    width: 100%;
    padding: 10px 12px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    color: var(--fg);
    font: inherit;
    /* Phones zoom in on a smaller field. */
    font-size: 16px;
  }
  input:focus {
    border-color: var(--fg-muted);
  }

  .button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .coffee {
    align-self: flex-start;
  }
  .coffee img {
    display: block;
    height: 32px;
  }
</style>

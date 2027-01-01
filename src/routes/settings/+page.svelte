<script>
  import { COFFEE_URL, isApp } from '$lib/app.js';
  import { BRANDS } from '$lib/brands.js';
  import Icon from '$lib/components/Icon.svelte';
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

<main class="column gap-5">
  <h1>Settings</h1>

  <section class="flex flex-col gap-2">
    <h2>Matches</h2>
    <div class="panel gap-3 p-4 text-[13px] text-muted">
      <p id="brands-label">Show matches from these brands. You can still search for paints from all of them.</p>
      <div class="flex flex-wrap gap-2" role="group" aria-labelledby="brands-label">
        {#each BRANDS as brand (brand)}
          {@const shown = !settings.hiddenBrands.includes(brand)}
          <button class="btn btn-sm border-base-300 bg-base-100 font-medium aria-pressed:text-base-content not-aria-pressed:text-muted [&[aria-pressed=true]_svg]:text-primary" aria-pressed={shown} onclick={() => toggle(brand)}>
            <Icon name={shown ? 'check' : 'plus'} size={14} strokeWidth={2.5} />
            {brand}
          </button>
        {/each}
      </div>
      <div class="flex gap-2">
        <button class="btn btn-sm" onclick={() => (settings.hiddenBrands = [])} disabled={settings.hiddenBrands.length === 0}>
          Turn all on
        </button>
        <button class="btn btn-sm" onclick={() => (settings.hiddenBrands = BRANDS)} disabled={settings.hiddenBrands.length === BRANDS.length}>
          Turn all off
        </button>
      </div>
      <hr class="border-base-300" />
      <Switch bind:checked={settings.sameBrand}>Show matches from the same brand as the paint</Switch>
    </div>
  </section>

  <section class="flex flex-col gap-2">
    <h2 id="theme-label">Theme</h2>
    <div class="tabs tabs-box border border-base-300 bg-base-100" role="group" aria-labelledby="theme-label">
      {#each themes as { id, label } (id)}
        <button class="tab flex-1 text-[13px] font-medium text-muted aria-pressed:bg-primary aria-pressed:text-primary-content" aria-pressed={settings.theme === id} onclick={() => (settings.theme = id)}>{label}</button>
      {/each}
    </div>
  </section>

  <section class="flex flex-col gap-2">
    <h2><label for="name">Your name</label></h2>
    <div class="panel gap-3 p-4 text-[13px] text-muted">
      <input class="input w-full text-base-content" id="name" type="text" bind:value={profile.name} autocomplete="nickname" maxlength="60" aria-describedby="name-hint" />
      <p id="name-hint">Shown on the recipe PDFs you share. Leave it empty to share them without a name.</p>
    </div>
  </section>

  <section class="flex flex-col gap-2" id="sync">
    <h2>Sync</h2>
    <div class="panel gap-3 p-4 text-[13px] text-muted">
      <SyncPanel />
    </div>
  </section>

  <section class="flex flex-col gap-2" id="about">
    <h2>About</h2>
    <div class="panel gap-3 p-4 text-[13px] text-muted">
      <h3 class="font-semibold text-base-content">How matching works</h3>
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
        <hr class="border-base-300" />
        <p>Enjoying this tool? Consider supporting its development:</p>
        <a class="self-start" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">
          <img src="https://cdn.buymeacoffee.com/buttons/v2/default-orange.png" class="h-8" alt="Buy Me A Coffee" />
        </a>
      {/if}
      <hr class="border-base-300" />
      <p><a class="link text-base-content" href="/privacy">Privacy</a></p>
    </div>
  </section>
</main>

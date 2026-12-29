<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import Photo from '$lib/components/Photo.svelte';
  import StorageWarning from '$lib/components/StorageWarning.svelte';
  import { HERE } from '$lib/app.js';
  import { providers } from '$lib/cloud-access.js';
  import { paintKey } from '$lib/paint.js';
  import { paintsIn, photosIn } from '$lib/recipe-data.js';
  import { recipes } from '$lib/recipes.svelte.js';
  import { cloud, PROVIDER_NAMES } from '$lib/sync.svelte.js';

  const SWATCHES = 8;
</script>

<svelte:head>
  <title>Recipes | Paint Matcher</title>
</svelte:head>

<main>
  <div class="heading">
    <h1>Recipes</h1>
    <a class="button" href="/recipes/new">New recipe</a>
  </div>

  <StorageWarning />

  {#if recipes.list.length > 0}
    <ul>
      {#each recipes.list as recipe (recipe.id)}
        {@const paints = paintsIn(recipe)}
        {@const cover = photosIn(recipe)[0]}
        <li>
          <a class="recipe" href="/recipes/{recipe.id}">
            {#if cover}
              <span class="cover"><Photo id={cover} alt="" /></span>
            {/if}
            <span class="info">
              <span class="name">{recipe.name || 'Untitled recipe'}</span>
              <span class="meta">
                {recipe.steps.length} step{recipe.steps.length === 1 ? '' : 's'},
                {paints.length} paint{paints.length === 1 ? '' : 's'}
              </span>
              {#if paints.length > 0}
                <span class="swatches">
                  {#each paints.slice(0, SWATCHES) as paint (paintKey(paint))}
                    <ColorSwatch hex={paint.hex} size={18} />
                  {/each}
                  {#if paints.length > SWATCHES}<span class="meta">+{paints.length - SWATCHES}</span>{/if}
                </span>
              {/if}
            </span>
          </a>
        </li>
      {/each}
    </ul>
  {:else if recipes.loaded}
    <div class="empty">
      <p>Write down how you painted a miniature, so you can do it again.</p>
      <p>Add the paints and mixes you used in each step, with notes and photos.</p>
    </div>
  {/if}

  <p class="fine-print">
    {#if cloud.provider && cloud.status === 'signed-out'}
      Your latest recipes are saved only {HERE}, until you <a href="/collection">sync with {PROVIDER_NAMES[cloud.provider]} again</a>.
    {:else if cloud.provider}
      Your recipes sync with your {PROVIDER_NAMES[cloud.provider]}. <a href="/collection">See sync status</a>
    {:else if providers.length > 0}
      Your recipes and photos are saved only {HERE}. <a href="/collection">Connect cloud storage</a> to have them on all your devices.
    {:else}
      Your recipes and photos are saved only {HERE}.
    {/if}
  </p>
</main>

<style>
  ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .recipe {
    display: flex;
    min-height: 104px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    color: var(--fg);
    text-decoration: none;
  }
  .recipe:hover {
    background: var(--bg-hover);
  }

  .cover {
    position: relative;
    width: 112px;
    flex-shrink: 0;
  }
  /* Out of the flow, so that a tall photo does not stretch the row. */
  .cover > :global(*) {
    position: absolute;
    inset: 0;
  }

  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    padding: 14px 18px;
  }

  .name {
    font-size: 15px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .meta {
    font-size: 12px;
    color: var(--fg-muted);
  }

  .swatches {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 6px;
  }

  .empty {
    padding: 40px 16px;
    text-align: center;
    font-size: 14px;
    color: var(--fg-muted);
  }
  .empty p + p {
    margin-top: 6px;
  }

  .fine-print {
    font-size: 12px;
    color: var(--fg-muted);
  }
  .fine-print a {
    color: var(--fg);
  }
</style>

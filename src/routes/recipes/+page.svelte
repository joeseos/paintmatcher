<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import Miniature from '$lib/components/Miniature.svelte';
  import Photo from '$lib/components/Photo.svelte';
  import StorageWarning from '$lib/components/StorageWarning.svelte';
  import SyncNote from '$lib/components/SyncNote.svelte';
  import { paintKey } from '$lib/paint.js';
  import { paintsIn, photosIn, recipeName } from '$lib/recipe-data.js';
  import { recipes } from '$lib/recipes.svelte.js';

  const SWATCHES = 8;
</script>

<svelte:head>
  <title>Recipes | Paint Matcher</title>
</svelte:head>

<main class="column">
  <div class="heading">
    <h1>Recipes</h1>
    <a class="button primary" href="/recipes/new">New recipe</a>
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
              <span class="name">{recipeName(recipe)}</span>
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
      <Miniature primed />
      <p>Write down how you painted a miniature, so you can do it again.</p>
      <p>Add the paints and mixes you used in each step, with notes and photos.</p>
    </div>
  {/if}

  <SyncNote what="recipes and photos" />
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
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 600;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .meta {
    font-size: 12px;
    color: var(--fg-muted);
  }

  .swatches {
    display: flex;
    align-items: center;
    align-self: flex-start;
    gap: 5px;
    margin-top: 8px;
    padding: 0 6px;
    border-bottom: 5px solid var(--wood);
  }

  .empty :global(svg) {
    margin: 0 auto 20px;
  }
</style>

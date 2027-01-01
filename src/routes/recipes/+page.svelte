<script>
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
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
  <div class="flex items-center justify-between">
    <h1>Recipes</h1>
    <a class="btn btn-primary btn-sm" href="/recipes/new">New recipe</a>
  </div>

  <StorageWarning />

  {#if recipes.list.length > 0}
    <ul class="flex flex-col gap-2">
      {#each recipes.list as recipe (recipe.id)}
        {@const paints = paintsIn(recipe)}
        {@const cover = photosIn(recipe)[0]}
        <li>
          <a class="panel min-h-20 flex-row overflow-hidden hover:bg-base-200" href="/recipes/{recipe.id}">
            {#if cover}
              <span class="cover"><Photo id={cover} alt="" /></span>
            {/if}
            <span class="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-4 py-3">
              <span class="text-sm font-semibold wrap-anywhere">{recipeName(recipe)}</span>
              <span class="text-xs text-muted">
                {recipe.steps.length} step{recipe.steps.length === 1 ? '' : 's'},
                {paints.length} paint{paints.length === 1 ? '' : 's'}
              </span>
              {#if paints.length > 0}
                <span class="mt-1.5 flex flex-wrap items-center gap-1">
                  {#each paints.slice(0, SWATCHES) as paint (paintKey(paint))}
                    <ColorSwatch hex={paint.hex} size={20} />
                  {/each}
                  {#if paints.length > SWATCHES}<span class="text-xs text-muted">+{paints.length - SWATCHES}</span>{/if}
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

  <SyncNote what="recipes and photos" />
</main>

<style>
  /* Out of the flow, so that a tall photo does not stretch the row. */
  .cover {
    position: relative;
    width: 88px;
    flex-shrink: 0;
  }
  .cover > :global(*) {
    position: absolute;
    inset: 0;
  }
</style>

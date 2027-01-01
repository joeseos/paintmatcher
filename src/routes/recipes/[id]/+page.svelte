<script>
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import Photo from '$lib/components/Photo.svelte';
  import RecipeMissing from '$lib/components/RecipeMissing.svelte';
  import SaveButtons from '$lib/components/SaveButtons.svelte';
  import ShareRecipe from '$lib/components/ShareRecipe.svelte';
  import { matchLink, paintKey } from '$lib/paint.js';
  import { colorHex, paintsIn, recipeName, stepName } from '$lib/recipe-data.js';
  import { recipes } from '$lib/recipes.svelte.js';

  const id = $derived(page.params.id);
  const recipe = $derived(recipes.get(id));
  const name = $derived(recipe ? recipeName(recipe) : 'Recipe');
  const paints = $derived(recipe ? paintsIn(recipe) : []);

  /** The photo shown full size. @type {{ id: string, alt: string } | null} */
  let openPhoto = $state(null);
  /** @type {HTMLDialogElement | undefined} */
  let dialog = $state();

  /** @param {string} photoId @param {string} alt */
  function show(photoId, alt) {
    openPhoto = { id: photoId, alt };
    dialog?.showModal();
  }

  function remove() {
    if (!confirm(`Delete “${name}” and its photos?`)) return;
    recipes.remove(id);
    goto('/recipes');
  }
</script>

<svelte:head>
  <title>{name} | Paint Matcher</title>
</svelte:head>

{#snippet gallery(/** @type {string[]} */ ids, /** @type {string} */ label)}
  {#if ids.length > 0}
    <div class="photos" class:single={ids.length === 1}>
      {#each ids as photoId, index (photoId)}
        {@const alt = ids.length === 1 ? label : `${label}, photo ${index + 1}`}
        <button onclick={() => show(photoId, alt)} aria-label="Show larger: {alt}">
          <Photo id={photoId} {alt} />
        </button>
      {/each}
    </div>
  {/if}
{/snippet}

<main class="column">
  {#if recipe}
    <div class="flex flex-wrap items-center gap-3">
      <h1 class="flex-auto wrap-anywhere">{name}</h1>
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-ghost btn-sm" onclick={remove}>Delete</button>
        <a class="btn btn-sm border-base-300 bg-base-100" href="/recipes/{id}/edit">Edit</a>
        <ShareRecipe {recipe} />
      </div>
    </div>

    {@render gallery(recipe.photos, name)}
    {#if recipe.notes.trim()}<p class="text-[13px] wrap-anywhere whitespace-pre-line text-muted">{recipe.notes}</p>{/if}

    {#each recipe.steps as step, index (step.id)}
      <section class="panel gap-2.5 px-4 py-3">
        <h2 class="wrap-anywhere">{stepName(step, index)}</h2>
        {#each step.colors as color, colorIndex (color.id)}
          <div class="flex items-center gap-3 text-[13px]">
            {#if step.colors.length > 1}<span class="w-3 font-semibold text-muted tabular-nums">{colorIndex + 1}</span>{/if}
            <ColorSwatch hex={colorHex(color)} size={28} />
            <div class="min-w-0 wrap-anywhere">
              {#if color.title.trim()}<p class="font-semibold">{color.title}</p>{/if}
              {#if color.paints.length === 1}
                {color.paints[0].name}
                <span class="text-xs text-muted">{color.paints[0].range}</span>
              {:else}
                {#each color.paints as paint, paintIndex}
                  {#if paintIndex > 0}<span class="text-xs text-muted">{' + '}</span>{/if}<span class="text-xs text-muted">{paint.parts} ×</span> {paint.name}
                {/each}
              {/if}
            </div>
          </div>
        {/each}
        {#if step.notes.trim()}<p class="text-[13px] wrap-anywhere whitespace-pre-line text-muted">{step.notes}</p>{/if}
        {@render gallery(step.photos, stepName(step, index))}
      </section>
    {/each}

    {#if paints.length > 0}
      <section class="panel gap-2.5 px-4 py-3">
        <h2>Paints used</h2>
        {#each paints as paint (paintKey(paint))}
          <div class="flex items-center gap-3 text-[13px]">
            {#if paint.hex !== null}
              <a class="group flex min-w-0 flex-1 items-center gap-3" href={matchLink(paint)} title="Find matches for {paint.name}">
                <ColorSwatch hex={paint.hex} size={28} />
                <span class="flex min-w-0 flex-col wrap-anywhere">
                  <span class="font-medium group-hover:underline">{paint.name}</span>
                  <span class="text-xs text-muted">{paint.range}</span>
                </span>
              </a>
              <SaveButtons {paint} />
            {:else}
              <ColorSwatch hex={null} size={28} />
              <span>{paint.name}</span>
            {/if}
          </div>
        {/each}
      </section>
    {/if}
  {:else if recipes.loaded}
    <RecipeMissing />
  {/if}
</main>

<dialog bind:this={dialog} onclose={() => (openPhoto = null)} aria-label="Photo">
  <button onclick={() => dialog?.close()} aria-label="Close photo">
    {#if openPhoto}<Photo id={openPhoto.id} alt={openPhoto.alt} />{/if}
  </button>
</dialog>

<style>
  .photos {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 8px;
  }
  .photos button {
    aspect-ratio: 1;
    border-radius: var(--radius-field);
    overflow: hidden;
  }
  .photos.single {
    grid-template-columns: 1fr;
  }
  /* A single photo is shown whole. Miniatures are often taller than they are wide. */
  .photos.single button {
    aspect-ratio: auto;
    background: var(--color-base-200);
  }
  .photos.single :global(img) {
    height: auto;
    max-height: 520px;
    object-fit: contain;
  }

  dialog {
    margin: auto;
    padding: 0;
    border: none;
    background: none;
    max-width: none;
    max-height: none;
  }
  dialog::backdrop {
    background: rgba(0, 0, 0, 0.88);
  }
  dialog button {
    display: block;
    cursor: zoom-out;
  }
  dialog :global(img) {
    width: auto;
    height: auto;
    max-width: 96vw;
    max-height: 94vh;
    object-fit: contain;
  }
</style>

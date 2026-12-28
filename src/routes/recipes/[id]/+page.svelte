<script>
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import ColorSwatch from '$lib/components/ColorSwatch.svelte';
  import Photo from '$lib/components/Photo.svelte';
  import RecipeMissing from '$lib/components/RecipeMissing.svelte';
  import SaveButtons from '$lib/components/SaveButtons.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import { colorHex, paintsIn } from '$lib/recipe-data.js';
  import { recipes } from '$lib/recipes.svelte.js';

  /** @typedef {import('$lib/recipe-data.js').Ingredient} Ingredient */

  const id = $derived(page.params.id);
  const recipe = $derived(recipes.get(id));
  const name = $derived(recipe?.name || 'Untitled recipe');
  const paints = $derived(recipe ? paintsIn(recipe) : []);

  /** The photo shown full size. @type {{ id: string, alt: string } | null} */
  let openPhoto = $state(null);
  /** @type {HTMLDialogElement | undefined} */
  let dialog = $state();

  /** @param {Ingredient} paint */
  const matchLink = (paint) => `/?${new URLSearchParams({ range: paint.range, name: paint.name })}`;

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
  <title>{recipe ? name : 'Recipe'} | Paint Matcher</title>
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

<SiteHeader />

<main>
  {#if recipe}
    <div class="heading">
      <h1>{name}</h1>
      <button class="button quiet" onclick={remove}>Delete</button>
      <a class="button" href="/recipes/{id}/edit">Edit</a>
    </div>

    {@render gallery(recipe.photos, name)}
    {#if recipe.notes.trim()}<p class="notes">{recipe.notes}</p>{/if}

    {#each recipe.steps as step, index (step.id)}
      <section class="card">
        <h2><span class="number">{index + 1}</span>{step.title || `Step ${index + 1}`}</h2>
        {#each step.colors as color (color.id)}
          <div class="color">
            <ColorSwatch hex={colorHex(color)} />
            {#if color.paints.length === 1}
              <span>
                {color.paints[0].name}
                <span class="muted">{color.paints[0].range}</span>
              </span>
            {:else}
              <span>
                {#each color.paints as paint, paintIndex}
                  {#if paintIndex > 0}<span class="muted">{' + '}</span>{/if}<span class="muted">{paint.parts} ×</span> {paint.name}
                {/each}
              </span>
            {/if}
          </div>
        {/each}
        {#if step.notes.trim()}<p class="notes">{step.notes}</p>{/if}
        {@render gallery(step.photos, step.title || `Step ${index + 1}`)}
      </section>
    {/each}

    {#if paints.length > 0}
      <section class="card">
        <h2>Paints used</h2>
        {#each paints as paint (paint.range + paint.name)}
          <div class="paint">
            {#if paint.hex !== null}
              <a href={matchLink(paint)} title="Find matches for {paint.name}">
                <ColorSwatch hex={paint.hex} />
                <span class="paint-info">
                  <span class="paint-name">{paint.name}</span>
                  <span class="muted">{paint.range}</span>
                </span>
              </a>
              <SaveButtons paint={{ range: paint.range, name: paint.name, hex: paint.hex }} />
            {:else}
              <ColorSwatch hex={null} />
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
  h1 {
    overflow-wrap: anywhere;
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px 18px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  h2 {
    display: flex;
    gap: 10px;
    font-size: 15px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .number {
    color: var(--fg-muted);
    font-family: var(--font-mono);
    font-weight: 500;
  }

  .color,
  .paint,
  .paint a {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 14px;
  }
  .color > span,
  .paint > span {
    overflow-wrap: anywhere;
  }

  .paint a {
    flex: 1;
    min-width: 0;
    color: var(--fg);
    text-decoration: none;
  }
  .paint a:hover .paint-name {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .paint-info {
    display: flex;
    flex-direction: column;
    line-height: 1.35;
  }
  .paint-name {
    font-weight: 500;
  }

  .muted {
    color: var(--fg-muted);
    font-size: 12px;
  }

  .notes {
    white-space: pre-line;
    overflow-wrap: anywhere;
    color: var(--fg-muted);
    font-size: 14px;
  }

  .photos {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 8px;
  }
  .photos button {
    aspect-ratio: 1;
    border-radius: var(--radius-sm);
    overflow: hidden;
  }
  .photos.single {
    grid-template-columns: 1fr;
  }
  /* A single photo is shown whole. Miniatures are often taller than they are wide. */
  .photos.single button {
    aspect-ratio: auto;
    background: var(--bg-hover);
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

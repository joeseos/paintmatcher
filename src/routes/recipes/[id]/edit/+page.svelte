<script>
  import { page } from '$app/state';
  import RecipeEditor from '$lib/components/RecipeEditor.svelte';
  import RecipeMissing from '$lib/components/RecipeMissing.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import { recipes } from '$lib/recipes.svelte.js';

  const id = $derived(page.params.id);
  const exists = $derived(recipes.get(id) !== null);
  const isNew = $derived(page.url.searchParams.has('new'));
  const title = $derived(isNew ? 'New recipe' : 'Edit recipe');
</script>

<svelte:head>
  <title>{title} | Paint Matcher</title>
</svelte:head>

<SiteHeader />

<main>
  {#if recipes.loaded && (exists || (isNew && !recipes.isDeleted(id)))}
    <div class="heading">
      <h1>{title}</h1>
      <span class="hint">Saved as you go</span>
      <a class="button" href={exists ? `/recipes/${id}` : '/recipes'}>Done</a>
    </div>
    {#key id}
      <RecipeEditor {id} />
    {/key}
  {:else if recipes.loaded}
    <RecipeMissing />
  {/if}
</main>

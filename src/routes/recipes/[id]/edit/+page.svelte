<script>
  import { page } from '$app/state';
  import RecipeEditor from '$lib/components/RecipeEditor.svelte';
  import RecipeMissing from '$lib/components/RecipeMissing.svelte';
  import { recipes } from '$lib/recipes.svelte.js';

  const id = $derived(page.params.id);
  const exists = $derived(recipes.get(id) !== null);
  const isNew = $derived(page.url.searchParams.has('new'));
  const title = $derived(isNew ? 'New recipe' : 'Edit recipe');
</script>

<svelte:head>
  <title>{title} | Paint Matcher</title>
</svelte:head>

<main class="column">
  {#if recipes.loaded && (exists || (isNew && !recipes.isDeleted(id)))}
    <div class="flex items-center gap-3">
      <h1 class="flex-1">{title}</h1>
      <span class="text-xs text-muted">Saved as you go</span>
      <a class="btn btn-primary btn-sm" href={exists ? `/recipes/${id}` : '/recipes'}>Done</a>
    </div>
    {#key id}
      <RecipeEditor {id} />
    {/key}
  {:else if recipes.loaded}
    <RecipeMissing />
  {/if}
</main>

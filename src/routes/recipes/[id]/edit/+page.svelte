<script>
  import { page } from '$app/state';
  import RecipeEditor from '$lib/components/RecipeEditor.svelte';
  import RecipeMissing from '$lib/components/RecipeMissing.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import { recipes } from '$lib/recipes.svelte.js';

  const id = $derived(page.params.id);
</script>

<svelte:head>
  <title>Edit recipe | Paint Matcher</title>
</svelte:head>

<SiteHeader />

<main>
  {#if recipes.get(id)}
    <div class="heading">
      <h1>Edit recipe</h1>
      <span class="hint">Saved as you go</span>
      <a class="button" href="/recipes/{id}">Done</a>
    </div>
    {#key id}
      <RecipeEditor {id} />
    {/key}
  {:else if recipes.loaded}
    <RecipeMissing />
  {/if}
</main>

<script>
  import { replaceState } from '$app/navigation';
  import RecipeEditor from '$lib/components/RecipeEditor.svelte';
  import SiteHeader from '$lib/components/SiteHeader.svelte';
  import { newId } from '$lib/recipe-data.js';
  import { recipes } from '$lib/recipes.svelte.js';

  const id = newId();
</script>

<svelte:head>
  <title>New recipe | Paint Matcher</title>
</svelte:head>

<SiteHeader />

<main>
  <div class="heading">
    <h1>New recipe</h1>
    <span class="hint">Saved as you go</span>
    <a class="button" href={recipes.get(id) ? `/recipes/${id}` : '/recipes'}>Done</a>
  </div>
  {#if recipes.loaded}
    <!-- From the first save on, reloading the page must open this recipe and not a new one. -->
    <RecipeEditor {id} onfirstsave={() => replaceState(`/recipes/${id}/edit`, {})} />
  {/if}
</main>

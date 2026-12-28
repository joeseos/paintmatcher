<script>
  import '../app.css';
  import { onMount } from 'svelte';
  import { collection } from '$lib/collection.svelte.js';
  import { cloud } from '$lib/sync.svelte.js';

  let { children } = $props();

  onMount(() => {
    const stopCollection = collection.start();
    const stopCloud = cloud.start();
    return () => {
      stopCloud();
      stopCollection();
    };
  });
</script>

<svelte:head>
  <title>Paint Matcher</title>
</svelte:head>

{@render children()}

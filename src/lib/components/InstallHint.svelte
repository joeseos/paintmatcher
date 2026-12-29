<script>
  import { onMount } from 'svelte';
  import { isInstalled } from '$lib/app.js';
  import { collectionDocument } from '$lib/collection.svelte.js';
  import { recipesDocument } from '$lib/recipes.svelte.js';

  /** Chrome's offer to install the site. It comes only where that is possible. @type {any} */
  let offer = $state(null);
  let onIphone = $state(false);

  // On an iPhone or iPad the installed site has a storage of its own.
  const startsEmpty = $derived(
    Object.keys(collectionDocument.entries).length > 0 || Object.keys(recipesDocument.entries).length > 0
  );

  onMount(() => {
    // Safari has no offer. Only Apple's browsers have `standalone`, and Macs have no touch screen.
    onIphone = 'standalone' in navigator && navigator.maxTouchPoints > 0 && !isInstalled();
  });

  /** @param {Event} event */
  function keepOffer(event) {
    event.preventDefault();
    offer = event;
  }

  function install() {
    offer.prompt();
    // It can be used only once. Chrome makes a new one if the visitor says no.
    offer = null;
  }
</script>

<svelte:window onbeforeinstallprompt={keepOffer} onappinstalled={() => (offer = null)} />

{#if offer}
  <button onclick={install}>Install Paint Matcher as an app</button>
{:else if onIphone}
  <p>
    To install Paint Matcher as an app, open the Share menu and choose <strong>Add to Home Screen</strong>.
    {#if startsEmpty}
      The app starts empty. To bring your paints and recipes along, connect cloud storage on the My paints page, both here and in the app.
    {/if}
  </p>
{/if}

<style>
  button {
    margin-top: 16px;
    padding: 8px 14px;
    border: 1px solid var(--ring);
    border-radius: var(--radius-sm);
    background: var(--bg-hover);
    font-size: 13px;
    font-weight: 500;
  }
  button:hover {
    border-color: var(--fg-muted);
  }

  p {
    margin-top: 16px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--fg-muted);
  }
</style>

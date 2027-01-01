<script>
  import { profile } from '$lib/profile.svelte.js';
  import { recipePdf } from '$lib/recipe-pdf.js';
  import { hasShareMenu, shareFile } from '$lib/share-file.js';

  /** @type {{ recipe: import('$lib/recipe-data.js').Recipe }} */
  let { recipe } = $props();

  let working = $state(false);
  let failed = $state(false);
  /** A PDF that is waiting for a second tap (see share-file.js). @type {File | null} */
  let waiting = $state.raw(null);

  const label = $derived.by(() => {
    if (working) return 'Making PDF…';
    if (waiting) return 'PDF ready, tap to share';
    return hasShareMenu() ? 'Share PDF' : 'Save PDF';
  });

  async function share() {
    working = true;
    failed = false;
    try {
      const file = waiting ?? (await recipePdf(recipe, profile.name));
      waiting = (await shareFile(file)) ? null : file;
    } catch (e) {
      console.error('Could not share the recipe:', e);
      failed = true;
    } finally {
      working = false;
    }
  }
</script>

<button class="btn btn-primary btn-sm" onclick={share} disabled={working}>{label}</button>
{#if failed}<p class="text-xs text-muted" role="alert">The PDF could not be made. Please try again.</p>{/if}

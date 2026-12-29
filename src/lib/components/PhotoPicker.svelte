<script>
  import { HERE } from '$lib/app.js';
  import Photo from '$lib/components/Photo.svelte';
  import { photos, UnreadablePhotoError } from '$lib/photos.svelte.js';

  /**
   * `label` says what the photos show. `onadd` can be called after this component is gone,
   * when the visitor leaves the page while a photo is being added.
   * @type {{ ids: string[], label: string, onadd: (id: string) => void, onremove: (id: string) => void }}
   */
  let { ids, label, onadd, onremove } = $props();

  let adding = $state(false);
  let problem = $state('');

  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  async function add(event) {
    const input = event.currentTarget;
    const files = [...(input.files ?? [])];
    adding = true;
    problem = '';
    for (const file of files) {
      try {
        onadd(await photos.add(file));
      } catch (e) {
        console.error('Could not add a photo:', e);
        problem = e instanceof UnreadablePhotoError
          ? `“${file.name}” could not be opened. Try a JPEG or PNG picture.`
          : `The photo could not be saved ${HERE}. It may be out of space.`;
      }
    }
    adding = false;
    // Without this, picking the same picture again would not count as a change.
    input.value = '';
  }

  /** @param {string} id */
  function remove(id) {
    if (confirm('Remove this photo?')) onremove(id);
  }
</script>

<div class="photos">
  {#each ids as id, index (id)}
    <div class="photo">
      <Photo {id} alt="{label}, photo {index + 1}" />
      <button onclick={() => remove(id)} aria-label="Remove photo {index + 1}" title="Remove photo">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
      </button>
    </div>
  {/each}
  <label class="add" class:busy={adding}>
    <input type="file" accept="image/*" multiple onchange={add} disabled={adding} aria-label="Add photos: {label}" />
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path><circle cx="12" cy="13" r="3"></circle></svg>
    <span>{adding ? 'Adding…' : 'Add photo'}</span>
  </label>
</div>
{#if problem}
  <p class="problem" role="alert">{problem}</p>
{/if}

<style>
  .photos {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: 8px;
  }

  .photo,
  .add {
    position: relative;
    aspect-ratio: 1;
    border-radius: var(--radius-sm);
    overflow: hidden;
  }

  .photo button {
    position: absolute;
    top: 4px;
    right: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.65);
    color: #fff;
  }

  .add {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 1px dashed var(--ring);
    color: var(--fg-muted);
    font-size: 12px;
    cursor: pointer;
  }
  .add:hover,
  .add:focus-within {
    border-color: var(--fg-muted);
    color: var(--fg);
  }
  .add.busy {
    cursor: progress;
  }

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: inherit;
  }

  .problem {
    margin-top: 8px;
    color: #facc15;
    font-size: 13px;
  }
</style>

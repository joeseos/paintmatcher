<script>
  import { onMount, tick, untrack } from 'svelte';
  import ColorEditor from '$lib/components/ColorEditor.svelte';
  import PaintPicker from '$lib/components/PaintPicker.svelte';
  import PhotoPicker from '$lib/components/PhotoPicker.svelte';
  import { cleanContent, emptyRecipe, emptyStep, isBlank, newId } from '$lib/recipe-data.js';
  import { recipes } from '$lib/recipes.svelte.js';

  /**
   * There is no save button. Changes are saved as they are made, because a phone can close
   * the page while the camera is open.
   * @type {{ id: string, onfirstsave?: () => void }}
   */
  let { id, onfirstsave } = $props();

  const SAVE_DELAY = 400;

  let draft = $state(untrack(() => cleanContent(recipes.get(id) ?? emptyRecipe())));
  let savedContent = $state.raw(untrack(() => JSON.stringify(draft)));
  /** The step that a paint is being added to. @type {string | null} */
  let pickingFor = $state(null);

  const content = $derived(JSON.stringify(draft));
  const stored = $derived(recipes.get(id));

  /** Returns true when this made a new recipe. */
  function save() {
    if (content === savedContent) return false;
    const isNew = !recipes.get(id);
    if (isNew && isBlank(draft)) return false;
    savedContent = content;
    recipes.save(id, $state.snapshot(draft));
    return isNew;
  }

  $effect(() => {
    if (content === savedContent) return;
    // Only here, because the other calls to `save` happen as the visitor leaves the page.
    const timer = setTimeout(() => save() && onfirstsave?.(), SAVE_DELAY);
    return () => clearTimeout(timer);
  });

  // Show an edit that arrives from another device or tab, unless there is one here to save.
  $effect(() => {
    if (!stored) return;
    const latest = JSON.stringify(cleanContent(stored));
    untrack(() => {
      if (latest === savedContent || content !== savedContent) return;
      draft = JSON.parse(latest);
      savedContent = latest;
    });
  });

  onMount(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') save();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', save);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', save);
      save();
    };
  });

  async function addStep() {
    const step = emptyStep();
    draft.steps.push(step);
    await tick();
    document.getElementById(`title-${step.id}`)?.focus();
  }

  /** @param {number} index */
  function removeStep(index) {
    const { title, notes, colors, photos } = draft.steps[index];
    const isEmpty = !title.trim() && !notes.trim() && !colors.length && !photos.length;
    if (isEmpty || confirm(`Remove step ${index + 1}?`)) draft.steps.splice(index, 1);
  }

  /** @param {number} index @param {number} change */
  function moveStep(index, change) {
    const [step] = draft.steps.splice(index, 1);
    draft.steps.splice(index + change, 0, step);
  }

  /**
   * @param {import('$lib/recipe-data.js').Step} step
   * @param {{ range: string, name: string, hex: string | null }} paint
   */
  function addColor(step, { range, name, hex }) {
    step.colors.push({ id: newId(), paints: [{ range, name, hex, parts: 1 }] });
    pickingFor = null;
  }
</script>

<div class="editor">
  <section class="card">
    <label class="field">
      <span>Miniature</span>
      <input class="name" type="text" bind:value={draft.name} placeholder="What did you paint?" maxlength="200" />
    </label>
    <div class="field">
      <span>Photos of the finished miniature</span>
      <PhotoPicker bind:ids={draft.photos} label="Finished miniature" />
    </div>
    <label class="field">
      <span>Notes</span>
      <textarea bind:value={draft.notes} rows="2" placeholder="Primer, basing, varnish, things to remember"></textarea>
    </label>
  </section>

  {#each draft.steps as step, index (step.id)}
    <section class="card" aria-label="Step {index + 1}">
      <div class="step-header">
        <h2>Step {index + 1}</h2>
        <button onclick={() => moveStep(index, -1)} disabled={index === 0} aria-label="Move step {index + 1} up" title="Move up">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"></path></svg>
        </button>
        <button onclick={() => moveStep(index, 1)} disabled={index === draft.steps.length - 1} aria-label="Move step {index + 1} down" title="Move down">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>
        </button>
        <button onclick={() => removeStep(index)} aria-label="Remove step {index + 1}" title="Remove step">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>
        </button>
      </div>

      <label class="field">
        <span>What you did</span>
        <input id="title-{step.id}" type="text" bind:value={step.title} placeholder="Base coat the armour" maxlength="200" />
      </label>

      <div class="field">
        <span>Paints</span>
        {#each step.colors as color, colorIndex (color.id)}
          <ColorEditor bind:color={step.colors[colorIndex]} onremove={() => step.colors.splice(colorIndex, 1)} />
        {/each}
        {#if pickingFor === step.id}
          <PaintPicker onpick={(paint) => addColor(step, paint)} onclose={() => (pickingFor = null)} />
        {:else}
          <button class="button" onclick={() => (pickingFor = step.id)}>Add paint</button>
        {/if}
      </div>

      <label class="field">
        <span>Notes</span>
        <textarea bind:value={step.notes} rows="2" placeholder="Two thin coats, brush used, drying time"></textarea>
      </label>

      <div class="field">
        <span>Photos</span>
        <PhotoPicker bind:ids={step.photos} label="Step {index + 1}" />
      </div>
    </section>
  {/each}

  <button class="button add-step" onclick={addStep}>Add step</button>
</div>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px 20px 20px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  .step-header {
    display: flex;
    align-items: center;
    gap: 2px;
    margin-right: -8px;
  }
  .step-header button {
    display: flex;
    padding: 9px;
    border-radius: 6px;
    color: var(--fg-muted);
  }
  .step-header button:hover:enabled {
    background: var(--bg-hover);
    color: var(--fg);
  }
  .step-header button:disabled {
    opacity: 0.35;
    cursor: default;
  }

  h2 {
    flex: 1;
    font-size: 15px;
    font-weight: 600;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .field > span {
    font-size: 12px;
    font-weight: 500;
    color: var(--fg-muted);
  }

  input,
  textarea {
    width: 100%;
    padding: 10px 12px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    color: var(--fg);
    font: inherit;
    /* Phones zoom in on a smaller field. */
    font-size: 16px;
  }
  input:focus,
  textarea:focus {
    outline: none;
    border-color: var(--fg-muted);
  }
  textarea {
    resize: vertical;
    field-sizing: content;
    min-height: 68px;
  }
  textarea::placeholder {
    color: var(--fg-muted);
  }

  .button {
    align-self: flex-start;
    padding: 9px 14px;
    border: 1px solid var(--ring);
    border-radius: var(--radius-sm);
    background: var(--bg-hover);
    font-size: 13px;
    font-weight: 500;
  }
  .button:hover {
    border-color: var(--fg-muted);
  }
  .add-step {
    align-self: stretch;
    padding: 13px;
  }
</style>

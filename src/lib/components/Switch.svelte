<script>
  /** @type {{ checked: boolean, children: import('svelte').Snippet }} */
  let { checked = $bindable(), children } = $props();
</script>

<label>
  <input type="checkbox" role="switch" bind:checked />
  {@render children()}
</label>

<style>
  label {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13px;
    color: var(--fg);
    cursor: pointer;
  }

  input {
    appearance: none;
    position: relative;
    width: 34px;
    height: 20px;
    flex-shrink: 0;
    border-radius: 10px;
    background: var(--border);
    cursor: pointer;
    transition: background-color 0.15s;
  }
  input::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--fg);
    transition: transform 0.15s;
  }
  input:checked {
    background: #15803d;
  }
  input:checked::after {
    transform: translateX(14px);
  }
  input:focus-visible {
    outline: 2px solid var(--fg);
    outline-offset: 2px;
  }
</style>

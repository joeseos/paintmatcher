<script>
  import { onMount } from 'svelte';
  import { isApp } from '$lib/app.js';
  import { readBarcode } from '$lib/barcode-reader.js';
  import { collection } from '$lib/collection.svelte.js';
  import { MAX_AMOUNT, paintKey } from '$lib/paint.js';
  import ColorSwatch from './ColorSwatch.svelte';
  import PaintCount from './PaintCount.svelte';
  import SaveButtons from './SaveButtons.svelte';

  /** @typedef {import('$lib/paint-data.js').Paint} Paint */

  /** @type {{ onclose: () => void }} */
  let { onclose } = $props();

  /** How often to look for a barcode, and how long one must be out of view to count again. */
  const SCAN_INTERVAL = 100;
  const SAME_BARCODE_PAUSE = 1500;

  /** @type {HTMLDialogElement} */
  let dialog;
  /** @type {HTMLVideoElement | undefined} */
  let video = $state();

  let message = $state('Starting the camera...');
  let failed = $state(false);
  let unknownBarcode = $state(false);
  /** The paint scanned last, if the visitor had it already. @type {Paint | null} */
  let ownedAlready = $state(null);
  /** The paints scanned since the scanner was opened, latest first. @type {Paint[]} */
  let scanned = $state([]);

  onMount(() => {
    dialog.showModal();

    let closed = false;
    /** @type {MediaStream | undefined} */
    let stream;
    const stopCamera = () => stream?.getTracks().forEach((track) => track.stop());

    async function scan() {
      const paintByBarcode = await loadBarcodes();
      stream = await openCamera();
      if (closed) return stopCamera();
      video.srcObject = stream;
      await video.play();
      message = 'Point the camera at the barcode on a paint. Hold it about 15 cm away.';

      let lastBarcode = '';
      let lastSeen = 0;
      while (!closed) {
        const barcode = await readBarcode(currentImage());
        const now = Date.now();
        if (barcode) {
          if (barcode !== lastBarcode || now - lastSeen > SAME_BARCODE_PAUSE) {
            addPaint(paintByBarcode[barcode]);
          }
          lastBarcode = barcode;
          lastSeen = now;
        }
        await new Promise((resolve) => setTimeout(resolve, SCAN_INTERVAL));
      }
    }

    scan().catch((e) => {
      if (closed) return;
      console.error('Barcode scanning failed:', e);
      stopCamera();
      failed = true;
      message = failureMessage(e);
    });

    return () => {
      closed = true;
      stopCamera();
    };
  });

  /** @returns {Promise<Record<string, Paint>>} */
  async function loadBarcodes() {
    const response = await fetch('/barcodes.json');
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);
    return response.json();
  }

  async function openCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
    });
    // Phones cannot focus on something very close. Zooming in makes a small barcode readable
    // from a distance where they can.
    const [track] = stream.getVideoTracks();
    if (track.getCapabilities?.().zoom?.max >= 2) {
      await track.applyConstraints({ advanced: [{ zoom: 2 }] }).catch((e) => {
        // Scanning works without it too.
        console.warn('Could not zoom in:', e);
      });
    }
    return stream;
  }

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  /** The square in the middle of the camera picture, which is the part shown on screen. */
  function currentImage() {
    const { videoWidth, videoHeight } = video;
    const size = Math.min(videoWidth, videoHeight);
    canvas.width = canvas.height = size;
    context.drawImage(video, (videoWidth - size) / 2, (videoHeight - size) / 2, size, size, 0, 0, size, size);
    return context.getImageData(0, 0, size, size);
  }

  /** @param {Paint | undefined} paint */
  function addPaint(paint) {
    unknownBarcode = !paint;
    ownedAlready = null;
    // iPhones let no website vibrate, so the camera picture flashes too.
    navigator.vibrate?.(paint ? 50 : [50, 80, 50]);
    video.animate({ outlineColor: [paint ? '#4ade80' : '#facc15', 'transparent'] }, 800);
    if (!paint) {
      message = 'We do not know this barcode yet.';
      return;
    }

    const list = collection.listOf(paint);
    if (list === 'owned') {
      message = `You already have ${paint.name}.`;
      if (collection.countOf(paint) < MAX_AMOUNT) ownedAlready = paint;
    } else {
      collection.set(paint, 'owned');
      message = list === 'wishlist'
        ? `Moved ${paint.name} from your wish list to your paints.`
        : `Added ${paint.name}.`;
    }
    const key = paintKey(paint);
    scanned = [paint, ...scanned.filter((other) => paintKey(other) !== key)];
  }

  function addAnother() {
    const paint = ownedAlready;
    ownedAlready = null;
    const count = collection.countOf(paint) + 1;
    collection.set(paint, 'owned', count);
    message = `You now have ${count} of ${paint.name}.`;
  }

  /** @param {unknown} e */
  function failureMessage(e) {
    const name = e instanceof Error ? e.name : '';
    if (name === 'NotAllowedError') {
      return `Paint Matcher may not use your camera. Allow it in your ${isApp ? 'phone' : 'browser'} settings, then try again.`;
    }
    if (name === 'NotFoundError') return 'No camera was found on this device.';
    return 'The scanner could not start. Please try again.';
  }
</script>

<dialog bind:this={dialog} aria-label="Scan barcodes" {onclose}>
  <div class="top">
    <h2>Scan barcodes</h2>
    <button class="done" onclick={() => dialog.close()}>Done</button>
  </div>

  {#if !failed}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={video} playsinline muted></video>
  {/if}

  <div class="message">
    <p role="status">
      {message}
      {#if unknownBarcode}<a href="/">Search for the paint by name</a> instead.{/if}
      {#if ownedAlready}Is this another bottle?{/if}
    </p>
    {#if ownedAlready}
      <button class="button" onclick={addAnother}>Add another</button>
    {/if}
  </div>

  <ul>
    {#each scanned as paint (paintKey(paint))}
      <li>
        <ColorSwatch hex={paint.hex} />
        <span class="paint">
          <span class="name">{paint.name}</span>
          <span class="range">{paint.range}</span>
        </span>
        <PaintCount {paint} />
        <SaveButtons {paint} />
      </li>
    {/each}
  </ul>
</dialog>

<style>
  dialog {
    width: min(100%, 440px);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0 auto;
    padding: calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));
    border: none;
    background: var(--bg);
    color: var(--fg);
    overflow-y: auto;
  }
  dialog::backdrop {
    background: rgba(0, 0, 0, 0.7);
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  h2 {
    font-size: 16px;
    font-weight: 600;
  }

  .done {
    padding: 8px 14px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 500;
  }
  .done:hover {
    background: var(--bg-hover);
  }

  video {
    display: block;
    width: 100%;
    /* Leaves room for the scanned paints on short screens. */
    max-height: 50dvh;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: var(--radius);
    outline: 4px solid transparent;
    background: #000;
  }

  .message {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    /* As high as with the button, so that the list stays in place. */
    min-height: 64px;
    padding: 10px 4px;
    font-size: 14px;
  }
  .message a {
    color: inherit;
  }

  ul {
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 4px;
    border-top: 1px solid var(--border);
  }

  .paint {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .name {
    font-size: 14px;
    font-weight: 500;
  }
  .range {
    font-size: 12px;
    color: var(--fg-muted);
  }
</style>

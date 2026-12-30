/**
 * Finds barcodes in camera images. Browsers have an API for this, but Safari and Firefox do
 * not, so every browser uses the same WebAssembly reader.
 */
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// Serve the reader from this site instead of the library's default CDN.
prepareZXingModule({ overrides: { locateFile: () => wasmUrl } });

/**
 * The product barcode in an image, as 13 digits, or null if there is none. Shorter codes, such as
 * the 8 digits on small tins, get zeros in front.
 * @param {ImageData} image
 */
export async function readBarcode(image) {
  const [result] = await readBarcodes(image, { formats: ['EAN13', 'UPCA', 'EAN8'], maxNumberOfSymbols: 1 });
  return result ? result.text.padStart(13, '0') : null;
}

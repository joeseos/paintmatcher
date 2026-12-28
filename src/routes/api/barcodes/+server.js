import { json } from '@sveltejs/kit';
import { barcodes } from '$lib/barcodes.js';
import { paintKey } from '$lib/collection-data.js';
import { paintData } from '$lib/paint-data.js';

const paints = new Map(paintData.map((paint) => [paintKey(paint), paint]));

/** The paint behind each barcode. */
const paintByBarcode = Object.fromEntries(
  Object.entries(barcodes).flatMap(([range, codesByName]) =>
    Object.entries(codesByName).flatMap(([name, codes]) =>
      codes.map((code) => [code, paints.get(paintKey({ range, name }))])
    )
  )
);

export const GET = ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=3600' });
  return json(paintByBarcode);
};

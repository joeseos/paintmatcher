import { json } from '@sveltejs/kit';
import { barcodes } from '$lib/barcodes.js';
import { paintKey } from '$lib/paint.js';
import { paintData } from '$lib/paint-data.js';

export const prerender = true;

const paints = new Map(paintData.map((paint) => [paintKey(paint), paint]));

/** The paint behind each barcode. */
const paintByBarcode = Object.fromEntries(
  Object.entries(barcodes).flatMap(([range, codesByName]) =>
    Object.entries(codesByName).flatMap(([name, codes]) =>
      codes.map((code) => [code, paints.get(paintKey({ range, name }))])
    )
  )
);

export const GET = () => json(paintByBarcode);

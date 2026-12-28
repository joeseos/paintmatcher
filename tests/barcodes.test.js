import assert from 'node:assert/strict';
import { test } from 'node:test';
import { barcodes } from '../src/lib/barcodes.js';
import { paintKey } from '../src/lib/collection-data.js';
import { paintData } from '../src/lib/paint-data.js';

const entries = Object.entries(barcodes).flatMap(([range, codesByName]) =>
  Object.entries(codesByName).map(([name, codes]) => ({ range, name, codes }))
);
const allCodes = entries.flatMap(({ codes }) => codes);

/** The last digit of a barcode is calculated from the others. @param {string} code */
function hasValidCheckDigit(code) {
  const sum = [...code].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0;
}

test('every barcode belongs to a paint in the catalog', () => {
  const catalog = new Set(paintData.map(paintKey));
  assert.deepEqual(entries.filter((entry) => !catalog.has(paintKey(entry))), []);
});

test('every barcode has 13 digits, the last of which is right', () => {
  assert.deepEqual(allCodes.filter((code) => !/^\d{13}$/.test(code) || !hasValidCheckDigit(code)), []);
});

test('no barcode belongs to two paints', () => {
  assert.equal(new Set(allCodes).size, allCodes.length);
});

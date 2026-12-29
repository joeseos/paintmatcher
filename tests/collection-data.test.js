import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  mergeCollections, paintsOn, parseCollection, serializeCollection, withPaint
} from '../src/lib/collection-data.js';
import { paintKey } from '../src/lib/paint.js';

const red = { range: 'Citadel', name: 'Red', hex: 'AA0000' };
const blue = { range: 'Vallejo', name: 'Blue', hex: '0000AA' };

test('a collection survives being saved and read back', () => {
  const entries = withPaint(withPaint({}, red, 'owned', 1), blue, 'wishlist', 2);
  assert.deepEqual(parseCollection(serializeCollection(entries)), entries);
});

test('the latest change to a paint wins, whichever side it is on', () => {
  const older = withPaint({}, red, 'wishlist', 1);
  const newer = withPaint({}, red, 'owned', 2);
  assert.deepEqual(mergeCollections(older, newer), newer);
  assert.deepEqual(mergeCollections(newer, older), newer);
});

test('changes made at the same moment merge the same way on every device', () => {
  const a = withPaint({}, red, 'wishlist', 1);
  const b = withPaint({}, red, null, 1);
  assert.deepEqual(mergeCollections(a, b), mergeCollections(b, a));
});

test('paints added on different devices are all kept', () => {
  const merged = mergeCollections(withPaint({}, red, 'owned', 1), withPaint({}, blue, 'owned', 2));
  assert.deepEqual(paintsOn(merged, 'owned').map((p) => p.name), ['Red', 'Blue']);
});

test('a removed paint is not brought back by a device that still has it', () => {
  const other = withPaint({}, red, 'owned', 1);
  const removed = withPaint(other, red, null, 2);
  assert.deepEqual(paintsOn(mergeCollections(removed, other), 'owned'), []);
});

test('a change counts as newer even when the previous one came from a clock that is ahead', () => {
  const ahead = withPaint({}, red, 'owned', 9000);
  const changed = withPaint(ahead, red, null, 1000);
  assert.equal(mergeCollections(ahead, changed)[paintKey(red)].list, null);
});

test('a saved paint keeps the type and finish that it is matched by', () => {
  const gold = { ...red, finish: /** @type {const} */ ('metallic') };
  const saved = parseCollection(serializeCollection(withPaint({}, gold, 'owned', 1)));
  assert.deepEqual(saved[paintKey(gold)], { ...gold, list: 'owned', updatedAt: 1 });
});

test('broken entries are skipped', () => {
  const good = { ...red, list: 'owned', updatedAt: 1 };
  const paints = [
    good,
    null,
    { ...blue, list: 'owned', updatedAt: 1, hex: 'red;}' },
    { ...blue, list: 'stolen', updatedAt: 1 },
    { ...blue, list: 'owned', updatedAt: '1' }
  ];
  assert.deepEqual(Object.values(parseCollection(JSON.stringify({ version: 1, paints }))), [good]);
});

test('a file that is not a collection is refused, so it is never overwritten', () => {
  assert.throws(() => parseCollection('{"hello": 1}'));
  assert.throws(() => parseCollection('not json'));
  assert.throws(() => parseCollection('{"version": 2, "paints": []}'));
});

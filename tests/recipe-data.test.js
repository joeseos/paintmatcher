import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mixHex } from '../src/lib/color-utils.js';
import {
  colorHex, discardedPhotos, emptyRecipe, isBlank, mergeRecipes, paintsIn, parseRecipes, recipeList,
  serializeRecipes, usedPhotos, withRecipe, withoutRecipe
} from '../src/lib/recipe-data.js';

const red = { range: 'Citadel', name: 'Red', hex: 'AA0000', parts: 2 };
const white = { range: 'Vallejo', name: 'White', hex: 'FFFFFF', parts: 1 };
const primer = { range: '', name: 'Grey primer', hex: null, parts: 1 };

/** @param {object} [changes] */
const recipe = (changes) => ({
  name: 'Knight',
  notes: 'Based in black',
  photos: ['done'],
  steps: [
    { id: 's1', title: 'Prime', notes: '', colors: [{ id: 'c1', paints: [primer] }], photos: [] },
    { id: 's2', title: 'Cloak', notes: 'Thin', colors: [{ id: 'c2', paints: [red, white] }], photos: ['cloak'] }
  ],
  ...changes
});

test('a recipe survives being saved and read back', () => {
  const recipes = withoutRecipe(withRecipe(withRecipe({}, 'a', recipe(), 1), 'b', recipe(), 2), 'b', 3);
  assert.deepEqual(parseRecipes(serializeRecipes(recipes)), recipes);
});

test('the latest edit wins, and keeps the date the recipe was made', () => {
  const first = withRecipe({}, 'a', recipe(), 1);
  const edited = withRecipe(first, 'a', recipe({ name: 'Squire' }), 2);
  assert.deepEqual(mergeRecipes(edited, first), edited);
  assert.deepEqual(mergeRecipes(first, edited), edited);
  assert.equal(edited.a.createdAt, 1);
});

test('edits made at the same moment merge the same way on every device', () => {
  const a = withRecipe({}, 'a', recipe(), 1);
  const b = withRecipe({}, 'a', recipe({ name: 'Squire' }), 1);
  assert.deepEqual(mergeRecipes(a, b), mergeRecipes(b, a));
});

test('a deleted recipe is not brought back, and its photos are no longer used', () => {
  const other = withRecipe({}, 'a', recipe(), 1);
  assert.deepEqual([...usedPhotos(other)], ['done', 'cloak']);
  const merged = mergeRecipes(withoutRecipe(other, 'a', 2), other);
  assert.deepEqual(recipeList(merged), []);
  assert.equal(usedPhotos(merged).size, 0);
});

test('a recipe with broken parts keeps the rest', () => {
  const [, cloak] = recipe().steps;
  const saved = {
    id: 'a',
    updatedAt: 1,
    name: 7,
    photos: ['ok', '../secret', "x' or name", null],
    steps: [null, { ...cloak, notes: undefined, colors: [{ paints: [{ ...red, hex: 'red;}', parts: -3 }, {}] }, {}] }]
  };
  const { a } = parseRecipes(JSON.stringify({ version: 1, recipes: [saved, { id: '../b', updatedAt: 1 }, 3] }));
  assert.deepEqual(a, {
    id: 'a',
    createdAt: 1,
    updatedAt: 1,
    removedPhotos: [],
    name: '',
    notes: '',
    photos: ['ok'],
    steps: [{
      id: 's2',
      title: 'Cloak',
      notes: '',
      colors: [{ id: 'color-0', paints: [{ ...red, hex: null, parts: 1 }] }],
      photos: ['cloak']
    }]
  });
});

test('steps with a missing or repeated id are told apart', () => {
  const [prime] = recipe().steps;
  const steps = [{ ...prime, id: 'step-0' }, { ...prime, id: '' }, { ...prime, id: 'step-0' }, { ...prime, id: 'step-1' }];
  const { a } = withRecipe({}, 'a', recipe({ steps }), 1);
  assert.equal(new Set(a.steps.map((/** @type {any} */ s) => s.id)).size, 4);
});

test('photos taken out of a recipe are discarded, unless another recipe uses them', () => {
  const both = withRecipe(withRecipe({}, 'a', recipe(), 1), 'b', recipe({ steps: [] }), 1);
  assert.deepEqual(discardedPhotos(both), []);
  const edited = withRecipe(both, 'a', recipe({ photos: [], steps: [] }), 2);
  assert.deepEqual(discardedPhotos(edited), ['cloak']);
  const deleted = withoutRecipe(edited, 'b', 3);
  assert.deepEqual(discardedPhotos(parseRecipes(serializeRecipes(deleted))).sort(), ['cloak', 'done']);
  assert.deepEqual(discardedPhotos(withRecipe(deleted, 'a', recipe(), 4)), []);
});

test('paints keep the type and finish that they are matched by', () => {
  const gold = { ...red, finish: 'metallic', type: 'made up' };
  const steps = [{ id: 's', title: '', notes: '', colors: [{ id: 'c', paints: [gold] }], photos: [] }];
  const { a } = withRecipe({}, 'a', recipe({ steps }), 1);
  assert.deepEqual(paintsIn(a), [{ ...red, finish: 'metallic' }]);
});

test('a file that does not hold recipes is refused, so it is never overwritten', () => {
  assert.throws(() => parseRecipes('{"paints": []}'));
  assert.throws(() => parseRecipes('not json'));
  assert.throws(() => parseRecipes('{"version": 2, "recipes": []}'));
});

test('a new recipe is blank until something is filled in', () => {
  assert.equal(isBlank(emptyRecipe()), true);
  assert.equal(isBlank({ ...emptyRecipe(), name: 'Knight' }), false);
  assert.equal(isBlank(recipe({ name: '', notes: '', photos: [] })), false);
});

test('paints used in several steps are listed once', () => {
  const steps = [...recipe().steps, ...recipe().steps];
  assert.deepEqual(paintsIn(recipe({ steps })).map((p) => p.name), ['Grey primer', 'Red', 'White']);
});

test('a mix is estimated from the paints with a known color', () => {
  assert.equal(colorHex({ id: 'c', paints: [primer] }), null);
  assert.equal(colorHex({ id: 'c', paints: [red, primer] }), 'AA0000');
  assert.equal(colorHex({ id: 'c', paints: [red, white] }), mixHex([red, white]));
});

test('mixing a color with itself does not change it', () => {
  for (const hex of ['000000', 'FFFFFF', '9A1115', '0D407F']) {
    assert.equal(mixHex([{ hex, parts: 1 }, { hex, parts: 3 }]), hex);
  }
});

test('blue and yellow make green, and dark paint dominates', () => {
  /** @param {string} hex */
  const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [r, g, b] = rgb(mixHex([{ hex: '0D407F', parts: 1 }, { hex: 'FFDD00', parts: 1 }]));
  assert.ok(g > r && g > b);
  const [grey] = rgb(mixHex([{ hex: 'FFFFFF', parts: 1 }, { hex: '000000', parts: 1 }]));
  assert.ok(grey < 0x80);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLabCache, deltaE, findMatches, hexToLab, kindLabel, matchGroup } from '../src/lib/color-utils.js';
import { paintData } from '../src/lib/paint-data.js';

const labCache = buildLabCache(paintData);

function matchesFor(range, name, opts) {
  const paint = paintData.find((p) => p.range === range && p.name === name);
  assert.ok(paint, `${range} ${name} is in the catalog`);
  return findMatches(paint, paintData, labCache, opts);
}

test('every type and finish in the catalog is a known one', () => {
  const types = [undefined, 'wash', 'contrast', 'ink', 'glaze', 'effect', 'texture', 'varnish'];
  const finishes = [undefined, 'metallic', 'fluorescent', 'gloss'];
  for (const paint of paintData) {
    assert.ok(types.includes(paint.type), `${paint.name}: ${paint.type}`);
    assert.ok(finishes.includes(paint.finish), `${paint.name}: ${paint.finish}`);
  }
});

test('a metallic only matches metallics', () => {
  const matches = matchesFor('Warhammer Colour', 'Retributor Armour');
  assert.ok(matches.length > 0);
  assert.ok(matches.every((m) => m.paint.finish === 'metallic'));
});

test('a wash only matches washes, and gloss does not split them', () => {
  const matches = matchesFor('Warhammer Colour', 'Nuln Oil');
  assert.ok(matches.every((m) => m.paint.type === 'wash'));
  assert.ok(matches.some((m) => m.paint.name === 'Nuln Oil Gloss'));
});

test('turning the filter off matches across types', () => {
  const matches = matchesFor('Warhammer Colour', 'Nuln Oil', { sameGroup: false });
  assert.ok(matches.some((m) => m.paint.name === 'Abaddon Black'));
});

test('lightness counts less between metallics only', () => {
  const dark = { range: 'A', name: 'Dark', hex: '4F5053' };
  const light = { range: 'B', name: 'Light', hex: '969696' };
  const plain = findMatches(dark, [light], new Map(), { maxDeltaE: 100 });
  const metallic = findMatches(
    { ...dark, finish: 'metallic' },
    [{ ...light, finish: 'metallic' }],
    new Map(),
    { maxDeltaE: 100 }
  );
  assert.equal(plain[0].deltaE, deltaE(hexToLab(dark.hex), hexToLab(light.hex)));
  assert.ok(metallic[0].deltaE < plain[0].deltaE);
});

test('a paint with few matches also gets its closest misses, but nothing further away', () => {
  const target = { range: 'A', name: 'Target', hex: '808080', type: 'ink' };
  const paint = (name, hex) => ({ range: 'B', name, hex, type: 'ink' });
  const matches = findMatches(target, [paint('Close', '828282'), paint('Miss', 'A0A0A0'), paint('Far', 'FF0000')], new Map());
  assert.deepEqual(matches.map((m) => [m.paint.name, m.quality]), [['Close', 'match'], ['Miss', 'poor']]);
});

test('a paint without type and finish counts as a standard opaque paint', () => {
  const paint = { range: 'A', name: 'B', hex: '000000' };
  assert.equal(matchGroup(paint), 'opaque');
  assert.equal(kindLabel(paint), 'Opaque');
  assert.equal(kindLabel({ ...paint, finish: 'metallic' }), 'Metallic');
  assert.equal(kindLabel({ ...paint, type: 'contrast', finish: 'metallic' }), 'Contrast, metallic');
});

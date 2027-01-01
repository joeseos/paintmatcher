/** Finding the paints that look most like another one. */
import { deltaE, hexToLab } from './color-utils.js';

/**
 * @typedef {import('./paint-data.js').Paint} Paint
 * @typedef {'match' | 'near' | 'poor'} MatchQuality
 * @typedef {{ paint: Paint, deltaE: number, quality: MatchQuality }} PaintMatch
 */

/**
 * Paints in the same group can stand in for each other. A metallic or fluorescent finish
 * matters more than the type, so those are groups of their own. Gloss does not split a type:
 * a gloss wash is still a fair match for a wash. Primers, textures and pigments only match their own
 * type, because a spray can, a paste or a dry powder does not replace a pot of paint. They are split
 * by finish in the same way.
 * @param {Paint} paint
 * @returns {string}
 */
function matchGroup(paint) {
  const special = paint.finish === 'metallic' || paint.finish === 'fluorescent';
  const type = paint.type ?? 'opaque';
  if (!special) return type;
  return ['primer', 'texture', 'pigment'].includes(type) ? `${type} ${paint.finish}` : paint.finish;
}

/** Up to this distance a paint counts as a match. */
export const MAX_MATCH_DELTA_E = 10;

/**
 * Classify a Delta E 2000 value.
 * @param {number} de
 * @returns {MatchQuality}
 */
function matchQuality(de) {
  if (de < 3) return "match";
  if (de <= MAX_MATCH_DELTA_E) return "near";
  return "poor";
}

/**
 * @param {Paint[]} paints
 * @returns {Map<Paint, {L: number, a: number, b: number}>}
 */
export function buildLabCache(paints) {
  return new Map(paints.map((paint) => [paint, hexToLab(paint.hex)]));
}

/** Some groups are small, so a paint with fewer matches than this also gets its closest misses. */
const MIN_RESULTS = 3;

/** Beyond this distance a paint is a different color, and not worth showing as a miss either. */
const MAX_MISS_DELTA_E = 20;

/**
 * How light a metallic looks depends on the angle it was photographed at, so the brands' hex
 * values disagree on lightness far more than on hue. Lightness counts half between metallics.
 */
const METALLIC_K_L = 2;

/**
 * Find matching paints sorted by Delta E 2000.
 * @param {Paint} target - The paint to match against
 * @param {Paint[]} candidates
 * @param {Map<Paint, {L: number, a: number, b: number}>} labCache - Has every candidate (see buildLabCache)
 * @param {{ sameGroup: boolean }} options
 *   sameGroup: only match paints of the same type and finish (see matchGroup)
 * @returns {PaintMatch[]}
 */
export function findMatches(target, candidates, labCache, { sameGroup }) {
  // A saved paint can be gone from the catalog.
  const targetLab = labCache.get(target) ?? hexToLab(target.hex);
  const targetGroup = matchGroup(target);
  const results = [];

  for (const paint of candidates) {
    if (paint === target) continue;

    const inGroup = matchGroup(paint) === targetGroup;
    if (sameGroup && !inGroup) continue;

    const bothMetallic = inGroup && target.finish === 'metallic';
    const de = deltaE(targetLab, labCache.get(paint), bothMetallic ? METALLIC_K_L : 1);

    if (de <= MAX_MISS_DELTA_E) {
      results.push({ paint, deltaE: de, quality: matchQuality(de) });
    }
  }

  results.sort((a, b) => a.deltaE - b.deltaE);
  const matchCount = results.filter((m) => m.quality !== 'poor').length;
  return results.slice(0, Math.max(matchCount, MIN_RESULTS));
}

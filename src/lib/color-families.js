/** Sorting paints into the color groups that painters talk about, such as "greens". */
import { hexToLab, hexToRgb } from './color-utils.js';

/**
 * In the order they are offered, with a typical color for the dot next to the name.
 * Metallics are a group of their own, as they are in the paint ranges.
 */
export const COLOR_FAMILIES = /** @type {const} */ ([
  { id: 'red', label: 'Reds', hex: 'C22A2A' },
  { id: 'orange', label: 'Oranges', hex: 'E8772E' },
  { id: 'yellow', label: 'Yellows', hex: 'F2C831' },
  { id: 'green', label: 'Greens', hex: '3E8E41' },
  { id: 'blue', label: 'Blues', hex: '2F6FC4' },
  { id: 'purple', label: 'Purples', hex: '7A45A8' },
  { id: 'pink', label: 'Pinks', hex: 'DE6FA1' },
  { id: 'brown', label: 'Browns', hex: '7B4B2A' },
  { id: 'skin', label: 'Skin and bone', hex: 'E3BE9B' },
  { id: 'white', label: 'Whites', hex: 'F7F7F5' },
  { id: 'grey', label: 'Greys', hex: '85888C' },
  { id: 'black', label: 'Blacks', hex: '0B0B0D' },
  { id: 'metallic', label: 'Metallics', hex: 'B9A36B' }
]);

/** @typedef {(typeof COLOR_FAMILIES)[number]['id']} ColorFamily */

/** Hue in degrees, from 0 (red) through 120 (green) and 240 (blue). */
function hueOf({ r, g, b }) {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (range === 0) return 0;
  if (max === r) return (((g - b) / range + 6) % 6) * 60;
  if (max === g) return ((b - r) / range + 2) * 60;
  return ((r - g) / range + 4) * 60;
}

/**
 * The limits are set by hand so that the groups agree with the names of the paints in the
 * catalog: most paints called "green" are in the greens, and so on.
 * @param {import('./paint-data.js').Paint} paint
 * @returns {ColorFamily}
 */
function mainFamily({ hex, finish }) {
  if (finish === 'metallic') return 'metallic';

  const { L: lightness, a, b } = hexToLab(hex);
  const strength = Math.hypot(a, b);
  const hue = hueOf(hexToRgb(hex));

  if (lightness < 8) return 'black';
  if (strength < 8) {
    if (lightness < 20) return 'black';
    return lightness > 88 ? 'white' : 'grey';
  }

  if (hue >= 66 && hue < 178) return 'green';
  // Blue-greys count as grey, but a pale blue still looks blue.
  if (hue >= 178 && hue < 244) return strength < 11 && lightness < 70 ? 'grey' : 'blue';
  if (hue >= 244 && hue < 318) return 'purple';
  if (hue >= 318 && hue < 345) return lightness < 34 ? 'purple' : 'pink';

  // What is left runs from red to yellow. There, dull and dark colors look brown, and pale
  // ones look like skin or bone.
  if (hue >= 345 || hue < 12) {
    if (lightness > 58) return hue >= 345 || strength > 35 ? 'pink' : 'skin';
    return strength < 26 ? 'brown' : 'red';
  }
  if (hue >= 35 && lightness > 60 && strength > 45) return 'yellow';
  if (lightness > 58 && strength <= 45) return 'skin';
  if (lightness > 48 && strength > 52) return 'orange';
  if (hue < 20 && strength > 48) return 'red';
  return hue >= 54 ? 'green' : 'brown';
}

/** Groups with paints that are also used for skin. @type {readonly ColorFamily[]} */
const SKIN_COLORS = ['red', 'orange', 'pink', 'brown'];

/**
 * The groups that a paint is in. Darker skin tones are in two: a mid-brown skin tone is also a
 * brown. A paint counts as one by its color, or by a name such as "Dark Flesh".
 * @param {import('./paint-data.js').Paint} paint
 * @returns {ColorFamily[]}
 */
export function colorFamilies(paint) {
  const family = mainFamily(paint);
  if (!SKIN_COLORS.includes(family)) return [family];

  const { L: lightness, a, b } = hexToLab(paint.hex);
  const hue = hueOf(hexToRgb(paint.hex));
  const looksLikeSkin = hue >= 5 && hue < 30 && lightness > 42 && Math.hypot(a, b) < 45;
  return looksLikeSkin || /flesh|\bskin/i.test(paint.name) ? [family, 'skin'] : [family];
}

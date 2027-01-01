/** What every paint has in common, from the catalog or saved. */

/** @typedef {import('./paint-data.js').Paint} Paint */

const TYPE_LABELS = {
  opaque: 'Opaque',
  wash: 'Wash',
  contrast: 'Contrast',
  ink: 'Ink',
  glaze: 'Glaze',
  effect: 'Effect',
  texture: 'Texture',
  pigment: 'Pigment',
  varnish: 'Varnish',
  primer: 'Primer',
};

const FINISH_LABELS = {
  standard: '',
  metallic: 'Metallic',
  fluorescent: 'Fluorescent',
  gloss: 'Gloss',
};

/**
 * Type and finish as text, e.g. "Wash", "Metallic" or "Contrast, metallic".
 * @param {Paint} paint
 * @returns {string}
 */
export function kindLabel(paint) {
  const type = TYPE_LABELS[paint.type ?? 'opaque'];
  const finish = FINISH_LABELS[paint.finish ?? 'standard'];
  if (!finish) return type;
  return paint.type ? `${type}, ${finish.toLowerCase()}` : finish;
}

/** The most parts of a paint in a mix, and the most bottles of a paint in the collection. */
export const MAX_AMOUNT = 99;

/** A whole number from 1 to MAX_AMOUNT, whatever was saved. @param {unknown} value */
export function cleanAmount(value) {
  const amount = Math.round(Number(value));
  return amount >= 1 ? Math.min(amount, MAX_AMOUNT) : 1;
}

/** A paint is known by its range and name. @param {{ range: string, name: string }} paint */
export function paintKey(paint) {
  return `${paint.range}|${paint.name}`;
}

/** @param {unknown} value @returns {value is string} */
export function isHex(value) {
  return typeof value === 'string' && /^[0-9a-f]{6}$/i.test(value);
}

/**
 * Contrast paints were part of Warhammer Colour before 2026-12-30, and may be saved that way.
 * Two of them were also saved as another type.
 * @param {{ range: string, name: string, type?: string }} paint
 */
function currentRange({ range, name, type }) {
  const isContrast = type === 'contrast' || name === 'Hexwraith Flame' || name === 'Nighthaunt Gloom';
  return range === 'Warhammer Colour' && isContrast ? 'Warhammer Contrast' : range;
}

/**
 * Just the paint, without anything else the object holds. A type or finish that this
 * version does not know is left out, and a range that has moved gets its current name.
 * @template {Omit<Paint, 'hex'> & { hex: string | null }} T
 * @param {T} paint
 * @returns {Pick<T, 'range' | 'name' | 'hex' | 'type' | 'finish'>}
 */
export function copyPaint({ range, name, hex, type, finish }) {
  return {
    range: currentRange({ range, name, type }),
    name,
    hex,
    ...(type && Object.hasOwn(TYPE_LABELS, type) && { type }),
    ...(finish && Object.hasOwn(FINISH_LABELS, finish) && { finish })
  };
}

/** The search page, opened on this paint. @param {{ range: string, name: string }} paint */
export function matchLink({ range, name }) {
  return `/?${new URLSearchParams({ range, name })}`;
}

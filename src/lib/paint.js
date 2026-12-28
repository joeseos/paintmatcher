/** What every kind of saved paint has in common. */
import { FINISH_LABELS, TYPE_LABELS } from './color-utils.js';

/** @typedef {import('./paint-data.js').Paint} Paint */

/** A paint is known by its range and name. @param {{ range: string, name: string }} paint */
export function paintKey(paint) {
  return `${paint.range}|${paint.name}`;
}

/** @param {unknown} value @returns {value is string} */
export function isHex(value) {
  return typeof value === 'string' && /^[0-9a-f]{6}$/i.test(value);
}

/**
 * Just the paint, without anything else the object holds. A type or finish that this
 * version does not know is left out.
 * @template {Omit<Paint, 'hex'> & { hex: string | null }} T
 * @param {T} paint
 * @returns {Pick<T, 'range' | 'name' | 'hex' | 'type' | 'finish'>}
 */
export function copyPaint({ range, name, hex, type, finish }) {
  return {
    range,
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

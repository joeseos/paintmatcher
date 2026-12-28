/**
 * Painting recipes as plain data: reading, changing and merging them.
 * Nothing here touches the browser or the network, so it can be tested on its own.
 *
 * A recipe is saved as a whole, so when it is edited on two devices, the latest edit wins.
 * Deleting one keeps a marker, so that a second device does not bring it back.
 *
 * Photos are kept apart from the recipes (see photos.svelte.js), which only hold their ids.
 *
 * Paints carry their own copy of the hex, like in the collection. `hex` is null for
 * something the visitor typed in themselves, such as a primer or a medium.
 *
 * @typedef {{ range: string, name: string, hex: string | null, parts: number }} Ingredient
 * @typedef {{ id: string, paints: Ingredient[] }} Color One paint, or several mixed together.
 * @typedef {{ id: string, title: string, notes: string, colors: Color[], photos: string[] }} Step
 * @typedef {{ name: string, notes: string, photos: string[], steps: Step[] }} RecipeContent
 * @typedef {RecipeContent & { id: string, createdAt: number, updatedAt: number, deleted?: false }} Recipe
 * @typedef {{ id: string, updatedAt: number, deleted: true }} DeletedRecipe
 * @typedef {Record<string, Recipe | DeletedRecipe>} Recipes
 */
import { mixHex } from './color-utils.js';
import { changeTime, mergeLatest } from './merge.js';

export const FILE_VERSION = 1;
export const MAX_PARTS = 99;

/** Ids end up in file names, so nothing else is let through. @param {unknown} value */
const isId = (value) => typeof value === 'string' && /^[0-9a-z-]{1,64}$/i.test(value);

export const newId = () => crypto.randomUUID();

/** @returns {Step} */
export const emptyStep = () => ({ id: newId(), title: '', notes: '', colors: [], photos: [] });

/** @returns {RecipeContent} */
export const emptyRecipe = () => ({ name: '', notes: '', photos: [], steps: [emptyStep()] });

// Reading is forgiving inside a recipe: a part that makes no sense is emptied or left out,
// rather than losing the whole recipe.

/** @param {unknown} value @returns {any[]} */
const list = (value) =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : [];
/** @param {unknown} value */
const text = (value) => (typeof value === 'string' ? value : '');
/** @param {unknown} value @returns {string[]} */
const photoIds = (value) => (Array.isArray(value) ? [...new Set(value.filter(isId))] : []);
/** @param {unknown} value */
const partCount = (value) => {
  const parts = Math.round(Number(value));
  return parts >= 1 ? Math.min(parts, MAX_PARTS) : 1;
};

/**
 * Lists on the page are keyed by id, so each one must be there and be unique.
 * @template {{ id: unknown }} T
 * @param {T[]} items
 * @param {string} prefix
 * @returns {(T & { id: string })[]}
 */
function withIds(items, prefix) {
  const seen = new Set();
  return items.map((item, index) => {
    const id = isId(item.id) && !seen.has(item.id) ? String(item.id) : `${prefix}-${index}`;
    seen.add(id);
    return { ...item, id };
  });
}

/** @param {any} data @returns {RecipeContent} */
export function cleanContent(data) {
  return {
    name: text(data.name),
    notes: text(data.notes),
    photos: photoIds(data.photos),
    steps: withIds(list(data.steps), 'step').map((step) => ({
      id: step.id,
      title: text(step.title),
      notes: text(step.notes),
      colors: withIds(list(step.colors), 'color')
        .map((color) => ({
          id: color.id,
          paints: list(color.paints)
            .filter((paint) => text(paint.name) !== '')
            .map((paint) => ({
              range: text(paint.range),
              name: paint.name,
              hex: /^[0-9a-f]{6}$/i.test(text(paint.hex)) ? paint.hex : null,
              parts: partCount(paint.parts)
            }))
        }))
        .filter((color) => color.paints.length > 0),
      photos: photoIds(step.photos)
    }))
  };
}

/**
 * Read saved recipes. A file that does not hold recipes throws, so that the caller never
 * overwrites it by mistake.
 * @param {string} source
 * @returns {Recipes}
 */
export function parseRecipes(source) {
  const data = JSON.parse(source);
  if (!data || !Array.isArray(data.recipes)) throw new Error('Not Paint Matcher recipes');
  if (data.version > FILE_VERSION) throw new Error('Recipes were saved by a newer version');

  /** @type {Recipes} */
  const recipes = {};
  for (const item of list(data.recipes)) {
    const { id, updatedAt } = item;
    if (!isId(id) || !Number.isFinite(updatedAt)) continue;
    recipes[id] = item.deleted === true
      ? { id, updatedAt, deleted: true }
      : {
          id,
          createdAt: Number.isFinite(item.createdAt) ? item.createdAt : updatedAt,
          updatedAt,
          ...cleanContent(item)
        };
  }
  return recipes;
}

/**
 * Sorted, so that the same recipes always give the same text.
 * @param {Recipes} recipes
 */
export function serializeRecipes(recipes) {
  const sorted = Object.keys(recipes).sort().map((id) => recipes[id]);
  return JSON.stringify({ app: 'Paint Matcher', version: FILE_VERSION, recipes: sorted }, null, 2);
}

/**
 * @param {Recipes} a
 * @param {Recipes} b
 * @returns {Recipes}
 */
export function mergeRecipes(a, b) {
  return mergeLatest(a, b, (recipe) => JSON.stringify(recipe));
}

/**
 * @param {Recipes} recipes
 * @param {string} id
 * @param {RecipeContent} content
 * @param {number} now
 * @returns {Recipes}
 */
export function withRecipe(recipes, id, content, now) {
  const previous = recipes[id];
  const createdAt = previous && !previous.deleted ? previous.createdAt : now;
  const updatedAt = changeTime(previous, now);
  return { ...recipes, [id]: { id, createdAt, updatedAt, ...cleanContent(content) } };
}

/**
 * @param {Recipes} recipes
 * @param {string} id
 * @param {number} now
 * @returns {Recipes}
 */
export function withoutRecipe(recipes, id, now) {
  return { ...recipes, [id]: { id, updatedAt: changeTime(recipes[id], now), deleted: true } };
}

/** The recipes that are not deleted, latest edit first. @param {Recipes} recipes */
export function recipeList(recipes) {
  return Object.values(recipes)
    .filter((recipe) => !recipe.deleted)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/** Whether nothing has been filled in yet. @param {RecipeContent} content */
export function isBlank({ name, notes, photos, steps }) {
  return (
    !name.trim() && !notes.trim() && !photos.length &&
    steps.every((s) => !s.title.trim() && !s.notes.trim() && !s.colors.length && !s.photos.length)
  );
}

/** Every photo in a recipe: the finished miniature first, then step by step. @param {RecipeContent} recipe */
export function photosIn(recipe) {
  return [...recipe.photos, ...recipe.steps.flatMap((step) => step.photos)];
}

/** Every photo that a recipe still uses. @param {Recipes} recipes @returns {Set<string>} */
export function usedPhotos(recipes) {
  return new Set(recipeList(recipes).flatMap(photosIn));
}

/** Every paint in a recipe, once, in the order they are used. @param {RecipeContent} recipe */
export function paintsIn(recipe) {
  /** @type {Map<string, Ingredient>} */
  const paints = new Map();
  for (const paint of recipe.steps.flatMap((s) => s.colors).flatMap((c) => c.paints)) {
    const key = `${paint.range}|${paint.name}`;
    if (!paints.has(key)) paints.set(key, paint);
  }
  return [...paints.values()];
}

/** What a color looks like, or null when none of its paints has a known color. @param {Color} color */
export function colorHex(color) {
  const known = color.paints.filter((paint) => paint.hex !== null);
  if (known.length < 2) return known[0]?.hex ?? null;
  return mixHex(known.map((paint) => ({ hex: String(paint.hex), parts: paint.parts })));
}

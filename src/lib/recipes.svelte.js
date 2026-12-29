/** The visitor's painting recipes. */
import { paintKey } from './paint.js';
import {
  mergeRecipes, paintsIn, parseRecipes, recipeList, serializeRecipes, withRecipe, withoutRecipe
} from './recipe-data.js';
import { savedDocument } from './saved-document.svelte.js';

/** @typedef {import('./recipe-data.js').RecipeContent} RecipeContent */

export const recipesDocument = savedDocument({
  storageKey: 'paint-matcher-recipes',
  fileName: 'paint-matcher-recipes.json',
  parse: parseRecipes,
  serialize: serializeRecipes,
  merge: mergeRecipes
});

export const recipes = {
  get list() {
    return recipeList(recipesDocument.entries);
  },
  get loaded() {
    return recipesDocument.loaded;
  },

  /** @param {string} id */
  get(id) {
    const recipe = recipesDocument.entries[id];
    return recipe && !recipe.deleted ? recipe : null;
  },

  /** @param {string} id */
  isDeleted(id) {
    return Boolean(recipesDocument.entries[id]?.deleted);
  },

  /** A paint with a known color that is used in a recipe. @param {string} key */
  findPaint(key) {
    return recipes.list.flatMap(paintsIn).find((paint) => paint.hex && paintKey(paint) === key);
  },

  /**
   * @param {string} id
   * @param {RecipeContent} content
   */
  save(id, content) {
    recipesDocument.change(withRecipe(recipesDocument.entries, id, content, Date.now()));
  },

  /** @param {string} id */
  remove(id) {
    recipesDocument.change(withoutRecipe(recipesDocument.entries, id, Date.now()));
  }
};

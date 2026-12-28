import { redirect } from '@sveltejs/kit';
import { newId } from '$lib/recipe-data.js';

/** A new recipe has its own address from the start, so that Back and Reload return to it. */
export function load() {
  redirect(307, `/recipes/${newId()}/edit?new`);
}

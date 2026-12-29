import { redirect } from '@sveltejs/kit';
import { newId } from '$lib/recipe-data.js';

/** Each visit needs an id of its own, so this cannot be built ahead of time. */
export const prerender = false;

/** A new recipe has its own address from the start, so that Back and Reload return to it. */
export function load() {
  redirect(307, `/recipes/${newId()}/edit?new`);
}

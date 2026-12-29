import { json } from '@sveltejs/kit';
import { paintData } from '$lib/paint-data.js';

export const prerender = true;

export const GET = () => json(paintData);

import { configuredProviders } from '$lib/server/providers.js';

/** Loaded here and not per page, so that switching between pages does not wait for the server. */
export const load = () => ({ providers: configuredProviders() });

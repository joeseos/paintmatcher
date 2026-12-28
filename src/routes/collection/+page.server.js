import { configuredProviders } from '$lib/server/providers.js';

export const load = () => ({ providers: configuredProviders() });

import { configuredProviders } from '$lib/server/providers.js';

export const load = () => ({ canSync: configuredProviders().length > 0 });

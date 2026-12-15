import { ApiClient } from '@proxigaz/api';

/**
 * Public, token-free client for the buyer surface. Dev traffic goes through
 * the Vite proxy (same origin) so 429s and error bodies survive the browser;
 * production talks to the API host directly.
 */
export const api = new ApiClient({
  baseUrl:
    import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? '/pg-api' : 'http://localhost:8080'),
});

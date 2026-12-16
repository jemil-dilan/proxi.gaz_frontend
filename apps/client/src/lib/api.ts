import { ApiClient } from '@proxigaz/api';

/**
 * Public, token-free client for the buyer surface. All traffic goes through
 * the same-origin /pg-api path — the Vite proxy in dev, the Vercel rewrite
 * (edge proxy to the API host) in production — so no CORS preflight ever
 * blocks a call and error problem bodies survive.
 */
export const api = new ApiClient({
  baseUrl:
    import.meta.env.VITE_API_BASE_URL ?? '/pg-api',
});

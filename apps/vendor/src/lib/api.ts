import { ApiClient } from '@proxigaz/api';

/**
 * Vendor API client. All traffic goes through the same-origin /pg-api path —
 * the Vite proxy in dev, the Vercel edge rewrite in production — so CORS
 * preflight never blocks a call. The opaque session token rides on every
 * call via the 'vendor' realm.
 */
export const api = new ApiClient({
  baseUrl:
    import.meta.env.VITE_API_BASE_URL ?? '/pg-api',
});

const SESSION_KEY = 'proxigaz.vendor.sessionToken';

export function storeVendorToken(token: string): void {
  localStorage.setItem(SESSION_KEY, token);
  api.setToken('vendor', token);
}

export function loadVendorToken(): void {
  const token = localStorage.getItem(SESSION_KEY);
  if (token) api.setToken('vendor', token);
}

export function clearVendorToken(): void {
  localStorage.removeItem(SESSION_KEY);
  api.setToken('vendor', null);
}

export function hasVendorToken(): boolean {
  return api.getToken('vendor') !== undefined;
}

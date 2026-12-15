import { ApiClient } from '@proxigaz/api';

/**
 * Vendor API client. Dev traffic goes through the Vite proxy (same origin)
 * because the live backend rejects CORS preflight from localhost; production
 * talks to the API host directly. The opaque session token rides on every
 * call via the 'vendor' realm.
 */
export const api = new ApiClient({
  baseUrl:
    import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? '/pg-api' : 'http://localhost:8080'),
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

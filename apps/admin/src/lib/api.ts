import { ApiClient } from '@proxigaz/api';

export const api = new ApiClient({
  // Dev defaults to the Vite proxy path (same origin, no CORS); production
  // and any explicit override use the API host directly.
  baseUrl:
    import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? '/pg-api' : 'http://localhost:8080'),
  onAuthExpired: (realm) => {
    if (realm === 'admin') clearAdminToken();
  },
});

const JWT_KEY = 'proxigaz.admin.jwt';

let token: string | null = null;
const listeners = new Set<() => void>();

export function getAdminToken(): string | null {
  return token;
}

export function storeAdminToken(next: string): void {
  token = next;
  localStorage.setItem(JWT_KEY, next);
  api.setToken('admin', next);
  for (const listener of listeners) listener();
}

export function clearAdminToken(): void {
  token = null;
  localStorage.removeItem(JWT_KEY);
  api.setToken('admin', null);
  for (const listener of listeners) listener();
}

export function subscribeToAdminToken(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Restore the token before the first render so guards see it.
token = localStorage.getItem(JWT_KEY);
if (token) api.setToken('admin', token);

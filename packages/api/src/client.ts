import { ApiError, NetworkError } from './errors';
import type { ProblemDTO } from './types';

export type AuthRealm = 'admin' | 'vendor';

export interface ApiClientOptions {
  baseUrl: string;
  /** Called on 401 so the app can clear credentials and route to login. */
  onAuthExpired?: (realm: AuthRealm) => void;
  fetch?: typeof fetch;
}

const PROBLEM_CONTENT_TYPE = 'application/problem+json';

export class ApiClient {
  private readonly baseUrl: string;
  private readonly onAuthExpired?: (realm: AuthRealm) => void;
  private readonly doFetch: typeof fetch;
  private tokens: Partial<Record<AuthRealm, string>> = {};

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.onAuthExpired = options.onAuthExpired;
    this.doFetch = options.fetch ?? fetch.bind(globalThis);
  }

  setToken(realm: AuthRealm, token: string | null): void {
    if (token === null) {
      delete this.tokens[realm];
    } else {
      this.tokens[realm] = token;
    }
  }

  getToken(realm: AuthRealm): string | undefined {
    return this.tokens[realm];
  }

  url(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  async request<TResponse>(
    method: string,
    path: string,
    options: {
      realm?: AuthRealm | null;
      query?: Record<string, string | number | boolean | undefined>;
      body?: unknown;
    } = {},
  ): Promise<TResponse> {
    // Relative base URLs (dev proxy) resolve against the current page origin.
    const url = new URL(this.url(path), globalThis.location?.href);
    for (const [key, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    const headers: Record<string, string> = {};
    const realm = options.realm;
    if (realm) {
      const token = this.tokens[realm];
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    let response: Response;
    try {
      response = await this.doFetch(url.toString(), {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    } catch (cause) {
      throw new NetworkError(cause);
    }

    if (response.status === 204 || response.status === 201 && (await isEmptyBody(response))) {
      return undefined as TResponse;
    }

    if (!response.ok) {
      if (response.status === 401 && realm) {
        this.onAuthExpired?.(realm);
      }
      throw await this.toApiError(response);
    }

    const contentType = response.headers.get('Content-Type') ?? '';
    if (contentType.includes('application/json')) {
      const text = await response.text();
      // 200 with an empty JSON body (e.g. void mutations) is not an error.
      if (text.length === 0) return undefined as TResponse;
      return JSON.parse(text) as TResponse;
    }
    return undefined as TResponse;
  }

  private async toApiError(response: Response): Promise<ApiError> {
    const contentType = response.headers.get('Content-Type') ?? '';
    let problem: ProblemDTO | null = null;
    if (contentType.includes(PROBLEM_CONTENT_TYPE) || contentType.includes('application/json')) {
      try {
        const parsed = (await response.json()) as ProblemDTO;
        if (parsed && typeof parsed === 'object' && 'status' in parsed) {
          problem = parsed;
        }
      } catch {
        problem = null;
      }
    }
    const retryAfter = response.headers.get('Retry-After');
    const retryAfterSeconds = retryAfter === null ? null : Number.parseInt(retryAfter, 10);
    return new ApiError({
      status: response.status,
      problem,
      retryAfterSeconds: Number.isNaN(retryAfterSeconds) ? null : retryAfterSeconds,
    });
  }
}

async function isEmptyBody(response: Response): Promise<boolean> {
  const text = await response.text();
  return text.length === 0;
}

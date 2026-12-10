import type { ProblemDTO } from './types';

/**
 * Application error codes from the contract's ProblemDTO `code` field.
 * The set grows with the backend: unknown codes must not break the UI,
 * they render as a generic error with the raw code attached.
 */
export const KNOWN_ERROR_CODES = [
  'PROXIGAZ-400-001',
  'PROXIGAZ-401-001',
  'PROXIGAZ-403-001',
  'PROXIGAZ-403-002', // vendor inactive
  'PROXIGAZ-404-001',
  'PROXIGAZ-404-002',
  'PROXIGAZ-404-003', // vendor brand offer not found / not yours
  'PROXIGAZ-409-001',
  'PROXIGAZ-409-002',
  'PROXIGAZ-409-003', // brand name already used
  'PROXIGAZ-409-004', // vendor already sells this brand and size
  'PROXIGAZ-422-001', // brand unknown or inactive
  'PROXIGAZ-429-001',
  'PROXIGAZ-500-001',
] as const;

export type KnownErrorCode = (typeof KNOWN_ERROR_CODES)[number];

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDTO | null;
  /** Raw `PROXIGAZ-xxx-yyy` code, or null when the body was not a ProblemDTO. */
  readonly code: string | null;
  /** Seconds to wait before retrying, from the Retry-After header on 429. */
  readonly retryAfterSeconds: number | null;
  /** Field-level validation errors when the problem carries them. */
  readonly fieldErrors: { field: string; message: string }[];

  constructor(args: {
    status: number;
    problem: ProblemDTO | null;
    retryAfterSeconds: number | null;
  }) {
    const problem = args.problem;
    super(problem?.detail ?? problem?.title ?? `HTTP ${args.status}`);
    this.name = 'ApiError';
    this.status = args.status;
    this.problem = problem;
    this.code = problem?.code ?? null;
    this.retryAfterSeconds = args.retryAfterSeconds;
    this.fieldErrors = (problem?.errors ?? [])
      .filter((e): e is { field: string; message: string } =>
        typeof e?.field === 'string' && typeof e?.message === 'string',
      );
  }

  get correlationId(): string | null {
    return this.problem?.correlationId ?? null;
  }
}

export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Network unreachable');
    this.name = 'NetworkError';
    this.cause = cause;
  }
}

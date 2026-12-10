import type { ReactNode } from 'react';

export function Pill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'danger' | 'brand' | 'warning';
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-[var(--pg-surface-sunken)] text-[var(--pg-ink-muted)]',
    success: 'bg-[var(--pg-success-soft)] text-[var(--pg-success)]',
    danger: 'bg-[var(--pg-danger-soft)] text-[var(--pg-danger)]',
    brand: 'bg-[var(--pg-green-soft)] text-[var(--pg-green)]',
    warning: 'bg-[var(--pg-warning-soft)] text-[var(--pg-ink-accent-strong)]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[var(--pg-radius-pill)] px-2.5 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)] ${className}`}
    />
  );
}

/** Two-option segmented control with a sliding thumb. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex rounded-[var(--pg-radius-pill)] bg-[var(--pg-surface-sunken)] p-1"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(option.value)}
            className={`pg-pressable flex min-h-[var(--pg-tap-min)] flex-1 items-center justify-center gap-1.5 rounded-[var(--pg-radius-pill)] px-4 text-sm font-medium transition-colors duration-[var(--pg-duration-fast)] ${
              active
                ? 'bg-[var(--pg-surface-card)] text-[var(--pg-green)] shadow-[var(--pg-shadow-1)]'
                : 'text-[var(--pg-ink-muted)]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mb-1 h-10 w-10 text-[var(--pg-ink-muted)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <circle cx="11" cy="11" r="7" />
        <line x1="16.5" y1="16.5" x2="21" y2="21" />
      </svg>
      <p className="font-medium">{title}</p>
      {hint ? <p className="text-sm text-[var(--pg-ink-muted)]">{hint}</p> : null}
    </div>
  );
}

export function ErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <p className="text-sm text-[var(--pg-ink-muted)]">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="pg-pressable min-h-[var(--pg-tap-min)] rounded-[var(--pg-radius-md)] bg-[var(--pg-green-soft)] px-4 py-2 text-sm font-medium text-[var(--pg-green)]"
        >
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

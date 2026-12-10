import type { ReactNode } from 'react';

const pillTones = {
  success: 'bg-[var(--pg-green-soft)] text-[var(--pg-green)]',
  warning: 'bg-[var(--pg-amber-soft)] text-[var(--pg-ink-accent-strong)]',
  danger: 'bg-[var(--pg-danger-soft)] text-[var(--pg-danger)]',
  neutral: 'bg-[var(--pg-anthracite)]/8 text-[var(--pg-ink-muted)]',
  info: 'bg-[var(--pg-surface-sunken)] text-[var(--pg-ink)]',
} as const;

export function Pill({ tone = 'neutral', children }: { tone?: keyof typeof pillTones; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-[var(--pg-radius-pill)] px-2.5 py-0.5 text-xs font-medium ${pillTones[tone]}`}>
      {children}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-[var(--pg-radius-md)] bg-[var(--pg-anthracite)]/8 ${className}`} />;
}

export function EmptyState({ title, hint, icon }: { title: string; hint: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      {icon ?? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-10 w-10 text-[var(--pg-anthracite)]/30" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
        </svg>
      )}
      <p className="text-sm font-medium">{title}</p>
      <p className="max-w-xs text-xs text-[var(--pg-ink-muted)]">{hint}</p>
    </div>
  );
}

export function ErrorState({ message, retryLabel, onRetry }: { message: string; retryLabel: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--pg-radius-lg)] bg-[var(--pg-danger-soft)] px-4 py-8 text-center">
      <p className="max-w-xs text-sm text-[var(--pg-danger)]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="pg-pressable min-h-[var(--pg-tap-min)] rounded-[var(--pg-radius-md)] border border-[var(--pg-danger)]/30 px-4 py-2 text-sm font-medium text-[var(--pg-danger)]"
      >
        {retryLabel}
      </button>
    </div>
  );
}

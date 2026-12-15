import { type ReactNode } from 'react';
import { useI18n } from '@proxigaz/i18n';

// ---------------------------------------------------------------- Layout bits

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[var(--pg-text-2xl)] font-semibold">{title}</h1>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] shadow-[var(--pg-shadow-1)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Pill({
  tone = 'neutral',
  children,
}: {
  tone?: 'success' | 'danger' | 'warning' | 'neutral' | 'brand';
  children: ReactNode;
}) {
  const tones = {
    success: 'bg-[var(--pg-success-soft)] text-[var(--pg-success)]',
    danger: 'bg-[var(--pg-danger-soft)] text-[var(--pg-danger)]',
    warning: 'bg-[var(--pg-warning-soft)] text-[var(--pg-ink-accent-strong)]',
    neutral: 'bg-[var(--pg-surface-sunken)] text-[var(--pg-ink-muted)]',
    brand: 'bg-[var(--pg-green)] text-[var(--pg-ink-on-brand)]',
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[var(--pg-radius-pill)] px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------- Forms

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[var(--pg-ink)]">{label}</span>
      {children}
      {hint && !error ? (
        <span className="mt-1 block text-xs text-[var(--pg-ink-muted)]">{hint}</span>
      ) : null}
      {error ? (
        <span role="alert" className="mt-1 block text-xs font-medium text-[var(--pg-danger)]">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export const inputClass =
  'pg-input';

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex min-h-[var(--pg-tap-min)] cursor-pointer items-center gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 rounded-[var(--pg-radius-sm)] accent-[var(--pg-green)]"
      />
      {label}
    </label>
  );
}

// ------------------------------------------------------------- States & table

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="px-6 py-12 text-center text-sm text-[var(--pg-ink-muted)]">{message}</div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPrevious,
  onNext,
}: {
  page: number;
  totalPages: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const { t } = useI18n();
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-[var(--pg-anthracite)]/10 px-4 py-3">
      <button
        type="button"
        onClick={onPrevious}
        disabled={page === 0}
        className="pg-btn rounded-[var(--pg-radius-md)] border border-transparent px-3 py-2 text-sm font-medium text-[var(--pg-ink-link)] transition-colors duration-[var(--pg-duration-fast)] hover:bg-[var(--pg-green-soft)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {t('pagination.previous')}
      </button>
      <span className="text-sm text-[var(--pg-ink-muted)]">
        {t('pagination.page', { page: page + 1, total: totalPages })}
      </span>
      <button
        type="button"
        onClick={onNext}
        disabled={page >= totalPages - 1}
        className="pg-btn rounded-[var(--pg-radius-md)] border border-transparent px-3 py-2 text-sm font-medium text-[var(--pg-ink-link)] transition-colors duration-[var(--pg-duration-fast)] hover:bg-[var(--pg-green-soft)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {t('pagination.next')}
      </button>
    </div>
  );
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  danger = false,
  pending = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[var(--pg-z-sheet)] flex items-center justify-center bg-[var(--pg-anthracite)]/50 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-[var(--pg-radius-lg)] bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-3)]"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-[var(--pg-text-lg)] font-semibold">{title}</h2>
        <div className="mt-2 text-sm text-[var(--pg-ink-muted)]">{children}</div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="pg-btn min-h-[44px] rounded-[var(--pg-radius-md)] border border-[var(--pg-anthracite)]/20 px-4 text-sm font-medium transition-colors duration-[var(--pg-duration-fast)] hover:border-[var(--pg-anthracite)]/40"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            aria-busy={pending || undefined}
            className={`pg-btn min-h-[44px] rounded-[var(--pg-radius-md)] px-4 text-sm font-medium text-white transition-all duration-[var(--pg-duration-fast)] active:scale-[0.98] disabled:opacity-50 ${
              danger ? 'bg-[var(--pg-danger)] hover:brightness-90' : 'bg-[var(--pg-green)] hover:bg-[var(--pg-green-strong)]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

import { type ReactNode } from 'react';

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  type?: 'button' | 'submit';
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
}

const base =
  'pg-btn' +
  ' inline-flex items-center justify-center gap-2 rounded-[var(--pg-radius-md)]' +
  ' font-[var(--pg-font-ui)] font-medium transition-all duration-[var(--pg-duration-normal)]' +
  ' ease-[var(--pg-ease-out)] cursor-pointer select-none border' +
  ' min-h-[var(--pg-tap-min)] disabled:opacity-50 disabled:cursor-not-allowed' +
  ' focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-focus-ring)]';

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--pg-green)] text-[var(--pg-ink-on-brand)] border-transparent' +
    ' hover:bg-[var(--pg-green-strong)] active:scale-[0.98]',
  secondary:
    'bg-[var(--pg-surface-card)] text-[var(--pg-ink)] border-[var(--pg-anthracite)]/20' +
    ' hover:border-[var(--pg-anthracite)]/40 active:scale-[0.98]',
  ghost:
    'bg-transparent text-[var(--pg-ink-link)] border-transparent' +
    ' hover:bg-[var(--pg-green-soft)] active:scale-[0.98]',
  danger:
    'bg-[var(--pg-danger)] text-white border-transparent' +
    ' hover:brightness-90 active:scale-[0.98]',
};

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  md: 'px-4 text-[var(--pg-text-sm)]',
  lg: 'px-6 text-[var(--pg-text-md)]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  className,
  onClick,
  children,
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${base} ${variants[variant]} ${sizes[size]}${className ? ` ${className}` : ''}`}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {children}
    </button>
  );
}

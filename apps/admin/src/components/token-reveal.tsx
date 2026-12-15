import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';

/** One-time credential reveal — the API returns the raw token exactly once. */
export function TokenRevealDialog({
  token,
  message,
  onClose,
}: {
  token: string;
  message?: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      toast.success(t('tokenReveal.copied'));
    } catch {
      // Clipboard unavailable (insecure context): fall back to manual selection.
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('tokenReveal.title')}
      className="fixed inset-0 z-[var(--pg-z-sheet)] flex items-center justify-center bg-[var(--pg-anthracite)]/50 p-4"
    >
      <div className="w-full max-w-md rounded-[var(--pg-radius-lg)] bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-3)]">
        <h2 className="text-[var(--pg-text-lg)] font-semibold">{t('tokenReveal.title')}</h2>
        <p className="mt-2 text-sm text-[var(--pg-ink-muted)]">
          {message ?? t('tokenReveal.warning')}
        </p>
        <code className="mt-4 block break-all rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)] px-4 py-3 font-mono text-sm text-[var(--pg-ink)]">
          {token}
        </code>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => void copy()}>
            {copied ? t('tokenReveal.copied') : t('tokenReveal.copy')}
          </Button>
          <Button onClick={onClose}>{t('common.close')}</Button>
        </div>
      </div>
    </div>
  );
}

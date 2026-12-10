import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import logoUrl from '@proxigaz/ui/assets/proxigaz_logo_compact_transparent.png';

/**
 * Sprint 0 shell. Sprint 2 replaces this placeholder with the nearby
 * search flow (FE-S2-T01 … FE-S2-T06).
 */
export function App() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-[var(--pg-green)] px-4 pt-[max(var(--pg-space-4),env(safe-area-inset-top))] pb-6">
        <img src={logoUrl} alt="ProxiGaz" className="h-10 w-auto" />
        <h1 className="mt-4 text-[var(--pg-text-2xl)] font-semibold text-[var(--pg-ink-inverse)]">
          {t('find.title')}
        </h1>
        <p className="mt-1 text-sm text-[var(--pg-ink-inverse)]/80">{t('find.subtitle')}</p>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-10">
        <p className="max-w-xs text-center text-sm text-[var(--pg-ink-muted)]">
          {t('app.productMessage')} — {t('common.loading')}
        </p>
        <Button size="lg" onClick={() => undefined}>
          {t('find.useMyLocation')}
        </Button>
      </main>
    </div>
  );
}

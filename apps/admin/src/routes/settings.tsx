import { useQuery } from '@tanstack/react-query';
import { getSettings } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { api } from '../lib/api';
import { Card, EmptyState } from '../components/ui';

export function SettingsPage() {
  const { t } = useI18n();
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => getSettings(api) });

  return (
    <div>
      <h1 className="mb-1 text-[var(--pg-text-2xl)] font-semibold">{t('settings.title')}</h1>
      <p className="mb-6 text-sm text-[var(--pg-ink-muted)]">{t('settings.hint')}</p>

      <Card className="max-w-xl">
        {settings.isPending ? (
          <div className="p-6" aria-busy="true">
            <div className="h-16 animate-pulse rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)]" />
          </div>
        ) : settings.isError ? (
          <EmptyState message={t('error.generic')} />
        ) : (
          <dl className="divide-y divide-[var(--pg-anthracite)]/5">
            <div className="flex items-baseline justify-between px-6 py-4">
              <dt className="text-sm text-[var(--pg-ink-muted)]">
                {t('settings.searchRadius')}
              </dt>
              <dd className="text-sm font-medium tabular-nums">
                {settings.data.searchRadiusMeters} m
              </dd>
            </div>
            <div className="flex items-baseline justify-between px-6 py-4">
              <dt className="text-sm text-[var(--pg-ink-muted)]">
                {t('settings.searchRadiusMax')}
              </dt>
              <dd className="text-sm font-medium tabular-nums">
                {settings.data.searchRadiusMaxMeters} m
              </dd>
            </div>
          </dl>
        )}
      </Card>
    </div>
  );
}

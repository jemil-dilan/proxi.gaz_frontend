import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listAuditLog, type AuditTargetType } from '@proxigaz/api';
import { useI18n, type MessageKey } from '@proxigaz/i18n';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { Card, EmptyState, Pagination, Pill, inputClass } from '../components/ui';

type TargetFilter = '' | AuditTargetType;

// Extensible enums: unknown values render as their raw string.
const ACTION_KEYS: Record<string, MessageKey> = {
  VENDOR_CREATED: 'action.VENDOR_CREATED',
  VENDOR_UPDATED: 'action.VENDOR_UPDATED',
  VENDOR_ACTIVATED: 'action.VENDOR_ACTIVATED',
  VENDOR_DEACTIVATED: 'action.VENDOR_DEACTIVATED',
  VENDOR_SESSION_ROTATED: 'action.VENDOR_SESSION_ROTATED',
  VENDOR_SESSION_REVOKED: 'action.VENDOR_SESSION_REVOKED',
  BRAND_CREATED: 'action.BRAND_CREATED',
  VENDOR_BRAND_ADDED: 'action.VENDOR_BRAND_ADDED',
  VENDOR_BRAND_UPDATED: 'action.VENDOR_BRAND_UPDATED',
  VENDOR_BRAND_REMOVED: 'action.VENDOR_BRAND_REMOVED',
};

const TARGET_KEYS: Record<string, MessageKey> = {
  VENDOR: 'action.targetVendor',
  BRAND: 'action.targetBrand',
  VENDOR_BRAND: 'action.targetVendorBrand',
};

export function AuditPage() {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const [targetType, setTargetType] = useState<TargetFilter>('');
  const size = 20;

  const audit = useQuery({
    queryKey: ['audit', { page, size, targetType }],
    queryFn: () =>
      listAuditLog(api, {
        page,
        size,
        targetType: targetType === '' ? undefined : targetType,
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[var(--pg-text-2xl)] font-semibold">{t('audit.title')}</h1>
        <label className="block">
          <span className="sr-only">{t('audit.colTarget')}</span>
          <select
            value={targetType}
            onChange={(event) => {
              setTargetType(event.target.value as TargetFilter);
              setPage(0);
            }}
            className={inputClass}
          >
            <option value="">{t('audit.filterAll')}</option>
            <option value="VENDOR">{t('audit.targetVendor')}</option>
            <option value="BRAND">{t('audit.targetBrand')}</option>
            <option value="VENDOR_BRAND">{t('audit.targetVendorBrand')}</option>
          </select>
        </label>
      </header>

      <Card>
        {audit.isPending ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 animate-pulse rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)]" />
            ))}
          </div>
        ) : audit.isError ? (
          <EmptyState message={t('error.generic')} />
        ) : audit.data.content.length === 0 ? (
          <EmptyState message={t('audit.empty')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--pg-anthracite)]/10 text-left text-xs uppercase tracking-wide text-[var(--pg-ink-muted)]">
                  <th className="px-4 py-3 font-medium">{t('audit.colDate')}</th>
                  <th className="px-4 py-3 font-medium">{t('audit.colAdmin')}</th>
                  <th className="px-4 py-3 font-medium">{t('audit.colAction')}</th>
                  <th className="px-4 py-3 font-medium">{t('audit.colTarget')}</th>
                </tr>
              </thead>
              <tbody>
                {audit.data.content.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b border-[var(--pg-anthracite)]/5 align-top last:border-0"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-[var(--pg-ink-muted)]">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3">{entry.adminEmail ?? '—'}</td>
                    <td className="px-4 py-3">
                      {ACTION_KEYS[entry.action]
                        ? t(ACTION_KEYS[entry.action]!)
                        : entry.action}
                    </td>
                    <td className="px-4 py-3">
                      <Pill>
                        {TARGET_KEYS[entry.targetType]
                          ? t(TARGET_KEYS[entry.targetType]!)
                          : entry.targetType}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {audit.data ? (
          <Pagination
            page={audit.data.page}
            totalPages={audit.data.totalPages}
            onPrevious={() => setPage((current) => Math.max(0, current - 1))}
            onNext={() => setPage((current) => current + 1)}
          />
        ) : null}
      </Card>
    </div>
  );
}

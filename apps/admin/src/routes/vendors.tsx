import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { createVendor, listVendors } from '@proxigaz/api';
import { toast } from 'sonner';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import { api } from '../lib/api';
import { formatDateTime, formatPhone } from '../lib/format';
import {
  Card,
  EmptyState,
  Pagination,
  Pill,
  inputClass,
} from '../components/ui';
import { VendorForm, writeDTOFromValues, type VendorFormValues } from '../components/vendor-form';
import { TokenRevealDialog } from '../components/token-reveal';

type ActiveFilter = '' | 'true' | 'false';
type SortOption =
  | 'name,asc'
  | 'name,desc'
  | 'createdAt,asc'
  | 'createdAt,desc';

export function VendorsPage() {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const [name, setName] = useState('');
  const [isActive, setIsActive] = useState<ActiveFilter>('');
  const [sort, setSort] = useState<SortOption>('name,asc');
  const [showCreate, setShowCreate] = useState(false);
  const [onboardedToken, setOnboardedToken] = useState<string | null>(null);

  const size = 20;
  const trimmedName = name.trim();
  const vendors = useQuery({
    queryKey: ['vendors', { page, size, name: trimmedName, isActive, sort }],
    queryFn: () =>
      listVendors(api, {
        page,
        size,
        name: trimmedName === '' ? undefined : trimmedName,
        isActive: isActive === '' ? undefined : isActive === 'true',
        sort,
      }),
    placeholderData: keepPreviousData,
  });

  const create = useMutation({
    mutationFn: (values: VendorFormValues) => createVendor(api, writeDTOFromValues(values)),
    onSuccess: (response) => {
      setShowCreate(false);
      setOnboardedToken(response.sessionToken);
      toast.success(t('vendorForm.created'));
      void vendors.refetch();
    },
    onError: (error) => {
      toast.error(t('error.generic'), {
        description: error instanceof Error ? error.message : undefined,
      });
    },
  });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[var(--pg-text-2xl)] font-semibold">{t('vendors.title')}</h1>
        <Button onClick={() => setShowCreate(true)}>{t('vendors.create')}</Button>
      </header>

      <Card>
        <div className="flex flex-wrap items-end gap-3 border-b border-[var(--pg-anthracite)]/10 p-4">
          <div className="min-w-52 flex-1">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">{t('vendors.searchName')}</span>
              <input
                type="search"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setPage(0);
                }}
                className={inputClass}
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t('vendors.colStatus')}</span>
            <select
              value={isActive}
              onChange={(event) => {
                setIsActive(event.target.value as ActiveFilter);
                setPage(0);
              }}
              className={inputClass}
            >
              <option value="">{t('vendors.filterAll')}</option>
              <option value="true">{t('vendors.filterActive')}</option>
              <option value="false">{t('vendors.filterInactive')}</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t('vendors.sortNameAsc')}</span>
            <select
              aria-label="sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
              className={inputClass}
            >
              <option value="name,asc">{t('vendors.sortNameAsc')}</option>
              <option value="name,desc">{t('vendors.sortNameDesc')}</option>
              <option value="createdAt,desc">{t('vendors.sortCreatedDesc')}</option>
              <option value="createdAt,asc">{t('vendors.sortCreatedAsc')}</option>
            </select>
          </label>
        </div>

        {vendors.isPending ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)]" />
            ))}
          </div>
        ) : vendors.isError ? (
          <EmptyState message={t('error.generic')} />
        ) : vendors.data.content.length === 0 ? (
          <EmptyState message={t('vendors.empty')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--pg-anthracite)]/10 text-left text-xs uppercase tracking-wide text-[var(--pg-ink-muted)]">
                  <th className="px-4 py-3 font-medium">{t('vendors.colName')}</th>
                  <th className="px-4 py-3 font-medium">{t('vendors.colPhone')}</th>
                  <th className="px-4 py-3 font-medium">{t('vendors.colLocation')}</th>
                  <th className="px-4 py-3 font-medium">{t('vendors.colStatus')}</th>
                  <th className="px-4 py-3 font-medium">{t('vendors.colSession')}</th>
                  <th className="px-4 py-3 font-medium">{t('vendors.colCreated')}</th>
                </tr>
              </thead>
              <tbody>
                {vendors.data.content.map((vendor) => (
                  <tr
                    key={vendor.vendorId}
                    className="border-b border-[var(--pg-anthracite)]/5 transition-colors duration-[var(--pg-duration-fast)] last:border-0 hover:bg-[var(--pg-surface-sunken)]/60"
                  >
                    <td className="px-4 py-3">
                      <Link
                        to="/vendors/$vendorId"
                        params={{ vendorId: vendor.vendorId }}
                        className="font-medium text-[var(--pg-ink-link)] hover:underline"
                      >
                        {vendor.name}
                      </Link>
                      {vendor.isStation ? (
                        <span className="ml-2 text-xs text-[var(--pg-ink-muted)]">
                          {t('vendors.station')}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatPhone(vendor.phone)}</td>
                    <td className="max-w-56 truncate px-4 py-3">{vendor.addressText ?? '—'}</td>
                    <td className="px-4 py-3">
                      {vendor.isActive ? (
                        <Pill tone="success">{t('vendors.active')}</Pill>
                      ) : (
                        <Pill tone="danger">{t('vendors.inactive')}</Pill>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {vendor.hasActiveSession ? (
                        <Pill tone="brand">{t('vendors.sessionActive')}</Pill>
                      ) : (
                        <Pill>{t('vendors.sessionNone')}</Pill>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--pg-ink-muted)]">
                      {formatDateTime(vendor.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {vendors.data ? (
          <Pagination
            page={vendors.data.page}
            totalPages={vendors.data.totalPages}
            onPrevious={() => setPage((current) => Math.max(0, current - 1))}
            onNext={() => setPage((current) => current + 1)}
          />
        ) : null}
      </Card>

      {showCreate ? (
        <VendorFormModal
          title={t('vendorForm.createTitle')}
          pending={create.isPending}
          onSubmit={(values) => create.mutate(values)}
          onClose={() => setShowCreate(false)}
        />
      ) : null}

      {onboardedToken ? (
        <TokenRevealDialog token={onboardedToken} onClose={() => setOnboardedToken(null)} />
      ) : null}
    </div>
  );
}

function VendorFormModal({
  title,
  pending,
  onSubmit,
  onClose,
}: {
  title: string;
  pending: boolean;
  onSubmit: (values: VendorFormValues) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <ModalShell title={title} onClose={onClose}>
      <VendorForm
        pending={pending}
        submitLabel={t('common.save')}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </ModalShell>
  );
}

export function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[var(--pg-z-sheet)] flex items-start justify-center overflow-y-auto bg-[var(--pg-anthracite)]/50 p-4 py-10"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-[var(--pg-radius-lg)] bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-3)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[var(--pg-text-lg)] font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--pg-ink-muted)] transition-colors hover:bg-[var(--pg-surface-sunken)]"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, createBrand, listBrands } from '@proxigaz/api';
import { toast } from 'sonner';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { errorToMessage } from '../lib/error';
import { Card, EmptyState, Field, Pill, inputClass } from '../components/ui';
import { ModalShell } from './vendors';

type ActiveFilter = '' | 'true' | 'false';

export function BrandsPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [isActive, setIsActive] = useState<ActiveFilter>('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const brands = useQuery({
    queryKey: ['brands', { isActive }],
    queryFn: () => listBrands(api, isActive === '' ? undefined : isActive === 'true'),
  });

  const create = useMutation({
    mutationFn: () => createBrand(api, { name: newName.trim() }),
    onSuccess: () => {
      setShowCreate(false);
      setNewName('');
      setErrorMessage(null);
      toast.success(t('brands.created'));
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
      void queryClient.invalidateQueries({ queryKey: ['audit'] });
    },
    onError: (error: ApiError | Error) => {
      setErrorMessage(error instanceof ApiError ? errorToMessage(error, t) : t('error.network'));
    },
  });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[var(--pg-text-2xl)] font-semibold">{t('brands.title')}</h1>
        <div className="flex items-end gap-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t('brands.colStatus')}</span>
            <select
              value={isActive}
              onChange={(event) => setIsActive(event.target.value as ActiveFilter)}
              className={inputClass}
            >
              <option value="">{t('brands.filterAll')}</option>
              <option value="true">{t('brands.filterActive')}</option>
              <option value="false">{t('brands.filterInactive')}</option>
            </select>
          </label>
          <Button onClick={() => setShowCreate(true)}>{t('brands.create')}</Button>
        </div>
      </header>

      <Card>
        {brands.isPending ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-10 animate-pulse rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)]" />
            ))}
          </div>
        ) : brands.isError ? (
          <EmptyState message={t('error.generic')} />
        ) : brands.data.length === 0 ? (
          <EmptyState message={t('brands.empty')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--pg-anthracite)]/10 text-left text-xs uppercase tracking-wide text-[var(--pg-ink-muted)]">
                  <th className="px-4 py-3 font-medium">{t('brands.colName')}</th>
                  <th className="px-4 py-3 font-medium">{t('brands.colStatus')}</th>
                  <th className="px-4 py-3 font-medium">{t('brands.colCreated')}</th>
                </tr>
              </thead>
              <tbody>
                {brands.data.map((brand) => (
                  <tr key={brand.id} className="border-b border-[var(--pg-anthracite)]/5 last:border-0">
                    <td className="px-4 py-3 font-medium">{brand.name}</td>
                    <td className="px-4 py-3">
                      {brand.isActive ? (
                        <Pill tone="success">{t('vendors.active')}</Pill>
                      ) : (
                        <Pill tone="danger">{t('vendors.inactive')}</Pill>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--pg-ink-muted)]">
                      {formatDateTime(brand.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showCreate ? (
        <ModalShell title={t('brands.create')} onClose={() => setShowCreate(false)}>
          <form
            noValidate
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              create.mutate();
            }}
          >
            <Field label={t('offerForm.brand')} error={errorMessage ?? undefined}>
              <input
                type="text"
                required
                maxLength={64}
                value={newName}
                onChange={(event) => {
                  setNewName(event.target.value);
                  setErrorMessage(null);
                }}
                className={inputClass}
                autoFocus
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowCreate(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={create.isPending}>
                {t('common.save')}
              </Button>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { quoteOrder } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { api } from '../lib/api';
import { formatMoney } from '../lib/money';
import { Button } from '@proxigaz/ui';
import { Skeleton } from './ui';

/**
 * Bottom sheet pricing one offer. The quote endpoint is a POST that writes
 * nothing, so it runs as a query keyed by every input: toggling the empty
 * bottle or pickup re-prices instantly, and no-store keeps it honest.
 */
export function QuoteSheet({
  vendorName,
  brandLinkId,
  brandName,
  sizeKg,
  onClose,
}: {
  vendorName: string;
  brandLinkId: string;
  brandName: string;
  sizeKg: number;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [hasEmptyBottle, setHasEmptyBottle] = useState(true);
  const [isPickup, setIsPickup] = useState(true);

  const quote = useQuery({
    queryKey: ['quote', brandLinkId, hasEmptyBottle, isPickup],
    queryFn: () =>
      quoteOrder(api, { brandLinkId, hasEmptyBottle, isPickup }),
    placeholderData: keepPreviousData,
    retry: false,
  });

  return (
    <div className="fixed inset-0 z-[var(--pg-z-header)] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={t('quote.title')}>
      <button
        type="button"
        aria-label={t('common.close')}
        onClick={onClose}
        className="absolute inset-0 bg-[var(--pg-anthracite)]/40"
      />
      <div className="relative max-h-[88dvh] overflow-y-auto overscroll-behavior-contain rounded-t-[var(--pg-radius-lg)] bg-[var(--pg-surface-card)] p-5 pb-[max(var(--pg-space-5),env(safe-area-inset-bottom))] shadow-[var(--pg-shadow-3)]">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--pg-anthracite)]/15" aria-hidden="true" />

        <header className="mb-4">
          <h2 className="text-[var(--pg-text-lg)] font-semibold">{t('quote.title')}</h2>
          <p className="mt-0.5 text-sm text-[var(--pg-ink-muted)]">
            {brandName} · {sizeKg} kg — {vendorName}
          </p>
        </header>

        <div className="space-y-2">
          <ToggleRow
            label={t('quote.hasEmptyBottle')}
            hint={t('quote.hasEmptyBottleHint')}
            checked={hasEmptyBottle}
            onChange={setHasEmptyBottle}
          />
          <ToggleRow
            label={t('quote.isPickup')}
            hint={t('quote.isPickupHint')}
            checked={isPickup}
            onChange={setIsPickup}
          />
        </div>

        <div className="mt-4 rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-sunken)] p-4" aria-live="polite" aria-busy={quote.isFetching}>
          {quote.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : quote.isError ? (
            <p className="text-sm text-[var(--pg-danger)]">
              {quote.error instanceof Error && 'status' in quote.error
                ? t('quote.unavailable')
                : t('error.network')}
            </p>
          ) : (
            <dl className="space-y-2 text-sm">
              <div className="flex items-baseline justify-between">
                <dt className="text-[var(--pg-ink-muted)]">
                  {quote.data.hasEmptyBottle
                    ? t('quote.unitPriceWith')
                    : t('quote.unitPriceWithout')}
                </dt>
                <dd className="font-medium tabular-nums">{formatMoney(quote.data.unitPrice)}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-[var(--pg-ink-muted)]">{t('find.quoteDeliveryFee')}</dt>
                <dd className="font-medium tabular-nums">
                  {quote.data.deliveryFee.value === 0
                    ? t('quote.deliveryFree')
                    : formatMoney(quote.data.deliveryFee)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-[var(--pg-anthracite)]/10 pt-2">
                <dt className="font-semibold">{t('find.quoteTotal')}</dt>
                <dd className="text-[var(--pg-text-lg)] font-semibold tabular-nums text-[var(--pg-green)]">
                  {formatMoney(quote.data.total)}
                </dd>
              </div>
            </dl>
          )}
        </div>

        <p className="mt-2 text-xs text-[var(--pg-ink-muted)]">{t('quote.freshnessNote')}</p>

        <div className="mt-4 flex gap-2">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            {t('common.close')}
          </Button>
          <Button className="flex-1" disabled>
            {t('quote.orderCta')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-[var(--pg-tap-min)] cursor-pointer items-center justify-between gap-3 rounded-[var(--pg-radius-md)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] px-4 py-3">
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-[var(--pg-ink-muted)]">{hint}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-[var(--pg-duration-fast)] ${
          checked ? 'bg-[var(--pg-green)]' : 'bg-[var(--pg-anthracite)]/20'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-[var(--pg-white)] shadow-[var(--pg-shadow-1)] transition-transform duration-[var(--pg-duration-fast)] ${
            checked ? 'translate-x-[18px]' : 'translate-x-0.5'
          }`}
        />
      </span>
    </label>
  );
}

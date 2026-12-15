import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ApiError, VendorBrandDTO } from '@proxigaz/api';
import { listOwnVendorBrands, setOwnVendorBrandAvailability } from '@proxigaz/api';
import { toast } from 'sonner';
import { useI18n } from '@proxigaz/i18n';
import { api } from '../lib/api';
import { errorToMessage } from '../lib/error';
import { endOfDayDouala, formatDoualaDateTime } from '../lib/format';
import { formatMoney } from '../lib/money';
import { EmptyState, ErrorState, Pill, Skeleton } from './ui';

/**
 * The vendor's sellable offers, sorted by brand then size (server-side).
 * The availability switch is the only write here — brand, size and prices
 * are back-office data (ADR: vendors toggle, admins price). Switching on
 * without a deadline keeps the offer on until end of day in Douala.
 */
export function OffersList() {
  const { t, language: locale } = useI18n();
  const queryClient = useQueryClient();

  const offers = useQuery({
    queryKey: ['vendor-brands'],
    queryFn: () => listOwnVendorBrands(api),
    placeholderData: keepPreviousData,
  });

  const availability = useMutation({
    mutationFn: ({ offer, isAvailable }: { offer: VendorBrandDTO; isAvailable: boolean }) =>
      setOwnVendorBrandAvailability(api, offer.id, { isAvailable }),
    onMutate: async ({ offer, isAvailable }) => {
      await queryClient.cancelQueries({ queryKey: ['vendor-brands'] });
      const previous = queryClient.getQueryData<VendorBrandDTO[]>(['vendor-brands']);
      if (previous) {
        queryClient.setQueryData<VendorBrandDTO[]>(
          ['vendor-brands'],
          previous.map((row) =>
            row.id === offer.id
              ? {
                  ...row,
                  isAvailable,
                  availableUntil: isAvailable
                    ? (endOfDayDouala().toISOString() as string)
                    : null,
                }
              : row,
          ),
        );
      }
      return { previous };
    },
    onSuccess: (_data, { isAvailable }) => {
      toast.success(t(isAvailable ? 'vendor.toastOfferOn' : 'vendor.toastOfferOff'));
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['vendor-brands'], context.previous);
      }
      if ((error as ApiError).status === 404) {
        toast.error(t('vendor.offerGone'));
        void queryClient.invalidateQueries({ queryKey: ['vendor-brands'] });
        return;
      }
      toast.error(errorToMessage(error as ApiError, t));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['vendor-brands'] });
    },
  });

  if (offers.isPending) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1].map((row) => (
          <Skeleton key={row} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (offers.isError) {
    const message = errorToMessage(offers.error as ApiError, t);
    return <ErrorState message={message} retryLabel={t('common.retry')} onRetry={() => void offers.refetch()} />;
  }

  if (offers.data.length === 0) {
    return <EmptyState title={t('vendor.offersEmptyTitle')} hint={t('vendor.offersEmptyHint')} />;
  }

  return (
    <ul className="space-y-3">
      {offers.data.map((offer) => (
        <li
          key={offer.id}
          className="rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-4 shadow-[var(--pg-shadow-1)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold">
                {offer.brandName} · {offer.sizeKg} kg
              </h3>
              <p className="mt-1 text-xs text-[var(--pg-ink-muted)]">
                {t('vendor.priceWithExchange')}: {formatMoney(offer.priceWithExchange)}
                {' · '}
                {t('vendor.priceWithoutExchange')}: {formatMoney(offer.priceWithoutExchange)}
              </p>
              {offer.isAvailable && offer.availableUntil ? (
                <p className="mt-1 text-xs text-[var(--pg-ink-muted)]">
                  {t('vendor.offerOn')}{' '}
                  {formatDoualaDateTime(new Date(offer.availableUntil), locale)}
                </p>
              ) : null}
              {offer.warnings.includes('PRICE_WITHOUT_EXCHANGE_NOT_HIGHER') ? (
                <p className="mt-1 text-xs text-[var(--pg-ink-accent-strong)]">
                  {t('vendor.warnPriceNotHigher')}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <button
                type="button"
                role="switch"
                aria-checked={offer.isAvailable}
                aria-label={`${offer.brandName} ${offer.sizeKg} kg`}
                disabled={availability.isPending}
                onClick={() => availability.mutate({ offer, isAvailable: !offer.isAvailable })}
                className={`relative h-7 w-12 rounded-full transition-colors duration-[var(--pg-duration-fast)] ${
                  offer.isAvailable ? 'bg-[var(--pg-green)]' : 'bg-[var(--pg-anthracite)]/25'
                } disabled:opacity-60`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-[var(--pg-shadow-1)] transition-transform duration-[var(--pg-duration-fast)] ${
                    offer.isAvailable ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <Pill tone={offer.isAvailable ? 'success' : 'neutral'}>
                {offer.isAvailable ? t('vendor.offerOn') : t('vendor.offerOff')}
              </Pill>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, createOrder, quoteOrder } from '@proxigaz/api';
import type { CreateOrderRequestDTO } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { api } from '../lib/api';
import { formatMoney } from '../lib/money';
import { Button } from '@proxigaz/ui';
import { Skeleton } from './ui';

type Step = 'quote' | 'form' | 'done';

/**
 * Bottom sheet pricing one offer, then taking the order. The quote endpoint
 * is a POST that writes nothing, so it runs as a query keyed by every input:
 * toggling the empty bottle or pickup re-prices instantly, and no-store keeps
 * it honest. Confirming submits POST /orders with the quoted total; the
 * backend re-checks price and availability and answers 409 with the fresh
 * quote when either moved.
 */
export function QuoteSheet({
  vendorName,
  brandLinkId,
  brandName,
  sizeKg,
  clientLocation,
  onTrack,
  onClose,
}: {
  vendorName: string;
  brandLinkId: string;
  brandName: string;
  sizeKg: number;
  /** The client's position; sent with the order when known (delivery). */
  clientLocation: { lat: number; lng: number } | null;
  /** Jump to the tracking screen right after a successful order. */
  onTrack?: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>('quote');
  const [hasEmptyBottle, setHasEmptyBottle] = useState(true);
  const [isPickup, setIsPickup] = useState(true);
  const [phone, setPhone] = useState('');
  const [landmark, setLandmark] = useState('');
  const [priceChanged, setPriceChanged] = useState(false);
  const [created, setCreated] = useState<{ publicRef: string; trackingToken: string } | null>(null);

  const quote = useQuery({
    queryKey: ['quote', brandLinkId, hasEmptyBottle, isPickup],
    queryFn: () =>
      quoteOrder(api, { brandLinkId, hasEmptyBottle, isPickup }),
    placeholderData: keepPreviousData,
    retry: false,
  });

  const submit = useMutation({
    mutationFn: (body: CreateOrderRequestDTO) => createOrder(api, body),
    onSuccess: (data) => {
      setCreated({ publicRef: data.publicRef, trackingToken: data.trackingToken });
      // The tracking token is shown once; keep it for the future tracking
      // endpoint. Only the hash lives server-side, losing it loses the order.
      localStorage.setItem(
        'proxigaz.client.lastOrder',
        JSON.stringify({ ...data, vendorName, brandName, sizeKg, createdAt: new Date().toISOString() }),
      );
      setStep('done');
    },
    onError: (error) => {
      // 409 with a fresh quote: the price (or availability) moved between our
      // quote and the submit. Show the new price and let the client confirm.
      if (error instanceof ApiError && error.status === 409 && error.problem?.currentQuote) {
        queryClient.setQueryData(['quote', brandLinkId, hasEmptyBottle, isPickup], error.problem.currentQuote);
        setPriceChanged(true);
        return;
      }
      setPriceChanged(false);
    },
  });

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!quote.data) return;
    const body: CreateOrderRequestDTO = {
      clientPhone: phone.trim(),
      brandLinkId,
      hasEmptyBottle,
      isPickup,
      quotedTotal: quote.data.total,
    };
    if (!isPickup) body.clientLandmark = landmark.trim();
    if (clientLocation) {
      body.clientLocation = { latitude: clientLocation.lat, longitude: clientLocation.lng };
    }
    submit.mutate(body);
  };

  const quoteError = (() => {
    if (!quote.isError) return null;
    return quote.error instanceof ApiError ? t('quote.unavailable') : t('error.network');
  })();

  const submitError = (() => {
    if (!submit.isError || !(submit.error instanceof ApiError)) return null;
    const error = submit.error;
    if (error.status === 409) return t('order.conflict');
    if (error.fieldErrors.length > 0) {
      return error.fieldErrors.map((f) => f.message).join(' ');
    }
    if (error.status === 404) return t('quote.unavailable');
    return error.status === 0 || error.status >= 500 ? t('error.network') : t('error.generic');
  })();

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

        {step === 'done' && created ? (
          <div className="py-4 text-center" role="status">
            <h2 className="text-[var(--pg-text-lg)] font-semibold">{t('order.successTitle')}</h2>
            <p className="mt-1 text-sm text-[var(--pg-ink-muted)]">
              {brandName} · {sizeKg} kg — {vendorName}
            </p>
            <p className="mt-4 text-xs font-medium uppercase tracking-wide text-[var(--pg-ink-muted)]">
              {t('order.successRef')}
            </p>
            <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.2em] text-[var(--pg-green)]">
              {created.publicRef}
            </p>
            <p className="mt-4 text-sm text-[var(--pg-ink-muted)]">{t('order.successHint')}</p>
            <div className="mt-6 flex gap-2">
              {onTrack ? (
                <Button size="lg" onClick={onTrack} className="flex-1">
                  {t('track.open')}
                </Button>
              ) : null}
              <Button size="lg" variant={onTrack ? 'secondary' : undefined} onClick={onClose} className="flex-1">
                {t('common.close')}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <header className="mb-4">
              <h2 className="text-[var(--pg-text-lg)] font-semibold">
                {step === 'form' ? t('order.formTitle') : t('quote.title')}
              </h2>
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
              ) : quoteError ? (
                <p className="text-sm text-[var(--pg-danger)]">{quoteError}</p>
              ) : (
                <dl className="space-y-2 text-sm">
                  <div className="flex items-baseline justify-between">
                    <dt className="text-[var(--pg-ink-muted)]">
                      {quote.data!.hasEmptyBottle
                        ? t('quote.unitPriceWith')
                        : t('quote.unitPriceWithout')}
                    </dt>
                    <dd className="font-medium tabular-nums">{formatMoney(quote.data!.unitPrice)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <dt className="text-[var(--pg-ink-muted)]">{t('find.quoteDeliveryFee')}</dt>
                    <dd className="font-medium tabular-nums">
                      {quote.data!.deliveryFee.value === 0
                        ? t('quote.deliveryFree')
                        : formatMoney(quote.data!.deliveryFee)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[var(--pg-anthracite)]/10 pt-2">
                    <dt className="font-semibold">{t('find.quoteTotal')}</dt>
                    <dd className="text-[var(--pg-text-lg)] font-semibold tabular-nums text-[var(--pg-green)]">
                      {formatMoney(quote.data!.total)}
                    </dd>
                  </div>
                </dl>
              )}
            </div>

            {priceChanged ? (
              <p className="mt-2 rounded-[var(--pg-radius-md)] bg-[var(--pg-warning-soft,var(--pg-surface-sunken))] px-3 py-2 text-sm text-[var(--pg-ink)]" role="alert">
                {t('order.priceChanged')}
              </p>
            ) : null}

            {step === 'form' ? (
              <form onSubmit={onSubmit} className="mt-4 space-y-3">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">{t('order.phoneLabel')}</span>
                  <input
                    type="tel"
                    required
                    maxLength={32}
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder={t('order.phonePlaceholder')}
                    className="pg-input w-full"
                  />
                </label>
                {!isPickup ? (
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium">{t('order.landmarkLabel')}</span>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={200}
                      value={landmark}
                      onChange={(event) => setLandmark(event.target.value)}
                      placeholder={t('order.landmarkPlaceholder')}
                      className="pg-input w-full"
                    />
                    <span className="mt-1 block text-xs text-[var(--pg-ink-muted)]">
                      {t('order.landmarkHint')}
                    </span>
                  </label>
                ) : null}

                {submitError ? (
                  <p className="text-sm text-[var(--pg-danger)]" role="alert">{submitError}</p>
                ) : null}

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStep('quote')}
                    className="flex-1"
                    disabled={submit.isPending}
                  >
                    {t('order.back')}
                  </Button>
                  <Button type="submit" loading={submit.isPending} className="flex-1">
                    {t('order.submit')}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-4 flex gap-2">
                <Button variant="secondary" onClick={onClose} className="flex-1">
                  {t('common.close')}
                </Button>
                <Button
                  className="flex-1"
                  disabled={!quote.data || quote.isFetching}
                  onClick={() => {
                    setPriceChanged(false);
                    setStep('form');
                  }}
                >
                  {t('quote.orderCta')}
                </Button>
              </div>
            )}

            {step === 'form' ? null : (
              <p className="mt-2 text-xs text-[var(--pg-ink-muted)]">{t('quote.freshnessNote')}</p>
            )}
          </>
        )}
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

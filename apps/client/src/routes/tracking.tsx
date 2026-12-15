import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, cancelOrder, confirmReception, trackOrder } from '@proxigaz/api';
import type { OrderStatusDTO } from '@proxigaz/api';
import { useI18n, type MessageKey } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import { api } from '../lib/api';
import { formatMoney } from '../lib/money';
import { EmptyState, ErrorState, Pill, Skeleton } from '../components/ui';

const LAST_ORDER_KEY = 'proxigaz.client.lastOrder';

type StoredOrder = { publicRef: string; trackingToken: string };

function loadStoredOrder(): StoredOrder | null {
  try {
    const raw = localStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredOrder;
    return typeof parsed?.publicRef === 'string' && typeof parsed?.trackingToken === 'string'
      ? parsed
      : null;
  } catch {
    return null;
  }
}

/** Active states, in display order; everything else is terminal. */
const ACTIVE: OrderStatusDTO[] = ['EN_ATTENTE', 'CONFIRMEE', 'EN_COURS', 'LIVREE', 'LIVREE_VERIFIEE'];

/**
 * Order tracking. The order is identified by its public reference plus the
 * one-time tracking token stored at creation — only the device that ordered
 * can follow it (the backend stores just the token's hash). State polls every
 * few seconds; the API sends no-store so the stepper is never stale.
 */
export function TrackingScreen({ onBack }: { onBack: () => void }) {
  const { t, language: locale } = useI18n();
  const queryClient = useQueryClient();
  const stored = loadStoredOrder();
  const [actionError, setActionError] = useState<string | null>(null);

  const order = useQuery({
    queryKey: ['track', stored?.publicRef],
    queryFn: () => trackOrder(api, stored!.publicRef, stored!.trackingToken),
    enabled: stored != null,
    refetchInterval: 5000,
    retry: false,
  });

  const cancel = useMutation({
    mutationFn: () => cancelOrder(api, stored!.publicRef, stored!.trackingToken),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['track', stored!.publicRef] });
    },
    onError: (error) => setActionError(actionMessage(error, t)),
  });

  const reception = useMutation({
    mutationFn: () => confirmReception(api, stored!.publicRef, stored!.trackingToken),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['track', stored!.publicRef] });
    },
    onError: (error) => setActionError(actionMessage(error, t)),
  });

  if (!stored) {
    return (
      <ScreenShell title={t('track.title')} onBack={onBack}>
        <EmptyState title={t('track.noneTitle')} hint={t('track.noneHint')} />
      </ScreenShell>
    );
  }

  const data = order.data;

  return (
    <ScreenShell title={t('track.title')} onBack={onBack}>
      {order.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : order.isError ? (
        <ErrorState
          message={order.error instanceof ApiError && order.error.status === 404 ? t('track.notFound') : t('error.generic')}
          retryLabel={t('common.retry')}
          onRetry={() => void order.refetch()}
        />
      ) : data ? (
        <div className="space-y-4">
          <div className="rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-4 shadow-[var(--pg-shadow-1)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--pg-ink-muted)]">
                  {t('order.successRef')}
                </p>
                <p className="mt-0.5 font-mono text-xl font-semibold tracking-[0.15em]">{data.publicRef}</p>
                {data.vendorName ? (
                  <p className="mt-1 truncate text-sm text-[var(--pg-ink-muted)]">{data.vendorName}</p>
                ) : null}
              </div>
              <StatusPill status={data.status} />
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-baseline justify-between">
                <dt className="text-[var(--pg-ink-muted)]">{t('find.filterSize')}</dt>
                <dd className="font-medium tabular-nums">
                  {new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(data.sizeKg)} kg
                </dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-[var(--pg-ink-muted)]">{t('find.quoteDeliveryFee')}</dt>
                <dd className="font-medium tabular-nums">
                  {data.deliveryFee.value === 0 ? t('quote.deliveryFree') : formatMoney(data.deliveryFee)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-[var(--pg-anthracite)]/10 pt-2">
                <dt className="font-semibold">{t('find.quoteTotal')}</dt>
                <dd className="font-semibold tabular-nums text-[var(--pg-green)]">{formatMoney(data.total)}</dd>
              </div>
            </dl>
          </div>

          {ACTIVE.includes(data.status) ? (
            <ol className="space-y-0" aria-label={t('track.title')}>
              {(['EN_ATTENTE', 'CONFIRMEE', 'EN_COURS', 'LIVREE', 'LIVREE_VERIFIEE'] as const).map((status, index) => {
                const currentIndex = ACTIVE.indexOf(data.status);
                const reached = index <= currentIndex;
                const isCurrent = index === currentIndex;
                return (
                  <li key={status} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className={`mt-1 h-3 w-3 shrink-0 rounded-full border-2 ${
                          reached
                            ? 'border-[var(--pg-green)] bg-[var(--pg-green)]'
                            : 'border-[var(--pg-anthracite)]/25 bg-transparent'
                        }`}
                      />
                      {index < 4 ? <span className="w-0.5 flex-1 bg-[var(--pg-anthracite)]/15" /> : null}
                    </div>
                    <div className="pb-5">
                      <p className={`text-sm ${isCurrent ? 'font-semibold' : reached ? 'text-[var(--pg-ink-muted)]' : 'text-[var(--pg-ink-muted)]/60'}`}>
                        {t(`track.status${status}` as MessageKey)}
                      </p>
                      {isCurrent && status === 'LIVREE' ? (
                        <p className="mt-1 text-xs text-[var(--pg-ink-muted)]">{t('track.receptionHint')}</p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="rounded-[var(--pg-radius-lg)] bg-[var(--pg-surface-sunken)] p-4" role="status">
              <p className="text-sm font-medium">
                {t(`track.status${data.status}` as MessageKey)}
              </p>
            </div>
          )}

          {actionError ? (
            <p className="text-sm text-[var(--pg-danger)]" role="alert">{actionError}</p>
          ) : null}

          {data.status === 'EN_ATTENTE' || data.status === 'CONFIRMEE' ? (
            <Button
              variant="secondary"
              loading={cancel.isPending}
              onClick={() => cancel.mutate()}
              className="w-full"
            >
              {t('track.cancel')}
            </Button>
          ) : null}
          {data.status === 'LIVREE' ? (
            <Button
              loading={reception.isPending}
              onClick={() => reception.mutate()}
              className="w-full"
              size="lg"
            >
              {t('track.confirmReception')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </ScreenShell>
  );
}

function ScreenShell({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-[var(--pg-green)] px-4 pt-[max(var(--pg-space-4),env(safe-area-inset-top))] pb-5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[var(--pg-text-xl)] font-semibold text-[var(--pg-ink-inverse)]">{title}</h1>
          <button
            type="button"
            onClick={onBack}
            className="pg-pressable min-h-[var(--pg-tap-min)] rounded-[var(--pg-radius-pill)] bg-white/12 px-3 py-2 text-xs font-medium text-[var(--pg-ink-inverse)]"
          >
            {t('track.back')}
          </button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">{children}</main>
    </div>
  );
}

function StatusPill({ status }: { status: OrderStatusDTO }) {
  const { t } = useI18n();
  const tone =
    status === 'LIVREE_VERIFIEE' ? 'success'
    : status === 'ANNULEE' || status === 'EXPIREE' || status === 'ECHOUEE' ? 'danger'
    : status === 'LIVREE' ? 'warning'
    : 'brand';
  return <Pill tone={tone}>{t(`track.status${status}` as const)}</Pill>;
}

function actionMessage(error: unknown, t: ReturnType<typeof useI18n>['t']): string {
  if (error instanceof ApiError) {
    if (error.status === 409) return error.problem?.detail ?? t('track.errorTransition');
    if (error.status === 404) return t('track.notFound');
    return t('error.generic');
  }
  return t('error.network');
}

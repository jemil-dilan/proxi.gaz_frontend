import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptOwnVendorOrder,
  handOverOwnVendorOrder,
  listOwnVendorOrders,
  startOwnVendorOrder,
} from '@proxigaz/api';
import type { ApiError, OrderStatusDTO, VendorOrderDTO } from '@proxigaz/api';
import { toast } from 'sonner';
import { useI18n, type MessageKey } from '@proxigaz/i18n';
import { api } from '../lib/api';
import { errorToMessage } from '../lib/error';
import { formatMoney } from '../lib/money';
import { EmptyState, ErrorState, Pill, Skeleton } from './ui';

const STATUS_TONES: Record<OrderStatusDTO, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  EN_ATTENTE: 'warning',
  CONFIRMEE: 'info',
  EN_COURS: 'info',
  LIVREE: 'neutral',
  LIVREE_VERIFIEE: 'success',
  EXPIREE: 'danger',
  ANNULEE: 'danger',
  ECHOUEE: 'danger',
};

/**
 * Incoming orders: proposals addressed to this vendor (EN_ATTENTE) plus
 * orders it confirmed. Polls every 5 s — the API sends no-store because the
 * state changes from the client side too. Actions are guarded by status:
 * accept → start → hand over with the 4-digit code the client shows.
 */
export function OrdersBoard() {
  const { t, language: locale } = useI18n();
  const queryClient = useQueryClient();

  const orders = useQuery({
    queryKey: ['vendor-orders'],
    queryFn: () => listOwnVendorOrders(api, { page: 0, size: 20 }),
    refetchInterval: 5000,
    retry: false,
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['vendor-orders'] });

  const transition = useMutation({
    mutationFn: ({ order, action }: { order: VendorOrderDTO; action: 'accept' | 'start' }) =>
      action === 'accept' ? acceptOwnVendorOrder(api, order.publicRef) : startOwnVendorOrder(api, order.publicRef),
    onSuccess: (_data, { action }) => {
      toast.success(t(action === 'accept' ? 'vendor.toastAccepted' : 'vendor.toastStarted'));
      invalidate();
    },
    onError: (error) => {
      const apiError = error as ApiError;
      // 409: the state moved under us (someone else, expiry). Refresh.
      toast.error(apiError.status === 409 ? t('vendor.errorTransition') : errorToMessage(apiError, t));
      if (apiError.status === 409 || apiError.status === 404) invalidate();
    },
  });

  if (orders.isPending) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (orders.isError) {
    return (
      <ErrorState
        message={errorToMessage(orders.error as ApiError, t)}
        retryLabel={t('common.retry')}
        onRetry={() => void orders.refetch()}
      />
    );
  }

  if (orders.data.content.length === 0) {
    return <EmptyState title={t('vendor.ordersEmptyTitle')} hint={t('vendor.ordersEmptyHint')} />;
  }

  return (
    <ul className="space-y-3">
      {orders.data.content.map((order) => (
        <OrderRow
          key={order.publicRef}
          order={order}
          locale={locale}
          busy={transition.isPending}
          onAction={(action) => transition.mutate({ order, action })}
        />
      ))}
    </ul>
  );
}

function OrderRow({
  order,
  locale,
  busy,
  onAction,
}: {
  order: VendorOrderDTO;
  locale: string;
  busy: boolean;
  onAction: (action: 'accept' | 'start') => void;
}) {
  const { t } = useI18n();
  return (
    <li className="rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-4 shadow-[var(--pg-shadow-1)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-sm font-semibold tracking-[0.12em]">{order.publicRef}</p>
          <p className="mt-0.5 text-sm">
            {order.brandName} · {new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(order.sizeKg)} kg —{' '}
            {formatMoney(order.total)}
          </p>
          {!order.isPickup && order.clientLandmark ? (
            <p className="mt-1 truncate text-xs text-[var(--pg-ink-muted)]">
              {t('vendor.deliveryTo')} {order.clientLandmark}
            </p>
          ) : (
            <p className="mt-1 text-xs text-[var(--pg-ink-muted)]">{t('vendor.pickupTag')}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <Pill tone={STATUS_TONES[order.status]}>{t(`vendor.orderStatus${order.status}` as MessageKey)}</Pill>
          {order.expiresAt && order.status === 'EN_ATTENTE' ? (
            <span className="text-[10px] text-[var(--pg-ink-muted)]">
              {new Date(order.expiresAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
            </span>
          ) : null}
        </div>
      </div>

      {order.status === 'EN_ATTENTE' ? (
        <div className="mt-3 flex gap-2">
          <OrderButton loading={busy} onClick={() => onAction('accept')} className="flex-1">
            {t('vendor.accept')}
          </OrderButton>
        </div>
      ) : null}
      {order.status === 'CONFIRMEE' ? (
        <div className="mt-3 flex gap-2">
          <OrderButton loading={busy} onClick={() => onAction('start')} className="flex-1">
            {t('vendor.start')}
          </OrderButton>
        </div>
      ) : null}
      {order.status === 'EN_COURS' ? <HandoverForm publicRef={order.publicRef} /> : null}
    </li>
  );
}

function OrderButton({
  loading,
  onClick,
  className,
  children,
}: {
  loading: boolean;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className={`min-h-[var(--pg-tap-min)] rounded-[var(--pg-radius-md)] bg-[var(--pg-green)] px-4 py-2 text-sm font-medium text-[var(--pg-ink-inverse)] transition-opacity duration-[var(--pg-duration-fast)] disabled:opacity-60 ${className ?? ''}`}
    >
      {loading ? t('common.working') : children}
    </button>
  );
}

/**
 * The 4-digit handover code comes from the client's screen. Three wrong
 * entries lock the order (409-015); a wrong one still alive reports the
 * attempts left (409-016).
 */
function HandoverForm({ publicRef }: { publicRef: string }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handover = useMutation({
    mutationFn: () => handOverOwnVendorOrder(api, publicRef, { code: code.trim() }),
    onSuccess: () => {
      toast.success(t('vendor.toastHandedOver'));
      void queryClient.invalidateQueries({ queryKey: ['vendor-orders'] });
    },
    onError: (err) => {
      const apiError = err as ApiError;
      if (apiError.status === 409) {
        setError(apiError.code === 'PROXIGAZ-409-015' ? t('vendor.errorCodeLocked') : t('vendor.errorCodeWrong'));
        setCode('');
        return;
      }
      setError(errorToMessage(apiError, t));
    },
  });

  const complete = code.trim().length === 4;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        handover.mutate();
      }}
      className="mt-3 space-y-2"
    >
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-[var(--pg-ink-muted)]">
          {t('vendor.handoverLabel')}
        </span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{4}"
          maxLength={4}
          required
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
          className="pg-input w-full text-center font-mono text-2xl tracking-[0.5em]"
          aria-describedby={error ? 'handover-error' : undefined}
        />
      </label>
      {error ? (
        <p id="handover-error" className="text-xs text-[var(--pg-danger)]" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={!complete || handover.isPending}
        className="min-h-[var(--pg-tap-min)] w-full rounded-[var(--pg-radius-md)] bg-[var(--pg-green)] px-4 py-2 text-sm font-medium text-[var(--pg-ink-inverse)] transition-opacity duration-[var(--pg-duration-fast)] disabled:opacity-60"
      >
        {handover.isPending ? t('common.working') : t('vendor.handoverSubmit')}
      </button>
    </form>
  );
}

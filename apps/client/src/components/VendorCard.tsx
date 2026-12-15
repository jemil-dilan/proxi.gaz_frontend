import { useI18n } from '@proxigaz/i18n';
import type { NearbyVendorDTO } from '@proxigaz/api';
import { formatMoney } from '../lib/money';
import { formatDistance } from '../lib/geo';
import { Pill } from './ui';

export function VendorCard({
  vendor,
  locale,
  selected,
  onSelectOffer,
}: {
  vendor: NearbyVendorDTO;
  locale: string;
  selected: boolean;
  onSelectOffer: (brandLinkId: string) => void;
}) {
  const { t } = useI18n();

  return (
    <article
      aria-current={selected ? 'true' : undefined}
      className={`pg-card-hover rounded-[var(--pg-radius-lg)] border bg-[var(--pg-surface-card)] p-4 shadow-[var(--pg-shadow-1)] transition-shadow duration-[var(--pg-duration-fast)] ${
        selected
          ? 'border-[var(--pg-green)] ring-1 ring-[var(--pg-green)]'
          : 'border-[var(--pg-anthracite)]/10'
      }`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[var(--pg-text-lg)] font-semibold">{vendor.name}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--pg-ink-muted)]">
            <Pill tone="success">{t('find.open')}</Pill>
            <span>{formatDistance(vendor.distanceMeters, locale)}</span>
            {vendor.isStation ? <span>· {t('find.station')}</span> : null}
          </p>
        </div>
        {vendor.ratingCount > 0 && vendor.ratingAverage != null ? (
          <span className="shrink-0 rounded-[var(--pg-radius-pill)] bg-[var(--pg-amber-soft)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--pg-ink-accent-strong)]">
            ★ {vendor.ratingAverage.toFixed(1)}
          </span>
        ) : null}
      </header>

      <ul className="mt-3 space-y-1.5">
        {vendor.brands.map((offer) => (
          <li key={offer.brandLinkId}>
            <button
              type="button"
              onClick={() => onSelectOffer(offer.brandLinkId)}
              className="pg-pressable flex min-h-[var(--pg-tap-min)] w-full items-center justify-between gap-2 rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)] px-3 py-2 text-left"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {offer.brandName} · {offer.sizeKg} kg
                </span>
                <span className="block text-xs text-[var(--pg-ink-muted)]">
                  {t('find.withoutEmptyBottle')}: {formatMoney(offer.priceWithoutExchange)}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-[var(--pg-green)]">
                {formatMoney(offer.priceWithExchange)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {vendor.deliveryFeeType === 'FIXED' && vendor.deliveryFeeAmount ? (
        <p className="mt-3 text-xs text-[var(--pg-ink-muted)]">
          {t('find.delivery')}: {formatMoney(vendor.deliveryFeeAmount)}
        </p>
      ) : (
        <p className="mt-3 text-xs text-[var(--pg-ink-muted)]">{t('find.pickup')}</p>
      )}
    </article>
  );
}

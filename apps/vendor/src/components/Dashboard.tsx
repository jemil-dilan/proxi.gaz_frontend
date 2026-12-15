import { useI18n } from '@proxigaz/i18n';
import type { VendorSessionIdentityDTO } from '@proxigaz/api';
import { Button } from '@proxigaz/ui';
import { OpenToggle } from './OpenToggle';
import { OffersList } from './OffersList';
import { OrdersBoard } from './OrdersBoard';
import { Pill } from './ui';

/**
 * Signed-in vendor home: identity header, master open/closed toggle,
 * then the sellable offers. Order intake arrives with the backend's
 * order endpoints (FE-S3-T04..T08, contract-blocked).
 */
export function Dashboard({
  session,
  onSignOut,
}: {
  session: VendorSessionIdentityDTO;
  onSignOut: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="w-full max-w-md space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[var(--pg-text-lg)] font-semibold">{session.name}</h2>
        <Pill tone={session.isOpenNow ? 'success' : 'neutral'}>
          {session.isOpenNow ? t('vendor.openNow') : t('vendor.closedNow')}
        </Pill>
      </div>

      <OpenToggle isOpenNow={session.isOpenNow === true} />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--pg-ink-muted)]">
          {t('vendor.offersTitle')}
        </h2>
        <OffersList />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--pg-ink-muted)]">
          {t('vendor.ordersTitle')}
        </h2>
        <OrdersBoard />
      </section>

      <div className="pt-2">
        <Button variant="secondary" onClick={onSignOut} className="w-full">
          {t('vendor.signOut')}
        </Button>
      </div>
    </div>
  );
}

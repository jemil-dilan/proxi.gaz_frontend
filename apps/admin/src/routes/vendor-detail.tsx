import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from '@tanstack/react-router';
import {
  ApiError,
  createVendorBrand,
  deleteVendorBrand,
  getVendor,
  listBrands,
  listVendorBrands,
  revokeVendorSession,
  rotateVendorSession,
  setVendorStatus,
  updateVendor,
  updateVendorBrand,
  type CreateVendorBrandDTO,
  type VendorBrandDTO,
} from '@proxigaz/api';
import { toast } from 'sonner';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import { api } from '../lib/api';
import { endOfDayDouala, formatDateTime, formatMoney, formatPhone, toDoualaLocalInput, parseDoualaLocalInput } from '../lib/format';
import { errorToMessage } from '../lib/error';
import {
  Card,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Field,
  Pill,
  inputClass,
} from '../components/ui';
import { VendorForm, valuesFromVendor, writeDTOFromValues, type VendorFormValues } from '../components/vendor-form';
import { TokenRevealDialog } from '../components/token-reveal';
import { ModalShell } from './vendors';

export function VendorDetailPage() {
  const { vendorId } = useParams({ strict: false }) as { vendorId: string };
  const { t } = useI18n();
  const queryClient = useQueryClient();

  const [showEdit, setShowEdit] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'deactivate' | 'revoke' | null>(null);
  const [rotatedToken, setRotatedToken] = useState<string | null>(null);
  const [offerModal, setOfferModal] = useState<
    { mode: 'create' } | { mode: 'edit'; offer: VendorBrandDTO } | null
  >(null);
  const [removeOffer, setRemoveOffer] = useState<VendorBrandDTO | null>(null);

  const vendor = useQuery({
    queryKey: ['vendor', vendorId],
    queryFn: () => getVendor(api, vendorId),
    retry: false,
  });

  const offers = useQuery({
    queryKey: ['vendor-brands', vendorId],
    queryFn: () => listVendorBrands(api, vendorId),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['vendor', vendorId] });
    void queryClient.invalidateQueries({ queryKey: ['vendors'] });
    void queryClient.invalidateQueries({ queryKey: ['vendor-brands', vendorId] });
    void queryClient.invalidateQueries({ queryKey: ['audit'] });
  };

  const onError = (error: ApiError | Error) => {
    toast.error(error instanceof ApiError ? errorToMessage(error, t) : t('error.network'));
  };

  const setStatus = useMutation({
    mutationFn: (isActive: boolean) => setVendorStatus(api, vendorId, { isActive }),
    onSuccess: (_, isActive) => {
      invalidate();
      setConfirmAction(null);
      toast.success(t(isActive ? 'action.VENDOR_ACTIVATED' : 'action.VENDOR_DEACTIVATED'));
    },
    onError,
  });

  const rotate = useMutation({
    mutationFn: () => rotateVendorSession(api, vendorId),
    onSuccess: (response) => {
      invalidate();
      setRotatedToken(response.sessionToken);
      toast.success(t('tokenReveal.rotated'));
    },
    onError,
  });

  const revoke = useMutation({
    mutationFn: () => revokeVendorSession(api, vendorId),
    onSuccess: () => {
      invalidate();
      setConfirmAction(null);
      toast.success(t('tokenReveal.revoked'));
    },
    onError,
  });

  const saveVendor = useMutation({
    mutationFn: (values: VendorFormValues) => updateVendor(api, vendorId, writeDTOFromValues(values)),
    onSuccess: () => {
      invalidate();
      setShowEdit(false);
      toast.success(t('vendorForm.saved'));
    },
    onError,
  });

  const saveOffer = useMutation({
    mutationFn: async (args: { dto: CreateVendorBrandDTO; offer: VendorBrandDTO | null }) => {
      if (args.offer) {
        await updateVendorBrand(api, vendorId, args.offer.id, args.dto);
      } else {
        await createVendorBrand(api, vendorId, args.dto);
      }
    },
    onSuccess: () => {
      invalidate();
      setOfferModal(null);
      toast.success(t('offerForm.saved'));
    },
    onError,
  });

  const deleteOffer = useMutation({
    mutationFn: (offer: VendorBrandDTO) => deleteVendorBrand(api, vendorId, offer.id),
    onSuccess: () => {
      invalidate();
      setRemoveOffer(null);
      toast.success(t('offerForm.removed'));
    },
    onError,
  });

  if (vendor.isPending) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded bg-[var(--pg-surface-sunken)]" />
        <Card className="h-64 animate-pulse">{''}</Card>
      </div>
    );
  }

  if (vendor.isError) {
    return (
      <EmptyState
        message={
          vendor.error instanceof ApiError && vendor.error.status === 404
            ? t('vendorDetail.notFound')
            : t('error.generic')
        }
      />
    );
  }

  const vendorData = vendor.data;

  return (
    <div>
      <Link
        to="/vendors"
        className="mb-4 inline-flex min-h-[44px] items-center text-sm text-[var(--pg-ink-link)] hover:underline"
      >
        ← {t('vendorDetail.backToList')}
      </Link>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[var(--pg-text-2xl)] font-semibold">{vendorData.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--pg-ink-muted)]">
            {vendorData.isActive ? (
              <Pill tone="success">{t('vendors.active')}</Pill>
            ) : (
              <Pill tone="danger">{t('vendors.inactive')}</Pill>
            )}
            {vendorData.isOpenNow ? (
              <Pill tone="success">{t('vendorDetail.openNow')}</Pill>
            ) : (
              <Pill>{t('vendorDetail.closedNow')}</Pill>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setShowEdit(true)}>
            {t('vendorDetail.edit')}
          </Button>
          {vendorData.isActive ? (
            <Button variant="danger" onClick={() => setConfirmAction('deactivate')}>
              {t('vendorDetail.deactivate')}
            </Button>
          ) : (
            <Button onClick={() => setStatus.mutate(true)} loading={setStatus.isPending}>
              {t('vendorDetail.activate')}
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 text-[var(--pg-text-lg)] font-semibold">{t('vendorDetail.profile')}</h2>
          <dl className="space-y-3 text-sm">
            <Row label={t('vendors.colPhone')} value={formatPhone(vendorData.phone)} />
            <Row label={t('vendorForm.email')} value={vendorData.email ?? '—'} />
            <Row label={t('vendorForm.address')} value={vendorData.addressText ?? '—'} />
            <Row
              label={t('vendorForm.latitude')}
              value={vendorData.latitude.toFixed(4)}
            />
            <Row
              label={t('vendorForm.longitude')}
              value={vendorData.longitude.toFixed(4)}
            />
            <Row
              label={t('vendorForm.deliveryFeeType')}
              value={
                vendorData.deliveryFeeType === 'FIXED'
                  ? `${t('vendorDetail.deliveryFixed')} — ${formatMoney(vendorData.deliveryFeeAmount)}`
                  : t('vendorDetail.deliveryNone')
              }
            />
          </dl>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-[var(--pg-text-lg)] font-semibold">{t('vendors.colSession')}</h2>
          <dl className="space-y-3 text-sm">
            <Row
              label={t('vendors.colSession')}
              value={
                vendorData.hasActiveSession ? (
                  <Pill tone="brand">{t('vendors.sessionActive')}</Pill>
                ) : (
                  <Pill>{t('vendors.sessionNone')}</Pill>
                )
              }
            />
            <Row label={t('vendors.colCreated')} value={formatDateTime(vendorData.sessionCreatedAt)} />
            <Row
              label={t('vendorDetail.lastUsed')}
              value={
                vendorData.sessionLastUsedAt
                  ? formatDateTime(vendorData.sessionLastUsedAt)
                  : t('vendorDetail.neverUsed')
              }
            />
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => rotate.mutate()}
              loading={rotate.isPending}
            >
              {t('vendorDetail.rotateSession')}
            </Button>
            <Button
              variant="danger"
              disabled={!vendorData.hasActiveSession}
              onClick={() => setConfirmAction('revoke')}
            >
              {t('vendorDetail.revokeSession')}
            </Button>
          </div>
        </Card>
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[var(--pg-text-lg)] font-semibold">{t('vendorDetail.offers')}</h2>
          <Button onClick={() => setOfferModal({ mode: 'create' })}>
            {t('vendorDetail.addOffer')}
          </Button>
        </div>
        <Card>
          {offers.isPending ? (
            <div className="space-y-2 p-4" aria-busy="true">
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-12 animate-pulse rounded-[var(--pg-radius-md)] bg-[var(--pg-surface-sunken)]" />
              ))}
            </div>
          ) : offers.isError ? (
            <EmptyState message={t('error.generic')} />
          ) : offers.data.length === 0 ? (
            <EmptyState message={t('offerForm.empty')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--pg-anthracite)]/10 text-left text-xs uppercase tracking-wide text-[var(--pg-ink-muted)]">
                    <th className="px-4 py-3 font-medium">{t('offerForm.brand')}</th>
                    <th className="px-4 py-3 font-medium">{t('offerForm.sizeKg')}</th>
                    <th className="px-4 py-3 font-medium">{t('offerForm.priceWithExchange')}</th>
                    <th className="px-4 py-3 font-medium">{t('offerForm.priceWithoutExchange')}</th>
                    <th className="px-4 py-3 font-medium">{t('offerForm.isAvailable')}</th>
                    <th className="px-4 py-3" aria-label="actions" />
                  </tr>
                </thead>
                <tbody>
                  {offers.data.map((offer) => (
                    <tr
                      key={offer.id}
                      className="border-b border-[var(--pg-anthracite)]/5 last:border-0"
                    >
                      <td className="px-4 py-3 font-medium">{offer.brandName}</td>
                      <td className="px-4 py-3 tabular-nums">{offer.sizeKg} kg</td>
                      <td className="px-4 py-3 tabular-nums">{formatMoney(offer.priceWithExchange)}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(offer.priceWithoutExchange)}
                        {offer.warnings.includes('PRICE_WITHOUT_EXCHANGE_NOT_HIGHER') ? (
                          <span
                            title={t('offerForm.warningPriceOrder')}
                            className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--pg-warning-soft)] text-xs font-bold text-[var(--pg-ink-accent-strong)]"
                          >
                            !
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        {offer.isAvailable ? (
                          <Pill tone="success">
                            {offer.availableUntil
                              ? formatDateTime(offer.availableUntil)
                              : t('vendors.active')}
                          </Pill>
                        ) : (
                          <Pill tone="danger">{t('vendors.inactive')}</Pill>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setOfferModal({ mode: 'edit', offer })}
                            className="min-h-[36px] rounded-[var(--pg-radius-sm)] px-3 text-sm font-medium text-[var(--pg-ink-link)] transition-colors hover:bg-[var(--pg-green-soft)]"
                          >
                            {t('vendorDetail.edit')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoveOffer(offer)}
                            className="min-h-[36px] rounded-[var(--pg-radius-sm)] px-3 text-sm font-medium text-[var(--pg-danger)] transition-colors hover:bg-[var(--pg-danger-soft)]"
                          >
                            {t('offerForm.remove')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      {showEdit ? (
        <ModalShell title={t('vendorForm.editTitle')} onClose={() => setShowEdit(false)}>
          <VendorForm
            initial={valuesFromVendor(vendorData)}
            pending={saveVendor.isPending}
            submitLabel={t('common.save')}
            onSubmit={(values) => saveVendor.mutate(values)}
            onCancel={() => setShowEdit(false)}
          />
        </ModalShell>
      ) : null}

      {offerModal ? (
        <ModalShell
          title={
            offerModal.mode === 'create' ? t('offerForm.addTitle') : t('offerForm.editTitle')
          }
          onClose={() => setOfferModal(null)}
        >
          <OfferForm
            offer={offerModal.mode === 'edit' ? offerModal.offer : null}
            pending={saveOffer.isPending}
            onSubmit={(dto) =>
              saveOffer.mutate({ dto, offer: offerModal.mode === 'edit' ? offerModal.offer : null })
            }
            onCancel={() => setOfferModal(null)}
          />
        </ModalShell>
      ) : null}

      {confirmAction === 'deactivate' ? (
        <ConfirmDialog
          title={t('vendorDetail.deactivate')}
          danger
          pending={setStatus.isPending}
          confirmLabel={t('vendorDetail.deactivate')}
          onConfirm={() => setStatus.mutate(false)}
          onCancel={() => setConfirmAction(null)}
        >
          {t('vendorDetail.confirmDeactivate')}
        </ConfirmDialog>
      ) : null}

      {confirmAction === 'revoke' ? (
        <ConfirmDialog
          title={t('vendorDetail.revokeSession')}
          danger
          pending={revoke.isPending}
          confirmLabel={t('vendorDetail.revokeSession')}
          onConfirm={() => revoke.mutate()}
          onCancel={() => setConfirmAction(null)}
        >
          {t('vendorDetail.confirmRevoke')}
        </ConfirmDialog>
      ) : null}

      {removeOffer ? (
        <ConfirmDialog
          title={t('offerForm.removeConfirmTitle')}
          danger
          pending={deleteOffer.isPending}
          confirmLabel={t('common.confirm')}
          onConfirm={() => deleteOffer.mutate(removeOffer)}
          onCancel={() => setRemoveOffer(null)}
        >
          {t('vendorDetail.confirmRemoveOffer')}
        </ConfirmDialog>
      ) : null}

      {rotatedToken ? (
        <TokenRevealDialog token={rotatedToken} onClose={() => setRotatedToken(null)} />
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 text-[var(--pg-ink-muted)]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

// ------------------------------------------------------------------ Offer form

function OfferForm({
  offer,
  pending,
  onSubmit,
  onCancel,
}: {
  offer: VendorBrandDTO | null;
  pending: boolean;
  onSubmit: (dto: CreateVendorBrandDTO) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const brands = useQuery({
    queryKey: ['brands', 'active'],
    queryFn: () => listBrands(api, true),
  });

  const [brandId, setBrandId] = useState(offer?.brandId ?? '');
  const [sizeKg, setSizeKg] = useState(offer ? String(offer.sizeKg) : '6');
  const [priceWith, setPriceWith] = useState(offer ? String(offer.priceWithExchange.value) : '');
  const [priceWithout, setPriceWithout] = useState(
    offer ? String(offer.priceWithoutExchange.value) : '',
  );
  const [isAvailable, setIsAvailable] = useState(offer?.isAvailable ?? true);
  const [availableUntil, setAvailableUntil] = useState(
    toDoualaLocalInput(offer?.availableUntil ? new Date(offer.availableUntil) : endOfDayDouala()),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const size = Number(sizeKg);
    const withValue = Number(priceWith);
    const withoutValue = Number(priceWithout);
    if (!brandId) nextErrors.brandId = t('form.required');
    if (!Number.isFinite(size) || size <= 0 || size > 50) nextErrors.sizeKg = t('form.sizeRange');
    if (!Number.isFinite(withValue) || withValue < 0) nextErrors.priceWith = t('form.positiveAmount');
    if (!Number.isFinite(withoutValue) || withoutValue < 0) {
      nextErrors.priceWithout = t('form.positiveAmount');
    }
    if (isAvailable) {
      const until = parseDoualaLocalInput(availableUntil);
      if (Number.isNaN(until.getTime()) || until.getTime() <= Date.now()) {
        nextErrors.availableUntil = t('form.mustBeFuture');
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      brandId,
      sizeKg: size,
      priceWithExchange: { value: withValue, currency: 'XAF' },
      priceWithoutExchange: { value: withoutValue, currency: 'XAF' },
      isAvailable,
      availableUntil: isAvailable ? parseDoualaLocalInput(availableUntil).toISOString() : null,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field label={t('offerForm.brand')} error={errors.brandId}>
        <select
          required
          value={brandId}
          onChange={(event) => setBrandId(event.target.value)}
          className={inputClass}
        >
          <option value="">—</option>
          {(brands.data ?? []).map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t('offerForm.sizeKg')} error={errors.sizeKg}>
          <input
            type="number"
            step="0.5"
            min={0.5}
            max={50}
            required
            value={sizeKg}
            onChange={(event) => setSizeKg(event.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
        <Field label={t('offerForm.priceWithExchange')} error={errors.priceWith}>
          <input
            type="number"
            min={0}
            step={1}
            required
            value={priceWith}
            onChange={(event) => setPriceWith(event.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
        <Field label={t('offerForm.priceWithoutExchange')} error={errors.priceWithout}>
          <input
            type="number"
            min={0}
            step={1}
            required
            value={priceWithout}
            onChange={(event) => setPriceWithout(event.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
      </div>

      <Checkbox
        checked={isAvailable}
        onChange={setIsAvailable}
        label={t('offerForm.isAvailable')}
      />

      {isAvailable ? (
        <Field label={t('offerForm.availableUntil')} error={errors.availableUntil}>
          <input
            type="datetime-local"
            required
            value={availableUntil}
            onChange={(event) => setAvailableUntil(event.target.value)}
            className={inputClass}
          />
        </Field>
      ) : null}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={pending}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}

import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ApiError, findNearbyVendors } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import { api } from '../lib/api';
import { CITY_PRESETS, formatDistance, useLocation, type Position } from '../lib/geo';
import { MapView } from '../components/MapView';
import { VendorCard } from '../components/VendorCard';
import { QuoteSheet } from '../components/QuoteSheet';
import { EmptyState, ErrorState, Pill, Segmented, Skeleton } from '../components/ui';

type ViewMode = 'map' | 'list';
const COMMON_SIZES = [6, 12.5];
const DEFAULT_CITY = { lat: 4.0511, lng: 9.7679 } as const;

export function NearbyScreen({ onOpenTracking }: { onOpenTracking: () => void }) {
  const { t, language: locale } = useI18n();
  const { state, lastPosition, locate, setPosition } = useLocation();

  const [view, setView] = useState<ViewMode>('list');
  const [brand, setBrand] = useState('');
  const [sizeKg, setSizeKg] = useState<number | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [selected, setSelected] = useState<{ vendorId: string; brandLinkId: string } | null>(null);

  const position = state.phase === 'ready' ? state.position : lastPosition;

  const nearby = useQuery({
    queryKey: ['nearby', position?.lat, position?.lng, brand || undefined, sizeKg],
    queryFn: () =>
      findNearbyVendors(api, {
        lat: position!.lat,
        lng: position!.lng,
        brand: brand || undefined,
        sizeKg,
      }),
    enabled: position != null,
    placeholderData: keepPreviousData,
    // 429 is rate-limited per IP: hammering retry makes it worse.
    retry: false,
  });

  const sizes = useMemo(() => {
    const fromResults = new Set<number>();
    for (const vendor of nearby.data?.vendors ?? []) {
      for (const offer of vendor.brands) fromResults.add(offer.sizeKg);
    }
    return [...new Set([...COMMON_SIZES, ...fromResults])].sort((a, b) => a - b);
  }, [nearby.data]);

  const radius = nearby.data?.radiusMeters;
  // The contract makes vendor coordinates optional; only pinned vendors have them.
  const vendorPins = useMemo(
    () =>
      (nearby.data?.vendors ?? [])
        .filter((v) => typeof v.latitude === 'number' && typeof v.longitude === 'number')
        .map((v) => ({ vendorId: v.vendorId, name: v.name, lat: v.latitude!, lng: v.longitude! })),
    [nearby.data],
  );
  const showGate = !position || state.phase === 'locating' || state.phase === 'denied' || state.phase === 'error';
  const selectedOffer = (() => {
    if (!selected) return null;
    const vendor = nearby.data?.vendors.find((v) => v.vendorId === selected.vendorId);
    const offer = vendor?.brands.find((o) => o.brandLinkId === selected.brandLinkId);
    return vendor && offer ? { vendor, offer } : null;
  })();

  // Picking owns the whole screen: the map is the only interactive surface.
  if (picking && position) {
    return (
      <div className="flex min-h-dvh flex-col">
        <MapView
          position={position}
          radiusMeters={radius ?? 2000}
          picking
          onPick={(next) => {
            setPosition(next);
            setPicking(false);
          }}
          className="flex-1 w-full"
        />
        <div className="space-y-2 border-t border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] px-4 pb-[max(var(--pg-space-4),env(safe-area-inset-bottom))] pt-3">
          <p className="text-sm text-[var(--pg-ink-muted)]">{t('find.pickingHint')}</p>
          <Button variant="secondary" onClick={() => setPicking(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-[var(--pg-green)] px-4 pt-[max(var(--pg-space-4),env(safe-area-inset-top))] pb-5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[var(--pg-text-xl)] font-semibold text-[var(--pg-ink-inverse)]">
            {t('find.title')}
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenTracking}
              className="pg-pressable flex min-h-[var(--pg-tap-min)] items-center gap-1.5 rounded-[var(--pg-radius-pill)] bg-white/12 px-3 py-2 text-xs font-medium text-[var(--pg-ink-inverse)]"
            >
              <TrackIcon />
              {t('track.open')}
            </button>
            {position ? (
              <button
                type="button"
                onClick={() => {
                  setView('map');
                  setPicking(true);
                }}
                className="pg-pressable flex min-h-[var(--pg-tap-min)] items-center gap-1.5 rounded-[var(--pg-radius-pill)] bg-white/12 px-3 py-2 text-xs font-medium text-[var(--pg-ink-inverse)]"
              >
                <PinIcon />
                {position.source === 'geolocation' ? t('find.myPosition') : t('find.changeLocation')}
              </button>
            ) : null}
          </div>
        </div>
        <p className="mt-1 text-sm text-[var(--pg-ink-inverse)]/80">{t('find.subtitle')}</p>
      </header>

      <main className="flex flex-1 flex-col">
        {showGate ? (
          <LocationGate
            state={state}
            denied={state.phase === 'denied'}
            errored={state.phase === 'error'}
            onLocate={locate}
            onPick={(next) => {
              setPosition(next);
              setPicking(false);
            }}
            onChooseOnMap={() => {
              // Provisional position so the map has a centre; the user then
              // drags/taps the real spot in picking mode.
              setPosition({ lat: DEFAULT_CITY.lat, lng: DEFAULT_CITY.lng, source: 'preset' });
              setPicking(true);
            }}
          />
        ) : (
          <>
            <div className="sticky top-0 z-[var(--pg-z-header)] space-y-2 border-b border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-page)]/95 px-4 py-3 backdrop-blur">
              <Segmented<ViewMode>
                ariaLabel={t('find.title')}
                value={view}
                onChange={setView}
                options={[
                  { value: 'list', label: t('find.list') },
                  { value: 'map', label: t('find.map') },
                ]}
              />
              <div className="flex gap-2">
                <label className="min-w-0 flex-1">
                  <span className="sr-only">{t('find.filterBrand')}</span>
                  <input
                    type="search"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    placeholder={t('find.filterBrandPlaceholder')}
                    value={brand}
                    onChange={(event) => setBrand(event.target.value)}
                    className="min-h-[var(--pg-tap-min)] w-full rounded-[var(--pg-radius-md)] border border-[var(--pg-anthracite)]/20 bg-[var(--pg-surface-card)] px-3 text-sm"
                  />
                </label>
                <label className="shrink-0">
                  <span className="sr-only">{t('find.filterSize')}</span>
                  <select
                    value={sizeKg ?? ''}
                    onChange={(event) =>
                      setSizeKg(event.target.value === '' ? undefined : Number(event.target.value))
                    }
                    className="min-h-[var(--pg-tap-min)] rounded-[var(--pg-radius-md)] border border-[var(--pg-anthracite)]/20 bg-[var(--pg-surface-card)] px-3 text-sm"
                  >
                    <option value="">{`${t('find.filterSize')} — ${t('find.filterAll')}`}</option>
                    {sizes.map((size) => (
                      <option key={size} value={size}>
                        {new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(size)} kg
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {nearby.isPending ? (
              <div className="space-y-3 p-4" aria-busy="true">
                {[0, 1, 2].map((row) => (
                  <Skeleton key={row} className="h-36 w-full" />
                ))}
              </div>
            ) : nearby.isError ? (
              <RateLimitAwareError error={nearby.error} onRetry={() => void nearby.refetch()} />
            ) : nearby.data.vendors.length === 0 ? (
              <EmptyState title={t('find.emptyTitle')} hint={t('find.emptyHint')} />
            ) : view === 'map' ? (
              <div className="flex flex-1 flex-col">
                <MapView
                  position={position!}
                  radiusMeters={nearby.data.radiusMeters}
                  vendors={vendorPins}
                  className="h-[45dvh] min-h-[280px] w-full shrink-0"
                />
                <div className="px-4 py-3">
                  {vendorPins.length === 0 ? (
                    <p className="mb-3 text-xs text-[var(--pg-ink-muted)]">{t('find.mapNoPins')}</p>
                  ) : null}
                  <ResultsMeta
                    count={nearby.data.vendors.length}
                    radius={nearby.data.radiusMeters}
                    locale={locale}
                  />
                  <div className="mt-3 space-y-3">
                    {nearby.data.vendors.slice(0, 3).map((vendor) => (
                      <VendorCard
                        key={vendor.vendorId}
                        vendor={vendor}
                        locale={locale}
                        selected={selected?.vendorId === vendor.vendorId}
                        onSelectOffer={(brandLinkId) =>
                          setSelected({ vendorId: vendor.vendorId, brandLinkId })
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-4">
                <ResultsMeta
                  count={nearby.data.vendors.length}
                  radius={nearby.data.radiusMeters}
                  locale={locale}
                />
                {nearby.data.vendors.map((vendor) => (
                  <VendorCard
                    key={vendor.vendorId}
                    vendor={vendor}
                    locale={locale}
                    selected={selected?.vendorId === vendor.vendorId}
                    onSelectOffer={(brandLinkId) =>
                      setSelected({ vendorId: vendor.vendorId, brandLinkId })
                    }
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {selectedOffer ? (
        <QuoteSheet
          vendorName={selectedOffer.vendor.name}
          brandLinkId={selectedOffer.offer.brandLinkId}
          brandName={selectedOffer.offer.brandName}
          sizeKg={selectedOffer.offer.sizeKg}
          clientLocation={position ? { lat: position.lat, lng: position.lng } : null}
          onTrack={() => {
            setSelected(null);
            onOpenTracking();
          }}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}

function ResultsMeta({ count, radius, locale }: { count: number; radius: number; locale: string }) {
  const { t } = useI18n();
  return (
    <p className="text-xs text-[var(--pg-ink-muted)]">
      {t('find.resultsCount', { count, radius: formatDistance(radius, locale) })}
    </p>
  );
}

function PinIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function TrackIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

/** 429 surfaces its per-IP wait; network failures and 5xx get their own copy. */
function RateLimitAwareError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { t } = useI18n();
  const status = error instanceof ApiError ? error.status : 0;
  const isNetwork = status === 0 || status >= 500;
  const isRateLimited = status === 429;
  return (
    <ErrorState
      message={isRateLimited ? t('error.rateLimited') : isNetwork ? t('error.network') : t('error.generic')}
      retryLabel={t('common.retry')}
      onRetry={onRetry}
    />
  );
}

/** What the buyer sees before coordinates exist (T01, incl. manual fallback). */
function LocationGate({
  state,
  denied,
  errored,
  onLocate,
  onPick,
  onChooseOnMap,
}: {
  state: ReturnType<typeof useLocation>['state'];
  denied: boolean;
  errored: boolean;
  onLocate: () => void;
  onPick: (position: Position) => void;
  onChooseOnMap: () => void;
}) {
  const { t } = useI18n();

  if (state.phase === 'locating') {
    return (
      <div
        className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center"
        aria-busy="true"
      >
        <div className="relative grid h-16 w-16 place-items-center">
          <div className="pg-user-marker-pulse" />
          <div className="pg-user-marker" />
        </div>
        <p className="text-sm text-[var(--pg-ink-muted)]">{t('find.locating')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-4 px-6 py-10 text-center">
      <p className="max-w-xs text-sm text-[var(--pg-ink-muted)]">
        {denied
          ? t('find.locationDeniedHint')
          : errored
            ? t('find.locationError')
            : t('find.gateIntro')}
      </p>
      <Button size="lg" onClick={onLocate} className="w-full max-w-xs">
        {t('find.useMyLocation')}
      </Button>

      <div className="w-full max-w-xs">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--pg-ink-muted)]">
          {t('find.chooseCity')}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {CITY_PRESETS.map((city) => (
            <button
              key={city.name}
              type="button"
              onClick={() => onPick({ lat: city.lat, lng: city.lng, source: 'preset' })}
              className="pg-pressable min-h-[var(--pg-tap-min)] rounded-[var(--pg-radius-pill)] border border-[var(--pg-anthracite)]/15 bg-[var(--pg-surface-card)] px-4 py-2 text-sm font-medium"
            >
              {city.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onChooseOnMap}
          className="pg-pressable mt-4 min-h-[var(--pg-tap-min)] w-full rounded-[var(--pg-radius-md)] border border-[var(--pg-green)]/30 bg-[var(--pg-green-soft)] px-4 py-2.5 text-sm font-medium text-[var(--pg-green)]"
        >
          {t('find.chooseOnMap')}
        </button>
      </div>
      {denied ? <Pill tone="warning">{t('find.locationDenied')}</Pill> : null}
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ApiError } from '@proxigaz/api';
import { getVendorSession } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import logoUrl from '@proxigaz/ui/assets/proxigaz_logo_compact_transparent.png';
import { Dashboard } from './components/Dashboard';
import { Toaster } from './components/toaster';
import { Skeleton } from './components/ui';
import {
  api,
  clearVendorToken,
  hasVendorToken,
  loadVendorToken,
  storeVendorToken,
} from './lib/api';
import { errorToMessage } from './lib/error';

loadVendorToken();

/**
 * Vendor PWA shell: opaque session-token intake, identity check via
 * GET /vendor/session, then the dashboard (open toggle + offers).
 * Order management lands when the backend contract ships it (FE-S3-T04..T08).
 */
export function App() {
  return (
    <>
      <VendorApp />
      <Toaster />
    </>
  );
}

function VendorApp() {
  const { t } = useI18n();
  const [tokenInput, setTokenInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const session = useQuery({
    queryKey: ['vendor-session'],
    queryFn: () => getVendorSession(api),
    enabled: hasVendorToken(),
    retry: false,
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    storeVendorToken(tokenInput.trim());
    void session.refetch().finally(() => setSubmitting(false));
  };

  const signOut = () => {
    clearVendorToken();
    setTokenInput('');
    void session.refetch();
  };

  const hasToken = hasVendorToken();
  const error = session.isError ? (session.error as ApiError) : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-[var(--pg-green)] px-4 pt-[max(var(--pg-space-4),env(safe-area-inset-top))] pb-6">
        <img src={logoUrl} alt="ProxiGaz" className="h-10 w-auto" />
        <h1 className="mt-4 text-[var(--pg-text-xl)] font-semibold text-[var(--pg-ink-inverse)]">
          ProxiGaz Vendeur
        </h1>
      </header>

      <main className="flex flex-1 flex-col items-center px-4 py-8">
        {!hasToken ? (
          <form
            onSubmit={onSubmit}
            className="w-full max-w-md rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-2)]"
          >
            <h2 className="text-[var(--pg-text-lg)] font-semibold">{t('vendor.activateTitle')}</h2>
            <p className="mt-1 text-sm text-[var(--pg-ink-muted)]">{t('vendor.activateHint')}</p>
            <input
              type="password"
              required
              autoComplete="one-time-code"
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
              className="pg-input mt-4"
              placeholder={t('vendor.activatePlaceholder')}
            />
            <div className="mt-4">
              <Button type="submit" size="lg" loading={submitting} className="w-full">
                {t('vendor.verify')}
              </Button>
            </div>
          </form>
        ) : session.isPending ? (
          <div className="w-full max-w-md space-y-3" aria-busy="true">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : session.isError ? (
          <div className="w-full max-w-md rounded-[var(--pg-radius-lg)] bg-[var(--pg-danger-soft)] p-6">
            <p className="text-sm text-[var(--pg-danger)]">{errorToMessage(error!, t)}</p>
            <div className="mt-4">
              <Button variant="secondary" onClick={signOut}>
                {t('vendor.useOtherCode')}
              </Button>
            </div>
          </div>
        ) : session.data ? (
          <Dashboard session={session.data} onSignOut={signOut} />
        ) : null}
      </main>
    </div>
  );
}

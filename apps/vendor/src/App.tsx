import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ApiClient, ApiError, getVendorSession } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import logoUrl from '@proxigaz/ui/assets/proxigaz_logo_compact_transparent.png';

export const api = new ApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080',
});

const SESSION_KEY = 'proxigaz.vendor.sessionToken';

export function storeVendorToken(token: string): void {
  localStorage.setItem(SESSION_KEY, token);
  api.setToken('vendor', token);
}

export function loadVendorToken(): void {
  const token = localStorage.getItem(SESSION_KEY);
  if (token) api.setToken('vendor', token);
}

/**
 * Sprint 0 shell: token intake + identity check via GET /vendor/session.
 * Sprint 3 replaces the placeholder with open-status and offers (FE-S3-T02, FE-S3-T03).
 */
export function App() {
  const { t } = useI18n();
  const [tokenInput, setTokenInput] = useState('');

  const session = useQuery({
    queryKey: ['vendor-session'],
    queryFn: () => getVendorSession(api),
    enabled: api.getToken('vendor') !== undefined,
    retry: false,
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    storeVendorToken(tokenInput.trim());
    void session.refetch();
  };

  const signOut = () => {
    localStorage.removeItem(SESSION_KEY);
    api.setToken('vendor', null);
    void session.refetch();
  };

  const hasToken = api.getToken('vendor') !== undefined;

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
            <h2 className="text-[var(--pg-text-lg)] font-semibold">Activer ma session</h2>
            <p className="mt-1 text-sm text-[var(--pg-ink-muted)]">
              Collez le code d’activation remis par l’équipe ProxiGaz.
            </p>
            <input
              type="password"
              required
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
              className="pg-input mt-4"
              placeholder="Code d’activation"
            />
            <div className="mt-4">
              <Button type="submit" size="lg" className="w-full">
                Vérifier
              </Button>
            </div>
          </form>
        ) : session.isPending ? (
          <p className="text-sm text-[var(--pg-ink-muted)]">{t('common.loading')}</p>
        ) : session.isError ? (
          <div className="w-full max-w-md rounded-[var(--pg-radius-lg)] bg-[var(--pg-danger-soft)] p-6">
            <p className="text-sm text-[var(--pg-danger)]">
              {session.error instanceof ApiError && session.error.status === 403
                ? 'Ce compte vendeur est désactivé. Contactez l’équipe ProxiGaz.'
                : t('error.network')}
            </p>
            <div className="mt-4">
              <Button variant="secondary" onClick={signOut}>
                Utiliser un autre code
              </Button>
            </div>
          </div>
        ) : session.data ? (
          <div className="w-full max-w-md rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-2)]">
            <h2 className="text-[var(--pg-text-lg)] font-semibold">{session.data.name}</h2>
            <p className="mt-1 text-sm text-[var(--pg-ink-muted)]">
              {session.data.isOpenNow ? t('find.open') : 'Fermé'}
            </p>
            <p className="mt-4 text-sm text-[var(--pg-ink-muted)]">
              Tableau de bord à venir (Sprint 3).
            </p>
            <div className="mt-4">
              <Button variant="secondary" onClick={signOut}>
                Déconnexion
              </Button>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}

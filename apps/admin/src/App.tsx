import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { adminLogin, ApiClient, ApiError, type LoginResponseDTO } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import logoUrl from '@proxigaz/ui/assets/proxigaz_logo_principal_transparent.png';

export const api = new ApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080',
});

const JWT_KEY = 'proxigaz.admin.jwt';

export function storeAdminToken(token: string): void {
  localStorage.setItem(JWT_KEY, token);
  api.setToken('admin', token);
}

export function loadAdminToken(): void {
  const token = localStorage.getItem(JWT_KEY);
  if (token) api.setToken('admin', token);
}

export function App() {
  const { t, language, setLanguage } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signedInAs, setSignedInAs] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: async () => {
      return adminLogin(api, { email, password });
    },
    onSuccess: (response: LoginResponseDTO) => {
      storeAdminToken(response.accessToken);
      setErrorMessage(null);
      // Sprint 1 replaces this placeholder with the vendor list (FE-S1-T02).
      setSignedInAs(email);
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        setErrorMessage(
          error.status === 401 ? t('login.wrongCredentials') : errorToMessage(error, t),
        );
      } else {
        setErrorMessage(t('error.network'));
      }
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    login.mutate();
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="border-b border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <img
            src={logoUrl}
            alt="ProxiGaz"
            className="h-9 w-auto"
          />
          <label className="flex items-center gap-2 text-sm text-[var(--pg-ink-muted)]">
            <span>{t('common.language')}</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as 'fr' | 'en')}
              className="rounded-[var(--pg-radius-sm)] border border-[var(--pg-anthracite)]/20 bg-[var(--pg-surface-card)] px-2 py-1.5 min-h-[44px] text-sm"
            >
              <option value="fr">FR</option>
              <option value="en">EN</option>
            </select>
          </label>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        {signedInAs ? (
          <div className="w-full max-w-md rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-2)]">
            <h1 className="text-[var(--pg-text-xl)] font-semibold">
              Connecté — back-office à venir (Sprint 1)
            </h1>
            <p className="mt-2 text-sm text-[var(--pg-ink-muted)]">{signedInAs}</p>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="w-full max-w-md rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-2)]"
          >
            <h1 className="text-[var(--pg-text-xl)] font-semibold">{t('login.title')}</h1>
            <p className="mt-1 text-sm text-[var(--pg-ink-muted)]">{t('app.tagline')}</p>

            <div className="mt-6 space-y-4">
              <Field label={t('login.email')}>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="pg-input"
                />
              </Field>
              <Field label={t('login.password')}>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pg-input"
                />
              </Field>
            </div>

            {errorMessage ? (
              <p
                role="alert"
                className="mt-4 rounded-[var(--pg-radius-sm)] bg-[var(--pg-danger-soft)] px-3 py-2 text-sm text-[var(--pg-danger)]"
              >
                {errorMessage}
              </p>
            ) : null}

            <div className="mt-6">
              <Button type="submit" size="lg" loading={login.isPending} className="w-full">
                {t('login.submit')}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[var(--pg-ink)]">{label}</span>
      {children}
    </label>
  );
}

export function errorToMessage(
  error: ApiError,
  t: ReturnType<typeof useI18n>['t'],
): string {
  if (error.status === 429) return t('error.rateLimited');
  if (error.status === 401) return t('error.unauthorized');
  if (error.status === 403) return t('error.forbidden');
  if (error.status === 404) return t('error.notFound');
  if (error.fieldErrors.length > 0) return t('error.validation');
  return t('error.generic');
}

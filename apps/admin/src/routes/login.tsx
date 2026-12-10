import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { adminLogin, ApiError } from '@proxigaz/api';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import { api, storeAdminToken } from '../lib/api';
import { errorToMessage } from '../lib/error';
import { Field, inputClass } from '../components/ui';
import logoUrl from '@proxigaz/ui/assets/proxigaz_logo_principal_transparent.png';

export function LoginPage() {
  const { t, language, setLanguage } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: () => adminLogin(api, { email, password }),
    onSuccess: (response) => {
      storeAdminToken(response.accessToken);
      void navigate({ to: '/vendors' });
    },
    onError: (error: ApiError | Error) => {
      setErrorMessage(
        error instanceof ApiError ? errorToMessage(error, t) : t('error.network'),
      );
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    login.mutate();
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <img src={logoUrl} alt="ProxiGaz" className="h-9 w-auto" />
        <select
          aria-label={t('common.language')}
          value={language}
          onChange={(event) => setLanguage(event.target.value as 'fr' | 'en')}
          className="min-h-[44px] rounded-[var(--pg-radius-sm)] border border-[var(--pg-anthracite)]/20 bg-[var(--pg-surface-card)] px-2 text-sm"
        >
          <option value="fr">FR</option>
          <option value="en">EN</option>
        </select>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <form
          onSubmit={onSubmit}
          className="w-full max-w-md rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-6 shadow-[var(--pg-shadow-2)]"
        >
          <h1 className="text-[var(--pg-text-xl)] font-semibold">{t('login.title')}</h1>
          <p className="mt-1 text-sm text-[var(--pg-ink-muted)]">{t('app.tagline')}</p>

          <div className="mt-6 space-y-4">
            <Field label={t('login.email')} error={errorMessage ?? undefined}>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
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
                className={inputClass}
              />
            </Field>
          </div>

          <div className="mt-6">
            <Button type="submit" size="lg" loading={login.isPending} className="w-full">
              {t('login.submit')}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

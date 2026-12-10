import { Outlet, Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useI18n } from '@proxigaz/i18n';
import { clearAdminToken, subscribeToAdminToken } from '../lib/api';
import { useEffect, useSyncExternalStore } from 'react';
import logoUrl from '@proxigaz/ui/assets/proxigaz_logo_principal_transparent.png';

function useHasToken(): boolean {
  return useSyncExternalStore(subscribeToAdminToken, () => {
    return localStorage.getItem('proxigaz.admin.jwt') !== null;
  });
}

export function AdminLayout() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasToken = useHasToken();

  // 401 anywhere → clear credentials; the router guard sends to login.
  useEffect(() => {
    if (!hasToken) {
      void navigate({ to: '/login' });
    }
  }, [hasToken, navigate]);

  const navItems = [
    { to: '/vendors', label: t('nav.vendors') },
    { to: '/brands', label: t('nav.brands') },
    { to: '/audit', label: t('nav.audit') },
    { to: '/settings', label: t('nav.settings') },
  ] as const;

  return (
    <div className="flex min-h-dvh">
      <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)]">
        <div className="px-5 py-5">
          <img src={logoUrl} alt="ProxiGaz" className="h-9 w-auto" />
        </div>
        <nav className="flex-1 px-3">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="block min-h-[44px] rounded-[var(--pg-radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--pg-ink-muted)] transition-colors duration-[var(--pg-duration-fast)] hover:bg-[var(--pg-green-soft)] hover:text-[var(--pg-green)] aria-[current=page]:bg-[var(--pg-green-soft)] aria-[current=page]:text-[var(--pg-green)]"
                  activeProps={{ 'aria-current': 'page' as const }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-[var(--pg-anthracite)]/10 p-3">
          <button
            type="button"
            onClick={() => {
              clearAdminToken();
              queryClient.clear();
              void navigate({ to: '/login' });
            }}
            className="block min-h-[44px] w-full rounded-[var(--pg-radius-md)] px-3 py-2.5 text-left text-sm font-medium text-[var(--pg-ink-muted)] transition-colors duration-[var(--pg-duration-fast)] hover:bg-[var(--pg-danger-soft)] hover:text-[var(--pg-danger)]"
          >
            {t('nav.signOut')}
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}

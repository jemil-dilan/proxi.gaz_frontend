import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '@proxigaz/i18n';
import { App } from './App';
import { Toaster } from './components/toaster';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Availability data changes minute to minute — never serve stale results.
      staleTime: 15_000,
      retry: (failureCount, error) => {
        const status = (error as { status?: number }).status ?? 0;
        if (status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <App />
        <Toaster />
      </I18nProvider>
    </QueryClientProvider>
  </StrictMode>,
);

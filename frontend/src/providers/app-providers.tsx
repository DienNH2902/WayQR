'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { useTextSize } from '@/hooks/use-preferences';
import { I18nProvider } from '@/i18n/i18n-provider';
import { AuthProvider } from '@/providers/auth-provider';
import type { Locale } from '@/schemas/building.schema';

/** Áp tuỳ chọn cỡ chữ lên <html> và đăng ký service worker (chạy offline) ở bản production. */
function ClientEffects() {
  const [textSize] = useTextSize();
  useEffect(() => {
    document.documentElement.dataset['textSize'] = textSize;
  }, [textSize]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch((e: unknown) => {
      console.warn('Không đăng ký được service worker', e);
    });
  }, []);
  return null;
}

export function AppProviders({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  return (
    <I18nProvider initialLocale={initialLocale}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ClientEffects />
          {children}
        </AuthProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}

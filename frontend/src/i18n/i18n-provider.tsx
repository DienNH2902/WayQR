'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { LOCALE_COOKIE, MESSAGES, isLocale, pickText } from '@/i18n';
import type { Messages } from '@/i18n/types';
import type { Locale, LocalizedText } from '@/schemas/building.schema';

/** Ngôn ngữ lưu trong cookie để server render đúng ngôn ngữ ngay từ đầu (không nháy chữ). */
const listeners = new Set<() => void>();

function readCookieLocale(): Locale | null {
  if (typeof document === 'undefined') return null;
  const match = new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`).exec(document.cookie);
  const value = match?.[1] ? decodeURIComponent(match[1]) : null;
  return isLocale(value) ? value : null;
}

function writeCookieLocale(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${encodeURIComponent(locale)}; path=/; max-age=31536000; samesite=lax`;
  for (const l of listeners) l();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

interface I18nContextValue {
  locale: Locale;
  m: Messages;
  setLocale: (locale: Locale) => void;
  /** Lấy chữ theo ngôn ngữ hiện tại từ nội dung dữ liệu. */
  t: (text: LocalizedText | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribe,
    () => readCookieLocale() ?? initialLocale,
    () => initialLocale,
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    writeCookieLocale(next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      m: MESSAGES[locale],
      setLocale,
      t: (text) => pickText(text, locale),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n phải nằm trong <I18nProvider>');
  return ctx;
}

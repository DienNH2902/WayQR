import { en } from '@/i18n/messages/en';
import { vi } from '@/i18n/messages/vi';
import type { Messages } from '@/i18n/types';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale, type LocalizedText } from '@/schemas/building.schema';

export const MESSAGES: Record<Locale, Messages> = { vi, en };
export const LOCALE_COOKIE = 'wayqr-locale';

export const LOCALE_LABELS: Record<Locale, string> = { vi: 'Tiếng Việt', en: 'English' };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Chọn bản dịch của nội dung dữ liệu; thiếu → dùng tiếng Việt. */
export function pickText(text: LocalizedText | undefined, locale: Locale): string {
  if (!text) return '';
  const translated = locale === 'vi' ? text.vi : text[locale];
  return translated && translated.trim() !== '' ? translated : text.vi;
}

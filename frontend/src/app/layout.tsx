import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { LOCALE_COOKIE, MESSAGES, resolveLocale } from '@/i18n';
import { AppProviders } from '@/providers/app-providers';
import './globals.css';

/** Font thiết kế cho tiếng Việt (dấu rõ, dễ đọc với người lớn tuổi). */
const font = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-be-vietnam',
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const m = MESSAGES[locale];
  return {
    title: { default: m.meta.title, template: `%s · ${m.common.appName}` },
    description: m.meta.description,
    applicationName: m.common.appName,
    appleWebApp: { capable: true, title: m.common.appName, statusBarStyle: 'default' },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3f6fb' },
    { media: '(prefers-color-scheme: dark)', color: '#0a1120' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  return (
    <html lang={locale} className={font.variable} suppressHydrationWarning>
      <body>
        <AppProviders initialLocale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}

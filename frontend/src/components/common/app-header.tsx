import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/common/logo';
import { PreferencesBar } from '@/components/common/preferences-bar';
import { ROUTES } from '@/constants/routes';

/** Thanh tiêu đề trang khách: logo + ngôn ngữ/cỡ chữ. */
export function AppHeader({ right }: { right?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 py-3">
      <Link href={ROUTES.home} aria-label="WayQR" className="transition hover:opacity-80">
        <Logo />
      </Link>
      <div className="flex items-center gap-2">
        {right}
        <PreferencesBar />
      </div>
    </header>
  );
}

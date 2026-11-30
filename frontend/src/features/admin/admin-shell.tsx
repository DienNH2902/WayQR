'use client';

import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { Logo } from '@/components/common/logo';
import { PreferencesBar } from '@/components/common/preferences-bar';
import { ErrorState, LoadingState } from '@/components/common/states';
import { ROUTES } from '@/constants/routes';
import { useI18n } from '@/i18n/i18n-provider';
import { publicEnv } from '@/lib/env';
import { useAuth } from '@/providers/auth-provider';

const noopSubscribe = (): (() => void) => () => undefined;

/** Khung khu admin: bắt đăng nhập (trừ trang login), thanh tiêu đề, đăng xuất. */
export function AdminShell({ children }: { children: ReactNode }) {
  const { m } = useI18n();
  const { session, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === ROUTES.admin.login;
  // Chỉ quyết định chuyển trang SAU khi đã đọc phiên đăng nhập từ trình duyệt (tránh đẩy nhầm khi vừa tải trang).
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (hydrated && publicEnv.enableAdmin && !session && !isLogin) router.replace(ROUTES.admin.login);
  }, [hydrated, session, isLogin, router]);

  if (!publicEnv.enableAdmin) return <ErrorState body={m.admin.disabled} />;

  const initials = session?.user.name
    .split(' ')
    .filter((w) => w !== '')
    .slice(-2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

  return (
    <div className="min-h-dvh">
      <header className="no-print sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-3 px-4 py-2.5">
          <Link href={ROUTES.admin.root} className="flex items-center gap-2 transition hover:opacity-80">
            <Logo />
            <span className="hidden rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-extrabold text-brand sm:inline">Admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <PreferencesBar />
            {session && (
              <div className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pr-1 pl-1 shadow-card sm:pl-1">
                <span className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-extrabold text-brand-fg" aria-hidden="true">
                  {initials}
                </span>
                <span className="hidden pr-1 text-left leading-tight md:block">
                  <span className="block text-sm font-bold">{session.user.name}</span>
                  <span className="block text-xs text-muted">{m.admin.roles[session.user.role]}</span>
                </span>
                <button
                  type="button"
                  title={m.admin.logout}
                  aria-label={m.admin.logout}
                  onClick={() => {
                    void logout().then(() => {
                      router.replace(ROUTES.admin.login);
                    });
                  }}
                  className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-danger-soft hover:text-danger"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[96rem] px-4 py-5">{session || isLogin ? children : <LoadingState />}</main>
    </div>
  );
}

'use client';

import { ArrowRight, Building2, CheckCircle2, Navigation, QrCode, Search } from 'lucide-react';
// ADMIN-LOCK: đang khoá admin (xem src/proxy.ts). Mở lại → bỏ comment 2 import dưới + khối link "Dành cho quản trị".
// import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { AppHeader } from '@/components/common/app-header';
import { Modal } from '@/components/common/modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { SectionLabel } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { QrScanner } from '@/features/qr/qr-scanner';
import { useBuildingsQuery } from '@/hooks/queries/use-building-queries';
import { useI18n } from '@/i18n/i18n-provider';
// import { publicEnv } from '@/lib/env';

/** Hình minh hoạ: điện thoại hiển thị mũi tên chỉ đường. */
function HeroArt() {
  return (
    <svg viewBox="0 0 160 200" className="h-44 w-auto drop-shadow-xl" aria-hidden="true">
      <rect x="22" y="8" width="116" height="184" rx="22" fill="#0a2a5c" />
      <rect x="30" y="20" width="100" height="160" rx="14" fill="#ffffff" />
      <rect x="40" y="32" width="80" height="44" rx="10" fill="#e6f0fe" />
      <path d="M80 40 L98 60 H87 V70 H73 V60 H62 Z" fill="#0b63d1" />
      <rect x="40" y="86" width="80" height="8" rx="4" fill="#dbe2ee" />
      <rect x="40" y="100" width="56" height="8" rx="4" fill="#dbe2ee" />
      <rect x="40" y="120" width="80" height="44" rx="10" fill="#f3f6fb" />
      <path d="M50 152 C62 132, 86 156, 108 132" stroke="#0b63d1" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="6 5" />
      <circle cx="50" cy="152" r="5" fill="#2563eb" stroke="#fff" strokeWidth="2" />
      <path d="M108 140 c-2-5-7-7-7-12 a7 7 0 1 1 14 0 c0 5-5 7-7 12z" fill="#dc2626" />
    </svg>
  );
}

export function HomePage() {
  const { m, t } = useI18n();
  const router = useRouter();
  const buildings = useBuildingsQuery();
  const [scannerOpen, setScannerOpen] = useState(false);

  const onCode = useCallback(
    (code: string) => {
      setScannerOpen(false);
      router.push(ROUTES.qr(code));
    },
    [router],
  );

  const steps = [
    { icon: QrCode, text: m.home.howSteps[0] },
    { icon: Search, text: m.home.howSteps[1] },
    { icon: Navigation, text: m.home.howSteps[2] },
  ];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-14">
      <AppHeader />

      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#1a73f0] via-[#0b5fd0] to-[#073e8f] p-6 text-white shadow-card sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-white/10" aria-hidden="true" />
        <div className="relative flex items-center gap-6">
          <div className="flex flex-1 flex-col gap-4">
            <h1 className="text-3xl leading-tight font-extrabold text-balance sm:text-4xl">{m.home.heroTitle}</h1>
            <p className="text-lg text-white/90">{m.home.heroBody}</p>
            <Button
              size="xl"
              variant="light"
              className="sm:self-start"
              icon={<QrCode className="size-7" aria-hidden="true" />}
              onClick={() => {
                setScannerOpen(true);
              }}
            >
              {m.home.scanButton}
            </Button>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-semibold text-white/90">
              {m.home.perks.map((p) => (
                <li key={p} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="hidden shrink-0 sm:block">
            <HeroArt />
          </div>
        </div>
      </section>

      <section>
        <SectionLabel>{m.home.howTitle}</SectionLabel>
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map(({ icon: Icon, text }, i) => (
            <li key={text} className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card sm:flex-col sm:items-start">
              <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <Icon className="size-6" aria-hidden="true" />
                <span className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-brand text-xs font-extrabold text-brand-fg">
                  {i + 1}
                </span>
              </span>
              <span className="text-base leading-snug font-semibold">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <SectionLabel>{m.home.buildingsTitle}</SectionLabel>
        {buildings.isPending && <LoadingState />}
        {buildings.isError && (
          <ErrorState
            onRetry={() => {
              void buildings.refetch();
            }}
          />
        )}
        {buildings.data?.length === 0 && <EmptyState>{m.home.noBuildings}</EmptyState>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {buildings.data?.map((b) => (
            <li key={b.slug}>
              <Link
                href={ROUTES.building(b.slug)}
                className="group flex items-center gap-4 rounded-3xl border border-border bg-surface p-4 shadow-card transition hover:border-brand/60"
              >
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-soft to-surface-2 text-brand">
                  <Building2 className="size-7" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-lg font-extrabold">{t(b.name)}</span>
                  <span className="text-sm font-semibold text-brand">{m.home.openBuilding}</span>
                </span>
                <ArrowRight className="size-6 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ADMIN-LOCK: link vào khu quản trị — bỏ comment khi mở lại admin.
      {publicEnv.enableAdmin && (
        <Link href={ROUTES.admin.root} className="flex items-center gap-1.5 self-center text-sm font-semibold text-muted hover:text-brand">
          <ShieldCheck className="size-4" aria-hidden="true" />
          {m.home.adminLink}
        </Link>
      )}
      */}

      <Modal
        open={scannerOpen}
        onClose={() => {
          setScannerOpen(false);
        }}
        title={m.scanner.title}
      >
        <QrScanner onCode={onCode} />
      </Modal>
    </main>
  );
}

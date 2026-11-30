'use client';

import { ChevronRight, QrCode } from 'lucide-react';
import Link from 'next/link';
import { AppHeader } from '@/components/common/app-header';
import { ErrorState, LoadingState } from '@/components/common/states';
import { Badge, SectionLabel } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { useBuildingQuery } from '@/hooks/queries/use-building-queries';
import { useI18n } from '@/i18n/i18n-provider';

/** Vào tòa nhà không qua QR: chọn điểm xuất phát (chính là các vị trí dán QR). */
export function ChooseStart({ slug }: { slug: string }) {
  const { m, t } = useI18n();
  const query = useBuildingQuery(slug);
  if (query.isPending) return <LoadingState />;
  if (query.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  }
  const building = query.data;
  if (!building) return <ErrorState body={m.visitor.buildingNotFound} />;
  const floors = [...building.floors].sort((a, b) => a.level - b.level);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-14">
      <AppHeader />
      <div>
        <Badge tone="brand">{t(building.name)}</Badge>
        <h1 className="mt-2 text-3xl leading-tight font-extrabold">{m.visitor.chooseStartTitle}</h1>
        <p className="mt-1 text-lg text-muted">{m.visitor.chooseStartBody}</p>
      </div>
      {floors.map((floor) => {
        const anchors = building.qrAnchors.filter((a) => a.floorId === floor.id && a.active);
        if (anchors.length === 0) return null;
        return (
          <section key={floor.id}>
            <SectionLabel>{t(floor.name)}</SectionLabel>
            <ul className="flex flex-col gap-2.5">
              {anchors.map((a) => (
                <li key={a.code}>
                  <Link
                    href={ROUTES.qr(a.code)}
                    className="flex min-h-18 items-center gap-4 rounded-3xl border border-border bg-surface p-4 shadow-card transition hover:border-brand/60"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                      <QrCode className="size-6" aria-hidden="true" />
                    </span>
                    <span className="flex-1 text-lg leading-snug font-bold">{t(a.label)}</span>
                    <ChevronRight className="size-6 text-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

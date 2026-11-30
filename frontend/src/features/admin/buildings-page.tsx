'use client';

import { ArrowRight, Building2 } from 'lucide-react';
import Link from 'next/link';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/states';
import { ROUTES } from '@/constants/routes';
import { useBuildingsQuery } from '@/hooks/queries/use-building-queries';
import { useI18n } from '@/i18n/i18n-provider';
import { useAuth } from '@/providers/auth-provider';

/** Danh sách tòa nhà admin được quản lý (lọc theo quyền). */
export function BuildingsPage() {
  const { m, t } = useI18n();
  const { can } = useAuth();
  const query = useBuildingsQuery();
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
  const buildings = query.data.filter((b) => can('building:view', b.slug));
  return (
    <section className="mx-auto flex max-w-4xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold">{m.admin.buildingsTitle}</h1>
      {buildings.length === 0 && <EmptyState>{m.admin.noBuildings}</EmptyState>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {buildings.map((b) => (
          <li key={b.slug}>
            <Link
              href={ROUTES.admin.building(b.slug)}
              className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-card transition hover:border-brand/60"
            >
              <span className="flex h-28 items-center justify-center bg-gradient-to-br from-[#1a73f0] to-[#073e8f] text-white">
                <Building2 className="size-12 opacity-90" aria-hidden="true" />
              </span>
              <span className="flex items-center gap-3 p-4">
                <span className="flex-1">
                  <span className="block text-xl font-extrabold">{t(b.name)}</span>
                  <span className="block font-mono text-sm text-muted">{b.slug}</span>
                </span>
                <ArrowRight className="size-6 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

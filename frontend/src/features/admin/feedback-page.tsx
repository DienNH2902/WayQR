'use client';

import { CheckCircle2, MapPin, QrCode, RotateCcw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { useBuildingDraft } from '@/features/admin/building-draft-provider';
import { StarRow } from '@/features/feedback/feedback-form';
import {
  useDeleteFeedbackMutation,
  useFeedbackListQuery,
  useResolveFeedbackMutation,
} from '@/hooks/queries/use-feedback-queries';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { useAuth } from '@/providers/auth-provider';
import type { FeedbackItem } from '@/schemas/feedback.schema';

type Filter = 'all' | 'open' | 'low';

/** Admin xem đánh giá + bình luận của khách cho tòa nhà mình quản lý. */
export function FeedbackPage() {
  const { m, t, locale } = useI18n();
  const { session, can } = useAuth();
  const { building } = useBuildingDraft();
  const token = session?.accessToken ?? null;
  const query = useFeedbackListQuery(building.slug, token);
  const resolve = useResolveFeedbackMutation(building.slug, token);
  const remove = useDeleteFeedbackMutation(building.slug, token);
  const [filter, setFilter] = useState<Filter>('all');
  const canEdit = can('map:edit', building.slug);
  const canDelete = can('map:publish', building.slug);

  const items = useMemo<FeedbackItem[]>(() => {
    const all = query.data?.items ?? [];
    if (filter === 'open') return all.filter((i) => !i.resolved);
    if (filter === 'low') return all.filter((i) => i.rating <= 2);
    return all;
  }, [query.data, filter]);

  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }),
    [locale],
  );

  const header = (
    <div>
      <Link href={ROUTES.admin.building(building.slug)} className="text-sm font-bold text-brand underline-offset-2 hover:underline">
        ← {m.admin.backToBuilding}
      </Link>
      <h1 className="mt-1 text-3xl font-extrabold">{m.adminFeedback.title}</h1>
      <p className="font-semibold text-muted">{t(building.name)}</p>
    </div>
  );

  if (query.isPending) return <LoadingState />;
  if (query.isError) {
    return (
      <section className="flex flex-col gap-4">
        {header}
        <ErrorState
          body={m.feedback.unavailable}
          onRetry={() => {
            void query.refetch();
          }}
        />
      </section>
    );
  }

  const { stats } = query.data;
  const maxBar = Math.max(1, ...stats.distribution);

  return (
    <section className="flex flex-col gap-5">
      {header}

      <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
        <Card className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-bold text-muted">{m.adminFeedback.average}</p>
            <p className="flex items-end gap-2">
              <span className="text-5xl leading-none font-extrabold">{stats.average.toFixed(1)}</span>
              <span className="pb-1 text-lg font-bold text-muted">/ 5</span>
            </p>
            <StarRow value={Math.round(stats.average)} size="size-6" />
            <p className="mt-1 text-sm font-semibold text-muted">{m.adminFeedback.total(stats.count)}</p>
          </div>
          <ul className="flex flex-col gap-1.5">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = stats.distribution[n - 1] ?? 0;
              return (
                <li key={n} className="flex items-center gap-2 text-sm font-bold">
                  <span className="w-7 text-right">{n}★</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <span
                      className={cn('block h-full rounded-full', n >= 4 ? 'bg-ok' : n === 3 ? 'bg-[#f59e0b]' : 'bg-danger')}
                      style={{ width: `${(count / maxBar) * 100}%` }}
                    />
                  </span>
                  <span className="w-8 text-muted">{count}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="flex flex-col gap-3">
          <div className="flex gap-1 self-start rounded-2xl bg-surface-2 p-1">
            {(
              [
                ['all', m.adminFeedback.filterAll],
                ['open', m.adminFeedback.filterOpen],
                ['low', m.adminFeedback.filterLow],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => {
                  setFilter(key);
                }}
                className={cn(
                  'min-h-10 rounded-xl px-4 text-sm font-bold transition',
                  filter === key ? 'bg-surface text-brand shadow-card' : 'text-muted hover:bg-surface/60 hover:text-fg',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {items.length === 0 ? (
            <EmptyState>{m.adminFeedback.empty}</EmptyState>
          ) : (
            <ul className="flex flex-col gap-3">
              {items.map((item) => (
                <li key={item.id}>
                  <Card className={cn('flex flex-col gap-3', item.resolved && 'opacity-70')}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StarRow value={item.rating} />
                        <span className="text-sm font-bold">{m.feedback.ratingLabels[item.rating - 1]}</span>
                        {item.resolved && <Badge tone="ok">{m.adminFeedback.resolved}</Badge>}
                      </div>
                      <time className="text-sm text-muted" dateTime={item.createdAt}>
                        {dateFormat.format(new Date(item.createdAt))}
                      </time>
                    </div>
                    <p className={cn('text-base whitespace-pre-wrap break-words', !item.comment && 'text-muted italic')}>
                      {item.comment || m.adminFeedback.noComment}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge tone="brand">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {item.poiName ? `${m.adminFeedback.destination}: ${item.poiName}` : m.adminFeedback.general}
                      </Badge>
                      {item.qrCode && (
                        <Badge>
                          <QrCode className="size-3.5" aria-hidden="true" />
                          {m.adminFeedback.startedAt}: {item.qrCode}
                        </Badge>
                      )}
                      <span className="ml-auto flex gap-2">
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={resolve.isPending}
                            icon={
                              item.resolved ? (
                                <RotateCcw className="size-4" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="size-4 text-ok" aria-hidden="true" />
                              )
                            }
                            onClick={() => {
                              resolve.mutate({ id: item.id, resolved: !item.resolved });
                            }}
                          >
                            {item.resolved ? m.adminFeedback.unresolve : m.adminFeedback.resolve}
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-danger"
                            disabled={remove.isPending}
                            icon={<Trash2 className="size-4" aria-hidden="true" />}
                            onClick={() => {
                              if (window.confirm(m.adminFeedback.removeConfirm)) remove.mutate(item.id);
                            }}
                          >
                            {m.adminFeedback.remove}
                          </Button>
                        )}
                      </span>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

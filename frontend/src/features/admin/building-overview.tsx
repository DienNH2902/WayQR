'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Layers,
  MapPin,
  MessageSquareHeart,
  Pencil,
  Printer,
  QrCode,
  Save,
  Undo2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Badge, Card, SectionLabel } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { useBuildingDraft } from '@/features/admin/building-draft-provider';
import { useSaveBuildingMutation } from '@/hooks/queries/use-building-queries';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { useAuth } from '@/providers/auth-provider';
import type { Building } from '@/schemas/building.schema';
import { contentBounds } from '@/services/map/content-bounds';
import type { BuildingRuntime } from '@/services/routing/building-runtime';
import type { ValidationIssue } from '@/services/validation/validate-building';
import { toError } from '@/types/common';

/** Link trông như nút phụ (không lồng <button> trong <a>). */
const LINK_BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 font-bold text-fg shadow-card transition hover:border-brand/50 hover:bg-surface-2';

function downloadJson(building: Building): void {
  const blob = new Blob([`${JSON.stringify(building, null, 2)}\n`], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'building.json';
  a.click();
  URL.revokeObjectURL(url);
}

/** Danh sách lỗi GOM THEO LOẠI (vd. 18 thang cuốn chưa chọn chiều → 1 dòng), kèm link tới tầng liên quan. */
export function IssueList({ issues, slug }: { issues: readonly ValidationIssue[]; slug: string }) {
  const { m } = useI18n();
  if (issues.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-ok-soft p-3 font-bold text-ok">
        <CheckCircle2 className="size-5" aria-hidden="true" />
        {m.admin.noIssues}
      </p>
    );
  }
  const groups = new Map<string, ValidationIssue[]>();
  for (const issue of issues) {
    const key = issue.code === 'poi-unreachable' || issue.code === 'poi-no-access' || issue.code === 'poi-pending-review'
      ? `${issue.code}:${issue.refId ?? ''}`
      : issue.code;
    groups.set(key, [...(groups.get(key) ?? []), issue]);
  }
  return (
    <ul className="flex flex-col gap-2">
      {[...groups.values()].map((group) => {
        const first = group[0];
        if (!first) return null;
        const floors = [...new Set(group.map((i) => i.floorId).filter((f): f is NonNullable<typeof f> => f !== null))];
        const isError = first.severity === 'error';
        return (
          <li
            key={`${first.code}-${first.refId ?? ''}`}
            className={cn('flex items-start gap-2.5 rounded-2xl p-3 text-sm', isError ? 'bg-danger-soft' : 'bg-warn-soft')}
          >
            {isError ? (
              <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden="true" />
            )}
            <span className="flex flex-1 flex-col gap-1.5">
              <span className={cn('font-semibold', isError ? 'text-danger' : 'text-warn')}>
                {m.validation[first.code](first.name, first.count)}
                {group.length > 1 && <span className="ml-1.5 font-extrabold">×{group.length}</span>}
              </span>
              {floors.length > 0 && (
                <span className="flex flex-wrap gap-1">
                  {floors.map((f) => (
                    <Link
                      key={f}
                      href={ROUTES.admin.floor(slug, f)}
                      className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-brand hover:underline"
                    >
                      {f.toUpperCase()}
                    </Link>
                  ))}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Ảnh tầng đã cắt bỏ chú thích/tiêu đề của ảnh gốc, chỉ giữ phần tòa nhà. */
function FloorThumb({ floorId, src, runtime }: { floorId: string; src: string; runtime: BuildingRuntime }) {
  const fr = [...runtime.floors.values()].find((f) => f.floor.id === floorId);
  if (!fr) return null;
  const [x0, y0, x1, y1] = contentBounds(fr);
  return (
    <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden="true">
      <image href={src} x={0} y={0} width={fr.floor.image.width} height={fr.floor.image.height} />
    </svg>
  );
}

function Stat({ icon, label, value, tone }: { icon: ReactNode; label: string; value: number; tone: 'brand' | 'ok' | 'danger' }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card">
      <span
        className={cn(
          'flex size-12 items-center justify-center rounded-2xl',
          tone === 'brand' ? 'bg-brand-soft text-brand' : tone === 'ok' ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger',
        )}
      >
        {icon}
      </span>
      <span>
        <span className="block text-2xl leading-none font-extrabold">{value}</span>
        <span className="text-sm font-semibold text-muted">{label}</span>
      </span>
    </div>
  );
}

/** Tổng quan tòa nhà: số liệu, các tầng, kiểm tra dữ liệu, lưu/xuất bản, tải JSON, in QR. */
export function BuildingOverview() {
  const { m, t } = useI18n();
  const { session, can, mode } = useAuth();
  const { building, runtime, issues, isDirty, discard, clearDraft } = useBuildingDraft();
  const save = useSaveBuildingMutation();
  const [message, setMessage] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const canPublish = can('map:publish', building.slug);
  const floors = [...building.floors].sort((a, b) => a.level - b.level);
  const poiTotal = floors.reduce((n, f) => n + f.pois.length, 0);

  const onSave = (): void => {
    setMessage(null);
    save.mutate(
      { building: { ...building, version: building.version + 1 }, token: session?.accessToken ?? null },
      {
        onSuccess: (res) => {
          clearDraft();
          setMessage({ tone: 'ok', text: m.admin.saved(res.version) });
        },
        onError: (e) => {
          setMessage({ tone: 'danger', text: `${m.admin.saveError} ${toError(e).message}` });
        },
      },
    );
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={ROUTES.admin.root} className="text-sm font-bold text-brand underline-offset-2 hover:underline">
            ← {m.admin.buildingsTitle}
          </Link>
          <h1 className="mt-1 text-3xl font-extrabold">{t(building.name)}</h1>
          <p className="text-sm font-semibold text-muted">v{building.version}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ROUTES.admin.feedback(building.slug)} className={LINK_BUTTON}>
            <MessageSquareHeart className="size-4" aria-hidden="true" />
            {m.adminFeedback.link}
          </Link>
          <Link href={ROUTES.admin.qrPrint(building.slug)} className={LINK_BUTTON}>
            <Printer className="size-4" aria-hidden="true" />
            {m.admin.printQr}
          </Link>
          <Button
            variant="secondary"
            icon={<Download className="size-4" aria-hidden="true" />}
            onClick={() => {
              downloadJson(building);
            }}
          >
            {m.admin.downloadJson}
          </Button>
          <Button
            icon={<Save className="size-4" aria-hidden="true" />}
            disabled={!canPublish || errors.length > 0 || save.isPending}
            onClick={onSave}
            title={!canPublish ? m.admin.saveNeedsPermission : errors.length > 0 ? m.admin.saveBlocked : undefined}
          >
            {save.isPending ? m.admin.saving : mode === 'api' ? m.admin.publish : m.admin.saveToProject}
          </Button>
        </div>
      </div>

      {isDirty && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warn/30 bg-warn-soft p-3 text-warn">
          <span className="font-bold">{m.admin.draftBanner}</span>
          <Button
            variant="secondary"
            size="sm"
            icon={<Undo2 className="size-4" aria-hidden="true" />}
            onClick={() => {
              if (window.confirm(m.admin.discardConfirm)) discard();
            }}
          >
            {m.admin.discardDraft}
          </Button>
        </div>
      )}
      {!canPublish && <p className="rounded-2xl bg-brand-soft p-3 text-sm font-semibold text-brand">{m.admin.saveNeedsPermission}</p>}
      {message && (
        <p role="status" className={cn('rounded-2xl p-3 font-bold', message.tone === 'ok' ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger')}>
          {message.text}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={<Layers className="size-6" aria-hidden="true" />} label={m.admin.stats.floors} value={floors.length} tone="brand" />
        <Stat icon={<MapPin className="size-6" aria-hidden="true" />} label={m.admin.stats.pois} value={poiTotal} tone="brand" />
        <Stat icon={<QrCode className="size-6" aria-hidden="true" />} label={m.admin.stats.qr} value={building.qrAnchors.length} tone="brand" />
        <Stat
          icon={errors.length > 0 ? <XCircle className="size-6" aria-hidden="true" /> : <CheckCircle2 className="size-6" aria-hidden="true" />}
          label={m.admin.stats.errors}
          value={errors.length}
          tone={errors.length > 0 ? 'danger' : 'ok'}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <div>
          <SectionLabel>{m.admin.floorsTitle}</SectionLabel>
          <ul className="grid gap-3 sm:grid-cols-2">
            {floors.map((floor) => {
              const floorErrors = issues.filter((i) => i.floorId === floor.id && i.severity === 'error').length;
              return (
                <li key={floor.id}>
                  <Link
                    href={ROUTES.admin.floor(building.slug, floor.id)}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-card transition hover:border-brand/60"
                  >
                    <span className="relative block aspect-[16/7] overflow-hidden bg-white">
                      <FloorThumb floorId={floor.id} src={floor.image.displaySrc ?? floor.image.src} runtime={runtime} />
                      <span className="absolute top-2 left-2 rounded-xl bg-brand px-2.5 py-1 text-sm font-extrabold text-brand-fg shadow-card">
                        {floor.shortName}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 p-3.5">
                      <span className="flex flex-1 flex-col gap-1.5">
                        <span className="text-lg font-extrabold">{t(floor.name)}</span>
                        <span className="flex flex-wrap gap-1">
                          <Badge>{m.admin.poiCount(floor.pois.length)}</Badge>
                          <Badge>{m.admin.qrCount(building.qrAnchors.filter((a) => a.floorId === floor.id).length)}</Badge>
                          {floorErrors > 0 ? (
                            <Badge tone="danger">{m.admin.errorsCount(floorErrors)}</Badge>
                          ) : (
                            <Badge tone="ok">✓</Badge>
                          )}
                        </span>
                      </span>
                      <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-brand-fg">
                        <Pencil className="size-5" aria-hidden="true" />
                        <span className="sr-only">{m.admin.editFloor}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <SectionLabel className="mb-0">{m.admin.validateTitle}</SectionLabel>
            <Badge tone={errors.length > 0 ? 'danger' : 'ok'}>{m.admin.errorsCount(errors.length)}</Badge>
            <Badge tone={warnings.length > 0 ? 'warn' : 'neutral'}>{m.admin.warningsCount(warnings.length)}</Badge>
          </div>
          <Card className="p-3 sm:p-3">
            <IssueList issues={issues} slug={building.slug} />
          </Card>
        </div>
      </div>
    </section>
  );
}

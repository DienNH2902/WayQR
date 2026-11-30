'use client';

import { isUsableConnector, profileKinds, ROUTE_PROFILES, type RouteProfile } from '@/services/routing/planner';
import { MapPin, MessageSquareHeart } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/common/app-header';
import { Modal } from '@/components/common/modal';
import { ErrorState, LoadingState } from '@/components/common/states';
import { Badge } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { FeedbackForm } from '@/features/feedback/feedback-form';
import { QrScanner } from '@/features/qr/qr-scanner';
import { RoutePreview } from '@/features/visitor/route-preview';
import { SearchPanel } from '@/features/visitor/search-panel';
import { StepView } from '@/features/visitor/step-view';
import {
  findPoi,
  useBuildingRuntime,
  useRoute,
  useSearchEngine,
  useVisitorParams,
} from '@/features/visitor/use-visitor';
import { useBuildingQuery, useQrResolveQuery } from '@/hooks/queries/use-building-queries';
import { useRecentDestinations } from '@/hooks/use-preferences';
import { useI18n } from '@/i18n/i18n-provider';
import type { Building, Poi, QrAnchor } from '@/schemas/building.schema';

/** Trang khách sau khi quét QR: xác định tòa nhà + vị trí từ mã, rồi tìm & dẫn đường. */
export function VisitorApp({ code }: { code: string }) {
  const { m } = useI18n();
  const qr = useQrResolveQuery(code);
  const slug = qr.data ?? null;
  const buildingQuery = useBuildingQuery(slug);

  const shell = (content: ReactNode) => (
    <div className="mx-auto w-full max-w-xl px-4">
      <AppHeader />
      {content}
    </div>
  );

  if (qr.isPending) return shell(<LoadingState />);
  if (qr.isError) {
    return shell(
      <ErrorState
        onRetry={() => {
          void qr.refetch();
        }}
      />,
    );
  }
  if (!slug) return shell(<QrNotFound />);
  if (buildingQuery.isPending) return shell(<LoadingState />);
  if (buildingQuery.isError) {
    return shell(
      <ErrorState
        onRetry={() => {
          void buildingQuery.refetch();
        }}
      />,
    );
  }
  const building = buildingQuery.data;
  if (!building) return shell(<ErrorState body={m.visitor.buildingNotFound} />);
  const anchor = building.qrAnchors.find((a) => a.code === code && a.active);
  if (!anchor) return shell(<QrNotFound />);
  return <VisitorSession key={anchor.code} building={building} anchor={anchor} />;
}

function QrNotFound() {
  const { m } = useI18n();
  return (
    <ErrorState
      title={m.visitor.qrNotFoundTitle}
      body={m.visitor.qrNotFoundBody}
      action={
        <Link href={ROUTES.home} className="font-bold text-brand underline hover:text-brand-strong">
          {m.common.goHome}
        </Link>
      }
    />
  );
}

function VisitorSession({ building, anchor }: { building: Building; anchor: QrAnchor }) {
  const { m, t } = useI18n();
  const router = useRouter();
  const runtime = useBuildingRuntime(building);
  const engine = useSearchEngine(building);
  const [params, update] = useVisitorParams();
  const [, pushRecent] = useRecentDestinations(building.slug);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const target = findPoi(building, params.to);
  const route = useRoute(runtime, anchor, target?.poi ?? null, params.mode);
  const anchorFloor = building.floors.find((f) => f.id === anchor.floorId);

  /** Các cách đi có thật trong tòa nhà (có ≥ 2 loại thang dùng được mới cho chọn). */
  const availableModes = useMemo<RouteProfile[]>(() => {
    const kinds = new Set(building.floors.flatMap((f) => f.connectors.filter(isUsableConnector).map((c) => c.kind)));
    const modes = ROUTE_PROFILES.filter((p) => p !== 'fastest' && (profileKinds(p) ?? []).some((k) => kinds.has(k)));
    return modes.length >= 2 ? ['fastest', ...modes] : [];
  }, [building]);

  const infoDesk = useMemo(
    () => engine.byCategory('info', { fromFloorLevel: anchorFloor?.level ?? 0, fromPoint: anchor.access })[0],
    [engine, anchorFloor, anchor],
  );

  const select = useCallback(
    (poi: Poi) => {
      pushRecent(poi.id);
      update({ to: poi.id, step: null }, true);
    },
    [pushRecent, update],
  );

  const onScanned = useCallback(
    (code: string) => {
      setScannerOpen(false);
      const qs = new URLSearchParams();
      if (params.to) qs.set('to', params.to);
      if (params.mode !== 'fastest') qs.set('mode', params.mode);
      if (params.to) qs.set('step', '0');
      const query = qs.toString();
      router.push(`${ROUTES.qr(code)}${query ? `?${query}` : ''}`);
    },
    [params.to, params.mode, router],
  );

  const navigating = target !== null && params.step !== null && route.status === 'ok';

  let content;
  if (!target) {
    content = <SearchPanel building={building} anchor={anchor} engine={engine} onSelect={select} />;
  } else if (!navigating) {
    content = (
      <RoutePreview
        building={building}
        runtime={runtime}
        anchor={anchor}
        poi={target.poi}
        poiFloor={target.floor}
        route={route}
        mode={params.mode}
        modes={availableModes}
        onModeChange={(mode) => {
          update({ mode });
        }}
        onStart={() => {
          update({ step: 0 }, true);
        }}
        onChange={() => {
          update({ to: null, step: null });
        }}
        onAskInfo={
          infoDesk && infoDesk.poi.id !== target.poi.id
            ? () => {
                select(infoDesk.poi);
              }
            : null
        }
      />
    );
  } else {
    const last = route.steps.length - 1;
    content = (
      <StepView
        building={building}
        runtime={runtime}
        plan={route.plan}
        steps={route.steps}
        index={params.step ?? 0}
        destination={target.poi}
        onIndexChange={(i) => {
          update({ step: Math.min(Math.max(i, 0), last) });
        }}
        onLost={() => {
          setScannerOpen(true);
        }}
        onFinish={() => {
          update({ to: null, step: null });
        }}
        onChangeDestination={() => {
          update({ to: null, step: null });
        }}
        feedback={<FeedbackForm buildingSlug={building.slug} poi={target.poi} qrCode={anchor.code} />}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4">
      <AppHeader />
      {!navigating && (
        <div className="flex items-center gap-3 rounded-3xl bg-gradient-to-r from-[#1a73f0] to-[#0a4fb5] p-4 text-white shadow-card">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <MapPin className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white/85">
              {m.visitor.youAreHere} · {t(building.name)}
            </p>
            <p className="text-lg leading-tight font-extrabold">{t(anchor.label)}</p>
          </div>
          {anchorFloor && (
            <Badge className="ml-auto shrink-0 bg-white/20 text-white">{anchorFloor.shortName}</Badge>
          )}
        </div>
      )}
      {content}
      {!target && (
        <button
          type="button"
          onClick={() => {
            setFeedbackOpen(true);
          }}
          className="mx-auto mt-2 mb-8 flex min-h-11 items-center gap-2 rounded-full px-4 font-bold text-muted hover:text-brand"
        >
          <MessageSquareHeart className="size-5" aria-hidden="true" />
          {m.feedback.openGeneral}
        </button>
      )}
      <Modal
        open={feedbackOpen}
        onClose={() => {
          setFeedbackOpen(false);
        }}
        title={m.feedback.openGeneral}
      >
        <FeedbackForm buildingSlug={building.slug} qrCode={anchor.code} />
      </Modal>
      <Modal
        open={scannerOpen}
        onClose={() => {
          setScannerOpen(false);
        }}
        title={m.scanner.title}
      >
        <QrScanner onCode={onScanned} />
      </Modal>
    </div>
  );
}

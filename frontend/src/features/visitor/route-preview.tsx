'use client';

import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpDown, ChevronsUp, Footprints, Flag, Navigation, TrendingUp, Zap, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { BottomBar } from '@/components/common/bottom-bar';
import { ErrorState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Badge, Card, SectionLabel } from '@/components/ui/primitives';
import { MapLegend, viewAround } from '@/features/map/floor-map';
import { ZoomableFloorMap } from '@/features/map/zoomable-floor-map';
import { PoiLogo } from '@/features/poi/poi-logo';
import type { RouteState } from '@/features/visitor/use-visitor';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import type { Building, Floor, Poi, QrAnchor } from '@/schemas/building.schema';
import { bboxCenter } from '@/services/geometry/vector';
import { contentBounds } from '@/services/map/content-bounds';
import type { BuildingRuntime } from '@/services/routing/building-runtime';
import type { RouteProfile } from '@/services/routing/planner';
import type { Messages } from '@/i18n/types';

interface RoutePreviewProps {
  building: Building;
  runtime: BuildingRuntime;
  anchor: QrAnchor;
  poi: Poi;
  poiFloor: Floor;
  route: RouteState;
  mode: RouteProfile;
  /** Các cách đi cho chọn (rỗng = không hiện lựa chọn). */
  modes: readonly RouteProfile[];
  onModeChange: (mode: RouteProfile) => void;
  onStart: () => void;
  onChange: () => void;
  onAskInfo: (() => void) | null;
}

const MODE_ICON: Record<RouteProfile, LucideIcon> = {
  fastest: Zap,
  elevator: ArrowUpDown,
  escalator: TrendingUp,
  stairs: ChevronsUp,
};

function modeLabel(mode: RouteProfile, m: Messages): string {
  switch (mode) {
    case 'fastest':
      return m.visitor.modeFastest;
    case 'elevator':
      return m.visitor.modeElevator;
    case 'escalator':
      return m.visitor.modeEscalator;
    case 'stairs':
      return m.visitor.modeStairs;
  }
}

/** Tên loại thang viết thường để ghép câu ("chỉ dùng thang cuốn"). */
function modeConnectorName(mode: Exclude<RouteProfile, 'fastest'>, m: Messages): string {
  return m.connectorNames[mode];
}

/** Xem trước: nơi đến, lộ trình theo tầng (dễ hình dung), bản đồ tổng quan, nút "Bắt đầu đi". */
export function RoutePreview(props: RoutePreviewProps) {
  const { building, runtime, anchor, poi, poiFloor, route, mode, modes, onModeChange, onStart, onChange, onAskInfo } = props;
  const { m, t } = useI18n();

  const firstLeg = route.status === 'ok' ? route.plan.legs[0] : undefined;
  const firstFloor = building.floors.find((f) => f.id === (firstLeg?.floorId ?? anchor.floorId));
  const singleLeg = route.status === 'ok' && route.plan.legs.length === 1;
  const mapLimit = useMemo(() => {
    if (!firstFloor) return undefined;
    const fr = runtime.floors.get(firstFloor.id);
    return fr ? contentBounds(fr) : undefined;
  }, [firstFloor, runtime]);
  const view = useMemo(() => {
    if (!firstFloor || !firstLeg) return undefined;
    const pts = singleLeg ? [...firstLeg.path, bboxCenter(poi.bbox)] : firstLeg.path;
    return viewAround(firstFloor, pts, 0.05, mapLimit);
  }, [firstFloor, firstLeg, singleLeg, poi, mapLimit]);

  const floorName = (id: string): string => {
    const f = building.floors.find((x) => x.id === id);
    return f ? t(f.name) : '';
  };

  return (
    <section className="flex flex-col gap-5 pb-28">
      <button type="button" onClick={onChange} className="flex min-h-11 items-center gap-2 self-start rounded-full px-2 font-bold text-brand transition hover:bg-brand-soft">
        <ArrowLeft className="size-5" aria-hidden="true" />
        {m.visitor.changeDestination}
      </button>

      <Card className="flex items-center gap-4">
        <PoiLogo poi={poi} floor={poiFloor} className="h-20 w-28 rounded-3xl" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted">{m.visitor.previewTitle}</p>
          <h1 className="text-2xl leading-tight font-extrabold break-words">{t(poi.name)}</h1>
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone="brand">{t(poiFloor.name)}</Badge>
            <Badge>{m.categories[poi.category]}</Badge>
          </p>
        </div>
      </Card>

      {/* Chọn cách đổi tầng: luôn hiện (kể cả khi lựa chọn hiện tại không có đường) để đổi ngay. */}
      {modes.length > 0 && poiFloor.id !== anchor.floorId && (
        <fieldset>
          <legend className="mb-2.5 text-xs font-extrabold tracking-wider text-muted uppercase">{m.visitor.modeTitle}</legend>
          <div className={cn('grid gap-1 rounded-2xl bg-surface-2 p-1', modes.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3')}>
            {modes.map((value) => {
              const Icon = MODE_ICON[value];
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => {
                    onModeChange(value);
                  }}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-sm font-bold transition',
                    mode === value ? 'bg-surface text-brand shadow-card' : 'text-muted hover:bg-surface/60 hover:text-fg',
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {modeLabel(value, m)}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {route.status === 'error' && (
        <ErrorState
          body={
            route.error === 'no-path' && mode !== 'fastest' ? m.visitor.modeNoRoute(modeConnectorName(mode, m)) : m.visitor.routeErrors[route.error]
          }
          action={onAskInfo ? <Button onClick={onAskInfo}>{m.visitor.askInfoDesk}</Button> : undefined}
        />
      )}

      {route.status === 'ok' && (
        <>
          <div>
            <SectionLabel>{m.visitor.routeOverview}</SectionLabel>
            <ol className="flex flex-col rounded-3xl border border-border bg-surface p-2 shadow-card">
              {route.plan.legs.map((leg, i) => {
                const transfer = route.plan.transfers[i];
                const up =
                  transfer &&
                  (building.floors.find((f) => f.id === transfer.toFloorId)?.level ?? 0) >=
                    (building.floors.find((f) => f.id === transfer.fromFloorId)?.level ?? 0);
                return (
                  <li key={i}>
                    {leg.path.length > 1 && (
                      <div className="flex items-center gap-3 rounded-2xl p-2.5">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                          <Footprints className="size-5" aria-hidden="true" />
                        </span>
                        <span className="font-semibold">{m.visitor.walkOn(floorName(leg.floorId))}</span>
                      </div>
                    )}
                    {transfer && (
                      <div className="flex items-center gap-3 rounded-2xl p-2.5">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                          {up ? <ArrowUp className="size-5" aria-hidden="true" /> : <ArrowDown className="size-5" aria-hidden="true" />}
                        </span>
                        <span className="font-semibold">
                          {m.instructions.transfer(m.connectorNames[transfer.from.kind], up ? 'up' : 'down', floorName(transfer.toFloorId))}
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
              <li className="flex items-center gap-3 rounded-2xl p-2.5">
                <span className="flex size-10 items-center justify-center rounded-xl bg-ok-soft text-ok">
                  <Flag className="size-5" aria-hidden="true" />
                </span>
                <span className="font-extrabold">{t(poi.name)}</span>
              </li>
            </ol>
          </div>

          {firstFloor && firstLeg && (
            <div className="flex flex-col gap-2">
              <ZoomableFloorMap
                key={`${mode}-${firstFloor.id}`}
                floor={firstFloor}
                autoView={view}
                limit={mapLimit ?? [0, 0, firstFloor.image.width, firstFloor.image.height]}
                current={firstLeg.path}
                you={firstLeg.path[0]}
                destination={singleLeg ? (poi.access ?? bboxCenter(poi.bbox)) : null}
                destinationBox={singleLeg ? poi.bbox : null}
                label={m.visitor.mapTitle(t(firstFloor.name))}
              />
              <MapLegend showDestination={singleLeg} />
            </div>
          )}

          <BottomBar>
            <Button size="xl" block icon={<Navigation className="size-7" aria-hidden="true" />} onClick={onStart}>
              {m.visitor.startButton}
            </Button>
          </BottomBar>
        </>
      )}
    </section>
  );
}

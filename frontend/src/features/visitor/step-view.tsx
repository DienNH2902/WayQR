'use client';

import { ArrowLeftRight, ChevronLeft, ChevronRight, Maximize2, Minimize2, QrCode, Search, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { BottomBar } from '@/components/common/bottom-bar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { MapLegend, viewAround } from '@/features/map/floor-map';
import { ZoomableFloorMap } from '@/features/map/zoomable-floor-map';
import type { BBox } from '@/schemas/building.schema';
import { DirectionArrow } from '@/features/navigation/direction-arrow';
import { PoiLogo } from '@/features/poi/poi-logo';
import { HighlightedText, stepFocus } from '@/features/navigation/step-text';
import { useSpeechEnabled } from '@/hooks/use-preferences';
import { useSpeech } from '@/hooks/use-speech';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import type { Building, Point, Poi } from '@/schemas/building.schema';
import { bboxCenter } from '@/services/geometry/vector';
import { formatStep } from '@/services/instructions/format';
import type { NavigationStep } from '@/services/instructions/types';
import { contentBounds } from '@/services/map/content-bounds';
import type { BuildingRuntime } from '@/services/routing/building-runtime';
import type { RoutePlan } from '@/services/routing/planner';

interface StepViewProps {
  building: Building;
  runtime: BuildingRuntime;
  plan: RoutePlan;
  steps: NavigationStep[];
  index: number;
  destination: Poi;
  onIndexChange: (index: number) => void;
  onLost: () => void;
  onFinish: () => void;
  /** Bỏ lộ trình đang đi, chọn nơi đến khác (luôn hiện ở mọi bước). */
  onChangeDestination: () => void;
  feedback: ReactNode;
}

/** Nút bấm trong thang máy: số tầng (tầng hầm dùng tên ngắn như B1). */
function elevatorButton(level: number, shortName: string): string {
  return level > 0 ? String(level) : shortName;
}

/** Dẫn đường từng bước: mũi tên to, câu ngắn có tên cột mốc nổi bật, bản đồ tự phóng vào đoạn đang đi. */
export function StepView(props: StepViewProps) {
  const { building, runtime, plan, steps, index, destination, onIndexChange, onLost, onFinish, onChangeDestination, feedback } = props;
  const { m, t, locale } = useI18n();
  const [speechEnabled, setSpeechEnabled] = useSpeechEnabled();
  const { supported, speak, stop } = useSpeech(locale);
  const [wholeFloor, setWholeFloor] = useState(false);

  const safeIndex = Math.min(Math.max(index, 0), steps.length - 1);
  const step = steps[safeIndex];
  const nextStep = steps[safeIndex + 1];
  const text = step ? formatStep(step, building, m, locale) : '';
  const focus = step ? stepFocus(step, building, m, locale) : null;
  const floor = step ? building.floors.find((f) => f.id === step.floorId) : undefined;
  const isArrive = step?.type === 'arrive';
  const isLastLeg = step ? step.legIndex === plan.legs.length - 1 : false;
  const targetFloor = step?.type === 'transfer' ? building.floors.find((f) => f.id === step.toFloorId) : undefined;
  const destinationFloor = building.floors.find((f) => f.pois.some((p) => p.id === destination.id));

  useEffect(() => {
    if (speechEnabled && text !== '') speak(text);
  }, [speechEnabled, text, speak]);

  useEffect(() => stop, [stop]);

  /** Đoạn còn lại trên cùng tầng (sau bước hiện tại) — vẽ nét đứt. */
  const rest = useMemo<Point[]>(() => {
    if (!step) return [];
    return steps
      .slice(safeIndex + 1)
      .filter((s) => s.legIndex === step.legIndex && (s.type === 'walk' || s.type === 'start' || s.type === 'exit'))
      .flatMap((s) => s.path);
  }, [steps, safeIndex, step]);

  const destinationPoint = destination.access ?? bboxCenter(destination.bbox);
  // Đến nơi: chỉ hiện cờ nơi đến (không chồng 2 ký hiệu lên nhau).
  const you: Point | undefined = isArrive ? undefined : step?.path[0];

  /** Vùng có nội dung của tầng — giới hạn kéo/thu nhỏ bản đồ. */
  const mapLimit = useMemo<BBox | undefined>(() => {
    if (!floor) return undefined;
    const fr = runtime.floors.get(floor.id);
    return fr ? contentBounds(fr) : [0, 0, floor.image.width, floor.image.height];
  }, [floor, runtime]);

  const view = useMemo(() => {
    if (!floor || !step) return undefined;
    const limit = mapLimit;
    if (wholeFloor) return limit;
    const pts = [...step.path];
    if (isArrive) pts.push(bboxCenter(destination.bbox));
    return viewAround(floor, pts, 0.05, limit);
  }, [floor, step, wholeFloor, isArrive, destination, mapLimit]);

  if (!step || !floor) return null;

  const transferHint =
    step.type === 'transfer'
      ? step.connectorKind === 'elevator'
        ? m.visitor.elevatorHint(targetFloor ? elevatorButton(targetFloor.level, targetFloor.shortName) : '')
        : step.connectorKind === 'escalator'
          ? m.visitor.escalatorHint
          : step.connectorKind === 'stairs'
            ? m.visitor.stairsHint
            : m.visitor.travelatorHint
      : null;

  return (
    <section className="flex flex-col gap-4 pb-28">
      {/* Đang đi tới đâu + tiến độ */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <p className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-muted">
            {destinationFloor && <PoiLogo poi={destination} floor={destinationFloor} className="h-9 w-13 shrink-0 rounded-xl" />}
            <span className="truncate">
              {m.visitor.previewTitle} <span className="font-extrabold text-fg">{t(destination.name)}</span>
            </span>
          </p>
          {/* Luôn có lối thoát: đổi ý giữa đường thì chọn nơi khác ngay. */}
          <button
            type="button"
            onClick={onChangeDestination}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-brand/40 bg-surface px-3 text-sm font-extrabold text-brand shadow-card transition hover:border-brand hover:bg-brand-soft active:scale-[0.97]"
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
            {m.visitor.changeDestination}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={safeIndex + 1}
          >
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((safeIndex + 1) / steps.length) * 100}%` }} />
          </div>
          <Badge tone="brand" className="shrink-0">
            {m.visitor.stepProgress(safeIndex + 1, steps.length)}
          </Badge>
        </div>
      </div>

      {/* Câu hướng dẫn */}
      <div
        className={cn(
          'flex flex-col gap-4 rounded-[2rem] border-2 bg-surface p-4 shadow-card sm:p-5',
          isArrive ? 'border-ok' : step.type === 'transfer' ? 'border-accent' : 'border-brand',
        )}
        aria-live="polite"
      >
        <div className="flex items-center gap-4">
          <DirectionArrow kind={step.arrow} className="size-24 sm:size-28" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <Badge tone={isArrive ? 'ok' : 'neutral'} className="self-start">
              {t(floor.name)}
            </Badge>
            <p className="text-2xl leading-snug font-extrabold text-balance sm:text-[1.75rem]">
              <HighlightedText text={text} focus={focus} />
            </p>
          </div>
        </div>
        {step.type === 'transfer' && targetFloor && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-accent-soft p-3">
            <span className="rounded-xl bg-surface px-3 py-1.5 text-lg font-extrabold">{t(floor.name)}</span>
            <ChevronRight className="size-6 text-accent" aria-hidden="true" />
            <span className="rounded-xl bg-accent px-3 py-1.5 text-lg font-extrabold text-white">{t(targetFloor.name)}</span>
            {transferHint && <span className="w-full pt-1 text-base font-semibold">{transferHint}</span>}
          </div>
        )}
        {isArrive && destinationFloor && (
          <div className="flex items-center gap-3 rounded-2xl bg-ok-soft p-3">
            <PoiLogo poi={destination} floor={destinationFloor} className="h-16 w-24" />
            <span className="text-lg font-extrabold">{t(destination.name)}</span>
          </div>
        )}
        {isArrive && feedback}
      </div>

      {nextStep && (
        <p className="px-1 text-base text-muted">
          <span className="font-bold text-fg">{m.visitor.nextUp}:</span> {formatStep(nextStep, building, m, locale)}
        </p>
      )}

      {/* Bản đồ */}
      <div className="flex flex-col gap-2">
        {/* Đổi bước / bật cả tầng → bản đồ quay về đúng đoạn đang đi (key đổi = khung nhìn làm mới). */}
        <ZoomableFloorMap
          key={`${safeIndex}-${wholeFloor ? 'all' : 'step'}`}
          floor={floor}
          autoView={view}
          limit={mapLimit ?? [0, 0, floor.image.width, floor.image.height]}
          route={rest}
          current={step.path.length > 1 ? step.path : undefined}
          you={you}
          destination={isLastLeg ? destinationPoint : null}
          destinationBox={isLastLeg ? destination.bbox : null}
          label={m.visitor.mapTitle(t(floor.name))}
          overlay={
            <button
              type="button"
              onClick={() => {
                setWholeFloor(!wholeFloor);
              }}
              aria-pressed={wholeFloor}
              className="flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3 text-sm font-bold shadow-card transition hover:border-brand/60 hover:bg-surface-2"
            >
              {wholeFloor ? <Minimize2 className="size-4" aria-hidden="true" /> : <Maximize2 className="size-4" aria-hidden="true" />}
              {wholeFloor ? m.visitor.hideMap : m.visitor.showMap}
            </button>
          }
        />
        <MapLegend showDestination={isLastLeg} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" icon={<QrCode className="size-5 text-brand" aria-hidden="true" />} onClick={onLost}>
          {m.visitor.lost}
        </Button>
        {supported && (
          <Button
            variant="secondary"
            aria-pressed={speechEnabled}
            icon={
              speechEnabled ? (
                <VolumeX className="size-5" aria-hidden="true" />
              ) : (
                <Volume2 className="size-5 text-brand" aria-hidden="true" />
              )
            }
            onClick={() => {
              const next = !speechEnabled;
              setSpeechEnabled(next);
              // Gọi đọc ngay trong thao tác chạm (yêu cầu của iOS).
              if (next) speak(text);
              else stop();
            }}
          >
            {speechEnabled ? m.visitor.speakOff : m.visitor.speakOn}
          </Button>
        )}
      </div>

      <BottomBar>
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Button
            variant="secondary"
            size="xl"
            aria-label={m.visitor.previous}
            title={m.visitor.previous}
            disabled={safeIndex === 0}
            onClick={() => {
              setWholeFloor(false);
              onIndexChange(safeIndex - 1);
            }}
            className="px-4"
          >
            <ChevronLeft className="size-7" aria-hidden="true" />
          </Button>
          {isArrive ? (
            <Button size="xl" variant="success" icon={<Search className="size-6" aria-hidden="true" />} onClick={onFinish}>
              {m.visitor.findAnother}
            </Button>
          ) : (
            <Button
              size="xl"
              onClick={() => {
                setWholeFloor(false);
                onIndexChange(safeIndex + 1);
              }}
            >
              {m.visitor.next}
              <ChevronRight className="size-7" aria-hidden="true" />
            </Button>
          )}
        </div>
      </BottomBar>
    </section>
  );
}

'use client';

import { MapPin, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/primitives';
import type { EditorMode, FloorEditorContext, TestPoint } from '@/features/admin/editor/types';
import { useI18n } from '@/i18n/i18n-provider';
import { toFloorId, type Floor, type Poi, type QrAnchor } from '@/schemas/building.schema';
import { buildNavigationSteps } from '@/services/instructions/builder';
import { formatStep } from '@/services/instructions/format';
import type { BuildingRuntime } from '@/services/routing/building-runtime';
import { planRoute, type RoutePlan } from '@/services/routing/planner';

interface TestResult {
  plan: RoutePlan | null;
  lines: string[];
}

function useTestRoute(runtime: BuildingRuntime, start: TestPoint | null, end: TestPoint | null): TestResult | null {
  const { m, locale } = useI18n();
  return useMemo(() => {
    if (!start || !end) return null;
    const building = runtime.building;
    const anchor: QrAnchor | null =
      building.qrAnchors.find((a) => a.floorId === start.floorId && a.access?.x === start.point.x && a.access.y === start.point.y) ?? null;
    let poi: Poi | null = null;
    for (const f of building.floors) {
      const p = f.pois.find((x) => f.id === end.floorId && x.access?.x === end.point.x && x.access.y === end.point.y);
      if (p) poi = p;
    }
    const result = planRoute(
      runtime,
      { ...start, end: anchor ? { kind: 'qr', code: anchor.code } : { kind: 'point' } },
      { ...end, end: poi ? { kind: 'poi', poiId: poi.id } : { kind: 'point' } },
      'fastest',
    );
    if (!result.ok) return { plan: null, lines: [] };
    const steps = buildNavigationSteps(building, result.value, anchor, poi);
    return { plan: result.value, lines: steps.map((s) => formatStep(s, building, m, locale)) };
  }, [runtime, start, end, m, locale]);
}

/** Vẽ đường thử trên tầng đang xem. */
export function TestRouteMarkers({
  runtime,
  floor,
  start,
  end,
}: {
  runtime: BuildingRuntime;
  floor: Floor;
  start: TestPoint | null;
  end: TestPoint | null;
}) {
  const result = useTestRoute(runtime, start, end);
  return (
    <g>
      {result?.plan?.legs
        .filter((l) => l.floorId === floor.id && l.path.length > 1)
        .map((l, i) => (
          <polyline
            key={i}
            points={l.path.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#2563eb"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      {start?.floorId === floor.id && <circle cx={start.point.x} cy={start.point.y} r={9} fill="#16a34a" stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
      {end?.floorId === floor.id && <circle cx={end.point.x} cy={end.point.y} r={9} fill="#dc2626" stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
    </g>
  );
}

export function TestRoutePanel({
  ctx,
  runtime,
  start,
  end,
  setStart,
  setEnd,
  mode,
  setMode,
}: {
  ctx: FloorEditorContext;
  runtime: BuildingRuntime;
  start: TestPoint | null;
  end: TestPoint | null;
  setStart: (p: TestPoint | null) => void;
  setEnd: (p: TestPoint | null) => void;
  mode: EditorMode;
  setMode: (m: EditorMode) => void;
}) {
  const { m, t } = useI18n();
  const { building } = ctx;
  const result = useTestRoute(runtime, start, end);
  const picking = mode.kind === 'pick-test' ? mode.which : null;

  const anchors = building.qrAnchors.filter((a) => a.access !== null);
  const pois = building.floors.flatMap((f) => f.pois.filter((p) => p.access !== null).map((p) => ({ f, p })));

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card">
      <p className="text-sm text-muted">{m.admin.test.help}</p>
      <div className="flex flex-col gap-2">
        <Button
          size="sm"
          variant={picking === 'start' ? 'primary' : 'secondary'}
          icon={<MapPin className="size-4 text-ok" aria-hidden="true" />}
          onClick={() => {
            setMode({ kind: 'pick-test', which: 'start' });
          }}
        >
          {m.admin.test.pickStart}
        </Button>
        <Select
          value=""
          onChange={(e) => {
            const a = anchors.find((x) => x.code === e.target.value);
            if (a?.access) setStart({ floorId: a.floorId, point: a.access });
          }}
        >
          <option value="">QR…</option>
          {anchors.map((a) => (
            <option key={a.code} value={a.code}>
              {a.code} · {t(a.label)}
            </option>
          ))}
        </Select>
        <Button
          size="sm"
          variant={picking === 'end' ? 'primary' : 'secondary'}
          icon={<MapPin className="size-4 text-danger" aria-hidden="true" />}
          onClick={() => {
            setMode({ kind: 'pick-test', which: 'end' });
          }}
        >
          {m.admin.test.pickEnd}
        </Button>
        <Select
          value=""
          onChange={(e) => {
            const found = pois.find((x) => x.p.id === e.target.value);
            if (found?.p.access) setEnd({ floorId: toFloorId(found.f.id), point: found.p.access });
          }}
        >
          <option value="">{m.visitor.searchPlaceholder}</option>
          {pois.map(({ f, p }) => (
            <option key={p.id} value={p.id}>
              {f.shortName} · {t(p.name) || p.id}
            </option>
          ))}
        </Select>
        <Button
          size="sm"
          variant="ghost"
          icon={<Trash2 className="size-4" aria-hidden="true" />}
          onClick={() => {
            setStart(null);
            setEnd(null);
            setMode({ kind: 'pick-test', which: 'start' });
          }}
        >
          {m.admin.test.clear}
        </Button>
      </div>
      {result && !result.plan && <p className="rounded-xl bg-danger-soft p-2 text-sm font-semibold text-danger">{m.admin.test.noRoute}</p>}
      {result?.plan && (
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
          {result.lines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

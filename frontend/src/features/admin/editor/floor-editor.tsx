'use client';

import { ArrowLeft, Brush, Eraser, Hand, PaintBucket, Redo2, RotateCcw, Ban, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ErrorState, LoadingState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { IssueList } from '@/features/admin/building-overview';
import { useBuildingDraft } from '@/features/admin/building-draft-provider';
import { EditorCanvas, type CanvasPointerEvent, type OverlayPixels } from '@/features/admin/editor/editor-canvas';
import { computeFloorMask, getCandidates } from '@/features/admin/editor/floor-mask';
import { ConnectorQrPanel, ConnectorQrMarkers, useConnectorQrActions } from '@/features/admin/editor/connector-qr-panel';
import { PoiMarkers, PoiPanel, usePoiActions } from '@/features/admin/editor/poi-panel';
import { TestRouteMarkers, TestRoutePanel } from '@/features/admin/editor/test-route-panel';
import type { EditorMode, EditorTab, FloorEditorContext, TestPoint, WalkTool } from '@/features/admin/editor/types';
import { useFloorImage } from '@/features/admin/editor/use-floor-image';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import type { Building, Floor, MaskEdit, Point } from '@/schemas/building.schema';
import { finalizeFloor } from '@/services/map/finalize-floor';
import { labelGridComponents, pixelMaskToGrid, type WalkGrid } from '@/services/map/grid';
import { contentBounds } from '@/services/map/content-bounds';
import { hasMaskNear, type RgbaImage } from '@/services/map/image-ops';

const BRUSH_SIZES = [4, 8, 14] as const;

/** Lớp màu: đỏ = lối đi chính, cam = mảng tách rời, xanh nhạt = gợi ý hành lang chưa tô. */
function buildOverlay(grid: WalkGrid, candidateGrid: WalkGrid | null, strong: boolean): OverlayPixels {
  const { labels, main } = labelGridComponents(grid);
  const data = new Uint8ClampedArray(grid.cols * grid.rows * 4);
  const alpha = strong ? 150 : 70;
  for (let i = 0; i < grid.cells.length; i += 1) {
    const o = i * 4;
    if (grid.cells[i]) {
      const isMain = labels[i] === main;
      data[o] = isMain ? 239 : 249;
      data[o + 1] = isMain ? 68 : 140;
      data[o + 2] = isMain ? 68 : 22;
      data[o + 3] = isMain ? alpha : strong ? 170 : 0;
    } else if (candidateGrid?.cells[i]) {
      data[o] = 56;
      data[o + 1] = 189;
      data[o + 2] = 248;
      data[o + 3] = 90;
    }
  }
  return { width: grid.cols, height: grid.rows, data };
}

const candidateGridCache = new WeakMap<RgbaImage, WalkGrid>();
function candidateGridFor(img: RgbaImage): WalkGrid {
  let g = candidateGridCache.get(img);
  if (!g) {
    g = pixelMaskToGrid(getCandidates(img), img.width, img.height);
    candidateGridCache.set(img, g);
  }
  return g;
}

export function FloorEditor({ floorId }: { floorId: string }) {
  const { m } = useI18n();
  const { building } = useBuildingDraft();
  const floor = building.floors.find((f) => f.id === floorId);
  const image = useFloorImage(floor?.image.src ?? '');
  if (!floor) return <ErrorState body={m.common.notFoundBody} />;
  if (image.status === 'loading') return <LoadingState label={m.admin.loadingImage} />;
  if (image.status === 'error') return <ErrorState body={m.admin.imageError} />;
  return <FloorEditorReady floor={floor} img={image.img} />;
}

function ToolButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border px-2 text-xs font-semibold',
        active ? 'border-brand bg-brand text-brand-fg' : 'border-border bg-surface hover:bg-surface-2',
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function FloorEditorReady({ floor, img }: { floor: Floor; img: RgbaImage }) {
  const { m, t } = useI18n();
  const { building, update, issues, runtime } = useBuildingDraft();
  const [tab, setTab] = useState<EditorTab>('walkable');
  const [mode, setMode] = useState<EditorMode>({ kind: 'pan' });
  const [brushSize, setBrushSize] = useState<number>(BRUSH_SIZES[1]);
  const [showOverlay, setShowOverlay] = useState(true);
  const [redoStack, setRedoStack] = useState<MaskEdit[]>([]);
  const [stroke, setStroke] = useState<number[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [testStart, setTestStart] = useState<TestPoint | null>(null);
  const [testEnd, setTestEnd] = useState<TestPoint | null>(null);

  const { mask, grid } = useMemo(() => computeFloorMask(floor.id, img, floor.edits), [floor.id, img, floor.edits]);
  const candidates = getCandidates(img);

  const commit = useCallback(
    (fn: (b: Building) => Building) => {
      update((b) => {
        const next = fn(b);
        const f = next.floors.find((x) => x.id === floor.id);
        if (!f) return next;
        const result = computeFloorMask(f.id, img, f.edits);
        const fin = finalizeFloor(f, result.grid, next.qrAnchors);
        return { ...next, floors: next.floors.map((x) => (x.id === f.id ? fin.floor : x)), qrAnchors: fin.anchors };
      });
    },
    [update, floor.id, img],
  );

  const ctx: FloorEditorContext = { building, floor, img, mask, grid, commit };
  const poiActions = usePoiActions(ctx);
  const connectorActions = useConnectorQrActions(ctx);

  const setEdits = (fn: (edits: MaskEdit[]) => MaskEdit[]): void => {
    commit((b) => ({ ...b, floors: b.floors.map((f) => (f.id === floor.id ? { ...f, edits: fn(f.edits) } : f)) }));
  };

  const pushEdit = (edit: MaskEdit): void => {
    setRedoStack([]);
    setEdits((edits) => [...edits, edit]);
  };

  // Lớp tô chỉ hiện ở bước 1 — các bước khác giữ bản đồ sạch, không chấm/màu thừa.
  const overlay = useMemo(() => {
    if (!showOverlay || tab !== 'walkable') return null;
    const fillHint = mode.kind === 'walk' && mode.tool === 'fill';
    return buildOverlay(grid, fillHint ? candidateGridFor(img) : null, true);
  }, [grid, img, showOverlay, tab, mode]);

  const onPointer = (e: CanvasPointerEvent): void => {
    const p: Point = { x: Math.round(e.point.x), y: Math.round(e.point.y) };
    if (p.x < 0 || p.y < 0 || p.x >= img.width || p.y >= img.height) return;
    switch (mode.kind) {
      case 'pan':
        return;
      case 'walk': {
        const tool: WalkTool = mode.tool;
        if (tool === 'fill' || tool === 'block') {
          if (e.type !== 'down') return;
          const source = tool === 'fill' ? candidates : mask;
          if (!hasMaskNear(source, img.width, img.height, p.x, p.y)) {
            setNotice(m.admin.nothingHere);
            return;
          }
          setNotice(null);
          pushEdit({ t: tool, x: p.x, y: p.y });
          return;
        }
        if (e.type === 'down') setStroke([p.x, p.y]);
        else if (e.type === 'move') {
          setStroke((s) => {
            if (!s) return s;
            const lx = s[s.length - 2] ?? p.x;
            const ly = s[s.length - 1] ?? p.y;
            return Math.hypot(p.x - lx, p.y - ly) >= brushSize / 2 ? [...s, p.x, p.y] : s;
          });
        } else if (stroke) {
          pushEdit({ t: tool, r: brushSize, pts: [...stroke, p.x, p.y] });
          setStroke(null);
        }
        return;
      }
      case 'add-poi':
        if (e.type === 'down') poiActions.addAt(p);
        return;
      case 'add-connector':
        if (e.type === 'down') connectorActions.addConnectorAt(mode.connectorKind, p);
        return;
      case 'add-qr':
        if (e.type === 'down') connectorActions.addQrAt(p);
        return;
      case 'pick-test':
        if (e.type !== 'down') return;
        if (mode.which === 'start') {
          setTestStart({ floorId: floor.id, point: p });
          setMode({ kind: 'pick-test', which: 'end' });
        } else {
          setTestEnd({ floorId: floor.id, point: p });
          setMode({ kind: 'pan' });
        }
        return;
    }
  };

  const changeTab = (next: EditorTab): void => {
    setTab(next);
    setMode(next === 'test' ? { kind: 'pick-test', which: 'start' } : { kind: 'pan' });
    setNotice(null);
  };

  const floorRuntime = runtime.floors.get(floor.id);
  const focusBounds = floorRuntime ? contentBounds(floorRuntime) : undefined;
  const floorIssues = issues.filter((i) => i.floorId === floor.id);
  const countCodes = (codes: readonly string[]): number => floorIssues.filter((i) => codes.includes(i.code)).length;
  const tabPending: Record<EditorTab, number> = {
    walkable: countCodes(['poi-no-access', 'poi-unreachable', 'connector-no-access', 'qr-no-access']),
    pois: floor.pois.filter((p) => p.review !== 'approved').length,
    qr: countCodes(['escalator-no-direction', 'escalator-no-target', 'elevator-no-group', 'floor-isolated']),
    test: 0,
  };
  const walkTool = mode.kind === 'walk' ? mode.tool : null;
  const panMode = mode.kind === 'pan';

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Link href={ROUTES.admin.building(building.slug)} className="flex items-center gap-1 self-start text-sm font-bold text-brand underline-offset-2 hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {m.admin.backToBuilding}
        </Link>
        <h1 className="text-2xl font-extrabold">
          {t(building.name)} <span className="text-muted">·</span> {t(floor.name)}
        </h1>
      </div>

      {/* Quy trình 4 bước — mỗi bước một việc, có số việc còn lại. */}
      <nav aria-label={m.admin.validateTitle} className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {(['walkable', 'pois', 'qr', 'test'] as const).map((key, i) => {
          const pending = tabPending[key];
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                changeTab(key);
              }}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-2xl border p-3 text-left transition',
                active ? 'border-brand bg-brand text-brand-fg shadow-card' : 'border-border bg-surface hover:border-brand/60',
              )}
            >
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold',
                  active ? 'bg-white/20' : pending > 0 ? 'bg-warn-soft text-warn' : 'bg-ok-soft text-ok',
                )}
              >
                {!active && pending === 0 && key !== 'test' ? '✓' : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold">{m.admin.tabs[key].replace(/^\d+\.\s*/, '')}</span>
                <span className={cn('block truncate text-xs', active ? 'text-white/85' : 'text-muted')}>
                  {pending > 0 ? `${pending} ⚠ · ${m.admin.tabHints[key]}` : m.admin.tabHints[key]}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_26rem]">
        <EditorCanvas
          floor={floor}
          focus={focusBounds}
          overlay={overlay}
          panMode={panMode}
          cursor={mode.kind === 'walk' && (walkTool === 'brush' || walkTool === 'erase') ? 'cell' : 'crosshair'}
          onPointer={onPointer}
        >
          {tab === 'pois' && <PoiMarkers floor={floor} selectedId={poiActions.selectedId} />}
          {(tab === 'qr' || tab === 'pois') && (
            <ConnectorQrMarkers building={building} floor={floor} selected={connectorActions.selected} faint={tab === 'pois'} />
          )}
          {tab === 'test' && <TestRouteMarkers runtime={runtime} floor={floor} start={testStart} end={testEnd} />}
          {stroke && stroke.length >= 2 && (
            <polyline
              points={stroke.reduce<string[]>((acc, v, i) => (i % 2 === 0 ? [...acc, `${v},${stroke[i + 1] ?? v}`] : acc), []).join(' ')}
              fill="none"
              stroke={walkTool === 'erase' ? 'rgba(15,23,42,0.6)' : 'rgba(220,38,38,0.6)'}
              strokeWidth={brushSize * 2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </EditorCanvas>

        <aside className="flex flex-col gap-3">
          {tab === 'walkable' && (
            <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card">
              <p className="text-sm text-muted">{m.admin.walkableHelp}</p>
              <div className="grid grid-cols-5 gap-1.5">
                <ToolButton
                  active={mode.kind === 'pan'}
                  onClick={() => {
                    setMode({ kind: 'pan' });
                  }}
                  icon={<Hand className="size-5" aria-hidden="true" />}
                  label={m.admin.tools.pan}
                />
                {(
                  [
                    ['fill', PaintBucket, m.admin.tools.fill],
                    ['brush', Brush, m.admin.tools.brush],
                    ['erase', Eraser, m.admin.tools.erase],
                    ['block', Ban, m.admin.tools.block],
                  ] as const
                ).map(([tool, Icon, label]) => (
                  <ToolButton
                    key={tool}
                    active={walkTool === tool}
                    onClick={() => {
                      setMode({ kind: 'walk', tool });
                      setNotice(null);
                    }}
                    icon={<Icon className="size-5" aria-hidden="true" />}
                    label={label}
                  />
                ))}
              </div>
              <p className="rounded-xl bg-brand-soft p-2 text-sm text-brand">
                {m.admin.toolHelp[mode.kind === 'walk' ? mode.tool : 'pan']}
              </p>
              {(walkTool === 'brush' || walkTool === 'erase') && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">{m.admin.tools.brushSize}</span>
                  {BRUSH_SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setBrushSize(size);
                      }}
                      aria-pressed={brushSize === size}
                      className={cn(
                        'flex size-10 items-center justify-center rounded-lg border transition',
                        brushSize === size ? 'border-brand bg-brand-soft' : 'border-border hover:border-brand/60 hover:bg-surface-2',
                      )}
                    >
                      <span className="rounded-full bg-fg" style={{ width: size, height: size }} />
                    </button>
                  ))}
                </div>
              )}
              {notice && <p className="rounded-xl bg-warn-soft p-2 text-sm font-semibold text-warn">{notice}</p>}
              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Undo2 className="size-4" aria-hidden="true" />}
                  disabled={floor.edits.length === 0}
                  onClick={() => {
                    const last = floor.edits[floor.edits.length - 1];
                    if (!last) return;
                    setRedoStack((r) => [...r, last]);
                    setEdits((edits) => edits.slice(0, -1));
                  }}
                >
                  {m.admin.tools.undo}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Redo2 className="size-4" aria-hidden="true" />}
                  disabled={redoStack.length === 0}
                  onClick={() => {
                    const next = redoStack[redoStack.length - 1];
                    if (!next) return;
                    setRedoStack((r) => r.slice(0, -1));
                    setEdits((edits) => [...edits, next]);
                  }}
                >
                  {m.admin.tools.redo}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RotateCcw className="size-4" aria-hidden="true" />}
                  disabled={floor.edits.length === 0}
                  onClick={() => {
                    if (window.confirm(m.admin.tools.resetConfirm)) {
                      setRedoStack([]);
                      setEdits(() => []);
                    }
                  }}
                >
                  {m.admin.tools.reset}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge tone="danger">■ {m.admin.legendMain}</Badge>
                <Badge tone="warn">■ {m.admin.legendIsland}</Badge>
                <Badge tone="brand">■ {m.admin.legendCandidate}</Badge>
                <Badge>{m.admin.editsCount(floor.edits.length)}</Badge>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={showOverlay}
                  onChange={(e) => {
                    setShowOverlay(e.target.checked);
                  }}
                />
                {m.admin.tools.overlay}
              </label>
            </div>
          )}

          {tab === 'pois' && <PoiPanel ctx={ctx} actions={poiActions} mode={mode} setMode={setMode} />}
          {tab === 'qr' && <ConnectorQrPanel ctx={ctx} actions={connectorActions} mode={mode} setMode={setMode} />}
          {tab === 'test' && (
            <TestRoutePanel
              ctx={ctx}
              runtime={runtime}
              start={testStart}
              end={testEnd}
              setStart={setTestStart}
              setEnd={setTestEnd}
              mode={mode}
              setMode={setMode}
            />
          )}

          <div className="rounded-3xl border border-border bg-surface p-4 shadow-card">
            <h2 className="mb-2.5 text-xs font-extrabold tracking-wider text-muted uppercase">{m.admin.validateTitle}</h2>
            <IssueList issues={floorIssues} slug={building.slug} />
          </div>
        </aside>
      </div>
    </section>
  );
}

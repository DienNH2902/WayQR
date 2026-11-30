'use client';

import { ArrowUpDown, Plus, QrCode, ScanSearch, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge, Input, Select } from '@/components/ui/primitives';
import type { EditorMode, FloorEditorContext } from '@/features/admin/editor/types';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import {
  connectorKindSchema,
  isGroupConnector,
  toConnectorId,
  type Building,
  type Connector,
  type ConnectorKind,
  type Floor,
  type Point,
  type QrAnchor,
  type VerticalDirection,
} from '@/schemas/building.schema';
import { distance } from '@/services/geometry/vector';
import { detectIcons } from '@/services/map/detect-features';
import { computePoiAccess, mainComponents } from '@/services/map/finalize-floor';
import { applyDefaultEscalatorDirections } from '@/services/map/escalator-defaults';
import { suggestEscalatorTarget } from '@/services/map/floor-transform';
import { generateQrCode } from '@/services/qr/qr-code';
import { bboxCenter } from '@/services/geometry/vector';

export type Selected = { kind: 'connector'; id: string } | { kind: 'qr'; code: string } | null;

function newConnectorId(floor: Floor): Connector['id'] {
  return toConnectorId(`${floor.id}-c${crypto.randomUUID().slice(0, 8)}`);
}

function mapFloor(b: Building, floorId: string, fn: (f: Floor) => Floor): Building {
  return { ...b, floors: b.floors.map((f) => (f.id === floorId ? fn(f) : f)) };
}

export interface ConnectorQrActions {
  selected: Selected;
  setSelected: (s: Selected) => void;
  addConnectorAt: (kind: ConnectorKind, p: Point) => void;
  addQrAt: (p: Point) => void;
}

export function useConnectorQrActions(ctx: FloorEditorContext): ConnectorQrActions {
  const [selected, setSelected] = useState<Selected>(null);
  const addConnectorAt = (kind: ConnectorKind, p: Point): void => {
    const id = newConnectorId(ctx.floor);
    ctx.commit((b) =>
      mapFloor(b, ctx.floor.id, (f) => ({
        ...f,
        connectors: [...f.connectors, { id, kind, point: p, access: null, groupId: null, direction: null, target: null }],
      })),
    );
    setSelected({ kind: 'connector', id });
  };
  const addQrAt = (p: Point): void => {
    const code = generateQrCode(new Set(ctx.building.qrAnchors.map((a) => a.code)));
    const anchor: QrAnchor = {
      code,
      floorId: ctx.floor.id,
      label: { vi: '' },
      point: p,
      access: null,
      facingDeg: 0,
      active: true,
    };
    ctx.commit((b) => ({ ...b, qrAnchors: [...b.qrAnchors, anchor] }));
    setSelected({ kind: 'qr', code });
  };
  return { selected, setSelected, addConnectorAt, addQrAt };
}

/** Biểu tượng thang và mã QR trên bản đồ. */
export function ConnectorQrMarkers({
  building,
  floor,
  selected,
  faint,
}: {
  building: Building;
  floor: Floor;
  selected: Selected;
  faint: boolean;
}) {
  const opacity = faint ? 0.45 : 1;
  return (
    <g opacity={opacity}>
      {floor.connectors.map((c) => {
        const isSel = selected?.kind === 'connector' && selected.id === c.id;
        const color = c.kind === 'elevator' ? '#1d4ed8' : c.kind === 'stairs' ? '#0f766e' : c.direction === null ? '#64748b' : '#ea580c';
        return (
          <g key={c.id}>
            {/* Chỉ vẽ đường nối tới lối đi khi đang chọn — bản đồ luôn gọn. */}
            {isSel && c.access && (
              <line x1={c.point.x} y1={c.point.y} x2={c.access.x} y2={c.access.y} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            )}
            <circle cx={c.point.x} cy={c.point.y} r={isSel ? 14 : 10} fill={color} stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <text x={c.point.x} y={c.point.y + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff">
              {c.kind === 'elevator' ? 'E' : c.kind === 'stairs' ? 'S' : c.direction === 'up' ? '↑' : c.direction === 'down' ? '↓' : '↘'}
            </text>
          </g>
        );
      })}
      {building.qrAnchors
        .filter((a) => a.floorId === floor.id)
        .map((a) => {
          const isSel = selected?.kind === 'qr' && selected.code === a.code;
          const rad = (a.facingDeg * Math.PI) / 180;
          return (
            <g key={a.code}>
              {isSel && a.access && (
                <line
                  x1={a.access.x}
                  y1={a.access.y}
                  x2={a.access.x + Math.cos(rad) * 28}
                  y2={a.access.y + Math.sin(rad) * 28}
                  stroke="#7c3aed"
                  strokeWidth={3}
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <rect
                x={a.point.x - (isSel ? 13 : 10)}
                y={a.point.y - (isSel ? 13 : 10)}
                width={isSel ? 26 : 20}
                height={isSel ? 26 : 20}
                rx={4}
                fill={a.active ? '#7c3aed' : '#9ca3af'}
                stroke="#fff"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
              <text x={a.point.x} y={a.point.y + 4} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">
                QR
              </text>
            </g>
          );
        })}
    </g>
  );
}

export function ConnectorQrPanel({
  ctx,
  actions,
  mode,
  setMode,
}: {
  ctx: FloorEditorContext;
  actions: ConnectorQrActions;
  mode: EditorMode;
  setMode: (m: EditorMode) => void;
}) {
  const { m, t } = useI18n();
  const { building, floor, commit } = ctx;
  const [message, setMessage] = useState<string | null>(null);
  const anchors = building.qrAnchors.filter((a) => a.floorId === floor.id);
  const arrivalIds = new Set(
    building.floors.flatMap((f) => f.connectors.flatMap((c) => (c.direction && c.target ? [c.target.connectorId] : []))),
  );

  const updateConnector = (id: string, fn: (c: Connector) => Connector | null): void => {
    commit((b) =>
      mapFloor(b, floor.id, (f) => ({
        ...f,
        connectors: f.connectors.flatMap((c) => {
          if (c.id !== id) return [c];
          const next = fn(c);
          return next ? [next] : [];
        }),
      })),
    );
  };

  const setDirection = (c: Connector, value: string): void => {
    const direction: VerticalDirection | null = value === 'up' ? 'up' : value === 'down' ? 'down' : null;
    const target = direction ? suggestEscalatorTarget(building, floor, c, direction) : null;
    updateConnector(c.id, (x) => ({ ...x, direction, target }));
  };

  const updateAnchor = (code: string, fn: (a: QrAnchor) => QrAnchor | null): void => {
    commit((b) => ({
      ...b,
      qrAnchors: b.qrAnchors.flatMap((a) => {
        if (a.code !== code) return [a];
        const next = fn(a);
        return next ? [next] : [];
      }),
    }));
  };

  const detect = (): void => {
    const { isMain } = mainComponents(ctx.grid);
    const near = (bbox: [number, number, number, number]): boolean =>
      computePoiAccess(ctx.grid, isMain, bbox, bboxCenter(bbox)) !== null;
    const icons = detectIcons(ctx.img, near);
    const isNew = (p: Point): boolean => !floor.connectors.some((c) => distance(c.point, p) < 30);
    const added: Connector[] = [
      ...icons.elevators.filter(isNew).map(
        (p): Connector => ({ id: newConnectorId(floor), kind: 'elevator', point: p, access: null, groupId: null, direction: null, target: null }),
      ),
      ...icons.escalators.filter(isNew).map(
        (p): Connector => ({ id: newConnectorId(floor), kind: 'escalator', point: p, access: null, groupId: null, direction: null, target: null }),
      ),
    ];
    commit((b) => mapFloor(b, floor.id, (f) => ({ ...f, connectors: [...f.connectors, ...added] })));
    setMessage(m.admin.connectors.detected(added.length));
  };

  const targetLabel = (c: Connector): string => {
    if (!c.target) return m.admin.connectors.noTarget;
    const tf = building.floors.find((f) => f.id === c.target?.floorId);
    return tf ? `${m.admin.connectors.target}: ${t(tf.name)}` : m.admin.connectors.noTarget;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-3xl border border-border bg-surface p-4 shadow-card">
        <h2 className="flex items-center gap-2 font-bold">
          <ArrowUpDown className="size-4" aria-hidden="true" />
          {m.admin.connectors.title}
        </h2>
        <p className="text-sm text-muted">{m.admin.connectors.help}</p>
        <Button
          size="sm"
          icon={<ArrowUpDown className="size-4" aria-hidden="true" />}
          onClick={() => {
            if (!window.confirm(m.admin.connectors.applyDefaultsConfirm)) return;
            commit((b) => applyDefaultEscalatorDirections(b));
            setMessage(m.admin.connectors.appliedDefaults);
          }}
        >
          {m.admin.connectors.applyDefaults}
        </Button>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="secondary" icon={<ScanSearch className="size-4" aria-hidden="true" />} onClick={detect}>
            {m.admin.connectors.detect}
          </Button>
          {(['elevator', 'escalator', 'stairs'] as const).map((kind) => {
            const active = mode.kind === 'add-connector' && mode.connectorKind === kind;
            return (
              <Button
                key={kind}
                size="sm"
                variant={active ? 'primary' : 'secondary'}
                icon={<Plus className="size-4" aria-hidden="true" />}
                onClick={() => {
                  setMode(active ? { kind: 'pan' } : { kind: 'add-connector', connectorKind: kind });
                }}
              >
                {kind === 'elevator'
                  ? m.admin.connectors.addElevator
                  : kind === 'stairs'
                    ? m.admin.connectors.addStairs
                    : m.admin.connectors.addEscalator}
              </Button>
            );
          })}
        </div>
        {mode.kind === 'add-connector' && <p className="rounded-xl bg-brand-soft p-2 text-sm text-brand">{m.admin.connectors.clickToAdd}</p>}
        {message && <p className="rounded-xl bg-ok-soft p-2 text-sm font-semibold text-ok">{message}</p>}
        <ul className="flex max-h-72 flex-col gap-1.5 overflow-auto">
          {floor.connectors.map((c, i) => {
            const isSel = actions.selected?.kind === 'connector' && actions.selected.id === c.id;
            return (
              <li
                key={c.id}
                className={cn('flex flex-col gap-1.5 rounded-xl border p-2 text-sm', isSel ? 'border-brand bg-brand-soft' : 'border-border')}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="font-bold underline-offset-2 hover:underline"
                    onClick={() => {
                      actions.setSelected({ kind: 'connector', id: c.id });
                    }}
                  >
                    #{i + 1}
                  </button>
                  <Select
                    value={c.kind}
                    aria-label={m.admin.connectors.kind}
                    onChange={(e) => {
                      const v = e.target.value;
                      const parsed = connectorKindSchema.safeParse(v);
                      if (!parsed.success) return;
                      const kind: ConnectorKind = parsed.data;
                      updateConnector(c.id, (x) => ({ ...x, kind, direction: null, target: null }));
                    }}
                  >
                    <option value="elevator">{m.connectorNames.elevator}</option>
                    <option value="escalator">{m.connectorNames.escalator}</option>
                    <option value="travelator">{m.connectorNames.travelator}</option>
                    <option value="stairs">{m.connectorNames.stairs}</option>
                  </Select>
                  <button
                    type="button"
                    className="ml-auto rounded-lg p-1 text-danger transition hover:bg-danger-soft"
                    aria-label={m.common.remove}
                    onClick={() => {
                      updateConnector(c.id, () => null);
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                {isGroupConnector(c.kind) ? (
                  <label className="flex items-center gap-2">
                    <span className="font-semibold">{m.admin.connectors.group}</span>
                    <Input
                      className="min-h-9 w-28"
                      defaultValue={c.groupId ?? ''}
                      placeholder={m.admin.connectors.groupPlaceholder}
                      onBlur={(e) => {
                        const groupId = e.target.value.trim().toUpperCase();
                        updateConnector(c.id, (x) => ({ ...x, groupId: groupId === '' ? null : groupId }));
                      }}
                    />
                  </label>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{m.admin.connectors.direction}</span>
                    <Select
                      value={c.direction ?? ''}
                      onChange={(e) => {
                        setDirection(c, e.target.value);
                      }}
                    >
                      <option value="">
                        {arrivalIds.has(c.id) ? m.admin.connectors.directionArrival : m.admin.connectors.directionUnset}
                      </option>
                      <option value="up">{m.admin.connectors.directionUp}</option>
                      <option value="down">{m.admin.connectors.directionDown}</option>
                    </Select>
                    {c.direction && <Badge tone={c.target ? 'ok' : 'danger'}>{targetLabel(c)}</Badge>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-2 rounded-3xl border border-border bg-surface p-4 shadow-card">
        <h2 className="flex items-center gap-2 font-bold">
          <QrCode className="size-4" aria-hidden="true" />
          {m.admin.qr.title}
        </h2>
        <Button
          size="sm"
          variant={mode.kind === 'add-qr' ? 'primary' : 'secondary'}
          icon={<Plus className="size-4" aria-hidden="true" />}
          onClick={() => {
            setMode(mode.kind === 'add-qr' ? { kind: 'pan' } : { kind: 'add-qr' });
          }}
        >
          {m.admin.qr.add}
        </Button>
        {mode.kind === 'add-qr' && <p className="rounded-xl bg-brand-soft p-2 text-sm text-brand">{m.admin.qr.clickToAdd}</p>}
        <p className="text-xs text-muted">{m.admin.qr.facingAuto}</p>
        {anchors.length === 0 && <p className="text-sm text-muted">{m.admin.qr.none}</p>}
        <ul className="flex flex-col gap-1.5">
          {anchors.map((a) => {
            const isSel = actions.selected?.kind === 'qr' && actions.selected.code === a.code;
            return (
              <li key={a.code} className={cn('flex flex-col gap-1.5 rounded-xl border p-2 text-sm', isSel ? 'border-brand bg-brand-soft' : 'border-border')}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="font-mono font-bold underline-offset-2 hover:text-brand hover:underline"
                    onClick={() => {
                      actions.setSelected({ kind: 'qr', code: a.code });
                    }}
                  >
                    {a.code}
                  </button>
                  <label className="ml-auto flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={a.active}
                      onChange={(e) => {
                        const active = e.target.checked;
                        updateAnchor(a.code, (x) => ({ ...x, active }));
                      }}
                    />
                    {m.admin.qr.active}
                  </label>
                  <button
                    type="button"
                    className="rounded-lg p-1 text-danger transition hover:bg-danger-soft"
                    aria-label={m.common.remove}
                    onClick={() => {
                      updateAnchor(a.code, () => null);
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <Input
                  className="min-h-9"
                  defaultValue={a.label.vi}
                  placeholder={m.admin.qr.labelPlaceholder}
                  onBlur={(e) => {
                    const vi = e.target.value.trim();
                    updateAnchor(a.code, (x) => ({ ...x, label: { ...x.label, vi } }));
                  }}
                />
                <Input
                  className="min-h-9"
                  defaultValue={a.label.en ?? ''}
                  placeholder={m.admin.qr.labelEnPlaceholder}
                  onBlur={(e) => {
                    const en = e.target.value.trim();
                    updateAnchor(a.code, (x) => ({ ...x, label: en ? { vi: x.label.vi, en } : { vi: x.label.vi } }));
                  }}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

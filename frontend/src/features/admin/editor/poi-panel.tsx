'use client';

import { Check, ImageUp, Library, Plus, RotateCcw, ScanSearch, Sparkles, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { aiApi } from '@/apis/ai.api';
import { Button } from '@/components/ui/button';
import { Badge, Input, Select } from '@/components/ui/primitives';
import { CATEGORY_META } from '@/constants/categories';
import type { EditorMode, FloorEditorContext } from '@/features/admin/editor/types';
import { useI18n } from '@/i18n/i18n-provider';
import { useAuth } from '@/providers/auth-provider';
import { HttpError } from '@/lib/http-client';
import { cn } from '@/lib/cn';
import { PoiLogo } from '@/features/poi/poi-logo';
import { LogoLibraryPicker } from '@/features/admin/editor/logo-library-picker';
import { brandSlug } from '@/constants/brands';
import { useSaveBrandLogoMutation } from '@/hooks/queries/use-brand-logo-queries';
import { BRAND_LOGO_KEY_PATTERN, libraryRef } from '@/schemas/brand-logo.schema';
import { normalizeVi } from '@/services/search/normalize-vi';
import { LOGO_ACCEPT, fileToLogoDataUrl, type LogoImageError } from '@/lib/logo-image';
import {
  POI_CATEGORIES,
  isPoiCategory,
  toPoiId,
  type Building,
  type Floor,
  type Point,
  type Poi,
  type ReviewStatus,
} from '@/schemas/building.schema';
import { bboxCenter } from '@/services/geometry/vector';
import { detectBlocks } from '@/services/map/detect-features';
import { computePoiAccess, mainComponents } from '@/services/map/finalize-floor';
import { regionBBoxAt } from '@/services/map/poi-region';

const STATUS_TONE: Record<ReviewStatus, 'ok' | 'brand' | 'warn' | 'danger'> = {
  approved: 'ok',
  'ai-high': 'brand',
  'ai-low': 'warn',
  unnamed: 'danger',
};
const STATUS_COLOR: Record<ReviewStatus, string> = {
  approved: '#16a34a',
  'ai-high': '#2563eb',
  'ai-low': '#d97706',
  unnamed: '#dc2626',
};

function newPoiId(floor: Floor): Poi['id'] {
  return toPoiId(`${floor.id}-p${crypto.randomUUID().slice(0, 8)}`);
}

function replacePoi(b: Building, floorId: string, poiId: string, fn: (p: Poi) => Poi | null): Building {
  return {
    ...b,
    floors: b.floors.map((f) =>
      f.id === floorId
        ? {
            ...f,
            pois: f.pois.flatMap((p) => {
              if (p.id !== poiId) return [p];
              const next = fn(p);
              return next ? [next] : [];
            }),
          }
        : f,
    ),
  };
}

export interface PoiActions {
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  addAt: (p: Point) => void;
}

export function usePoiActions(ctx: FloorEditorContext): PoiActions {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const addAt = (p: Point): void => {
    const id = newPoiId(ctx.floor);
    const bbox = regionBBoxAt(ctx.img, ctx.mask, p);
    ctx.commit((b) => ({
      ...b,
      floors: b.floors.map((f) =>
        f.id === ctx.floor.id
          ? {
              ...f,
              pois: [
                ...f.pois,
                {
                  id,
                  name: { vi: '' },
                  aliases: [],
                  category: 'other',
                  point: p,
                  bbox,
                  access: null,
                  landmark: false,
                  review: 'unnamed',
                },
              ],
            }
          : f,
      ),
    }));
    setSelectedId(id);
  };
  return { selectedId, setSelectedId, addAt };
}

/** Khung các điểm đến trên bản đồ, màu theo trạng thái duyệt. */
export function PoiMarkers({ floor, selectedId }: { floor: Floor; selectedId: string | null }) {
  return (
    <g>
      {floor.pois.map((p, i) => {
        const selected = p.id === selectedId;
        const color = STATUS_COLOR[p.review];
        return (
          <g key={p.id}>
            <rect
              x={p.bbox[0]}
              y={p.bbox[1]}
              width={Math.max(4, p.bbox[2] - p.bbox[0])}
              height={Math.max(4, p.bbox[3] - p.bbox[1])}
              fill={selected ? 'rgba(249,115,22,0.25)' : 'none'}
              stroke={color}
              strokeOpacity={selected || p.review !== 'approved' ? 1 : 0.45}
              strokeWidth={selected ? 3 : 1.5}
              vectorEffect="non-scaling-stroke"
            />
            {p.review !== 'approved' && (
              <text x={p.bbox[0] + 3} y={p.bbox[1] + 14} fontSize={14} fontWeight={700} fill={color}>
                {i + 1}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Tạo ảnh JPEG có đánh số các ô cần đọc tên (để AI chỉ đọc chữ, không phải đoán vị trí). */
function numberedImage(ctx: FloorEditorContext, targets: readonly Poi[]): string {
  const { img } = ctx;
  const full = document.createElement('canvas');
  full.width = img.width;
  full.height = img.height;
  const fctx = full.getContext('2d');
  if (!fctx) throw new Error('canvas');
  const data = new ImageData(img.width, img.height);
  data.data.set(img.data);
  fctx.putImageData(data, 0, 0);
  targets.forEach((p, i) => {
    const label = String(i + 1);
    fctx.strokeStyle = '#dc2626';
    fctx.lineWidth = 2;
    fctx.strokeRect(p.bbox[0], p.bbox[1], p.bbox[2] - p.bbox[0], p.bbox[3] - p.bbox[1]);
    fctx.font = 'bold 16px sans-serif';
    const w = fctx.measureText(label).width + 8;
    fctx.fillStyle = '#dc2626';
    fctx.fillRect(p.bbox[0], p.bbox[1] - 18, w, 18);
    fctx.fillStyle = '#ffffff';
    fctx.fillText(label, p.bbox[0] + 4, p.bbox[1] - 3);
  });
  return full.toDataURL('image/jpeg', 0.88).split(',')[1] ?? '';
}

export function PoiPanel({
  ctx,
  actions,
  mode,
  setMode,
}: {
  ctx: FloorEditorContext;
  actions: PoiActions;
  mode: EditorMode;
  setMode: (m: EditorMode) => void;
}) {
  const { m } = useI18n();
  const { session } = useAuth();
  const { floor, commit } = ctx;
  const [filter, setFilter] = useState<'all' | 'pending'>('all');
  const [busy, setBusy] = useState<'detect' | 'ai' | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);

  const pending = floor.pois.filter((p) => p.review !== 'approved');
  const visible = filter === 'pending' ? pending : floor.pois;
  const selected = floor.pois.find((p) => p.id === actions.selectedId) ?? null;
  const approvedCount = floor.pois.length - pending.length;

  const updatePoi = (id: string, fn: (p: Poi) => Poi | null): void => {
    commit((b) => replacePoi(b, floor.id, id, fn));
  };

  const detect = (): void => {
    setBusy('detect');
    setMessage(null);
    // Nhường 1 khung hình để hiện trạng thái "đang dò".
    setTimeout(() => {
      const { isMain } = mainComponents(ctx.grid);
      const found = detectBlocks(
        ctx.img,
        ctx.mask,
        (bbox) => computePoiAccess(ctx.grid, isMain, bbox, bboxCenter(bbox)) !== null,
        floor.pois.map((p) => p.bbox),
      );
      commit((b) => ({
        ...b,
        floors: b.floors.map((f) =>
          f.id === floor.id
            ? {
                ...f,
                pois: [
                  ...f.pois,
                  ...found.map(
                    (c): Poi => ({
                      id: newPoiId(f),
                      name: { vi: '' },
                      aliases: [],
                      category: c.category,
                      point: c.point,
                      bbox: c.bbox,
                      access: null,
                      landmark: false,
                      review: 'unnamed',
                    }),
                  ),
                ],
              }
            : f,
        ),
      }));
      setBusy(null);
      setMessage({ tone: 'ok', text: m.admin.pois.detected(found.length) });
    }, 30);
  };

  const aiRead = async (): Promise<void> => {
    const targets = floor.pois.filter((p) => p.review === 'unnamed');
    if (targets.length === 0) return;
    setBusy('ai');
    setMessage(null);
    try {
      const imageBase64 = numberedImage(ctx, targets);
      const res = await aiApi.readLabels({ imageBase64, blockIds: targets.map((_, i) => i + 1) }, session?.accessToken ?? null);
      const byId = new Map(res.labels.map((l) => [l.id, l]));
      let filled = 0;
      commit((b) => ({
        ...b,
        floors: b.floors.map((f) =>
          f.id === floor.id
            ? {
                ...f,
                pois: f.pois.map((p) => {
                  const idx = targets.findIndex((x) => x.id === p.id);
                  const label = idx >= 0 ? byId.get(idx + 1) : undefined;
                  const name = label?.name.trim() ?? '';
                  if (!label || name === '') return p;
                  filled += 1;
                  return { ...p, name: { ...p.name, vi: name }, review: label.confidence === 'high' ? 'ai-high' : 'ai-low' };
                }),
              }
            : f,
        ),
      }));
      setMessage({ tone: 'ok', text: m.admin.pois.aiDone(filled) });
    } catch (e: unknown) {
      setMessage({
        tone: 'warn',
        text: e instanceof HttpError && e.status === 503 ? m.admin.pois.aiNotConfigured : m.admin.pois.aiError,
      });
    } finally {
      setBusy(null);
    }
  };

  const approveAllGreen = (): void => {
    commit((b) => ({
      ...b,
      floors: b.floors.map((f) =>
        f.id === floor.id
          ? { ...f, pois: f.pois.map((p) => (p.review === 'ai-high' && p.name.vi.trim() !== '' ? { ...p, review: 'approved' } : p)) }
          : f,
      ),
    }));
  };

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card">
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="secondary" icon={<ScanSearch className="size-4" aria-hidden="true" />} disabled={busy !== null} onClick={detect}>
          {busy === 'detect' ? m.admin.pois.detecting : m.admin.pois.detect}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<Sparkles className="size-4" aria-hidden="true" />}
          disabled={busy !== null || !floor.pois.some((p) => p.review === 'unnamed')}
          onClick={() => {
            void aiRead();
          }}
        >
          {busy === 'ai' ? m.admin.pois.aiReading : m.admin.pois.aiRead}
        </Button>
        <Button
          size="sm"
          variant={mode.kind === 'add-poi' ? 'primary' : 'secondary'}
          icon={<Plus className="size-4" aria-hidden="true" />}
          onClick={() => {
            setMode(mode.kind === 'add-poi' ? { kind: 'pan' } : { kind: 'add-poi' });
          }}
        >
          {m.admin.pois.addPoint}
        </Button>
        <Button size="sm" icon={<Check className="size-4" aria-hidden="true" />} disabled={!floor.pois.some((p) => p.review === 'ai-high')} onClick={approveAllGreen}>
          {m.admin.pois.approveAllGreen}
        </Button>
      </div>
      {mode.kind === 'add-poi' && <p className="rounded-xl bg-brand-soft p-2 text-sm text-brand">{m.admin.pois.clickToAdd}</p>}
      {message && (
        <p className={cn('rounded-xl p-2 text-sm font-semibold', message.tone === 'ok' ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn')}>
          {message.text}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <Badge tone={pending.length === 0 ? 'ok' : 'warn'}>{m.admin.pois.progress(approvedCount, floor.pois.length)}</Badge>
        <div className="flex gap-1">
          {(['all', 'pending'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilter(f);
              }}
              aria-pressed={filter === f}
              className={cn(
                'rounded-lg px-2 py-1 text-xs font-semibold transition',
                filter === f ? 'bg-brand text-brand-fg' : 'bg-surface-2 hover:bg-border',
              )}
            >
              {f === 'all' ? m.admin.pois.filterAll : m.admin.pois.filterPending}
            </button>
          ))}
        </div>
      </div>

      {selected ? (
        <PoiForm
          key={selected.id}
          poi={selected}
          floor={floor}
          index={floor.pois.indexOf(selected) + 1}
          onChange={(fn) => {
            updatePoi(selected.id, fn);
          }}
          onRemove={() => {
            updatePoi(selected.id, () => null);
            actions.setSelectedId(null);
          }}
          onClose={() => {
            actions.setSelectedId(null);
          }}
        />
      ) : (
        <p className="text-sm text-muted">{m.admin.pois.selectHint}</p>
      )}

      {floor.pois.length === 0 ? (
        <p className="text-sm text-muted">{m.admin.pois.empty}</p>
      ) : (
        <ul className="flex max-h-80 flex-col gap-1 overflow-auto">
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  actions.setSelectedId(p.id);
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2',
                  p.id === actions.selectedId && 'bg-brand-soft',
                )}
              >
                <span className="w-7 text-right text-xs text-muted">{floor.pois.indexOf(p) + 1}</span>
                <PoiLogo poi={p} floor={floor} className="h-8 w-12 rounded-lg" />
                <span className="flex-1 truncate font-semibold">{p.name.vi || '—'}</span>
                <Badge tone={STATUS_TONE[p.review]}>{m.admin.pois.status[p.review]}</Badge>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PoiForm({
  poi,
  floor,
  index,
  onChange,
  onRemove,
  onClose,
}: {
  poi: Poi;
  floor: Floor;
  index: number;
  onChange: (fn: (p: Poi) => Poi) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const { m } = useI18n();
  const [name, setName] = useState(poi.name.vi);
  const [nameEn, setNameEn] = useState(poi.name.en ?? '');
  const [aliases, setAliases] = useState(poi.aliases.join(', '));

  const save = (review: ReviewStatus | null): void => {
    const vi = name.trim();
    onChange((p) => ({
      ...p,
      name: nameEn.trim() ? { vi, en: nameEn.trim() } : { vi },
      aliases: aliases
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a !== ''),
      review: vi === '' ? 'unnamed' : (review ?? p.review),
    }));
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border-2 border-brand p-3">
      <div className="flex items-center justify-between">
        <span className="font-bold">#{index}</span>
        <button type="button" className="text-sm text-muted underline hover:text-brand" onClick={onClose}>
          {m.common.close}
        </button>
      </div>
      <Input
        value={name}
        placeholder={m.admin.pois.namePlaceholder}
        onChange={(e) => {
          setName(e.target.value);
        }}
        onBlur={() => {
          save(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save('approved');
        }}
        autoFocus
      />
      <Input
        value={nameEn}
        placeholder={m.admin.pois.nameEnPlaceholder}
        onChange={(e) => {
          setNameEn(e.target.value);
        }}
        onBlur={() => {
          save(null);
        }}
      />
      <Input
        value={aliases}
        placeholder={m.admin.pois.aliasesPlaceholder}
        onChange={(e) => {
          setAliases(e.target.value);
        }}
        onBlur={() => {
          save(null);
        }}
      />
      <label className="flex items-center gap-2 text-sm">
        <span className="font-semibold">{m.admin.pois.category}</span>
        <Select
          value={poi.category}
          onChange={(e) => {
            const value = e.target.value;
            if (isPoiCategory(value)) onChange((p) => ({ ...p, category: value }));
          }}
        >
          {POI_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].icon} {m.categories[c]}
            </option>
          ))}
        </Select>
      </label>
      <LogoEditor poi={poi} floor={floor} onChange={onChange} />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={poi.landmark}
          onChange={(e) => {
            const checked = e.target.checked;
            onChange((p) => ({ ...p, landmark: checked }));
          }}
        />
        {m.admin.pois.landmark}
      </label>
      <div className="flex flex-wrap gap-1.5">
        <Button
          size="sm"
          icon={<Check className="size-4" aria-hidden="true" />}
          disabled={name.trim() === ''}
          onClick={() => {
            save('approved');
          }}
        >
          {m.admin.pois.approve}
        </Button>
        <Button size="sm" variant="danger" icon={<Trash2 className="size-4" aria-hidden="true" />} onClick={onRemove}>
          {m.admin.pois.notDestination}
        </Button>
      </div>
    </div>
  );
}

/** Bỏ logo admin chọn → quay về logo chính thức / logo cắt từ bản vẽ. */
function withoutLogoUrl(poi: Poi): Poi {
  const { logoUrl: _removed, ...rest } = poi;
  return rest;
}

/** Mã logo trong thư viện chung: theo tên cửa hàng (vd. "Highlands Coffee" → "highlands-coffee"). */
function libraryKeyFor(poi: Poi): string {
  const slug = brandSlug(poi.name.vi).slice(0, 60).replace(/-+$/, '');
  if (BRAND_LOGO_KEY_PATTERN.test(slug)) return slug;
  return `poi-${normalizeVi(poi.id).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`.slice(0, 60);
}

type LogoNotice = { kind: 'error'; error: LogoImageError } | { kind: 'shared' } | { kind: 'local-only' };

/**
 * Logo đang dùng + 3 cách đổi:
 * - chọn từ thư viện (logo có sẵn + logo admin mọi tòa nhà đã tải lên),
 * - tải ảnh mới → lưu vào thư viện CHUNG (tòa nhà khác dùng lại được),
 * - quay về logo mặc định.
 */
function LogoEditor({ poi, floor, onChange }: { poi: Poi; floor: Floor; onChange: (fn: (p: Poi) => Poi) => void }) {
  const { m } = useI18n();
  const { session } = useAuth();
  const save = useSaveBrandLogoMutation(session?.accessToken ?? null);
  const inputId = useId();
  const [notice, setNotice] = useState<LogoNotice | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const setLogo = (logoUrl: string): void => {
    onChange((p) => ({ ...p, logoUrl }));
  };

  const onFile = async (file: File): Promise<void> => {
    setBusy(true);
    setNotice(null);
    const result = await fileToLogoDataUrl(file);
    if (!result.ok) {
      setBusy(false);
      setNotice({ kind: 'error', error: result.error });
      return;
    }
    const dataUrl = result.value;
    const name = poi.name.vi.trim() || poi.id;
    try {
      const item = await save.mutateAsync({ key: libraryKeyFor(poi), input: { name, dataUrl } });
      setLogo(libraryRef(item));
      setNotice({ kind: 'shared' });
    } catch {
      // Không lưu được vào thư viện (mất mạng, thiếu quyền…) → vẫn dùng cho riêng điểm này.
      setLogo(dataUrl);
      setNotice({ kind: 'local-only' });
    } finally {
      setBusy(false);
    }
  };

  const actionClass =
    'inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 font-semibold transition hover:border-brand/60 hover:bg-surface-2';

  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-surface-2 p-2 text-sm">
      <span className="font-semibold">{m.admin.pois.logo}</span>
      <div className="flex items-center gap-2">
        <PoiLogo poi={poi} floor={floor} className="h-16 w-24" />
        <div className="flex flex-col gap-1">
          <button
            type="button"
            className={actionClass}
            onClick={() => {
              setPickerOpen(true);
            }}
          >
            <Library className="size-4" aria-hidden="true" />
            {m.admin.pois.pickFromLibrary}
          </button>
          <label htmlFor={inputId} className={cn(actionClass, 'cursor-pointer', busy && 'pointer-events-none opacity-60')}>
            <ImageUp className="size-4" aria-hidden="true" />
            {busy ? m.admin.pois.uploading : m.admin.pois.uploadLogo}
          </label>
          <input
            id={inputId}
            type="file"
            accept={LOGO_ACCEPT}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void onFile(file);
            }}
          />
          {poi.logoUrl && (
            <button
              type="button"
              className="inline-flex min-h-9 items-center gap-1.5 text-left text-muted underline hover:text-brand"
              onClick={() => {
                setNotice(null);
                onChange(withoutLogoUrl);
              }}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {m.admin.pois.resetLogo}
            </button>
          )}
        </div>
      </div>
      <p className="text-xs text-muted">{m.admin.pois.logoHint}</p>
      {notice?.kind === 'error' && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {m.admin.pois.logoErrors[notice.error]}
        </p>
      )}
      {notice?.kind === 'shared' && (
        <p role="status" className="text-xs font-semibold text-ok">
          {m.admin.pois.uploadSavedShared}
        </p>
      )}
      {notice?.kind === 'local-only' && (
        <p role="alert" className="text-xs font-semibold text-warn">
          {m.admin.pois.uploadLocalOnly}
        </p>
      )}
      <LogoLibraryPicker
        open={pickerOpen}
        onClose={() => {
          setPickerOpen(false);
        }}
        poiName={poi.name.vi}
        current={poi.logoUrl}
        onPick={(logoUrl) => {
          setNotice(null);
          setLogo(logoUrl);
        }}
      />
    </div>
  );
}

'use client';

import { Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '@/components/common/modal';
import { Input } from '@/components/ui/primitives';
import { BUILT_IN_LOGOS } from '@/constants/brands';
import { useBrandLogosQuery, useDeleteBrandLogoMutation } from '@/hooks/queries/use-brand-logo-queries';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { logoSrc } from '@/lib/logo-src';
import { useAuth } from '@/providers/auth-provider';
import { libraryRef } from '@/schemas/brand-logo.schema';
import { normalizeVi } from '@/services/search/normalize-vi';

interface LibraryTile {
  /** Giá trị gán vào poi.logoUrl. */
  value: string;
  label: string;
  names: readonly string[];
  /** Logo do admin tải lên (xoá được); null = logo có sẵn. */
  sharedKey: string | null;
}

/** Mức khớp với tên cửa hàng: 2 = trùng, 1 = chứa nhau, 0 = không liên quan. */
function matchScore(tile: LibraryTile, target: string): number {
  if (target === '') return 0;
  if (tile.names.includes(target)) return 2;
  return tile.names.some((n) => n !== '' && (n.includes(target) || target.includes(n))) ? 1 : 0;
}

/**
 * Hộp chọn logo từ thư viện dùng chung: logo thương hiệu có sẵn + logo admin các tòa nhà đã tải lên.
 * Logo trùng tên cửa hàng hiện lên đầu.
 */
export function LogoLibraryPicker({
  open,
  onClose,
  poiName,
  current,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  poiName: string;
  current: string | undefined;
  onPick: (logoUrl: string) => void;
}) {
  const { m } = useI18n();
  const { session, can } = useAuth();
  const token = session?.accessToken ?? null;
  const shared = useBrandLogosQuery(token, open);
  const remove = useDeleteBrandLogoMutation(token);
  const [query, setQuery] = useState('');

  const tiles = useMemo<LibraryTile[]>(() => {
    const builtIn = BUILT_IN_LOGOS.map((l) => ({ value: l.url, label: l.label, names: l.names, sharedKey: null }));
    const uploaded = (shared.data ?? []).map((item) => ({
      value: libraryRef(item),
      label: item.name,
      names: [normalizeVi(item.name), normalizeVi(item.key.replace(/-/g, ' '))],
      sharedKey: item.key,
    }));
    return [...uploaded, ...builtIn];
  }, [shared.data]);

  const target = normalizeVi(poiName.replace(/\(.*?\)/g, ' '));
  const q = normalizeVi(query);
  const visible = tiles
    .filter((t) => q === '' || t.names.some((n) => n.includes(q)) || normalizeVi(t.label).includes(q))
    .map((t) => ({ tile: t, score: matchScore(t, target) }))
    .sort((a, b) => b.score - a.score);

  return (
    <Modal open={open} onClose={onClose} title={m.admin.pois.libraryTitle}>
      <div className="flex flex-col gap-3">
        <Input
          value={query}
          placeholder={m.admin.pois.librarySearch}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          aria-label={m.admin.pois.librarySearch}
        />
        <p className="text-xs text-muted">{m.admin.pois.libraryHint}</p>
        {shared.isError && <p className="text-xs font-semibold text-danger">{m.admin.pois.libraryError}</p>}
        {visible.length === 0 ? (
          <p className="py-6 text-center text-muted">{m.admin.pois.libraryEmpty}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visible.map(({ tile, score }) => (
              <li key={tile.value} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    onPick(tile.value);
                    onClose();
                  }}
                  aria-pressed={current === tile.value}
                  className={cn(
                    'flex w-full flex-col items-center gap-1.5 rounded-2xl border bg-surface p-2 text-center text-xs font-bold transition hover:border-brand hover:shadow-card',
                    current === tile.value ? 'border-brand ring-2 ring-brand/30' : 'border-border',
                  )}
                >
                  <span className="flex h-14 w-full items-center justify-center rounded-xl bg-white p-1.5">
                    <img src={logoSrc(tile.value)} alt="" className="max-h-full max-w-full object-contain" loading="lazy" />
                  </span>
                  <span className="line-clamp-2">{tile.label}</span>
                  {score > 0 && <span className="rounded-full bg-ok-soft px-2 text-[11px] text-ok">{m.admin.pois.librarySuggested}</span>}
                  {tile.sharedKey && score === 0 && (
                    <span className="rounded-full bg-brand-soft px-2 text-[11px] text-brand">{m.admin.pois.libraryShared}</span>
                  )}
                </button>
                {tile.sharedKey && can('map:publish') && (
                  <button
                    type="button"
                    className="absolute top-1 right-1 rounded-lg bg-surface/90 p-1 text-danger transition hover:bg-danger-soft"
                    aria-label={m.admin.pois.libraryDelete(tile.label)}
                    title={m.admin.pois.libraryDelete(tile.label)}
                    disabled={remove.isPending}
                    onClick={() => {
                      const key = tile.sharedKey;
                      if (key && window.confirm(m.admin.pois.libraryDeleteConfirm(tile.label))) remove.mutate(key);
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

'use client';

import { ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Badge, SectionLabel } from '@/components/ui/primitives';
import { CATEGORY_CHIP_ORDER, CATEGORY_META } from '@/constants/categories';
import { PoiLogo } from '@/features/poi/poi-logo';
import { findPoi } from '@/features/visitor/use-visitor';
import { useRecentDestinations } from '@/hooks/use-preferences';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import type { Building, Floor, Poi, PoiCategory, QrAnchor } from '@/schemas/building.schema';
import type { PoiSearchEngine, SearchContext, SearchResult } from '@/services/search/search-engine';

interface SearchPanelProps {
  building: Building;
  anchor: QrAnchor;
  engine: PoiSearchEngine;
  onSelect: (poi: Poi) => void;
}

function ResultRow({ poi, floor, nearest, onSelect }: { poi: Poi; floor: Floor; nearest: boolean; onSelect: () => void }) {
  const { m, t } = useI18n();
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          'flex min-h-18 w-full items-center gap-3.5 rounded-3xl border bg-surface p-3.5 text-left shadow-card transition hover:border-brand/60 active:scale-[0.99]',
          nearest ? 'border-ok/50' : 'border-border',
        )}
      >
        <PoiLogo poi={poi} floor={floor} className="h-14 w-20" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-lg leading-tight font-extrabold">{t(poi.name)}</span>
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">{t(floor.name)}</Badge>
            {nearest && <Badge tone="ok">{m.visitor.nearest}</Badge>}
            <span className="truncate text-sm text-muted">{m.categories[poi.category]}</span>
          </span>
        </span>
        <ChevronRight className="size-6 shrink-0 text-muted" aria-hidden="true" />
      </button>
    </li>
  );
}

/** Màn hình chọn nơi đến: gõ tìm (không dấu, sai chính tả nhẹ), ô danh mục lớn, đã tìm gần đây, gợi ý. */
export function SearchPanel({ building, anchor, engine, onSelect }: SearchPanelProps) {
  const { m } = useI18n();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PoiCategory | null>(null);
  const [recentIds] = useRecentDestinations(building.slug);

  const ctx = useMemo<SearchContext>(() => {
    const floor = building.floors.find((f) => f.id === anchor.floorId);
    return { fromFloorLevel: floor?.level ?? 0, fromPoint: anchor.access };
  }, [building, anchor]);

  const availableChips = useMemo(
    () => CATEGORY_CHIP_ORDER.filter((c) => building.floors.some((f) => f.pois.some((p) => p.category === c && p.review === 'approved'))),
    [building],
  );

  const typing = query.trim() !== '';
  const results: SearchResult[] = useMemo(() => {
    if (typing) return engine.search(query, ctx);
    if (category) return engine.byCategory(category, ctx);
    return [];
  }, [engine, query, category, ctx, typing]);

  const suggestions = useMemo(() => engine.suggestions(ctx, 6), [engine, ctx]);
  const recent = useMemo(
    () => recentIds.map((id) => findPoi(building, id)).filter((r): r is { poi: Poi; floor: Floor } => r !== null).slice(0, 3),
    [recentIds, building],
  );
  const infoDesk = useMemo(() => engine.byCategory('info', ctx)[0] ?? null, [engine, ctx]);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-tight font-extrabold">{m.visitor.whereTo}</h1>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 text-brand" aria-hidden="true" />
          <input
            type="text"
            inputMode="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCategory(null);
            }}
            placeholder={m.visitor.searchPlaceholder}
            aria-label={m.visitor.searchPlaceholder}
            className="min-h-16 w-full rounded-3xl border-2 border-border bg-surface pr-14 pl-14 text-lg font-medium shadow-card placeholder:font-normal focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none"
            enterKeyHint="search"
            autoComplete="off"
          />
          {query !== '' && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
              }}
              className="absolute top-1/2 right-3 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-surface-2 transition hover:bg-border"
              aria-label={m.visitor.clearSearch}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
        {!typing && <p className="px-2 text-sm text-muted">{m.visitor.searchHint}</p>}
      </div>

      {!typing && (
        <div>
          <SectionLabel>{m.visitor.categoriesTitle}</SectionLabel>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {availableChips.map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setCategory(active ? null : c);
                  }}
                  className={cn(
                    'flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl border px-2 py-3 text-center text-sm leading-tight font-bold shadow-card transition active:scale-[0.97]',
                    active ? 'border-brand bg-brand text-brand-fg' : 'border-border bg-surface hover:border-brand/60',
                  )}
                >
                  <span className="text-3xl" aria-hidden="true">
                    {CATEGORY_META[c].icon}
                  </span>
                  {m.categories[c]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {typing || category ? (
        <div>
          <SectionLabel>{category && !typing ? m.categories[category] : m.visitor.resultsTitle}</SectionLabel>
          {results.length === 0 ? (
            <EmptyState>
              <p className="mb-3 text-lg">{m.visitor.noResults(query)}</p>
              {infoDesk && (
                <Button
                  onClick={() => {
                    onSelect(infoDesk.poi);
                  }}
                >
                  {m.visitor.askInfoDesk}
                </Button>
              )}
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {results.map((r, i) => (
                <ResultRow
                  key={r.poi.id}
                  poi={r.poi}
                  floor={r.floor}
                  nearest={r.byCategory && i === 0}
                  onSelect={() => {
                    onSelect(r.poi);
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      ) : (
        <>
          {recent.length > 0 && (
            <div>
              <SectionLabel>{m.visitor.recentTitle}</SectionLabel>
              <ul className="flex flex-col gap-2.5">
                {recent.map((r) => (
                  <ResultRow
                    key={r.poi.id}
                    poi={r.poi}
                    floor={r.floor}
                    nearest={false}
                    onSelect={() => {
                      onSelect(r.poi);
                    }}
                  />
                ))}
              </ul>
            </div>
          )}
          {suggestions.length > 0 && (
            <div>
              <SectionLabel>{m.visitor.suggestionsTitle}</SectionLabel>
              <ul className="flex flex-col gap-2.5">
                {suggestions.map((r) => (
                  <ResultRow
                    key={r.poi.id}
                    poi={r.poi}
                    floor={r.floor}
                    nearest={false}
                    onSelect={() => {
                      onSelect(r.poi);
                    }}
                  />
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

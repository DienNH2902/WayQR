import Fuse from 'fuse.js';
import { CATEGORY_META } from '@/constants/categories';
import { POI_CATEGORIES, type Building, type Floor, type Point, type Poi, type PoiCategory } from '@/schemas/building.schema';
import { bboxCenter, distance } from '@/services/geometry/vector';
import { expandAbbreviations, normalizeVi } from '@/services/search/normalize-vi';

export interface SearchContext {
  fromFloorLevel: number;
  fromPoint: Point | null;
}

export interface SearchResult {
  poi: Poi;
  floor: Floor;
  /** Kết quả đến từ việc khớp danh mục (ví dụ gõ "wc"). */
  byCategory: boolean;
  /** Ước lượng độ xa để sắp xếp (nhỏ = gần). Không phải mét. */
  closeness: number;
}

interface IndexedPoi {
  poi: Poi;
  floor: Floor;
  nameNorm: string;
  aliasesNorm: string[];
  categoryNorm: string[];
}

function isSearchable(poi: Poi): boolean {
  return poi.review === 'approved' && poi.name.vi.trim() !== '';
}

/**
 * Tìm kiếm thông minh, chạy hoàn toàn trên máy khách (không AI):
 * bỏ dấu + viết tắt + từ đồng nghĩa theo danh mục + tìm gần đúng (Fuse.js) + ưu tiên chỗ gần.
 */
export class PoiSearchEngine {
  private readonly items: IndexedPoi[];
  private readonly fuse: Fuse<IndexedPoi>;
  private readonly categoryTerms: Map<PoiCategory, string[]>;

  /** @param categoryLabels tên danh mục ở mọi ngôn ngữ (để gõ "toilet" hay "nhà vệ sinh" đều ra). */
  constructor(building: Building, categoryLabels: Record<PoiCategory, readonly string[]>) {
    this.categoryTerms = new Map(
      POI_CATEGORIES.map((c) => [
        c,
        [...CATEGORY_META[c].synonyms, ...categoryLabels[c].map((label) => normalizeVi(label))].filter((s) => s !== ''),
      ]),
    );
    this.items = building.floors.flatMap((floor) =>
      floor.pois.filter(isSearchable).map((poi) => ({
        poi,
        floor,
        nameNorm: normalizeVi([poi.name.vi, poi.name.en ?? ''].join(' ')),
        aliasesNorm: poi.aliases.map((a) => normalizeVi(a)),
        categoryNorm: this.categoryTerms.get(poi.category) ?? [],
      })),
    );
    this.fuse = new Fuse(this.items, {
      keys: [
        { name: 'nameNorm', weight: 3 },
        { name: 'aliasesNorm', weight: 2 },
        { name: 'categoryNorm', weight: 1 },
      ],
      threshold: 0.34,
      ignoreLocation: true,
      includeScore: true,
      minMatchCharLength: 1,
    });
  }

  private closeness(item: IndexedPoi, ctx: SearchContext): number {
    const floorDiff = Math.abs(item.floor.level - ctx.fromFloorLevel);
    if (floorDiff === 0 && ctx.fromPoint) {
      return distance(ctx.fromPoint, item.poi.access ?? bboxCenter(item.poi.bbox)) / item.floor.image.width;
    }
    return 0.3 + floorDiff * 0.6;
  }

  /** Danh mục khớp với câu gõ (ví dụ "wc", "nha ve sinh", "toilet" → toilet). */
  detectCategory(normalizedQuery: string): PoiCategory | null {
    if (normalizedQuery === '') return null;
    for (const [category, terms] of this.categoryTerms) {
      if (terms.some((t) => t === normalizedQuery || (t.length >= 3 && ` ${normalizedQuery} `.includes(` ${t} `)))) {
        return category;
      }
    }
    return null;
  }

  byCategory(category: PoiCategory, ctx: SearchContext): SearchResult[] {
    return this.items
      .filter((i) => i.poi.category === category)
      .map((i) => ({ poi: i.poi, floor: i.floor, byCategory: true, closeness: this.closeness(i, ctx) }))
      .sort((a, b) => a.closeness - b.closeness);
  }

  search(query: string, ctx: SearchContext, limit = 20): SearchResult[] {
    const q = expandAbbreviations(normalizeVi(query));
    if (q === '') return [];
    const category = this.detectCategory(q);
    const results: SearchResult[] = category ? this.byCategory(category, ctx) : [];
    const seen = new Set(results.map((r) => r.poi.id));
    const fuzzy = this.fuse
      .search(q)
      .filter((r) => !seen.has(r.item.poi.id))
      .map((r) => ({
        poi: r.item.poi,
        floor: r.item.floor,
        byCategory: false,
        closeness: this.closeness(r.item, ctx),
        score: r.score ?? 1,
      }))
      // Điểm khớp là chính, độ gần chỉ để phân định khi khớp gần như nhau.
      .sort((a, b) => a.score + a.closeness * 0.05 - (b.score + b.closeness * 0.05))
      .map(({ score: _score, ...rest }) => rest);
    return [...results, ...fuzzy].slice(0, limit);
  }

  /** Gợi ý khi chưa gõ gì: điểm nổi bật gần nhất. */
  suggestions(ctx: SearchContext, limit = 8): SearchResult[] {
    return this.items
      .filter((i) => i.poi.landmark)
      .map((i) => ({ poi: i.poi, floor: i.floor, byCategory: false, closeness: this.closeness(i, ctx) }))
      .sort((a, b) => a.closeness - b.closeness)
      .slice(0, limit);
  }

  findById(id: string): SearchResult | null {
    const item = this.items.find((i) => i.poi.id === id);
    return item ? { poi: item.poi, floor: item.floor, byCategory: false, closeness: 0 } : null;
  }
}

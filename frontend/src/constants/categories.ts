import type { PoiCategory } from '@/schemas/building.schema';

export interface CategoryMeta {
  readonly icon: string;
  /** Hiện thành nút chọn nhanh ở màn hình tìm kiếm. */
  readonly chip: boolean;
  /** Từ khoá đồng nghĩa (đã bỏ dấu, chữ thường) — gõ một trong các từ này sẽ ra danh mục. */
  readonly synonyms: readonly string[];
  /** Màu chú thích tiêu biểu trên sơ đồ TTTM (RGB) — dùng đoán danh mục theo màu ô. null = không đoán theo màu. */
  readonly legendColor: readonly [number, number, number] | null;
}

export const CATEGORY_META: Record<PoiCategory, CategoryMeta> = {
  toilet: {
    icon: '🚻',
    chip: true,
    synonyms: ['nha ve sinh', 've sinh', 'nvs', 'wc', 'toilet', 'restroom', 'bathroom', 'phong ve sinh', 'nha vs'],
    legendColor: [0, 100, 176],
  },
  food: {
    icon: '🍜',
    chip: true,
    synonyms: ['an uong', 'an', 'uong', 'nha hang', 'quan an', 'do an', 'food', 'restaurant', 'cafe', 'ca phe', 'tra sua', 'lau'],
    legendColor: [248, 218, 196],
  },
  fashion: {
    icon: '👕',
    chip: true,
    synonyms: ['thoi trang', 'quan ao', 'giay', 'phu kien', 'fashion', 'clothes', 'shoes'],
    legendColor: [250, 248, 196],
  },
  goods: {
    icon: '🛍️',
    chip: false,
    synonyms: ['hang hoa', 'mua sam', 'goods', 'shopping', 'do gia dung'],
    legendColor: [210, 232, 250],
  },
  entertainment: {
    icon: '🎮',
    chip: true,
    synonyms: ['giai tri', 'vui choi', 'tro choi', 'khu vui choi', 'game', 'entertainment', 'kids', 'tre em'],
    legendColor: [228, 248, 210],
  },
  service: {
    icon: '💈',
    chip: false,
    synonyms: ['dich vu', 'service', 'spa', 'cat toc', 'gym', 'tieng anh'],
    legendColor: [20, 240, 250],
  },
  supermarket: {
    icon: '🛒',
    chip: true,
    synonyms: ['sieu thi', 'supermarket', 'cho', 'thuc pham'],
    legendColor: [248, 210, 248],
  },
  cinema: {
    icon: '🎬',
    chip: true,
    synonyms: ['rap phim', 'rap chieu phim', 'xem phim', 'phim', 'cinema', 'movie'],
    legendColor: [248, 218, 220],
  },
  event: {
    icon: '🎪',
    chip: false,
    synonyms: ['su kien', 'hoi truong', 'san khau', 'event', 'hall'],
    legendColor: [222, 222, 252],
  },
  'baby-care': {
    icon: '🍼',
    chip: false,
    synonyms: ['phong me va be', 'me va be', 'me be', 'cho con bu', 'thay ta', 'baby care', 'baby room'],
    legendColor: null,
  },
  info: {
    icon: 'ℹ️',
    chip: true,
    synonyms: ['quay thong tin', 'thong tin', 'hoi dap', 'le tan', 'information', 'info', 'help'],
    legendColor: null,
  },
  atm: {
    icon: '🏧',
    chip: true,
    synonyms: ['atm', 'rut tien', 'cay atm', 'ngan hang', 'cash'],
    legendColor: null,
  },
  health: {
    icon: '⛑️',
    chip: false,
    synonyms: ['y te', 'phong y te', 'so cuu', 'bac si', 'health', 'first aid', 'medical'],
    legendColor: null,
  },
  entrance: {
    icon: '🚪',
    chip: true,
    synonyms: ['loi ra', 'loi vao', 'cua ra', 'cua vao', 'cong', 'exit', 'entrance', 'gate', 'bai xe', 'giu xe'],
    legendColor: null,
  },
  other: {
    icon: '📍',
    chip: false,
    synonyms: [],
    legendColor: null,
  },
};

/** Tạo bản ghi đủ mọi danh mục (không cần ép kiểu). */
export function mapCategories<T>(fn: (category: PoiCategory) => T): Record<PoiCategory, T> {
  return {
    fashion: fn('fashion'),
    food: fn('food'),
    goods: fn('goods'),
    entertainment: fn('entertainment'),
    service: fn('service'),
    supermarket: fn('supermarket'),
    cinema: fn('cinema'),
    event: fn('event'),
    toilet: fn('toilet'),
    'baby-care': fn('baby-care'),
    info: fn('info'),
    atm: fn('atm'),
    health: fn('health'),
    entrance: fn('entrance'),
    other: fn('other'),
  };
}

/** Thứ tự hiển thị chip danh mục. */
export const CATEGORY_CHIP_ORDER: readonly PoiCategory[] = [
  'toilet',
  'food',
  'fashion',
  'entertainment',
  'cinema',
  'supermarket',
  'info',
  'atm',
  'entrance',
];

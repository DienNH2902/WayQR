import { BRAND_LOGO_FILES } from '@/constants/brand-logo-index';
import { normalizeVi } from '@/services/search/normalize-vi';

/**
 * Danh bạ thương hiệu nổi tiếng → file logo trong public/brands/.
 * - `names`: các cách gọi (sẽ được bỏ dấu, chữ thường khi so khớp).
 * - `file`: tên file trong public/brands/ (svg/png/webp). Chỉ dùng khi file THẬT SỰ có
 *   (danh sách file do `npm run brands:index` tạo ra ở brand-logo-index.ts).
 * Thương hiệu chưa có file → hiện logo/tên cắt từ chính bản vẽ sơ đồ.
 */
export interface Brand {
  key: string;
  names: readonly string[];
  file: string;
}

const brand = (key: string, names: readonly string[], ext = 'svg'): Brand => ({ key, names, file: `${key}.${ext}` });

export const BRANDS: readonly Brand[] = [
  // Ăn uống
  brand('kfc', ['kfc', 'kentucky fried chicken']),
  brand('pizza-hut', ['pizza hut']),
  brand('the-pizza-company', ['the pizza company', 'pizza company']),
  brand('texas-chicken', ['texas chicken']),
  brand('bonchon', ['bonchon']),
  brand('dairy-queen', ['dairy queen']),
  brand('highlands-coffee', ['highlands coffee', 'highlands']),
  brand('starbucks', ['starbucks']),
  brand('phuc-long', ['phuc long']),
  brand('gong-cha', ['gong cha']),
  brand('swensens', ['swensen s', 'swensens']),
  brand('haidilao', ['haidilao', 'hai di lao']),
  brand('kichi-kichi', ['kichi kichi']),
  brand('gogi-house', ['gogi house']),
  brand('manwah', ['manwah taiwanese hotpot', 'manwah']),
  brand('pepper-lunch', ['pepper lunch']),
  brand('dookki', ['dookki']),
  brand('shogun', ['shogun']),
  brand('crystal-jade', ['crystal jade']),
  brand('xing-fu-tang', ['xing fu tang']),
  brand('sushi-way', ['sushi way']),
  // Thời trang & phụ kiện
  brand('uniqlo', ['uniqlo']),
  brand('hm', ['h m', 'hm']),
  brand('adidas', ['adidas concept store', 'adidas']),
  brand('levis', ['levi s', 'levis']),
  brand('lee', ['lee']),
  brand('mlb', ['mlb']),
  brand('pedro', ['pedro']),
  brand('charles-keith', ['charles keith']),
  brand('aldo', ['aldo']),
  brand('giordano', ['giordano']),
  brand('fila', ['fila']),
  brand('skechers', ['skechers']),
  brand('new-balance', ['new balance']),
  brand('crocs', ['crocs']),
  brand('xtep', ['xtep']),
  brand('uspa', ['uspa', 'u s polo assn']),
  brand('canifa', ['canifa']),
  brand('pnj', ['pnj']),
  brand('sjc', ['sjc']),
  brand('owndays', ['owndays']),
  brand('mat-viet', ['mat viet']),
  brand('watsons', ['watsons']),
  // Hàng hoá, giải trí, dịch vụ, siêu thị
  brand('miniso', ['miniso']),
  brand('decathlon', ['decathlon']),
  brand('flying-tiger', ['flying tiger', 'flying tiger copenhagen']),
  brand('fahasa', ['fahasa']),
  brand('kohnan', ['kohnan']),
  brand('matsukiyo', ['matsukiyo']),
  brand('elmich', ['elmich']),
  brand('aeon', ['sieu thi aeon', 'aeon supermarket', 'aeon']),
  brand('galaxy-cinema', ['galaxy cinema', 'galaxy']),
  brand('timezone', ['timezone']),
  brand('tini-world', ['tini world']),
  brand('aeon-fantasy', ['aeon fantasy']),
  brand('kidzoona', ['kidzoona']),
  brand('qb-house', ['qb house']),
  brand('ila', ['ila']),
];

const available = new Set<string>(BRAND_LOGO_FILES);
const index = new Map<string, Brand>();
for (const b of BRANDS) for (const n of b.names) index.set(normalizeVi(n), b);

/** Tên file theo tên điểm đến: bỏ dấu, bỏ phần trong ngoặc, nối bằng "-" (vd. "Joven (ki-ốt)" → "joven"). */
export function brandSlug(name: string): string {
  return normalizeVi(name.replace(/\(.*?\)/g, ' '))
    .split(' ')
    .filter((w) => w !== '')
    .join('-');
}

/**
 * File logo (đường dẫn công khai) cho tên điểm đến — null nếu chưa có file.
 * Tìm theo danh bạ thương hiệu trước, rồi theo tên file = brandSlug(tên).
 */
export function brandLogoUrl(name: string): string | null {
  const bases = new Set<string>();
  const found = index.get(normalizeVi(name)) ?? index.get(normalizeVi(name.replace(/\(.*?\)/g, ' ')));
  if (found) bases.add(found.file.replace(/\.[a-z]+$/, ''));
  bases.add(brandSlug(name));
  for (const base of bases) {
    // Cho phép đuôi khác (svg/png/webp) cùng tên.
    const file = [`${base}.svg`, `${base}.png`, `${base}.webp`].find((f) => available.has(f));
    if (file) return `/brands/${file}`;
  }
  return null;
}

/** Tên viết đúng của các thương hiệu viết tắt/đặc biệt (còn lại: viết hoa chữ cái đầu mỗi từ). */
const LABELS: Readonly<Record<string, string>> = {
  kfc: 'KFC',
  hm: 'H&M',
  levis: "Levi's",
  mlb: 'MLB',
  sjc: 'SJC',
  pnj: 'PNJ',
  aeon: 'AEON',
  uniqlo: 'UNIQLO',
  swensens: "Swensen's",
  uspa: 'U.S. Polo Assn.',
  'qb-house': 'QB House',
  ila: 'ILA',
  'charles-keith': 'Charles & Keith',
  'tini-world': 'tiNiWorld',
};

const titleCase = (key: string): string =>
  key
    .split('-')
    .map((w) => (w === '' ? w : `${w.charAt(0).toUpperCase()}${w.slice(1)}`))
    .join(' ');

export interface BuiltInLogo {
  /** Đường dẫn công khai — lưu thẳng vào poi.logoUrl khi admin chọn. */
  url: string;
  label: string;
  /** Các cách gọi đã bỏ dấu (để tìm kiếm). */
  names: readonly string[];
}

/** Toàn bộ logo thương hiệu có sẵn trong public/brands (dùng cho mọi tòa nhà). */
export const BUILT_IN_LOGOS: readonly BuiltInLogo[] = BRAND_LOGO_FILES.map((file) => {
  const base = file.replace(/\.[a-z]+$/, '');
  const registered = BRANDS.find((b) => b.key === base);
  return {
    url: `/brands/${file}`,
    label: LABELS[base] ?? titleCase(base),
    names: [normalizeVi(base.replace(/-/g, ' ')), ...(registered?.names.map(normalizeVi) ?? [])],
  };
}).sort((a, b) => a.label.localeCompare(b.label, 'vi'));

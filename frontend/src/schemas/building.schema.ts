import { z } from 'zod';

/**
 * Định dạng dữ liệu tòa nhà (hợp đồng dữ liệu giữa admin, khách và backend).
 * Mọi dữ liệu từ bên ngoài (file JSON, API, localStorage) PHẢI đi qua các schema này.
 * Type được suy ra từ schema (z.infer) — không khai báo trùng lặp ở nơi khác.
 */

// ---------- Ngôn ngữ ----------
export const SUPPORTED_LOCALES = ['vi', 'en'] as const;
export const localeSchema = z.enum(SUPPORTED_LOCALES);
export type Locale = z.infer<typeof localeSchema>;
export const DEFAULT_LOCALE: Locale = 'vi';

/** Nội dung đa ngôn ngữ: 'vi' bắt buộc, ngôn ngữ khác tuỳ chọn (thiếu → hiển thị 'vi'). */
export const localizedTextSchema = z.object({
  vi: z.string(),
  en: z.string().optional(),
});
export type LocalizedText = z.infer<typeof localizedTextSchema>;

// ---------- ID có "brand" để không truyền nhầm loại ----------
export const floorIdSchema = z.string().min(1).brand<'FloorId'>();
export type FloorId = z.infer<typeof floorIdSchema>;
export const poiIdSchema = z.string().min(1).brand<'PoiId'>();
export type PoiId = z.infer<typeof poiIdSchema>;
export const connectorIdSchema = z.string().min(1).brand<'ConnectorId'>();
export type ConnectorId = z.infer<typeof connectorIdSchema>;
export const qrCodeSchema = z
  .string()
  .regex(/^[A-Z0-9]{4,12}$/, 'QR code chỉ gồm chữ in hoa và số (4–12 ký tự)')
  .brand<'QrCode'>();
export type QrCode = z.infer<typeof qrCodeSchema>;
export const buildingSlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug chỉ gồm chữ thường, số, dấu gạch ngang');

// ---------- Hình học (toạ độ pixel trên ảnh tầng, gốc trên-trái, y hướng xuống) ----------
export const pointSchema = z.object({ x: z.number(), y: z.number() });
export type Point = z.infer<typeof pointSchema>;
/** [x0, y0, x1, y1] */
export const bboxSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export type BBox = z.infer<typeof bboxSchema>;

// ---------- Điểm đến ----------
/** Logo tải lên: chỉ nhận ảnh raster đã chuyển sang data URL (không SVG → không có mã chạy được). */
export const LOGO_DATA_URL_MAX = 300_000;
export const LOGO_DATA_URL_PATTERN = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
/** logoUrl của điểm đến: data URL, logo có sẵn (/brands/<file>) hoặc logo thư viện dùng chung (library:<key>.<đuôi>). */
export const POI_LOGO_URL_PATTERN =
  /^(data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+|\/brands\/[a-z0-9-]+\.(svg|png|webp)|library:[a-z0-9]+(-[a-z0-9]+)*\.(png|webp|jpeg))$/;
export const POI_CATEGORIES = [
  'fashion',
  'food',
  'goods',
  'entertainment',
  'service',
  'supermarket',
  'cinema',
  'event',
  'toilet',
  'baby-care',
  'info',
  'atm',
  'health',
  'entrance',
  'other',
] as const;
export const poiCategorySchema = z.enum(POI_CATEGORIES);
export type PoiCategory = z.infer<typeof poiCategorySchema>;
export const isPoiCategory = (value: unknown): value is PoiCategory => poiCategorySchema.safeParse(value).success;

/**
 * Trạng thái duyệt tên:
 * - approved: admin đã duyệt (hoặc admin tự nhập)
 * - ai-high: AI đọc, chắc chắn — chờ duyệt
 * - ai-low: AI đọc, không chắc — chờ duyệt
 * - unnamed: chưa có tên
 */
export const reviewStatusSchema = z.enum(['approved', 'ai-high', 'ai-low', 'unnamed']);
export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

export const poiSchema = z.object({
  id: poiIdSchema,
  name: localizedTextSchema,
  aliases: z.array(z.string()),
  category: poiCategorySchema,
  /** Điểm nằm trong ô cửa hàng (thường là vị trí chữ tên). */
  point: pointSchema,
  /** Khung bao ô cửa hàng — dùng để tô sáng, chọn cột mốc. */
  bbox: bboxSchema,
  /** Vùng logo/tên trên bản vẽ (khi khác khung ô, vd. nhiều thương hiệu chung 1 khu). Mặc định = bbox. */
  logoBox: bboxSchema.optional(),
  /** Logo admin chọn (ưu tiên cao nhất): data URL, logo có sẵn `/brands/…` hoặc thư viện dùng chung `library:…`. */
  logoUrl: z.string().max(LOGO_DATA_URL_MAX).regex(POI_LOGO_URL_PATTERN).optional(),
  /** Điểm trên lối đi chính sát cửa hàng — đích của đường đi. null = chưa tới được. */
  access: pointSchema.nullable(),
  /** Dễ nhìn thấy → được ưu tiên làm cột mốc. */
  landmark: z.boolean(),
  review: reviewStatusSchema,
});
export type Poi = z.infer<typeof poiSchema>;

// ---------- Thang máy / thang cuốn / thang băng tải ----------
export const connectorKindSchema = z.enum(['elevator', 'escalator', 'travelator', 'stairs']);
export type ConnectorKind = z.infer<typeof connectorKindSchema>;
/** Thang máy & thang bộ: nối các tầng theo CỤM (groupId), đi được cả lên lẫn xuống. Thang cuốn/băng tải: 1 chiều, có `target`. */
export const isGroupConnector = (kind: ConnectorKind): boolean => kind === 'elevator' || kind === 'stairs';
export const verticalDirectionSchema = z.enum(['up', 'down']);
export type VerticalDirection = z.infer<typeof verticalDirectionSchema>;

export const connectorSchema = z.object({
  id: connectorIdSchema,
  kind: connectorKindSchema,
  /** Vị trí icon trên ảnh. */
  point: pointSchema,
  /** Điểm trên lối đi để bước vào/ra. null = chưa nối lối đi. */
  access: pointSchema.nullable(),
  /** Thang máy / thang bộ: cùng groupId (và cùng loại) ở các tầng = cùng một cụm thang (đi thẳng giữa các tầng). */
  groupId: z.string().nullable(),
  /** Thang cuốn / băng tải: chiều chạy. null = chưa xác nhận → KHÔNG dùng để chỉ đường. */
  direction: verticalDirectionSchema.nullable(),
  /** Thang cuốn / băng tải: điểm đến ở tầng kế bên. */
  target: z.object({ floorId: floorIdSchema, connectorId: connectorIdSchema }).nullable(),
});
export type Connector = z.infer<typeof connectorSchema>;

// ---------- Chỉnh sửa vùng đi được (lưu thao tác để sửa lại được) ----------
export const maskEditSchema = z.discriminatedUnion('t', [
  /** Tô cả vùng cùng màu tại (x, y). */
  z.object({ t: z.literal('fill'), x: z.number(), y: z.number() }),
  /** Chặn cả vùng cùng màu tại (x, y). */
  z.object({ t: z.literal('block'), x: z.number(), y: z.number() }),
  /** Cọ tô: r = bán kính px, pts = [x0, y0, x1, y1, ...]. */
  z.object({ t: z.literal('brush'), r: z.number().positive(), pts: z.array(z.number()) }),
  /** Cọ xoá. */
  z.object({ t: z.literal('erase'), r: z.number().positive(), pts: z.array(z.number()) }),
]);
export type MaskEdit = z.infer<typeof maskEditSchema>;

/** Lưới vùng đi được đã nén (RLE, base64). */
export const walkableGridDataSchema = z.object({
  cellSize: z.number().int().positive(),
  cols: z.number().int().positive(),
  rows: z.number().int().positive(),
  rle: z.string(),
});
export type WalkableGridData = z.infer<typeof walkableGridDataSchema>;

export const floorSchema = z.object({
  id: floorIdSchema,
  /** Thứ tự tầng: -1 hầm, 1 tầng 1, ... dùng để nói "lên/xuống". */
  level: z.number().int(),
  name: localizedTextSchema,
  shortName: z.string().min(1),
  image: z.object({
    /** Ảnh gốc — thuật toán nhận diện chạy trên ảnh này; toạ độ mọi điểm tính theo width × height của nó. */
    src: z.string().min(1),
    /** Bản nét cao để HIỂN THỊ (vd. phóng ×2 + làm sắc), cùng khung hình với `src`. Không có → dùng `src`. */
    displaySrc: z.string().min(1).optional(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  /** Ước lượng — CHỈ dùng để cân chi phí đi bộ với thang máy, không hiển thị cho người dùng. */
  metersPerPixel: z.number().positive(),
  walkable: walkableGridDataSchema,
  edits: z.array(maskEditSchema),
  pois: z.array(poiSchema),
  connectors: z.array(connectorSchema),
});
export type Floor = z.infer<typeof floorSchema>;

export const qrAnchorSchema = z.object({
  code: qrCodeSchema,
  floorId: floorIdSchema,
  label: localizedTextSchema,
  /** Vị trí dán bảng QR. */
  point: pointSchema,
  /** Điểm đứng trên lối đi trước bảng QR. */
  access: pointSchema.nullable(),
  /** Hướng người đọc nhìn vào bảng (độ, atan2 trong toạ độ ảnh). */
  facingDeg: z.number(),
  active: z.boolean(),
});
export type QrAnchor = z.infer<typeof qrAnchorSchema>;

export const buildingSchema = z.object({
  schemaVersion: z.literal(1),
  slug: buildingSlugSchema,
  name: localizedTextSchema,
  address: localizedTextSchema.optional(),
  version: z.number().int().nonnegative(),
  updatedAt: z.string(),
  floors: z.array(floorSchema).min(1),
  qrAnchors: z.array(qrAnchorSchema),
});
export type Building = z.infer<typeof buildingSchema>;

export const buildingSummarySchema = z.object({
  slug: buildingSlugSchema,
  name: localizedTextSchema,
  address: localizedTextSchema.optional(),
});
export type BuildingSummary = z.infer<typeof buildingSummarySchema>;

/** public/data/buildings/index.json */
export const buildingIndexSchema = z.object({
  buildings: z.array(buildingSummarySchema),
  /** Tra cứu nhanh mã QR → slug tòa nhà. */
  qr: z.record(z.string(), buildingSlugSchema),
});
export type BuildingIndex = z.infer<typeof buildingIndexSchema>;

// ---------- Hàm tạo ID (không ép kiểu thủ công ở nơi khác) ----------
export const toFloorId = (value: string): FloorId => floorIdSchema.parse(value);
export const toPoiId = (value: string): PoiId => poiIdSchema.parse(value);
export const toConnectorId = (value: string): ConnectorId => connectorIdSchema.parse(value);
export const toQrCode = (value: string): QrCode => qrCodeSchema.parse(value);

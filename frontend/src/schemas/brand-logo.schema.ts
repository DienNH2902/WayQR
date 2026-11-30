import { z } from 'zod';
import { LOGO_DATA_URL_MAX, LOGO_DATA_URL_PATTERN } from '@/schemas/building.schema';

/**
 * Thư viện logo DÙNG CHUNG cho mọi tòa nhà/TTTM — KHỚP backend/src/modules/brand-logos/dto/brand-logo.dto.ts.
 * Điểm đến tham chiếu logo trong thư viện bằng `library:<key>.<đuôi>` (không nhúng ảnh vào dữ liệu tòa nhà),
 * nên cập nhật logo trong thư viện → mọi tòa nhà đang dùng đều đổi theo.
 */
export const BRAND_LOGO_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const brandLogoKeySchema = z.string().max(60).regex(BRAND_LOGO_KEY_PATTERN);
export const brandLogoExtSchema = z.enum(['png', 'webp', 'jpeg']);
export type BrandLogoExt = z.infer<typeof brandLogoExtSchema>;

export const brandLogoItemSchema = z.object({
  key: brandLogoKeySchema,
  name: z.string().min(1).max(80),
  ext: brandLogoExtSchema,
  updatedAt: z.string(),
});
export type BrandLogoItem = z.infer<typeof brandLogoItemSchema>;

export const brandLogoListSchema = z.object({ items: z.array(brandLogoItemSchema) });
export type BrandLogoList = z.infer<typeof brandLogoListSchema>;

export const brandLogoInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  dataUrl: z.string().max(LOGO_DATA_URL_MAX).regex(LOGO_DATA_URL_PATTERN),
});
export type BrandLogoInput = z.infer<typeof brandLogoInputSchema>;

const LIBRARY_REF = /^library:([a-z0-9]+(?:-[a-z0-9]+)*)\.(png|webp|jpeg)$/;

/** Giá trị lưu vào `poi.logoUrl` khi chọn logo trong thư viện dùng chung. */
export const libraryRef = (item: Pick<BrandLogoItem, 'key' | 'ext'>): string => `library:${item.key}.${item.ext}`;

export function parseLibraryRef(value: string): { key: string; ext: BrandLogoExt } | null {
  const match = LIBRARY_REF.exec(value);
  const key = match?.[1];
  const ext = brandLogoExtSchema.safeParse(match?.[2]);
  return key && ext.success ? { key, ext: ext.data } : null;
}

/** Đuôi file theo data URL (đã kiểm tra bằng LOGO_DATA_URL_PATTERN). */
export function dataUrlExt(dataUrl: string): BrandLogoExt {
  if (dataUrl.startsWith('data:image/webp')) return 'webp';
  if (dataUrl.startsWith('data:image/jpeg')) return 'jpeg';
  return 'png';
}

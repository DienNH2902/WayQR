import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { LOGO_DATA_URL_MAX, LOGO_DATA_URL_PATTERN } from '../../buildings/dto/building-data.dto';

/** Mã thương hiệu — KHỚP frontend/src/schemas/brand-logo.schema.ts. */
export const BRAND_LOGO_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const BRAND_LOGO_KEY_MAX = 60;
export const BRAND_LOGO_EXTS = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpeg' } as const;
export type BrandLogoMime = keyof typeof BRAND_LOGO_EXTS;

export class UpsertBrandLogoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  /** Ảnh đã thu nhỏ ở trình duyệt, dạng data URL PNG/WebP/JPEG. */
  @IsString()
  @MaxLength(LOGO_DATA_URL_MAX)
  @Matches(LOGO_DATA_URL_PATTERN)
  dataUrl!: string;
}

/** Một logo trong thư viện (không kèm dữ liệu ảnh — ảnh lấy qua GET /api/public/brand-logos/:key). */
export interface BrandLogoItem {
  key: string;
  name: string;
  ext: (typeof BRAND_LOGO_EXTS)[BrandLogoMime];
  updatedAt: string;
}

export interface BrandLogoList {
  items: BrandLogoItem[];
}

import { ENDPOINTS } from '@/constants/endpoints';
import { publicEnv } from '@/lib/env';
import { parseLibraryRef } from '@/schemas/brand-logo.schema';

/**
 * Đổi `poi.logoUrl` thành địa chỉ ảnh hiển thị được:
 * - `library:<key>.<đuôi>` (thư viện dùng chung) → ảnh từ backend (api) hoặc public/brands/uploaded (static),
 * - `/brands/<file>` và data URL → giữ nguyên.
 */
export function logoSrc(logoUrl: string): string {
  const ref = parseLibraryRef(logoUrl);
  if (!ref) return logoUrl;
  return publicEnv.dataSource === 'api' ? ENDPOINTS.api.publicBrandLogo(ref.key) : ENDPOINTS.static.brandLogoFile(`${ref.key}.${ref.ext}`);
}

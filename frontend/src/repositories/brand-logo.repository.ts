import { z } from 'zod';
import { ENDPOINTS } from '@/constants/endpoints';
import { publicEnv } from '@/lib/env';
import { HttpError, requestJson, requestNoContent } from '@/lib/http-client';
import {
  brandLogoItemSchema,
  brandLogoListSchema,
  type BrandLogoInput,
  type BrandLogoItem,
} from '@/schemas/brand-logo.schema';

/**
 * Thư viện logo dùng chung cho mọi tòa nhà:
 * - api: backend NestJS lưu trong MongoDB (dùng thật),
 * - static: file trong `public/brands/uploaded/` (+ index.json) — ghi được khi `npm run dev`,
 *   đọc được cả khi chạy bản build tĩnh. Commit thư mục này để mọi tòa nhà trong repo dùng chung.
 */
export interface BrandLogoRepository {
  list(token: string | null): Promise<BrandLogoItem[]>;
  save(key: string, input: BrandLogoInput, token: string | null): Promise<BrandLogoItem>;
  remove(key: string, token: string | null): Promise<void>;
}

const okSchema = z.object({ ok: z.literal(true) });

class ApiBrandLogoRepository implements BrandLogoRepository {
  async list(token: string | null) {
    return (await requestJson(ENDPOINTS.api.adminBrandLogos, brandLogoListSchema, { token, credentials: 'include' })).items;
  }

  save(key: string, input: BrandLogoInput, token: string | null) {
    return requestJson(ENDPOINTS.api.adminBrandLogo(key), brandLogoItemSchema, {
      method: 'PUT',
      body: input,
      token,
      credentials: 'include',
    });
  }

  remove(key: string, token: string | null) {
    return requestNoContent(ENDPOINTS.api.adminBrandLogo(key), { method: 'DELETE', token, credentials: 'include' });
  }
}

class StaticBrandLogoRepository implements BrandLogoRepository {
  async list() {
    try {
      return (await requestJson(ENDPOINTS.static.brandLogoIndex, brandLogoListSchema)).items;
    } catch (error) {
      // Chưa ai tải logo lên → chưa có index.json.
      if (error instanceof HttpError && error.status === 404) return [];
      throw error;
    }
  }

  save(key: string, input: BrandLogoInput) {
    return requestJson(ENDPOINTS.internal.devBrandLogos, brandLogoItemSchema, { method: 'PUT', body: { key, ...input } });
  }

  async remove(key: string) {
    await requestJson(ENDPOINTS.internal.devBrandLogos, okSchema, { method: 'DELETE', body: { key } });
  }
}

export const brandLogoRepository: BrandLogoRepository =
  publicEnv.dataSource === 'api' ? new ApiBrandLogoRepository() : new StaticBrandLogoRepository();

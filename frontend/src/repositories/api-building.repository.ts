import { z } from 'zod';
import { ENDPOINTS } from '@/constants/endpoints';
import { HttpError, requestJson } from '@/lib/http-client';
import type { BuildingRepository } from '@/repositories/building.repository';
import { qrResolveResponseSchema, saveBuildingResponseSchema } from '@/schemas/api.schema';
import { buildingSchema, buildingSummarySchema, type Building } from '@/schemas/building.schema';

/** Giai đoạn 2: backend NestJS. Khách đọc bản đã xuất bản (public), admin lưu qua API có JWT. */
export class ApiBuildingRepository implements BuildingRepository {
  async listBuildings() {
    return requestJson(ENDPOINTS.api.publicBuildings, z.array(buildingSummarySchema));
  }

  async getBuilding(slug: string): Promise<Building | null> {
    try {
      return await requestJson(ENDPOINTS.api.publicBuilding(slug), buildingSchema);
    } catch (e: unknown) {
      if (e instanceof HttpError && e.status === 404) return null;
      throw e;
    }
  }

  async resolveQr(code: string): Promise<string | null> {
    try {
      return (await requestJson(ENDPOINTS.api.publicQr(code), qrResolveResponseSchema)).slug;
    } catch (e: unknown) {
      if (e instanceof HttpError && e.status === 404) return null;
      throw e;
    }
  }

  async saveBuilding(building: Building, token: string | null) {
    return requestJson(ENDPOINTS.api.adminBuilding(building.slug), saveBuildingResponseSchema, {
      method: 'PUT',
      body: building,
      token,
      credentials: 'include',
    });
  }
}
